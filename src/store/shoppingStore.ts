import { useSyncExternalStore } from 'react'
import { useCustomerSession } from '../auth/session'
import {
  type CartItem,
  type ShoppingAction,
  type ShoppingData,
  type ShoppingItem,
  applyShoppingAction,
  emptyShopping,
  restoreShopping,
  shoppingItem,
  shoppingStorageVersion,
} from './shoppingItems'

const storagePrefix = 'komin-web-shopping:'

type StorageIssue = 'invalid' | 'unavailable' | 'write-error'
type StorageRead =
  | { data: ShoppingData; issue: null }
  | { data: null; issue: 'invalid' | 'unavailable' }

interface ShoppingSnapshot extends ShoppingData {
  storageIssue: StorageIssue | null
}

function createShoppingStore(scope: string | null) {
  const storageKey = scope === null ? null : storagePrefix + scope

  function readStorage(): StorageRead {
    if (!storageKey) return { data: emptyShopping, issue: null }
    let raw: string | null
    try {
      raw = localStorage.getItem(storageKey)
    } catch {
      return { data: null, issue: 'unavailable' }
    }

    if (raw === null) return { data: emptyShopping, issue: null }
    try {
      return { data: restoreShopping(raw), issue: null }
    } catch {
      return { data: null, issue: 'invalid' }
    }
  }

  const initial = readStorage()
  let snapshot: ShoppingSnapshot = { ...(initial.data ?? emptyShopping), storageIssue: initial.issue }
  const subscribers = new Set<() => void>()
  let pending: ShoppingAction[] = []
  let flushScheduled = false

  function publish(data: ShoppingData, storageIssue: StorageIssue | null) {
    snapshot = { cart: data.cart, favorites: data.favorites, reconciledOrderIds: data.reconciledOrderIds, storageIssue }
    subscribers.forEach((notify) => notify())
  }

  function writeStorage(data: ShoppingData, fallback = data) {
    if (!storageKey) return false
    try {
      localStorage.setItem(storageKey, JSON.stringify({
        version: shoppingStorageVersion,
        cart: data.cart,
        favorites: data.favorites,
        reconciledOrderIds: data.reconciledOrderIds,
      }))
    } catch {
      publish(fallback, 'write-error')
      return false
    }

    pending = []
    publish(data, null)
    return true
  }

  function flush() {
    const saved = readStorage()
    if (!saved.data) {
      publish(snapshot, saved.issue)
      return
    }

    const data = pending.reduce(applyShoppingAction, saved.data)
    if (pending.length) writeStorage(data)
    else publish(data, null)
  }

  async function withStorageLock<T>(work: () => T): Promise<T> {
    const locks = navigator.locks
    // LAN development over HTTP may lack Web Locks. Each write still stores a complete snapshot.
    if (!locks || !storageKey) return work()

    let entered = false
    try {
      return await locks.request(storageKey, () => {
        entered = true
        return work()
      })
    } catch (error) {
      if (entered) throw error

      return work()
    }
  }

  function retryShoppingStorage() {
    if (!storageKey || flushScheduled) return

    flushScheduled = true
    void withStorageLock(() => {
      flushScheduled = false
      flush()
    })
  }

  function replaceInvalidShoppingData() {
    if (!storageKey) return
    void withStorageLock(() => {
      if (readStorage().issue === 'invalid') writeStorage(snapshot)
      else flush()
    })
  }

  function dispatchShopping(action: ShoppingAction) {
    if (!storageKey) return
    pending.push(action)
    publish(applyShoppingAction(snapshot, action), snapshot.storageIssue)
    retryShoppingStorage()
  }

  function takeCartForDemoCheckout(signal: AbortSignal): Promise<CartItem[]> {
    return withStorageLock(() => {
      if (!storageKey || signal.aborted) return []

      const saved = readStorage()
      const current = saved.data ? pending.reduce(applyShoppingAction, saved.data) : snapshot
      if (!current.cart.length) {
        if (saved.data && pending.length) writeStorage(current)
        else publish(current, saved.issue)
        return []
      }

      const items = current.cart.map((item) => ({ ...item }))
      // Replay only the quantities in this receipt if browser storage becomes writable later.
      pending.push({
        type: 'checkout-cart',
        items: items.map(({ id, quantity }) => ({ id, quantity })),
      })
      const remaining = { ...current, cart: [] }
      if (saved.data) writeStorage(remaining)
      else publish(remaining, saved.issue)
      return items
    })
  }

  function reconcilePaidOrder(orderId: string, items: Pick<CartItem, 'id' | 'quantity'>[], signal: AbortSignal) {
    return withStorageLock(() => {
      if (!scope?.startsWith('customer:') || signal.aborted || !items.length) return false
      const saved = readStorage()
      if (!saved.data) {
        publish(snapshot, saved.issue)
        return false
      }
      if (saved.data.reconciledOrderIds?.includes(orderId)) {
        syncStorage()
        return true
      }
      const current = pending.reduce(applyShoppingAction, saved.data)
      const remaining = applyShoppingAction(current, { type: 'checkout-cart', items })
      // Persist the cart and order marker together so a retry cannot subtract twice.
      return writeStorage({ ...remaining, reconciledOrderIds: [...(current.reconciledOrderIds ?? []), orderId] }, current)
    })
  }

  function reorderCart(items: CartItem[], signal: AbortSignal) {
    return withStorageLock<'added' | 'stock' | 'unavailable'>(() => {
      if (!scope?.startsWith('customer:') || signal.aborted || !items.length) return 'unavailable'
      const saved = readStorage()
      if (!saved.data) {
        publish(snapshot, saved.issue)
        return 'unavailable'
      }
      const current = pending.reduce(applyShoppingAction, saved.data)
      const cart = new Map(current.cart.map((item) => [item.id, item]))

      for (const item of items) {
        const quantity = (cart.get(item.id)?.quantity ?? 0) + item.quantity
        if (!Number.isSafeInteger(quantity) || quantity > (item.stockLimit ?? 0)) return 'stock'
        cart.set(item.id, { ...item, quantity })
      }

      return writeStorage({ ...current, cart: [...cart.values()] }, current) ? 'added' : 'unavailable'
    })
  }

  function addToCart(product: ShoppingItem) {
    dispatchShopping({ type: 'add', item: shoppingItem(product) })
  }

  function toggleFavorite(product: ShoppingItem) {
    const saved = snapshot.favorites.some(({ id }) => id === product.id)
    dispatchShopping(saved ? { type: 'remove-favorite', id: product.id } : { type: 'save', item: shoppingItem(product) })
  }

  function syncStorage() {
    const saved = readStorage()
    if (!saved.data) {
      publish(snapshot, saved.issue)
      return
    }

    publish(pending.reduce(applyShoppingAction, saved.data), pending.length ? snapshot.storageIssue : null)
  }

  function onStorage(event: StorageEvent) {
    if (event.key === storageKey || event.key === null) syncStorage()
  }

  function subscribe(notify: () => void) {
    if (!storageKey) return () => {}
    if (!subscribers.size) {
      window.addEventListener('storage', onStorage)
      // This scope may have changed in another tab while it was not active here.
      syncStorage()
    }
    subscribers.add(notify)
    return () => {
      subscribers.delete(notify)
      if (!subscribers.size) window.removeEventListener('storage', onStorage)
    }
  }

  function getSnapshot() {
    return snapshot
  }

  return {
    scope, subscribe, getSnapshot, dispatchShopping, addToCart, toggleFavorite,
    retryShoppingStorage, replaceInvalidShoppingData, takeCartForDemoCheckout, reconcilePaidOrder, reorderCart,
  }
}

const stores = new Map<string | null, ReturnType<typeof createShoppingStore>>()

export function useShoppingStore() {
  const { checking, session, demoProfile } = useCustomerSession()
  const scope = checking ? null : session ? 'customer:' + session.user.id : demoProfile ? 'demo' : 'guest'
  let store = stores.get(scope)
  if (!store) {
    // The old browser-wide key cannot be assigned to any account safely.
    store = createShoppingStore(scope)
    stores.set(scope, store)
  }
  return store
}

export function useShopping() {
  const store = useShoppingStore()
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot)
  return { ...snapshot, actions: store, ready: store.scope !== null }
}

import { useSyncExternalStore } from 'react'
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

const storageKey = 'komin-web-shopping'

type StorageIssue = 'invalid' | 'unavailable' | 'write-error'
type StorageRead =
  | { data: ShoppingData; issue: null }
  | { data: null; issue: 'invalid' | 'unavailable' }

interface ShoppingSnapshot extends ShoppingData {
  storageIssue: StorageIssue | null
}

function readStorage(): StorageRead {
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
  snapshot = { cart: data.cart, favorites: data.favorites, storageIssue }
  subscribers.forEach((notify) => notify())
}

function writeStorage(data: ShoppingData) {
  try {
    localStorage.setItem(storageKey, JSON.stringify({
      version: shoppingStorageVersion,
      cart: data.cart,
      favorites: data.favorites,
    }))
  } catch {
    publish(data, 'write-error')
    return
  }

  pending = []
  publish(data, null)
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
  if (!locks) return work()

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

export function retryShoppingStorage() {
  if (flushScheduled) return

  flushScheduled = true
  void withStorageLock(() => {
    flushScheduled = false
    flush()
  })
}

export function replaceInvalidShoppingData() {
  void withStorageLock(() => {
    if (readStorage().issue === 'invalid') writeStorage(snapshot)
    else flush()
  })
}

export function dispatchShopping(action: ShoppingAction) {
  pending.push(action)
  publish(applyShoppingAction(snapshot, action), snapshot.storageIssue)
  retryShoppingStorage()
}

export function takeCartForDemoCheckout(signal: AbortSignal): Promise<CartItem[]> {
  return withStorageLock(() => {
    if (signal.aborted) return []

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
    const remaining = { cart: [], favorites: current.favorites }
    if (saved.data) writeStorage(remaining)
    else publish(remaining, saved.issue)
    return items
  })
}

export function addToCart(product: ShoppingItem) {
  dispatchShopping({ type: 'add', item: shoppingItem(product) })
}

export function toggleFavorite(product: ShoppingItem) {
  const saved = snapshot.favorites.some(({ id }) => id === product.id)
  dispatchShopping(saved ? { type: 'remove-favorite', id: product.id } : { type: 'save', item: shoppingItem(product) })
}

function onStorage(event: StorageEvent) {
  if (event.key !== storageKey && event.key !== null) return

  const saved = readStorage()
  if (!saved.data) {
    publish(snapshot, saved.issue)
    return
  }

  publish(pending.reduce(applyShoppingAction, saved.data), pending.length ? snapshot.storageIssue : null)
}

function subscribe(notify: () => void) {
  if (!subscribers.size) window.addEventListener('storage', onStorage)
  subscribers.add(notify)
  return () => {
    subscribers.delete(notify)
    if (!subscribers.size) window.removeEventListener('storage', onStorage)
  }
}

function getSnapshot() {
  return snapshot
}

export function useShopping(): ShoppingSnapshot {
  return useSyncExternalStore(subscribe, getSnapshot)
}

import type { Product, ProductDetail } from '../data/products'

export type ShoppingItem = Pick<Product, 'id' | 'name' | 'brand' | 'price' | 'image'>

export interface CartItem extends ShoppingItem {
  quantity: number
  unitWeight?: number
  weightUnit?: string
  stockLimit?: number
  wholesaleTiers?: ProductDetail['wholesaleTiers']
}

export interface ShoppingData {
  cart: CartItem[]
  favorites: ShoppingItem[]
  reconciledOrderIds?: string[]
}

export type ShoppingAction =
  | { type: 'add' | 'save'; item: ShoppingItem }
  | { type: 'set-cart-item'; item: CartItem }
  | { type: 'quantity'; id: string; change: -1 | 1 }
  | { type: 'checkout-cart'; items: Pick<CartItem, 'id' | 'quantity'>[] }
  | { type: 'remove-favorite' | 'move-to-cart'; id: string }

export const shoppingStorageVersion = 1

export const emptyShopping: ShoppingData = { cart: [], favorites: [] }

export function shoppingItem({ id, name, brand, price, image }: ShoppingItem): ShoppingItem {
  return { id, name, brand, price, image }
}

function changeQuantity(cart: CartItem[], id: string, change: -1 | 1): CartItem[] {
  return cart.flatMap((item) => {
    if (item.id !== id) return [item]

    const quantity = Math.min(item.stockLimit ?? Number.MAX_SAFE_INTEGER, item.quantity + change)
    return quantity > 0 ? [{ ...item, quantity }] : []
  })
}

function addItem(cart: CartItem[], item: ShoppingItem): CartItem[] {
  return cart.some(({ id }) => id === item.id)
    ? changeQuantity(cart, item.id, 1)
    : [...cart, { ...item, quantity: 1 }]
}

export function applyShoppingAction(data: ShoppingData, action: ShoppingAction): ShoppingData {
  switch (action.type) {
    case 'add':
      return { ...data, cart: addItem(data.cart, action.item) }
    case 'set-cart-item': {
      const index = data.cart.findIndex(({ id }) => id === action.item.id)
      return {
        ...data,
        cart: index < 0 ? [...data.cart, action.item] : data.cart.map((item, position) =>
          position === index ? action.item : item),
      }
    }
    case 'quantity':
      return { ...data, cart: changeQuantity(data.cart, action.id, action.change) }
    case 'checkout-cart': {
      const checkedOut = new Map(action.items.map(({ id, quantity }) => [id, quantity]))
      return {
        ...data,
        cart: data.cart.flatMap((item) => {
          const quantity = item.quantity - (checkedOut.get(item.id) ?? 0)
          return quantity > 0 ? [{ ...item, quantity }] : []
        }),
      }
    }
    case 'save':
      return data.favorites.some(({ id }) => id === action.item.id)
        ? data
        : { ...data, favorites: [...data.favorites, action.item] }
    case 'remove-favorite':
      return { ...data, favorites: data.favorites.filter(({ id }) => id !== action.id) }
    case 'move-to-cart': {
      const item = data.favorites.find(({ id }) => id === action.id)
      if (!item) return data

      return {
        cart: addItem(data.cart, item),
        favorites: data.favorites.filter(({ id }) => id !== action.id),
      }
    }
  }
}

export function cartItemCount(cart: CartItem[]): number {
  return cart.reduce((total, item) => total + item.quantity, 0)
}

export function cartUnitPrice({ price, quantity, wholesaleTiers }: CartItem): number {
  if (quantity < 2) return price
  for (let index = (wholesaleTiers?.length ?? 0) - 1; index >= 0; index--) {
    const tier = wholesaleTiers?.[index]
    if (tier && quantity >= tier.quantity) return tier.price
  }
  return price
}

export function cartAmount(cart: CartItem[]): number {
  return cart.reduce((total, item) => total + cartUnitPrice(item) * item.quantity, 0)
}

function readItem(value: unknown): ShoppingItem {
  if (typeof value !== 'object' || value === null) throw new Error('Invalid shopping item')

  const { id, name, brand, price, image } = value as Record<string, unknown>
  if (
    typeof id !== 'string' || !id.trim() || typeof name !== 'string' || !name.trim()
    || typeof brand !== 'string' || typeof price !== 'number' || !Number.isFinite(price) || price < 0
    || (image !== null && (typeof image !== 'string' || !/^https?:\/\//i.test(image)))
  ) {
    throw new Error('Invalid shopping item')
  }

  return { id, name, brand, price, image }
}

function readCartItem(value: unknown): CartItem {
  const item = readItem(value)
  const { quantity, stockLimit, wholesaleTiers, unitWeight, weightUnit } = value as Record<string, unknown>
  if (typeof quantity !== 'number' || !Number.isSafeInteger(quantity) || quantity < 1) {
    throw new Error('Invalid cart quantity')
  }

  const limit = typeof stockLimit === 'number' && Number.isSafeInteger(stockLimit) && stockLimit >= quantity
    ? stockLimit : undefined
  const tiers = Array.isArray(wholesaleTiers) ? wholesaleTiers.flatMap((tier) => {
    if (!tier || !Number.isSafeInteger(tier.quantity) || tier.quantity < 1
      || !Number.isFinite(tier.price) || tier.price < 0) return []
    return [{ quantity: tier.quantity as number, price: tier.price as number }]
  }).sort((left, right) => left.quantity - right.quantity) : undefined

  const weight = typeof unitWeight === 'number' && Number.isFinite(unitWeight) && unitWeight >= 0 ? unitWeight : undefined
  return {
    ...item, quantity, stockLimit: limit, wholesaleTiers: tiers,
    unitWeight: weight, weightUnit: typeof weightUnit === 'string' ? weightUnit.trim() : undefined,
  }
}

function readItems<T extends ShoppingItem>(value: unknown, parse: (item: unknown) => T): T[] {
  if (!Array.isArray(value)) throw new Error('Invalid shopping list')

  const items = value.map(parse)
  if (new Set(items.map(({ id }) => id)).size !== items.length) throw new Error('Duplicate shopping item')

  return items
}

export function restoreShopping(raw: string): ShoppingData {
  const saved: unknown = JSON.parse(raw)
  if (typeof saved !== 'object' || saved === null || !('version' in saved) || saved.version !== shoppingStorageVersion) {
    throw new Error('Unsupported saved shopping data')
  }

  const { cart, favorites, reconciledOrderIds } = saved as Record<string, unknown>
  return {
    cart: readItems(cart, readCartItem), favorites: readItems(favorites, readItem),
    reconciledOrderIds: Array.isArray(reconciledOrderIds)
      ? reconciledOrderIds.filter((id): id is string => typeof id === 'string' && /^[a-f\d]{24}$/i.test(id)) : undefined,
  }
}

export interface Product {
  id: string
  name: string
  brand: string
  category: string
  price: number
  image: string | null
}

export interface ProductDetail extends Product {
  description: string
  images: string[]
  specs: string[]
  rating: number | null
  reviews: number | null
}

export interface Category {
  slug: string
  name: string
  image: string | null
  products: Product[]
}

interface Banner {
  title: string
  description: string
  image: string | null
}

export interface Catalog {
  banner: Banner | null
  categories: Category[]
  featuredProducts: Product[]
  products: Product[]
}

function record(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function imageUrl(value: unknown): string | null {
  const src = text(record(value)?.url)
  if (!src) return null

  try {
    const url = new URL(src)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null
  } catch {
    return null
  }
}

function firstImage(value: unknown): string | null {
  if (!Array.isArray(value)) return null

  for (const entry of value) {
    const src = imageUrl(entry)
    if (src) return src
  }

  return null
}

function parseProduct(value: unknown): Product | null {
  const stock = record(value)
  if (stock?.onSale !== true || stock.isDeleted === true) return null

  const id = typeof stock.productCode === 'string' ? stock.productCode : ''
  const name = text(stock.name)
  const category = text(stock.category)
  const price = stock.retailUnitPrice
  if (!id.trim() || !name || !category || typeof price !== 'number' || !Number.isFinite(price) || price < 0) {
    return null
  }

  return { id, name, category, price, brand: text(stock.brand), image: firstImage(stock.images) }
}

function getCategories(products: Product[]): Category[] {
  const categories = new Map<string, Category>()
  for (const product of products) {
    const { category: slug, image } = product
    const existing = categories.get(slug)
    if (existing) {
      existing.image ??= image
      existing.products.push(product)
    } else {
      const name = slug.replaceAll('-', ' ').replace(/\b[a-z]/g, (letter) => letter.toUpperCase())
      categories.set(slug, { slug, name, image, products: [product] })
    }
  }
  return [...categories.values()]
}

async function requestCatalog(
  path: string,
  signal: AbortSignal,
  allowNotFound = false,
): Promise<unknown> {
  const baseUrl = text(import.meta.env.VITE_API_BASE_URL).replace(/\/+$/, '')
  if (!baseUrl) throw new Error('Missing storefront API URL')

  const response = await fetch(baseUrl + path, {
    headers: { Accept: 'application/json' },
    signal,
  })
  if (allowNotFound && response.status === 404) return null
  if (!response.ok) throw new Error('Catalog request failed: ' + response.status)

  return response.json()
}

export async function loadCatalog(signal: AbortSignal): Promise<Catalog> {
  const [stockPayload, bannerPayload] = await Promise.all([
    requestCatalog('/stocks', signal),
    requestCatalog('/banners?limit=1', signal).catch(() => null),
  ])

  const stocks = record(stockPayload)
  if (stocks?.success !== true || !Array.isArray(stocks.data)) {
    throw new Error('Invalid stock response')
  }

  const productsByCode = new Map<string, Product>()
  for (const item of stocks.data) {
    const product = parseProduct(item)
    if (product && !productsByCode.has(product.id)) productsByCode.set(product.id, product)
  }
  const products = [...productsByCode.values()]

  const banners = record(bannerPayload)
  const firstBanner = banners?.status === 'success' && Array.isArray(banners.data)
    ? record(banners.data[0])
    : null
  const rawBanner = firstBanner?.softDeleted === true ? null : firstBanner

  const linkedCodes = Array.isArray(rawBanner?.stockIds)
    ? rawBanner.stockIds.map((item) => record(item)?.productCode).filter((code): code is string => typeof code === 'string')
    : []
  const featured = new Map<string, Product>()
  for (const code of linkedCodes) {
    const product = productsByCode.get(code)
    if (product) featured.set(code, product)
  }
  for (const product of products) {
    if (featured.size >= 3) break
    featured.set(product.id, product)
  }

  const banner = rawBanner
    ? {
        title: text(rawBanner.title),
        description: text(rawBanner.description),
        image: imageUrl(rawBanner.image) ?? (
          rawBanner.useStockImage === true
            ? linkedCodes.map((code) => productsByCode.get(code)?.image).find(Boolean) ?? null
            : null
        ),
      }
    : null

  return {
    products,
    banner,
    categories: getCategories(products),
    featuredProducts: [...featured.values()].slice(0, 3),
  }
}

export async function loadProductDetail(productCode: string, signal: AbortSignal): Promise<ProductDetail | null> {
  const payload = await requestCatalog('/stocks/' + encodeURIComponent(productCode), signal, true)
  if (payload === null) return null

  const envelope = record(payload)
  const stock = record(envelope?.data)
  if (envelope?.success !== true || !stock) throw new Error('Invalid product response')
  if (stock.onSale !== true || stock.isDeleted === true) return null

  const product = parseProduct(stock)
  if (!product || product.id !== productCode) throw new Error('Invalid product data')

  const images: string[] = []
  if (Array.isArray(stock.images)) {
    for (const entry of stock.images) {
      const src = imageUrl(entry)
      if (src) images.push(src)
    }
  }

  const { rating, reviews } = stock
  return {
    ...product,
    description: text(stock.description),
    images: [...new Set(images)],
    specs: Array.isArray(stock.specs) ? stock.specs.map(text).filter(Boolean) : [],
    rating: typeof rating === 'number' && rating >= 0 && rating <= 5 ? rating : null,
    reviews: typeof reviews === 'number' && Number.isSafeInteger(reviews) && reviews >= 0 ? reviews : null,
  }
}

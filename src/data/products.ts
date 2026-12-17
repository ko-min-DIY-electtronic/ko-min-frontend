export interface Product {
  id: string
  name: string
  brand: string
  category: string
  price: number
  image: string | null
  tags: string[]
  isDiscounted: boolean
  discountPercentage: number | null
}

export interface ProductDetail extends Product {
  description: string
  images: string[]
  specs: string[]
  rating: number | null
  reviews: number | null
  stockQuantity: number | null
  unitWeight: number | null
  weightUnit: string
  wholesaleTiers: { quantity: number; price: number }[]
}

export interface Category {
  slug: string
  name: string
  image: string | null
  products: Product[]
  itemCount: number
}

export interface Banner {
  id: string
  productCodes: string[]
  title: string
  description: string
  image: string | null
}

export interface Catalog {
  banners: Banner[]
  tags: string[]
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

function nonNegativeNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null
}

function count(value: unknown): number | null {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : null
}

function uniqueTags(values: unknown[]): string[] {
  const tags = new Map<string, string>()
  for (const value of values) {
    const tag = text(value)
    if (tag && !tags.has(tag.toLowerCase())) tags.set(tag.toLowerCase(), tag)
  }
  return [...tags.values()]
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

  const discount = nonNegativeNumber(stock.discountPercentage)
  return {
    id, name, category, price, brand: text(stock.brand), image: firstImage(stock.images),
    tags: uniqueTags(Array.isArray(stock.tags) ? stock.tags : [stock.tag]),
    isDiscounted: stock.isDiscounted === true,
    discountPercentage: discount !== null && discount <= 100 ? discount : null,
  }
}

function getCategories(products: Product[], overview: unknown): Category[] {
  const payload = record(overview)
  const items = payload?.success === true ? record(payload.data)?.items : null
  const totals = new Map<string, number>()
  if (Array.isArray(items)) {
    for (const item of items) {
      const entry = record(item)
      const slug = text(entry?.category)
      const total = count(entry?.totalStockItems)
      if (slug && total !== null) totals.set(slug, total)
    }
  }

  const categories = new Map<string, Category>()
  const newCategory = (slug: string, itemCount: number): Category => ({
    slug,
    name: slug.replaceAll('-', ' ').replace(/\b[a-z]/g, (letter) => letter.toUpperCase()),
    image: null,
    products: [],
    itemCount,
  })
  for (const product of products) {
    const { category: slug, image } = product
    const category = categories.get(slug) ?? newCategory(slug, totals.get(slug) ?? 0)
    category.image ??= image
    category.products.push(product)
    category.itemCount = totals.get(slug) ?? category.products.length
    categories.set(slug, category)
  }
  for (const [slug, total] of totals) {
    if (!categories.has(slug)) categories.set(slug, newCategory(slug, total))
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

function parseBanner(value: unknown, productsByCode: Map<string, Product>): Banner | null {
  const banner = record(value)
  const id = text(banner?._id)
  if (!banner || !id || banner.softDeleted === true) return null

  const stocks = Array.isArray(banner.stockIds) ? banner.stockIds.map(record) : []
  const productCodes = [...new Set(stocks.map((stock) => text(stock?.productCode)).filter(Boolean))]
  const stockImage = firstImage(stocks[0]?.images) ?? productsByCode.get(productCodes[0])?.image
  const image = (banner.useStockImage === true ? stockImage : null) ?? imageUrl(banner.image)
  return { id, title: text(banner.title), description: text(banner.description), image, productCodes }
}

export async function loadBannerDetail(id: string, products: Product[], signal: AbortSignal): Promise<Banner | null> {
  const result = await requestCatalog('/banners/' + encodeURIComponent(id), signal, true)
  if (result === null) return null
  const payload = record(result)
  if (payload?.status !== 'success') throw new Error('Invalid banner response')
  const banner = parseBanner(payload.data, new Map(products.map((product) => [product.id, product])))
  return banner?.id === id ? banner : null
}

async function fetchCatalog(): Promise<Catalog> {
  const optional = (path: string) => requestCatalog(path, AbortSignal.timeout(4000)).catch(() => null)
  const [stockPayload, bannerPayload, tagsPayload, overview] = await Promise.all([
    requestCatalog('/stocks', AbortSignal.timeout(10000)),
    optional('/banners'),
    optional('/stocks/tags'),
    optional('/stocks/overviews'),
  ])

  const stocks = record(stockPayload)
  if (stocks?.success !== true || !Array.isArray(stocks.data)) throw new Error('Invalid stock response')

  const productsByCode = new Map<string, Product>()
  for (const item of stocks.data) {
    const product = parseProduct(item)
    if (product && !productsByCode.has(product.id)) productsByCode.set(product.id, product)
  }
  const products = [...productsByCode.values()]

  const bannerList = record(bannerPayload)
  const banners = bannerList?.status === 'success' && Array.isArray(bannerList.data)
    ? bannerList.data.map((value) => parseBanner(value, productsByCode)).filter((banner) => banner !== null)
    : []
  const tagList = record(tagsPayload)
  const apiTags = tagList?.success === true && Array.isArray(tagList.data) ? tagList.data : []
  const tags = uniqueTags([...apiTags, ...products.flatMap((product) => product.tags)])
  const featured = new Map<string, Product>()
  for (const code of banners[0]?.productCodes ?? []) {
    const product = productsByCode.get(code)
    if (product) featured.set(code, product)
  }
  for (const product of products) {
    if (featured.size >= 3) break
    featured.set(product.id, product)
  }

  return { products, banners, tags, categories: getCategories(products, overview), featuredProducts: [...featured.values()].slice(0, 3) }
}

const catalogCacheMs = 60_000
let cachedCatalog: { value: Catalog; expiresAt: number } | undefined
let catalogRequest: Promise<Catalog> | undefined

export function loadCatalog(): Promise<Catalog> {
  if (cachedCatalog && Date.now() < cachedCatalog.expiresAt) return Promise.resolve(cachedCatalog.value)

  catalogRequest ??= fetchCatalog().then((value) => {
    cachedCatalog = { value, expiresAt: Date.now() + catalogCacheMs }
    return value
  }).finally(() => { catalogRequest = undefined })

  return catalogRequest
}

export function getProductRetailPrice(product: Product): number {
  return product.isDiscounted && product.discountPercentage !== null
    ? Math.round(product.price * (100 - product.discountPercentage)) / 100
    : product.price
}

export function getSectionTitle(tag: string): string {
  const label = tag.trim()
  switch (label.toLowerCase()) {
    case 'discount': return 'လျော့ဈေး ပစ္စည်းများ'
    case 'new': return 'အသစ်ရောက် ပစ္စည်းများ'
    case 'best seller': return 'ရောင်းအားအကောင်းဆုံး'
    default: return label.charAt(0).toUpperCase() + label.slice(1)
  }
}

export function getSectionProducts(products: Product[], tag: string): Product[] {
  const normalizedTag = tag.trim().toLowerCase()
  return normalizedTag === 'discount' ? products.filter(({ isDiscounted }) => isDiscounted)
    : products.filter(({ tags }) => tags.some((value) => value.toLowerCase() === normalizedTag))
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

  const wholesaleTiers = Array.isArray(stock.wholeSale) ? stock.wholeSale.flatMap((value) => {
    const tier = record(value)
    const quantity = count(tier?.wholeSaleQuantity)
    const price = nonNegativeNumber(tier?.wholeSaleUnitPrice)
    return quantity && price !== null ? [{ quantity, price }] : []
  }).sort((left, right) => left.quantity - right.quantity) : []

  const { rating, reviews } = stock
  return {
    ...product,
    stockQuantity: count(stock.stockQuantity),
    unitWeight: nonNegativeNumber(stock.unitWeight),
    weightUnit: text(stock.weightUnit),
    wholesaleTiers,
    description: text(stock.description),
    images: [...new Set(images)],
    specs: Array.isArray(stock.specs) ? stock.specs.map(text).filter(Boolean) : [],
    rating: typeof rating === 'number' && rating >= 0 && rating <= 5 ? rating : null,
    reviews: typeof reviews === 'number' && Number.isSafeInteger(reviews) && reviews >= 0 ? reviews : null,
  }
}

import { useEffect, useState } from 'react'
import { useNavigate, useOutletContext, useParams } from 'react-router'
import Link from '../components/StoreLink'
import LoadingSpinner from '../components/LoadingSpinner'
import CatalogImage from '../components/CatalogImage'
import CategorySearchField from '../components/CategorySearchField'
import PageHeading from '../components/PageHeading'
import WindowedProductGrid from '../components/WindowedProductGrid'
import { type Banner, type Catalog, type Product, getSectionProducts, getSectionTitle, loadBannerDetail } from '../data/products'
import './CategoriesPage.css'

function SectionHeader({ title }: { title: string }) {
  const navigate = useNavigate()
  return (
    <header className="collection-page__header category-page__header">
      <button
        className="collection-page__back"
        type="button"
        aria-label="နောက်သို့ ပြန်မယ်"
        onClick={() => {
          if (window.history.length > 1) void navigate(-1)
          else void navigate('/', { replace: true })
        }}
      >
        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <path d="M19 12H5m7 7-7-7 7-7" />
        </svg>
      </button>
      <PageHeading title={title} />
    </header>
  )
}

export function TagSectionPage() {
  const { tag = '' } = useParams()
  const { products, tags } = useOutletContext<Catalog>()
  const label = tags.find((value) => value.toLowerCase() === tag.trim().toLowerCase()) ?? tag
  const title = getSectionTitle(label)
  const items = getSectionProducts(products, tag)

  return (
    <section className="collection-page category-page">
      <SectionHeader title={title || 'ပစ္စည်းများ'} />
      {items.length ? <WindowedProductGrid products={items} />
        : <p className="collection-page__empty" role="status">ပစ္စည်း မတွေ့ပါ</p>}
    </section>
  )
}

export function NewArrivalsPage() {
  const { products } = useOutletContext<Catalog>()
  const [query, setQuery] = useState('')
  const tagged = getSectionProducts(products, 'new-arrivals')
  const base = tagged.length ? tagged : products
  const term = query.trim().toLowerCase()
  const items = term
    ? base.filter(({ name, id }) => name.toLowerCase().includes(term) || id.toLowerCase().includes(term))
    : base

  return (
    <section className="collection-page category-page">
      <SectionHeader title="အသစ်ရောက် ပစ္စည်းများ" />
      <CategorySearchField
        value={query}
        label="အသစ်ရောက် ပစ္စည်းများ ရှာမယ်"
        hint="ပစ္စည်းနာမည် သို့မဟုတ် Product Code ရိုက်ပြီး ရှာနိုင်ပါတယ်"
        onChange={setQuery}
      />
      {items.length ? <WindowedProductGrid key={term} products={items} />
        : <p className="collection-page__empty" role="status">ရှာတွေ့သော ပစ္စည်း မရှိပါ</p>}
    </section>
  )
}

function BannerProducts({ banner, products }: { banner: Banner; products: Product[] }) {
  const byCode = new Map(products.map((product) => [product.id, product]))
  const items = banner.productCodes.flatMap((code) => {
    const product = byCode.get(code)
    return product ? [product] : []
  })

  return (
    <section className="collection-page category-page">
      <SectionHeader title={banner.title || 'ကြော်ငြာ'} />
      <section className="catalog-hero catalog-hero--api">
        <CatalogImage src={banner.image} sizes="(min-width: 73rem) 68rem, 94vw" priority />
        {banner.description && (
          <div className="catalog-hero__content">
            <p>{banner.description}</p>
          </div>
        )}
      </section>
      <section className="catalog-section">
        <h2>ပစ္စည်းများ</h2>
        {items.length ? <WindowedProductGrid products={items} />
          : <p className="collection-page__empty" role="status">ပစ္စည်း မတွေ့ပါ</p>}
      </section>
    </section>
  )
}

function BannerLookup({ id, products }: { id: string; products: Product[] }) {
  const [banner, setBanner] = useState<Banner | null>()
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const request = new AbortController()
    const timer = window.setTimeout(() => request.abort('timeout'), 10000)
    let active = true
    loadBannerDetail(id, products, request.signal).then(
      (result) => { if (active) setBanner(result) },
      () => { if (active) setError(true) },
    ).finally(() => window.clearTimeout(timer))
    return () => {
      active = false
      request.abort()
      window.clearTimeout(timer)
    }
  }, [id, products, attempt])

  if (banner) return <BannerProducts banner={banner} products={products} />

  return (
    <section className="collection-page category-page">
      <SectionHeader title="ကြော်ငြာ" />
      {error ? (
        <div className="collection-page__empty">
          <p role="alert">ကြော်ငြာကို မဖွင့်နိုင်သေးပါ</p>
          <button className="store-button" type="button" onClick={() => {
            setError(false)
            setAttempt((value) => value + 1)
          }}>ပြန်စမ်းမယ်</button>
        </div>
      ) : banner === null ? (
        <div className="collection-page__empty">
          <p role="status">ကြော်ငြာ မတွေ့ပါ</p>
          <Link className="store-button" to="/">ပင်မသို့ ပြန်သွားမယ်</Link>
        </div>
      ) : <LoadingSpinner label="ခဏစောင့်ပါ…" />}
    </section>
  )
}

export function BannerPage() {
  const { id = '' } = useParams()
  const { banners, products } = useOutletContext<Catalog>()
  const banner = banners.find((item) => item.id === id)

  return banner ? <BannerProducts banner={banner} products={products} />
    : <BannerLookup key={id} id={id} products={products} />
}

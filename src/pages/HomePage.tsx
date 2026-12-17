import { Link, useOutletContext } from 'react-router'
import BrowseProductCard from '../components/BrowseProductCard'
import HomeBanner from '../components/HomeBanner'
import PageHeading, { storeName } from '../components/PageHeading'
import WindowedChunk from '../components/WindowedChunk'
import { type Catalog, type Product, getSectionProducts, getSectionTitle } from '../data/products'
import './HomePage.css'

const categoryPreviewCount = 10
const productPreviewCount = 50

function HomeProductRow({ tag, products }: { tag: string; products: Product[] }) {
  if (!products.length) return null

  const title = getSectionTitle(tag)
  const headingId = 'home-section-' + encodeURIComponent(tag)
  return (
    <section className="home-products" aria-labelledby={headingId}>
      <div className="home-section__header">
        <h2 id={headingId}>{title}</h2>
        <Link className="home-section__more" to={'/section/' + encodeURIComponent(tag)}
          aria-label={title + ' ထပ်ကြည့်မယ်'}>ထပ်ကြည့်မယ်</Link>
      </div>
      <WindowedChunk className="home-products__window" spacerClassName="home-products__spacer" spacerStyle={{}}
        browseLabel={title + ' ပစ္စည်းများ ကြည့်မယ်'}>
        <ul className="home-products__rail" data-product-rail>
          {products.slice(0, productPreviewCount).map((product) => (
            <li key={product.id}><BrowseProductCard product={product} heading="h3" sizes="224px" /></li>
          ))}
        </ul>
      </WindowedChunk>
    </section>
  )
}

export default function HomePage() {
  const { banners, categories, products, tags } = useOutletContext<Catalog>()
  const sections = ['discount', ...tags.filter((tag) => tag.trim().toLowerCase() !== 'discount')]

  return (
    <div className="home-page">
      <PageHeading title="ကိုမင်း D.I.Y ပစ္စည်းများ" documentTitle={storeName} className="home-page__title" />
      <div className="home-search">
        <Link className="home-search__link" to="/search">
          <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <circle cx="10.5" cy="10.5" r="6" /><path d="m15 15 4.5 4.5" />
          </svg>
          အမျိုးအစားတွေ ရှာမယ်
        </Link>
        <p>ပစ္စည်းအမျိုးအစား နာမည် သို့မဟုတ် စကားလုံးအချို့ ရိုက်ပြီး ရှာနိုင်ပါတယ်</p>
      </div>

      <HomeBanner banners={banners} />

      {categories.length > 0 && (
        <section className="home-categories" aria-labelledby="home-categories-title">
          <div className="home-section__header">
            <h2 id="home-categories-title">ပစ္စည်း အမျိုးအစားများ</h2>
            <Link className="home-section__more" to="/collection">အားလုံးကြည့်မယ်</Link>
          </div>
          <ul className="home-categories__rail">
            {categories.slice(0, categoryPreviewCount).map(({ slug, name }) => (
              <li key={slug}><Link to={'/collection/' + encodeURIComponent(slug)}>{name} များ</Link></li>
            ))}
          </ul>
        </section>
      )}

      {sections.map((tag) => <HomeProductRow key={tag} tag={tag} products={getSectionProducts(products, tag)} />)}
    </div>
  )
}

import { Link, useOutletContext } from 'react-router'
import CatalogImage from '../components/CatalogImage'
import CategoryGrid from '../components/CategoryGrid'
import PageHeading, { storeName } from '../components/PageHeading'
import ProductGrid from '../components/ProductGrid'
import WindowedProductGrid from '../components/WindowedProductGrid'
import type { Catalog } from '../data/products'

const heroImage = 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=800&q=80'
const categoryPreviewCount = 3

export default function HomePage() {
  const { banner, categories, featuredProducts } = useOutletContext<Catalog>()

  return (
    <>
      <section
        className={banner?.image ? 'catalog-hero catalog-hero--api' : 'catalog-hero'}
        aria-labelledby="catalog-hero-content"
      >
        <CatalogImage
          src={banner?.image ?? heroImage}
          sizes="(min-width: 73rem) 68rem, 94vw"
          priority
        />
        <div className="catalog-hero__content" id="catalog-hero-content">
          <PageHeading title={banner?.title || storeName} documentTitle={storeName} />
          {banner?.description && <p>{banner.description}</p>}
        </div>
      </section>

      <section className="catalog-section" aria-labelledby="collections-title">
        <h2 id="collections-title">Collections</h2>
        <CategoryGrid categories={categories.slice(0, categoryPreviewCount)} />
        {categories.length > categoryPreviewCount && (
          <Link className="store-button" to="/collection">View all collections</Link>
        )}
      </section>

      <section className="catalog-section" aria-labelledby="featured-title">
        <h2 id="featured-title">Featured Products</h2>
        {featuredProducts.length ? (
          <ProductGrid products={featuredProducts} featured />
        ) : (
          <p className="catalog-section__empty">No products available</p>
        )}
      </section>

      {categories.map(({ slug, name, products }) => {
        const headingId = 'catalog-category-' + encodeURIComponent(slug)
        return (
          <section key={slug} className="catalog-section" aria-labelledby={headingId}>
            <div className="catalog-section__header">
              <h2 id={headingId}>{name}</h2>
              <Link to={'/collection/' + encodeURIComponent(slug)} aria-label={'View all ' + name + ' products'}>
                View all
              </Link>
            </div>
            <WindowedProductGrid products={products} />
          </section>
        )
      })}
    </>
  )
}

import { Link, useOutletContext, useParams } from 'react-router'
import PageHeading from '../components/PageHeading'
import ProductGrid from '../components/ProductGrid'
import type { Catalog } from '../data/products'

export default function CollectionPage() {
  const { category } = useParams()
  const catalog = useOutletContext<Catalog>()
  const collection = catalog.categories.find(({ slug }) => slug === category)

  return (
    <section className="collection-page">
      <header className="collection-page__header">
        <Link className="collection-page__back" to="/" aria-label="Back to Home">
          <svg
            aria-hidden="true"
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M19 12H5m7 7-7-7 7-7" />
          </svg>
        </Link>
        <PageHeading title={collection?.name ?? 'Collection'} />
      </header>
      {collection ? (
        <ProductGrid products={collection.products} openCartOnAdd />
      ) : (
        <div className="collection-page__empty">
          <p>No products found</p>
          <Link className="store-button" to="/collection">Browse Collections</Link>
        </div>
      )}
    </section>
  )
}

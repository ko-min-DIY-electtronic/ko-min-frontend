import { useLocation, useNavigate, useOutletContext, useParams } from 'react-router'
import Link from '../components/StoreLink'
import CategorySearchField from '../components/CategorySearchField'
import PageHeading from '../components/PageHeading'
import WindowedProductGrid from '../components/WindowedProductGrid'
import type { Catalog } from '../data/products'
import { useDebouncedQueryParam } from '../utils/useDebouncedQueryParam'
import './CategoriesPage.css'

export default function CollectionPage() {
  const { category } = useParams()
  const { categories } = useOutletContext<Catalog>()
  const collection = categories.find(({ slug }) => slug === category)
  const { state } = useLocation()
  const { value, query, onChange } = useDebouncedQueryParam({ state })
  const term = query.trim().toLowerCase()
  const products = collection?.products.filter(({ name, id }) =>
    name.toLowerCase().includes(term) || id.toLowerCase().includes(term)) ?? []
  const navigate = useNavigate()

  return (
    <section className="collection-page category-page">
      <header className="collection-page__header category-page__header">
        <button className="collection-page__back" type="button" aria-label="အမျိုးအစား စာရင်းသို့ ပြန်မယ်"
          onClick={() => {
            if (state?.fromCategoryDirectory === true) void navigate(-1)
            else void navigate('/collection', { replace: true })
          }}>
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
            <path d="M19 12H5m7 7-7-7 7-7" />
          </svg>
        </button>
        <PageHeading title={collection ? collection.slug + ' များ' : 'ပစ္စည်း အမျိုးအစား'} />
      </header>
      {collection ? (
        <>
          <CategorySearchField
            value={value}
            label={collection.slug + ' တွေ ရှာမယ်'}
            hint="ပစ္စည်းနာမည် သို့မဟုတ် Product Code ရိုက်ပြီး ရှာနိုင်ပါတယ်"
            onChange={onChange}
          />
          {products.length > 0 ? <WindowedProductGrid key={JSON.stringify([collection.slug, term])} products={products} />
            : <p className="collection-page__empty" role="status">ရှာတွေ့သော ပစ္စည်း မရှိပါ</p>}
        </>
      ) : (
        <div className="collection-page__empty">
          <p role="status">ပစ္စည်း အမျိုးအစား မတွေ့ပါ</p>
          <Link className="store-button" to="/collection">အမျိုးအစားများ ကြည့်မယ်</Link>
        </div>
      )}
    </section>
  )
}

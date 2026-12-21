import { useOutletContext } from 'react-router'
import Link from '../components/StoreLink'
import CategorySearchField from '../components/CategorySearchField'
import PageHeading from '../components/PageHeading'
import type { Catalog } from '../data/products'
import { useDebouncedQueryParam } from '../utils/useDebouncedQueryParam'
import './CategoriesPage.css'

function normalizeCategory(value: string) {
  return value.trim().toLowerCase().replace(/[\s-]+/g, ' ')
}

export default function CategoriesPage() {
  const { categories } = useOutletContext<Catalog>()
  const { value, query, onChange } = useDebouncedQueryParam()
  const term = normalizeCategory(query)
  const matches = categories.filter(({ slug, name }) => normalizeCategory(slug).includes(term)
    || normalizeCategory(name).includes(term)).sort((left, right) => left.slug.localeCompare(right.slug))

  return (
    <section className="category-page">
      <header className="store-tab-header category-page__header">
        <PageHeading title="ပစ္စည်း အမျိုးအစားများ" />
      </header>
      <CategorySearchField
        value={value}
        label="အမျိုးအစားတွေ ရှာမယ်"
        hint="မိမိရှာလိုတဲ့ ပစ္စည်း အမျိုးအစားရဲ့ နာမည် (သို့) စကားလုံး အချို့ကို ရိုက်ပြီးရှာနိုင်ပါတယ်"
        onChange={onChange}
      />
      {matches.length > 0 ? (
        <ul className="category-directory">
          {matches.map(({ slug, itemCount }) => (
            <li key={slug}>
              <Link className="category-directory__row" to={'/collection/' + encodeURIComponent(slug)}
                state={{ fromCategoryDirectory: true }}>
                <span className="category-directory__info">
                  <strong>{slug}</strong>
                  <span>ပစ္စည်း စုစုပေါင်း - {itemCount} ခု</span>
                </span>
                <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m9 5 7 7-7 7" />
                </svg>
              </Link>
            </li>
          ))}
        </ul>
      ) : <p className="collection-page__empty" role="status">ရှာတွေ့သော အမျိုးအစား မရှိပါ</p>}
    </section>
  )
}

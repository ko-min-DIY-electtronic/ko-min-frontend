import { useOutletContext } from 'react-router'
import CategoryGrid from '../components/CategoryGrid'
import PageHeading from '../components/PageHeading'
import type { Catalog } from '../data/products'

export default function CategoriesPage() {
  const { categories } = useOutletContext<Catalog>()

  return (
    <section className="collection-page">
      <header className="collection-page__header">
        <PageHeading title="Categories" />
      </header>
      <CategoryGrid categories={categories} />
    </section>
  )
}

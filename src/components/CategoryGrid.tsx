import { Link } from 'react-router'
import type { Category } from '../data/products'
import CatalogImage from './CatalogImage'

export default function CategoryGrid({ categories }: { categories: Category[] }) {
  if (!categories.length) return <p className="catalog-section__empty">No collections available</p>

  return (
    <div className="category-grid">
      {categories.map(({ slug, name, image }, index) => (
        <Link
          key={slug}
          to={'/collection/' + encodeURIComponent(slug)}
          className={index === 0 ? 'category-card category-card--wide' : 'category-card'}
          aria-label={'Shop ' + name + ' collection'}
        >
          <CatalogImage
            src={image}
            sizes={index === 0 ? '(min-width: 54rem) 48vw, 94vw' : '(min-width: 54rem) 24vw, 46vw'}
          />
          <div className="category-card__content">
            <span className="category-card__name">{name}</span>
            <span className="category-card__cta">Shop Now</span>
          </div>
        </Link>
      ))}
    </div>
  )
}

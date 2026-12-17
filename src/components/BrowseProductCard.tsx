import { type Product, getProductRetailPrice } from '../data/products'
import { formatCatalogCurrency } from '../utils/currency'
import CatalogImage from './CatalogImage'
import ProductLink from './ProductLink'
import './BrowseProductCard.css'

export default function BrowseProductCard({ product, heading: Heading = 'h2', sizes }: {
  product: Product
  heading?: 'h2' | 'h3'
  sizes: string
}) {
  const price = getProductRetailPrice(product)

  return (
    <article className="browse-product">
      <ProductLink className="browse-product__link" productCode={product.id}>
        <div className="browse-product__image"><CatalogImage src={product.image} sizes={sizes} /></div>
        <div className="browse-product__body">
          <Heading>{product.name}</Heading>
          <p>
            <strong>{formatCatalogCurrency(price)}</strong>
            {price < product.price && <del>{formatCatalogCurrency(product.price)}</del>}
          </p>
          <span className="browse-product__action">ကြည့်မယ်</span>
        </div>
      </ProductLink>
    </article>
  )
}

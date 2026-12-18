import { useNavigate } from 'react-router'
import shoppingBag from '../assets/shopping-bag.png'
import type { Product } from '../data/products'
import { useShoppingStore } from '../store/shoppingStore'
import { formatCurrency } from '../utils/currency'
import CatalogImage from './CatalogImage'
import FavoriteToggle from './FavoriteToggle'
import ProductLink from './ProductLink'

function ProductCard({
  product,
  imageSizes,
  openCartOnAdd,
  heading: Heading,
}: {
  product: Product
  imageSizes: string
  heading: 'h2' | 'h3'
  openCartOnAdd: boolean
}) {
  const navigate = useNavigate()
  const { scope, addToCart } = useShoppingStore()

  return (
    <article className="product-card">
      <ProductLink className="product-card__link" productCode={product.id}>
        <div className="product-card__photo">
          <CatalogImage src={product.image} sizes={imageSizes} />
        </div>
        <div className="product-card__content">
          <p className="product-card__brand">{product.brand || product.id}</p>
          <Heading className="product-card__name">{product.name}</Heading>
          <p className="product-card__price">{formatCurrency(product.price)}</p>
        </div>
      </ProductLink>
      <FavoriteToggle className="product-card__favorite" product={product} />
      <button
        className="product-card__add"
        type="button"
        aria-label={'Add ' + product.name + ' to Cart'}
        disabled={scope === null}
        onClick={() => {
          addToCart(product)
          if (openCartOnAdd) void navigate('/cart')
        }}
      >
        <img src={shoppingBag} alt="" width="20" height="20" />
        Add
      </button>
    </article>
  )
}

export default function ProductGrid({
  products,
  featured = false,
  openCartOnAdd = false,
  heading = featured ? 'h3' : 'h2',
}: {
  products: Product[]
  featured?: boolean
  openCartOnAdd?: boolean
  heading?: 'h2' | 'h3'
}) {
  const imageSizes = featured
    ? '(min-width: 73rem) 22rem, (min-width: 54rem) 30vw, 46vw'
    : '(min-width: 73rem) 17rem, (min-width: 54rem) 23vw, 46vw'

  return (
    <div className={featured ? 'product-grid product-grid--featured' : 'product-grid'}>
      {products.map((product) => (
        <ProductCard
          key={product.id}
          product={product}
          imageSizes={imageSizes}
          openCartOnAdd={openCartOnAdd}
          heading={heading}
        />
      ))}
    </div>
  )
}

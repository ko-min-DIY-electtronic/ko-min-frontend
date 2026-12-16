import { useEffect, useId, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import shoppingBag from '../assets/shopping-bag.png'
import FavoriteToggle from '../components/FavoriteToggle'
import ModalDialog from '../components/ModalDialog'
import { storeName } from '../components/PageHeading'
import ProductImageGallery from '../components/ProductImageGallery'
import { type ProductDetail, loadProductDetail } from '../data/products'
import { addToCart } from '../store/shoppingStore'
import { formatCurrency } from '../utils/currency'
import './ProductDetailPage.css'

type DetailState =
  | { status: 'loading' | 'error' | 'missing' }
  | { status: 'ready'; product: ProductDetail }

function CloseIcon() {
  return (
    <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  )
}

function ProductDetails({ code, overlay }: { code: string; overlay: boolean }) {
  const [state, setState] = useState<DetailState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const titleId = useId()
  const navigate = useNavigate()
  const product = state.status === 'ready' ? state.product : null
  const title = product?.name ?? 'Product Details'

  useEffect(() => {
    let active = true
    const controller = new AbortController()
    const timer = window.setTimeout(() => controller.abort(), 10000)

    loadProductDetail(code, controller.signal).then(
      (result) => {
        if (active) setState(result ? { status: 'ready', product: result } : { status: 'missing' })
      },
      () => { if (active) setState({ status: 'error' }) },
    ).finally(() => window.clearTimeout(timer))

    return () => {
      active = false
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [code, attempt])

  useEffect(() => {
    const previousTitle = document.title
    document.title = title + ' | ' + storeName
    return () => {
      if (overlay) document.title = previousTitle
    }
  }, [title, overlay])

  function close() {
    void navigate(-1)
  }

  const Heading = overlay ? 'h2' : 'h1'
  const SpecsHeading = overlay ? 'h3' : 'h2'
  const HeaderTitle = product ? 'p' : Heading
  const frame = (
    <section className="product-detail">
      <header className="product-detail__header">
        {overlay ? (
          <button className="product-detail__icon-button" type="button" aria-label="Close product details" onClick={close}>
            <CloseIcon />
          </button>
        ) : (
          <Link className="product-detail__icon-button" to="/" aria-label="Back to Home">
            <CloseIcon />
          </Link>
        )}
        <HeaderTitle id={titleId} className="product-detail__header-title">Product Details</HeaderTitle>
        {product && (
          <FavoriteToggle className="product-detail__icon-button product-detail__favorite" product={product} />
        )}
      </header>

      {product ? (
        <>
          <div className="product-detail__body">
            <ProductImageGallery images={product.images} name={product.name} />
            <div className="product-detail__info">
              <Heading className="product-detail__name">{product.name}</Heading>
              {(product.rating !== null || product.reviews !== null) && (
                <div className="product-detail__reviews">
                  {product.rating !== null && (
                    <span className="product-detail__stars" role="img" aria-label={'Rated ' + product.rating + ' out of 5'}>
                      {'★'.repeat(Math.floor(product.rating)) + '☆'.repeat(5 - Math.floor(product.rating))}
                    </span>
                  )}
                  {product.reviews !== null && <span>({product.reviews} reviews)</span>}
                </div>
              )}
              <p className="product-detail__price">{formatCurrency(product.price)}</p>
              {product.description && <p className="product-detail__description">{product.description}</p>}
              {product.specs.length > 0 && (
                <>
                  <SpecsHeading className="product-detail__specs-title">Specifications</SpecsHeading>
                  <ul className="product-detail__specs">
                    {product.specs.map((spec, index) => (
                      <li key={spec + index}><span aria-hidden="true">✓</span>{spec}</li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          </div>
          <footer className="product-detail__footer">
            <button
              className="product-detail__add"
              type="button"
              onClick={() => {
                addToCart(product)
                void navigate('/cart', { replace: overlay })
              }}
            >
              <img src={shoppingBag} alt="" width="22" height="22" />
              Add to Cart
            </button>
          </footer>
        </>
      ) : (
        <div className="product-detail__message">
          {state.status === 'loading' && <p role="status">Loading product…</p>}
          {state.status === 'missing' && <p role="status">Product not found</p>}
          {state.status === 'error' && (
            <>
              <p role="alert">The product could not be loaded.</p>
              <button
                className="store-button"
                type="button"
                onClick={() => {
                  setState({ status: 'loading' })
                  setAttempt((previous) => previous + 1)
                }}
              >
                Try again
              </button>
            </>
          )}
        </div>
      )}
    </section>
  )

  return overlay ? <ModalDialog className="product-dialog" titleId={titleId} onClose={close}>{frame}</ModalDialog> : frame
}

export default function ProductDetailPage({ overlay = false }: { overlay?: boolean }) {
  const { productCode } = useParams<'productCode'>()
  return <ProductDetails key={productCode} code={productCode ?? ''} overlay={overlay} />
}

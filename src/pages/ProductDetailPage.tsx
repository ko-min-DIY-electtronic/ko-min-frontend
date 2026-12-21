import { useEffect, useId, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import LoadingSpinner from '../components/LoadingSpinner'
import FavoriteToggle from '../components/FavoriteToggle'
import ModalDialog from '../components/ModalDialog'
import { storeName } from '../components/PageHeading'
import ProductImageGallery from '../components/ProductImageGallery'
import { type ProductDetail, getProductRetailPrice, loadProductDetail } from '../data/products'
import { shoppingItem } from '../store/shoppingItems'
import { useShopping } from '../store/shoppingStore'
import { formatCatalogCurrency as money } from '../utils/currency'
import './ProductDetailPage.css'

type DetailState =
  | { status: 'loading' | 'error' | 'missing' }
  | { status: 'ready'; product: ProductDetail }

const detailTitle = 'ပစ္စည်း အသေးစိတ်'

function Purchase({ product, onContinue }: { product: ProductDetail; onContinue: () => void }) {
  const { cart, actions: { dispatchShopping }, ready } = useShopping()
  const [selected, setSelected] = useState<number>()
  const [confirmed, setConfirmed] = useState(false)
  const navigate = useNavigate()
  const titleId = useId()
  const stored = cart.find(({ id }) => id === product.id)?.quantity ?? 1
  const limit = product.stockQuantity ?? 0
  const quantity = Math.min(selected ?? stored, limit)
  const retail = getProductRetailPrice(product)

  return (
    <>
      <div className="product-detail__body">
        <div className="product-detail__media">
          <ProductImageGallery images={product.images} name={product.name} tags={product.tags} />
          <FavoriteToggle className="product-detail__icon-button product-detail__favorite" product={product} />
        </div>
        <div className="product-detail__info">
          <h1 className="product-detail__name">{product.name}</h1>
          {product.description && <p className="product-detail__description">{product.description}</p>}
          <dl className="product-detail__facts">
            <div><dt>အမျိုးအစား</dt><dd>{product.category}</dd></div>
            <div>
              <dt>သိုလှောင်မှု</dt>
              <dd>{product.stockQuantity === null ? 'လက်ကျန် မသိရသေးပါ' : limit > 0 ? 'ပစ္စည်းရှိ' : 'ပစ္စည်းကုန်နေသည်'}</dd>
            </div>
            {product.unitWeight !== null && (
              <div><dt>အလေးချိန်</dt><dd>{[product.weightUnit, product.unitWeight].filter((value) => value !== '').join(' ')}</dd></div>
            )}
            <div>
              <dt>ဈေးနှုန်း</dt>
              <dd>{retail < product.price && <del>{money(product.price)}</del>} {money(retail)}</dd>
            </div>
          </dl>
          {product.wholesaleTiers.length > 0 && (
            <>
              <h2 className="product-detail__specs-title">လက်ကားဈေးနှုန်းများ</h2>
              <dl className="product-detail__facts">
                {product.wholesaleTiers.map(({ quantity, price }, index) => (
                  <div key={index}><dt>{quantity} ခု အထက်ဈေး</dt><dd>{money(price)}</dd></div>
                ))}
              </dl>
            </>
          )}
          {product.specs.length > 0 && (
            <>
              <h2 className="product-detail__specs-title">ပစ္စည်း အချက်အလက်များ</h2>
              <ul className="product-detail__specs">
                {product.specs.map((spec, index) => <li key={spec + index}>{spec}</li>)}
              </ul>
            </>
          )}
          {(product.rating !== null || product.reviews !== null) && (
            <p className="product-detail__reviews">
              {product.rating !== null && <span>★ {product.rating} / 5</span>}
              {product.reviews !== null && <span>မှတ်ချက် {product.reviews} ခု</span>}
            </p>
          )}
        </div>
      </div>
      <footer className="product-detail__footer">
        <div className="product-detail__quantity" role="group" aria-label="ပစ္စည်း အရေအတွက်">
          <button type="button" aria-label="အရေအတွက် လျှော့မယ်" disabled={quantity === 0}
            onClick={() => setSelected(quantity - 1)}>−</button>
          <output aria-live="polite">{quantity} ခု</output>
          <button type="button" aria-label="အရေအတွက် တိုးမယ်" disabled={quantity >= limit}
            onClick={() => setSelected(quantity + 1)}>+</button>
        </div>
        <button className="product-detail__add" type="button" disabled={!ready || quantity === 0}
          onClick={() => {
            dispatchShopping({ type: 'set-cart-item', item: {
              ...shoppingItem(product), price: retail, quantity, stockLimit: limit, wholesaleTiers: product.wholesaleTiers,
              unitWeight: product.unitWeight ?? undefined, weightUnit: product.weightUnit,
            } })
            setConfirmed(true)
          }}>ပစ္စည်း ဝယ်မယ်</button>
      </footer>
      {confirmed && (
        <ModalDialog className="product-detail__confirmation" titleId={titleId} onClose={() => setConfirmed(false)}>
          <span className="product-detail__confirmation-icon">
            <svg aria-hidden="true" width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M2 3h3l3 13h12M6 5h15l-2 8H7.3" />
              <circle cx="9" cy="20" r="1" />
              <circle cx="19" cy="20" r="1" />
            </svg>
          </span>
          <h2 id={titleId}><span aria-hidden="true">🛒 </span>ပစ္စည်းကို Cart ထဲသို့ ထည့်ပြီးပါပြီ</h2>
          <p>သင် နောက်ထပ် ဘာလုပ်ချင်ပါသလဲ?</p>
          <div className="product-detail__confirmation-actions">
            <button className="store-button product-detail__continue" type="button" onClick={onContinue}>ပစ္စည်း ဆက်ဝယ်မယ်</button>
            <button className="store-button" type="button" onClick={() => { void navigate('/cart') }}>Cart ထဲ သွားမယ်</button>
          </div>
        </ModalDialog>
      )}
    </>
  )
}

function ProductDetails({ code }: { code: string }) {
  const [state, setState] = useState<DetailState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const navigate = useNavigate()
  const { state: navigationState } = useLocation()
  const product = state.status === 'ready' ? state.product : null
  const title = product?.name ?? detailTitle

  useEffect(() => {
    let active = true
    const controller = new AbortController()
    const timer = window.setTimeout(() => controller.abort(), 10000)
    loadProductDetail(code, controller.signal).then(
      (result) => { if (active) setState(result ? { status: 'ready', product: result } : { status: 'missing' }) },
      () => { if (active) setState({ status: 'error' }) },
    ).finally(() => window.clearTimeout(timer))
    return () => {
      active = false
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [code, attempt])

  useEffect(() => { document.title = title + ' | ' + storeName }, [title])

  function back() {
    if (navigationState?.fromProductList === true) void navigate(-1)
    else void navigate('/', { replace: true })
  }

  return (
    <section className="product-detail">
      <header className="product-detail__header">
        <button className="product-detail__icon-button" type="button" aria-label="နောက်သို့ ပြန်မယ်" onClick={back}>
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
            <path d="M20 12H4m7-7-7 7 7 7" />
          </svg>
        </button>
        <p className="product-detail__header-title">{detailTitle}</p>
      </header>
      {product ? <Purchase product={product} onContinue={back} /> : (
        <div className="product-detail__message">
          {state.status === 'loading' && <LoadingSpinner label="ပစ္စည်း အချက်အလက် ရယူနေပါတယ်…" />}
          {state.status === 'missing' && <p>ပစ္စည်း မတွေ့ပါ</p>}
          {state.status === 'error' && (
            <>
              <p role="alert">ပစ္စည်း အချက်အလက် ရယူလို့ မရသေးပါ</p>
              <button className="store-button" type="button" onClick={() => {
                setState({ status: 'loading' })
                setAttempt((previous) => previous + 1)
              }}>ပြန်စမ်းမယ်</button>
            </>
          )}
        </div>
      )}
    </section>
  )
}

export default function ProductDetailPage() {
  const { productCode = '' } = useParams<'productCode'>()
  return <ProductDetails key={productCode} code={productCode} />
}

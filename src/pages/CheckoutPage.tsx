import { type FormEvent, type ReactNode, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { formatShippingAddress, isValidPhone } from '../auth/customerApi'
import { useCustomerSession } from '../auth/session'
import CatalogImage from '../components/CatalogImage'
import PageHeading from '../components/PageHeading'
import { type CartItem, cartAmount } from '../store/shoppingItems'
import { takeCartForDemoCheckout, useShopping } from '../store/shoppingStore'
import { formatCurrency } from '../utils/currency'
import './CheckoutPage.css'

interface DeliveryDetails {
  name: string
  phone: string
  address: string
}

interface DemoOrder {
  reference: string
  delivery: DeliveryDetails
  items: CartItem[]
  total: number
}

type DeliveryErrors = Partial<Record<keyof DeliveryDetails, string>>

function CheckoutSummary({ items, total, children }: { items: CartItem[]; total: number; children: ReactNode }) {
  return (
    <section className="checkout-panel checkout-summary" aria-labelledby="checkout-summary-title">
      <h2 id="checkout-summary-title">Order summary</h2>
      <ul className="checkout-summary__items">
        {items.map(({ id, image, name, price, quantity }) => (
          <li key={id}>
            <div className="checkout-summary__photo">
              <CatalogImage src={image} sizes="56px" />
            </div>
            <div className="checkout-summary__item">
              <h3>{name}</h3>
              <p>{quantity} × {formatCurrency(price)}</p>
            </div>
            <strong>{formatCurrency(price * quantity)}</strong>
          </li>
        ))}
      </ul>
      <p className="checkout-summary__total"><span>Total</span><strong>{formatCurrency(total)}</strong></p>
      {children}
    </section>
  )
}

export default function CheckoutPage() {
  const { cart } = useShopping()
  const { session, demoProfile } = useCustomerSession()
  const [draft, setDraft] = useState<Partial<DeliveryDetails>>({})
  const [errors, setErrors] = useState<DeliveryErrors>({})
  const [submissionError, setSubmissionError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [order, setOrder] = useState<DemoOrder | null>(null)
  const attempt = useRef<AbortController | null>(null)
  const confirmation = useRef<HTMLDivElement>(null)
  const shippingAddress = session?.addresses?.[0]
  const values = {
    name: draft.name ?? session?.user.name ?? demoProfile?.name ?? '',
    phone: draft.phone ?? session?.user.phoneNumber ?? demoProfile?.phone ?? '',
    address: draft.address ?? (shippingAddress ? formatShippingAddress(shippingAddress) : demoProfile?.address) ?? '',
  }

  useEffect(() => () => attempt.current?.abort(), [])

  useEffect(() => {
    if (order) confirmation.current?.focus()
  }, [order])

  function edit(field: keyof DeliveryDetails, value: string) {
    setDraft((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
    setSubmissionError('')
  }

  async function placeOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (attempt.current) return

    const form = event.currentTarget
    const delivery = { name: values.name.trim(), phone: values.phone.trim(), address: values.address.trim() }
    const invalid: DeliveryErrors = {}
    if (!delivery.name) invalid.name = 'Enter your full name.'
    if (!isValidPhone(delivery.phone)) {
      invalid.phone = 'Enter a valid phone number with 7–15 digits.'
    }
    if (!delivery.address) invalid.address = 'Enter a delivery address.'
    setErrors(invalid)

    const firstError = Object.keys(invalid)[0]
    if (firstError) {
      const field = form.elements.namedItem(firstError)
      if (field instanceof HTMLElement) field.focus()
      return
    }

    const controller = new AbortController()
    attempt.current = controller
    setSubmitting(true)
    setSubmissionError('')

    try {
      const random = crypto.getRandomValues(new Uint32Array(1))[0].toString(36).toUpperCase()
      const reference = 'DEMO-' + Date.now() + '-' + random
      const items = await takeCartForDemoCheckout(controller.signal)
      if (controller.signal.aborted) return
      if (!items.length) {
        attempt.current = null
        return
      }

      setOrder({ reference, delivery, items, total: cartAmount(items) })
    } catch {
      attempt.current = null
      if (!controller.signal.aborted) setSubmissionError('The demo order could not be created. Try again.')
    } finally {
      if (!controller.signal.aborted) setSubmitting(false)
    }
  }

  const title = order ? 'Demo order confirmed' : 'Checkout'

  return (
    <section className="checkout-page">
      <header className="checkout-page__header">
        <Link className="collection-page__back" to={order ? '/' : '/cart'} replace={Boolean(order)} aria-label={order ? 'Back to Home' : 'Back to Cart'}>
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
            <path d="M19 12H5m7 7-7-7 7-7" />
          </svg>
        </Link>
        <PageHeading title={title} />
      </header>

      {order ? (
        <div className="checkout-grid" ref={confirmation} tabIndex={-1} aria-label="Demo order confirmation">
          <section className="checkout-panel checkout-confirmation">
            <p className="checkout-notice" role="status">This receipt is for testing the checkout flow.</p>
            <p className="checkout-confirmation__reference">
              <span>Demo reference</span>
              <strong>{order.reference}</strong>
            </p>
            <h2>Delivery details</h2>
            <dl className="checkout-confirmation__details">
              <div><dt>Full name</dt><dd>{order.delivery.name}</dd></div>
              <div><dt>Phone number</dt><dd>{order.delivery.phone}</dd></div>
              <div><dt>Delivery address</dt><dd>{order.delivery.address}</dd></div>
            </dl>
          </section>
          <CheckoutSummary items={order.items} total={order.total}>
            <Link className="store-button checkout-action" to="/" replace>Continue shopping</Link>
          </CheckoutSummary>
        </div>
      ) : !cart.length && !submitting ? (
        <div className="shopping-empty">
          <p>Your cart is empty</p>
          <Link className="store-button" to="/">Continue shopping</Link>
        </div>
      ) : (
        <>
          <p className="checkout-notice">Demo checkout. Use test delivery details to try the order flow.</p>
          <form className="checkout-grid" noValidate onSubmit={placeOrder} aria-busy={submitting}>
            <section className="checkout-panel checkout-form" aria-labelledby="checkout-delivery-title">
              <h2 id="checkout-delivery-title">Delivery details</h2>
              <fieldset disabled={submitting}>
                <div className="checkout-field">
                  <label htmlFor="checkout-name">Full name</label>
                  <input id="checkout-name" name="name" value={values.name} onChange={(event) => edit('name', event.target.value)}
                    autoComplete="name" required aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'checkout-name-error' : undefined} />
                  {errors.name && <p id="checkout-name-error" role="alert">{errors.name}</p>}
                </div>
                <div className="checkout-field">
                  <label htmlFor="checkout-phone">Phone number</label>
                  <input id="checkout-phone" name="phone" type="tel" value={values.phone} onChange={(event) => edit('phone', event.target.value)}
                    autoComplete="tel" required aria-invalid={Boolean(errors.phone)} aria-describedby={errors.phone ? 'checkout-phone-error' : undefined} />
                  {errors.phone && <p id="checkout-phone-error" role="alert">{errors.phone}</p>}
                </div>
                <div className="checkout-field">
                  <label htmlFor="checkout-address">Delivery address</label>
                  <textarea id="checkout-address" name="address" rows={3} value={values.address} onChange={(event) => edit('address', event.target.value)}
                    autoComplete="street-address" required aria-invalid={Boolean(errors.address)} aria-describedby={errors.address ? 'checkout-address-error' : undefined} />
                  {errors.address && <p id="checkout-address-error" role="alert">{errors.address}</p>}
                </div>
              </fieldset>
            </section>
            <CheckoutSummary items={cart} total={cartAmount(cart)}>
              {submissionError && <p className="checkout-submit-error" role="alert">{submissionError}</p>}
              <button className="store-button checkout-action" type="submit" disabled={submitting}>
                {submitting ? 'Placing demo order…' : 'Place demo order'}
              </button>
            </CheckoutSummary>
          </form>
        </>
      )}
    </section>
  )
}

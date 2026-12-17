import { type FormEvent, type ReactNode, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { formatShippingAddress, isValidPhone } from '../auth/customerApi'
import { useCustomerSession } from '../auth/session'
import CatalogImage from '../components/CatalogImage'
import PageHeading from '../components/PageHeading'
import { type CartItem, cartAmount, cartUnitPrice } from '../store/shoppingItems'
import { takeCartForDemoCheckout, useShopping } from '../store/shoppingStore'
import { formatCatalogCurrency } from '../utils/currency'
import './CheckoutPage.css'

interface DeliveryDetails {
  name: string
  phone: string
  address: string
}

const paymentOptions = {
  cod: 'ပစ္စည်းရောက်မှ ပေးချေမယ် (စမ်းသပ်)',
  kbz: 'KBZPay (စမ်းသပ်)',
} as const

type DemoPayment = keyof typeof paymentOptions
type CheckoutStep = 1 | 2 | 3 | 4

interface DemoOrder {
  reference: string
  payment: DemoPayment
  delivery: DeliveryDetails
  items: CartItem[]
  total: number
}

type DeliveryErrors = Partial<Record<keyof DeliveryDetails, string>>

function CheckoutSummary({ items, total, children }: { items: CartItem[]; total: number; children: ReactNode }) {
  return (
    <section className="checkout-panel checkout-summary" aria-labelledby="checkout-summary-title">
      <h2 id="checkout-summary-title">အော်ဒါ အကျဉ်းချုပ်</h2>
      <ul className="checkout-summary__items">
        {items.map((item) => {
          const { id, image, name, quantity } = item
          const price = cartUnitPrice(item)
          return (
            <li key={id}>
              <div className="checkout-summary__photo">
                <CatalogImage src={image} sizes="56px" />
              </div>
              <div className="checkout-summary__item">
                <h3>{name}</h3>
                <p>{quantity} × {formatCatalogCurrency(price)}</p>
              </div>
              <strong>{formatCatalogCurrency(price * quantity)}</strong>
            </li>
          )
        })}
      </ul>
      <p className="checkout-summary__total"><span>စုစုပေါင်း</span><strong>{formatCatalogCurrency(total)}</strong></p>
      {children}
    </section>
  )
}

export function TermsPage() {
  return (
    <section className="checkout-page">
      <header className="checkout-page__header">
        <Link className="collection-page__back" to="/cart" aria-label="စျေးခြင်းသို့ ပြန်မယ်">
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
            <path d="M19 12H5m7 7-7-7 7-7" />
          </svg>
        </Link>
        <PageHeading title="သဘောတူညီချက်များ" />
      </header>
      <div className="checkout-grid">
        <section className="checkout-panel">
          <h2>၁။ ပါဆယ်ထုတ်နဲ့ပက်သက်၍ သတိပြုရန်</h2>
          <ul>
            <li>လာပို့သူ Deli ရှေ့တွင် ဖြစ်စေ ရုံးတွင် ဖြစ်စေ ပစ္စည်းအနာအဆာ အရေအတွက် တစ်ခါတည်း စစ်ဆေးပေးပါရန်။</li>
            <li>Error တစ်စုံတစ်ရာ ရှိပါက လာပို့သူ (သို့မဟုတ်) ရုံးတွင် ပစ္စည်းရွေးယူစရာ မလိုဘဲ Return ပြန်ပေးပါရန်။ ရွေးယူပြီးမှ ဖြစ်ပေါ်လာသော ကျိုးပဲ့ခြင်း ပစ္စည်းလျော့ခြင်း ဖြစ်ပေါ်လာပါက ဆိုင်ဖက်မှ တာဝန်ယူမည် မဟုတ်ပါ။</li>
          </ul>
          <p>ဝယ်ယူအားပေးမှုကို ကျေးဇူးတင်ပါသည်။</p>
        </section>
        <section className="checkout-panel">
          <h2>၂။ D.I.Y ပစ္စည်းများ တွင် အာမခံမပါဝင်ပါ။</h2>
          <p>* ပစ္စည်းများ ဝယ်ယူရာတွင် အထက်ဖော်ပြပါအချက်လက်များကို သဘောတူရန် လိုအပ်ပါတယ်။</p>
          <div className="terms-actions">
            <Link className="account-secondary terms-actions__button" to="/cart">သဘောမတူပါ</Link>
            <Link className="account-primary terms-actions__button" to="/checkout">သဘောတူပါတယ်</Link>
          </div>
        </section>
      </div>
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
  const [step, setStep] = useState<CheckoutStep>(1)
  const [payment, setPayment] = useState<DemoPayment>()
  const [addressId, setAddressId] = useState('')
  const [review, setReview] = useState<DeliveryDetails | null>(null)
  const [order, setOrder] = useState<DemoOrder | null>(null)
  const attempt = useRef<AbortController | null>(null)
  const confirmation = useRef<HTMLDivElement>(null)
  const reviewPanel = useRef<HTMLDivElement>(null)
  const shippingAddress = session?.addresses?.[0]
  const values = {
    name: draft.name ?? session?.user.name ?? demoProfile?.name ?? '',
    phone: draft.phone ?? session?.user.phoneNumber ?? demoProfile?.phone ?? '',
    address: draft.address ?? (shippingAddress ? formatShippingAddress(shippingAddress) : demoProfile?.address) ?? '',
  }

  useEffect(() => () => attempt.current?.abort(), [])

  useEffect(() => {
    if (order) confirmation.current?.focus()
    else if (step > 1) {
      reviewPanel.current?.focus()
      window.scrollTo(0, 0)
    }
  }, [order, step])

  function edit(field: keyof DeliveryDetails, value: string) {
    setDraft((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
    setSubmissionError('')
  }

  function reviewDelivery(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const form = event.currentTarget
    const delivery = { name: values.name.trim(), phone: values.phone.trim(), address: values.address.trim() }
    const invalid: DeliveryErrors = {}
    if (!delivery.name) invalid.name = 'နာမည် ထည့်ပါ'
    if (!isValidPhone(delivery.phone)) {
      invalid.phone = 'ဂဏန်း ၇ လုံးမှ ၁၅ လုံးအတွင်း ဖုန်းနံပါတ် ထည့်ပါ'
    }
    if (!delivery.address) invalid.address = 'ပို့ဆောင်ရမည့် လိပ်စာ ထည့်ပါ'
    setErrors(invalid)

    const firstError = Object.keys(invalid)[0]
    if (firstError) {
      const field = form.elements.namedItem(firstError)
      if (field instanceof HTMLElement) field.focus()
      return
    }

    setDraft(delivery)
    setReview(delivery)
    setStep(2)
  }

  async function placeOrder() {
    if (attempt.current || !review || !payment || step !== 4) return
    const delivery = review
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

      setOrder({ reference, delivery, payment, items, total: cartAmount(items) })
    } catch {
      attempt.current = null
      if (!controller.signal.aborted) setSubmissionError('စမ်းသပ်အော်ဒါ မဖန်တီးနိုင်ပါ။ ပြန်စမ်းပါ။')
    } finally {
      if (!controller.signal.aborted) setSubmitting(false)
    }
  }

  const title = order ? 'စမ်းသပ်အော်ဒါ အတည်ပြုပြီးပါပြီ' : 'စစ်ဆေးပါ'
  const backIcon = (
    <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 12H5m7 7-7-7 7-7" />
    </svg>
  )

  return (
    <section className="checkout-page">
      <header className="checkout-page__header">
        {step > 1 && !order ? (
          <button className="collection-page__back checkout-page__back" type="button" disabled={submitting}
            aria-label="ယခင်အဆင့်သို့ ပြန်မယ်" onClick={() => {
              setStep(step === 4 ? 3 : step === 3 ? 2 : 1)
              setSubmissionError('')
            }}>{backIcon}</button>
        ) : (
          <Link className="collection-page__back" to={order ? '/' : '/cart'} replace={Boolean(order)}
            aria-label={order ? 'ပင်မသို့ ပြန်မယ်' : 'စျေးခြင်းသို့ ပြန်မယ်'}>{backIcon}</Link>
        )}
        <PageHeading title={title} />
      </header>

      {order ? (
        <div className="checkout-grid" ref={confirmation} tabIndex={-1} aria-label="စမ်းသပ်အော်ဒါပြေစာ">
          <section className="checkout-panel checkout-confirmation">
            <p className="checkout-notice" role="status">စမ်းသပ်အော်ဒါ ပြေစာ</p>
            <p className="checkout-confirmation__reference">
              <span>စမ်းသပ်အော်ဒါ အမှတ်</span>
              <strong>{order.reference}</strong>
            </p>
            <h2>ပို့ဆောင်ရန် အချက်အလက်</h2>
            <dl className="checkout-confirmation__details">
              <div><dt>နာမည်</dt><dd>{order.delivery.name}</dd></div>
              <div><dt>ဖုန်းနံပါတ်</dt><dd>{order.delivery.phone}</dd></div>
              <div><dt>ပို့ဆောင်ရမည့် လိပ်စာ</dt><dd>{order.delivery.address}</dd></div>
              <div><dt>ငွေပေးချေမှု</dt><dd>{paymentOptions[order.payment]}</dd></div>
            </dl>
          </section>
          <CheckoutSummary items={order.items} total={order.total}>
            <Link className="store-button checkout-action" to="/" replace>ပစ္စည်း ဆက်ကြည့်မယ်</Link>
          </CheckoutSummary>
        </div>
      ) : !cart.length && !submitting ? (
        <div className="shopping-empty">
          <p>စျေးခြင်းထဲ ပစ္စည်း မရှိသေးပါ</p>
          <Link className="store-button" to="/">ပစ္စည်း ဆက်ကြည့်မယ်</Link>
        </div>
      ) : review && step > 1 ? (
        <>
          <p className="checkout-notice">စမ်းသပ် Checkout · အဆင့် နံပါတ် {step}</p>
          <div className="checkout-grid" ref={reviewPanel} tabIndex={-1} aria-label="အော်ဒါ ပြန်စစ်မယ်" aria-busy={submitting}>
            {step === 2 ? (
              <CheckoutSummary items={cart} total={cartAmount(cart)}>
                <button className="store-button checkout-action" type="button" onClick={() => setStep(3)}>မှန်ကန်ပါတယ် · ဆက်သွားမယ်</button>
              </CheckoutSummary>
            ) : step === 3 ? (
              <form className="checkout-panel checkout-form" onSubmit={(event) => {
                event.preventDefault()
                if (payment) setStep(4)
              }}>
                <h2>ငွေပေးချေမှု နည်းလမ်း</h2>
                <fieldset className="checkout-methods">
                  <legend>စမ်းသပ် နည်းလမ်း ရွေးပါ</legend>
                  {(Object.keys(paymentOptions) as DemoPayment[]).map((method) => (
                    <label key={method}><input type="radio" name="demo-payment" checked={payment === method}
                      onChange={() => setPayment(method)} required /> {paymentOptions[method]}</label>
                  ))}
                </fieldset>
                <button className="store-button checkout-action" type="submit" disabled={!payment}>အော်ဒါ ပြန်စစ်မယ်</button>
              </form>
            ) : (
              <>
                <section className="checkout-panel">
                  <h2>ပို့ဆောင်ရန် အချက်အလက်</h2>
                  <dl className="checkout-confirmation__details">
                    <div><dt>နာမည်</dt><dd>{review.name}</dd></div>
                    <div><dt>ဖုန်းနံပါတ်</dt><dd>{review.phone}</dd></div>
                    <div><dt>ပို့ဆောင်ရမည့် လိပ်စာ</dt><dd>{review.address}</dd></div>
                    {payment && <div><dt>ငွေပေးချေမှု</dt><dd>{paymentOptions[payment]}</dd></div>}
                  </dl>
                </section>
                <CheckoutSummary items={cart} total={cartAmount(cart)}>
                  {submissionError && <p className="checkout-submit-error" role="alert">{submissionError}</p>}
                  <button className="store-button checkout-action" type="button" disabled={submitting || !payment} onClick={() => { void placeOrder() }}>
                    {submitting ? 'စမ်းသပ်အော်ဒါ တင်နေပါတယ်…' : 'စမ်းသပ်အော်ဒါ တင်မယ်'}
                  </button>
                </CheckoutSummary>
              </>
            )}
          </div>
        </>
      ) : (
        <>
          <p className="checkout-notice">စမ်းသပ် Checkout · အဆင့် နံပါတ် ၁</p>
          <form className="checkout-grid checkout-contact" noValidate onSubmit={reviewDelivery}>
            <section className="checkout-panel checkout-form" aria-labelledby="checkout-delivery-title">
              <h2 id="checkout-delivery-title">ဆက်သွယ်ရန် အချက်အလက်</h2>
              <fieldset disabled={submitting}>
                {Boolean(session?.addresses?.length) && (
                  <div className="checkout-field">
                    <label htmlFor="checkout-address-selection">သိမ်းထားတဲ့ လိပ်စာ</label>
                    <select id="checkout-address-selection" value={addressId} onChange={(event) => {
                      const id = event.target.value
                      setAddressId(id)
                      const chosen = session?.addresses?.find((entry) => entry.id === id)
                      if (chosen) edit('address', formatShippingAddress(chosen))
                    }}>
                      <option value="">ကိုယ်တိုင် ဖြည့်မယ်</option>
                      {session?.addresses?.map((entry) => <option key={entry.id} value={entry.id}>{entry.note} · {formatShippingAddress(entry)}</option>)}
                    </select>
                  </div>
                )}
                <div className="checkout-field">
                  <label htmlFor="checkout-name">နာမည်</label>
                  <input id="checkout-name" name="name" value={values.name} onChange={(event) => edit('name', event.target.value)}
                    autoComplete="name" required aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'checkout-name-error' : undefined} />
                  {errors.name && <p id="checkout-name-error" role="alert">{errors.name}</p>}
                </div>
                <div className="checkout-field">
                  <label htmlFor="checkout-phone">ဖုန်းနံပါတ်</label>
                  <input id="checkout-phone" name="phone" type="tel" value={values.phone} onChange={(event) => edit('phone', event.target.value)}
                    autoComplete="tel" required aria-invalid={Boolean(errors.phone)} aria-describedby={errors.phone ? 'checkout-phone-error' : undefined} />
                  {errors.phone && <p id="checkout-phone-error" role="alert">{errors.phone}</p>}
                </div>
                <div className="checkout-field">
                  <label htmlFor="checkout-address">ပို့ဆောင်ရမည့် လိပ်စာ</label>
                  <textarea id="checkout-address" name="address" rows={3} value={values.address} onChange={(event) => { setAddressId(''); edit('address', event.target.value) }}
                    autoComplete="street-address" required aria-invalid={Boolean(errors.address)} aria-describedby={errors.address ? 'checkout-address-error' : undefined} />
                  {errors.address && <p id="checkout-address-error" role="alert">{errors.address}</p>}
                </div>
              </fieldset>
            </section>
            <button className="store-button checkout-action" type="submit">မှန်ကန်ပါတယ် · ဆက်သွားမယ်</button>
          </form>
        </>
      )}
    </section>
  )
}

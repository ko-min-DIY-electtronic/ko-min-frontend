import { type FormEvent, type ReactNode, useEffect, useRef, useState } from 'react'
import { Link, Navigate, useLocation, useMatch, useNavigate } from 'react-router'
import { formatShippingAddress, isValidPhone } from '../auth/customerApi'
import { useCustomerSession } from '../auth/session'
import CatalogImage from '../components/CatalogImage'
import PageHeading from '../components/PageHeading'
import CheckoutAddressPage, { CheckoutDetailIcon } from './CheckoutAddressDialog'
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
  cod: 'အိမ်အရောက်ငွေချေ (စမ်းသပ်)',
  kbz: 'KBZPay (စမ်းသပ်)',
} as const

const paymentChoices = [
  { value: 'cod', label: 'အိမ်အရောက်ငွေချေ' },
  { value: 'kbz', label: 'ငွေကြိုရှင်း' },
] as const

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

function CheckoutInfoCard({ label, value, icon, wide }: {
  label: string; value: string; icon: Parameters<typeof CheckoutDetailIcon>[0]['icon']; wide?: boolean
}) {
  return (
    <div className="checkout-info-card" data-wide={wide || undefined}>
      <dt>
        <CheckoutDetailIcon icon={icon} />
        {label}
      </dt>
      <dd>{value || '—'}</dd>
    </div>
  )
}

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

function PurchasedItems({ items, review = false }: { items: CartItem[]; review?: boolean }) {
  const subtotal = cartAmount(items)
  const deliveryFee = 0

  return (
    <>
      <section aria-labelledby="checkout-items-title">
        <div className="checkout-purchased__heading">
          <h3 id="checkout-items-title">{review ? 'ဝယ်ယူထားသော ပစ္စည်းများ' : 'ပစ္စည်းများစာရင်း'}</h3>
          {!review && <strong>{items.length} ခု</strong>}
        </div>
        <ul className="checkout-purchased__items">
          {items.map((item) => (
            <li key={item.id}>
              <span className="checkout-purchased__quantity">{item.quantity} ခု</span>
              <div className="checkout-purchased__details">
                <span>{item.name}</span>
                {item.unitWeight !== undefined && <small>{item.unitWeight} {item.weightUnit}</small>}
              </div>
              <strong>{formatCatalogCurrency(cartUnitPrice(item) * item.quantity)}</strong>
            </li>
          ))}
        </ul>
      </section>
      <section className="checkout-purchased__summary" aria-labelledby="checkout-purchased-summary-title">
        <h3 id="checkout-purchased-summary-title">အော်ဒါ အကျဉ်းချုပ်</h3>
        <dl>
          <div><dt>စုစုပေါင်း</dt><dd>{formatCatalogCurrency(subtotal)}</dd></div>
          <div><dt>ပို့ဆောင်ခ <small>(စမ်းသပ်)</small></dt><dd>{formatCatalogCurrency(deliveryFee)}</dd></div>
          <div className="checkout-purchased__total"><dt>စုစုပေါင်း</dt><dd>{formatCatalogCurrency(subtotal + deliveryFee)}</dd></div>
        </dl>
      </section>
    </>
  )
}

function CheckoutReview({ delivery, items, payment, submitting, onChangePayment }: {
  delivery: DeliveryDetails
  items: CartItem[]
  payment: DemoPayment
  submitting: boolean
  onChangePayment: () => void
}) {
  const cash = payment === 'cod'

  return (
    <>
      <section aria-labelledby="checkout-buyer-title">
        <h3 id="checkout-buyer-title">ဝယ်ယူသူ အချက်အလက်များ</h3>
        <dl className="checkout-info-cards">
          <CheckoutInfoCard label="နာမည်" value={delivery.name} icon="person" />
          <CheckoutInfoCard label="ဖုန်းနံပါတ်" value={delivery.phone} icon="phone" />
          <CheckoutInfoCard label="ပို့ဆောင်ရန် လိပ်စာ အတိအကျ" value={delivery.address} icon="pin" wide />
        </dl>
      </section>
      <PurchasedItems items={items} review />
      <section aria-labelledby="checkout-review-payment-title">
        <div className="checkout-review__payment-heading">
          <h3 id="checkout-review-payment-title">ငွေပေးချေမှု</h3>
          <button className="checkout-review__change" type="button" onClick={onChangePayment} disabled={submitting}>ပြောင်းလဲရန်</button>
        </div>
        <dl className="checkout-review__payment">
          <div>
            <dt><span className="checkout-review__currency" aria-hidden="true">$</span>ငွေပေးချေမှု</dt>
            <dd>{cash ? 'အိမ်အရောက်ငွေချေ' : 'ငွေကြိုရှင်း'}</dd>
          </div>
          <div>
            <dt>
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                <path d="M20 8V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2m0 0v12a2 2 0 0 0 2 2h15V8H5a2 2 0 0 1-2-2Zm17 5h-5a2 2 0 0 0 0 4h5" />
              </svg>
              ငွေပေးချေမှု နည်းလမ်း
            </dt>
            <dd>{cash ? 'ငွေသား' : <img src={import.meta.env.BASE_URL + 'kpay.png'} width="32" height="32" alt="KBZPay" />}</dd>
          </div>
        </dl>
        <p className="checkout-payment__note">စမ်းသပ် အော်ဒါ</p>
      </section>
    </>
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
  const { checking, session, demoProfile } = useCustomerSession()
  const [draft, setDraft] = useState<Partial<DeliveryDetails>>({})
  const [errors, setErrors] = useState<DeliveryErrors>({})
  const [submissionError, setSubmissionError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [step, setStep] = useState<CheckoutStep>(1)
  const [payment, setPayment] = useState<DemoPayment>()
  const [addressId, setAddressId] = useState('')
  const addingAddress = useMatch('/checkout/add-address') !== null
  const { state } = useLocation()
  const navigate = useNavigate()
  const [review, setReview] = useState<DeliveryDetails | null>(null)
  const [order, setOrder] = useState<DemoOrder | null>(null)
  const attempt = useRef<AbortController | null>(null)
  const confirmation = useRef<HTMLDivElement>(null)
  const reviewPanel = useRef<HTMLDivElement>(null)
  const addresses = session?.addresses ?? []
  const shippingAddress = addresses.find(({ id }) => id === addressId) ?? addresses[0]
  const values = session ? {
    name: session.user.name,
    phone: session.user.phoneNumber,
    address: shippingAddress ? formatShippingAddress(shippingAddress) : '',
  } : {
    name: draft.name ?? demoProfile?.name ?? '',
    phone: draft.phone ?? demoProfile?.phone ?? '',
    address: draft.address ?? demoProfile?.address ?? '',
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
    if (checking) return

    const form = event.currentTarget
    const delivery = { name: values.name.trim(), phone: values.phone.trim(), address: values.address.trim() }
    const invalid: DeliveryErrors = {}
    if (!delivery.name) invalid.name = 'နာမည် ထည့်ပါ'
    if (!isValidPhone(delivery.phone)) {
      invalid.phone = 'ဂဏန်း ၇ လုံးမှ ၁၅ လုံးအတွင်း ဖုန်းနံပါတ် ထည့်ပါ'
    }
    if (!delivery.address) invalid.address = session ? 'ပို့ဆောင်ရမယ့် လိပ်စာ ထည့်ပြီး ရွေးပါ' : 'ပို့ဆောင်ရမည့် လိပ်စာ ထည့်ပါ'
    setErrors(invalid)

    const firstError = Object.keys(invalid)[0]
    if (firstError) {
      const field = firstError === 'address' && session
        ? form.querySelector('.checkout-address-add') : form.elements.namedItem(firstError)
      if (field instanceof HTMLElement) field.focus()
      return
    }

    if (!session) setDraft(delivery)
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

  if (addingAddress) {
    if (checking) return <p role="status">အကောင့် စစ်ဆေးနေပါတယ်…</p>
    if (!session || !cart.length) return <Navigate to="/checkout" replace />

    return (
      <CheckoutAddressPage onClose={() => {
        if (state?.fromCheckout === true) void navigate(-1)
        else void navigate('/checkout', { replace: true })
      }} onSaved={(id) => {
        setAddressId(id)
        setErrors((current) => ({ ...current, address: undefined }))
      }} />
    )
  }

  const title = order ? 'စမ်းသပ်အော်ဒါ အတည်ပြုပြီးပါပြီ' : 'စစ်ဆေးပါ'
  const stepTitles: Record<CheckoutStep, string> = {
    1: 'အရေးကြီးသော အချက်အလက်များ',
    2: 'ဝယ်ယူထားသော ပစ္စည်းများ',
    3: 'ငွေပေးချေမှုဆိုင်ရာ အချက်အလက်များ',
    4: 'အော်ဒါ အကျဉ်းချုပ်',
  }
  function goBack() {
    setStep(step === 4 ? 3 : step === 3 ? 2 : 1)
    setSubmissionError('')
  }
  const backIcon = (
    <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 12H5m7 7-7-7 7-7" />
    </svg>
  )

  return (
    <section className="checkout-page checkout-flow" data-delivery-step={step === 1 && !order && cart.length > 0 || undefined}
      data-items-step={step === 2 && !order && cart.length > 0 || undefined}
      data-payment-step={step === 3 && !order && cart.length > 0 || undefined}
      data-review-step={step === 4 && !order && (cart.length > 0 || submitting) || undefined}>
      <header className="checkout-page__header">
        {step > 1 && !order ? (
          <button className="collection-page__back checkout-page__back" type="button" disabled={submitting}
            aria-label="ယခင်အဆင့်သို့ ပြန်မယ်" onClick={goBack}>{backIcon}</button>
        ) : (
          <Link className="collection-page__back" to={order ? '/' : '/cart'} replace={Boolean(order)}
            aria-label={order ? 'ပင်မသို့ ပြန်မယ်' : 'စျေးခြင်းသို့ ပြန်မယ်'}>{backIcon}</Link>
        )}
        <PageHeading title={title} />
        {!order && cart.length > 0 && <span className="checkout-page__progress">စုစုပေါင်း အဆင့် ၄ ဆင့်</span>}
      </header>

      {!order && (cart.length > 0 || submitting) && (
        <div className="checkout-step-heading">
          <h2>{stepTitles[step]}</h2>
          <span className="checkout-step-heading__badge">အဆင့် နံပါတ် {['', '၁', '၂', '၃', '၄'][step]}</span>
        </div>
      )}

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
          <div className={step === 2 ? 'checkout-purchased' : step === 3 ? 'checkout-payment' : 'checkout-review'}
            ref={reviewPanel} tabIndex={-1} aria-label={stepTitles[step]} aria-busy={submitting}>
            {step === 2 ? (
              <PurchasedItems items={cart} />
            ) : step === 3 ? (
              <form id="checkout-payment-form" onSubmit={(event) => {
                event.preventDefault()
                if (payment) setStep(4)
              }}>
                <fieldset className="checkout-payment__group">
                  <legend>ငွေပေးချေမှု</legend>
                  <div className="checkout-payment__card">
                    {paymentChoices.map(({ value, label }) => (
                      <label key={value}>
                        <input type="radio" name="demo-payment" value={value} checked={payment === value}
                          onChange={() => setPayment(value)} required />
                        <span>{label}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                {payment === 'kbz' && (
                  <fieldset className="checkout-payment__group">
                    <legend>ငွေပေးချေမှု နည်းလမ်း</legend>
                    <div className="checkout-payment__card">
                      <label className="checkout-payment__provider">
                        <img src={import.meta.env.BASE_URL + 'kpay.png'} width="32" height="32" alt="" />
                        <span>KBZPay</span>
                        <input type="radio" name="demo-provider" value="kbzpay" defaultChecked />
                      </label>
                    </div>
                  </fieldset>
                )}
                <p className="checkout-payment__note">စမ်းသပ် ငွေပေးချေမှု</p>
              </form>
            ) : payment && (
              <>
                <CheckoutReview delivery={review} items={cart} payment={payment} submitting={submitting} onChangePayment={goBack} />
                {submissionError && <p className="checkout-submit-error" role="alert">{submissionError}</p>}
              </>
            )}
          </div>
        </>
      ) : (
        <>
          <form id="checkout-delivery-form" className="checkout-grid checkout-contact" noValidate onSubmit={reviewDelivery}>
            {checking ? <p role="status">အကောင့် စစ်ဆေးနေပါတယ်…</p> : session ? (
              <>
                <section className="checkout-delivery-section" aria-labelledby="checkout-contact-title">
                  <h3 id="checkout-contact-title">ဆက်သွယ်ရန်</h3>
                  <dl className="checkout-info-cards">
                    <CheckoutInfoCard label="နာမည်" value={values.name} icon="person" />
                    <CheckoutInfoCard label="ဖုန်းနံပါတ်" value={values.phone} icon="phone" />
                  </dl>
                  {(errors.name || errors.phone) && <p className="checkout-submit-error" role="alert">{errors.name || errors.phone}</p>}
                </section>
                <section className="checkout-delivery-section" aria-labelledby="checkout-address-title">
                  <div className="checkout-address-heading">
                    <h3 id="checkout-address-title">ပို့ဆောင်ရမယ့် နေရပ်လိပ်စာ</h3>
                    <Link className="store-button checkout-address-add" to="/checkout/add-address"
                      state={{ fromCheckout: true }}>လိပ်စာ ထည့်မယ်</Link>
                  </div>
                  {addresses.length > 0 ? (
                    <fieldset className="checkout-address-options">
                      <legend className="checkout-address-options__label">သိမ်းထားတဲ့ လိပ်စာ ရွေးပါ</legend>
                      {addresses.map((address) => (
                        <label key={address.id}>
                          <input type="radio" name="saved-address" value={address.id} checked={shippingAddress?.id === address.id}
                            onChange={() => { setAddressId(address.id); setErrors((current) => ({ ...current, address: undefined })) }} />
                          <span>{address.note}</span>
                        </label>
                      ))}
                    </fieldset>
                  ) : <p>သိမ်းထားတဲ့ လိပ်စာ မရှိသေးပါ</p>}
                  {shippingAddress && (
                    <dl className="checkout-info-cards">
                      <CheckoutInfoCard label="မြို့" value={shippingAddress.city} icon="city" />
                      <CheckoutInfoCard label="မြို့နယ်" value={shippingAddress.township} icon="home" />
                      <CheckoutInfoCard label="ပို့ဆောင်ရန် လိပ်စာ အတိအကျ" value={shippingAddress.address} icon="pin" wide />
                    </dl>
                  )}
                  {errors.address && <p className="checkout-submit-error" role="alert">{errors.address}</p>}
                </section>
              </>
            ) : (
              <section className="checkout-panel checkout-form" aria-labelledby="checkout-delivery-title">
                <h3 id="checkout-delivery-title">ဆက်သွယ်ရန်</h3>
                {!demoProfile && <p>သိမ်းထားတဲ့ လိပ်စာသုံးရန် <Link to="/login">အကောင့်ဝင်မယ်</Link></p>}
                <fieldset>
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
                    <textarea id="checkout-address" name="address" rows={3} value={values.address} onChange={(event) => edit('address', event.target.value)}
                      autoComplete="street-address" required aria-invalid={Boolean(errors.address)} aria-describedby={errors.address ? 'checkout-address-error' : undefined} />
                    {errors.address && <p id="checkout-address-error" role="alert">{errors.address}</p>}
                  </div>
                </fieldset>
              </section>
            )}
          </form>
        </>
      )}
      {!order && (cart.length > 0 || submitting) && (
        <div className="checkout-bottom-bar">
          {step === 1 ? (
            <Link className="checkout-bottom-bar__back" to="/cart">ပြန်သွားမယ်</Link>
          ) : (
            <button className="checkout-bottom-bar__back" type="button" disabled={submitting} onClick={goBack}>
              {step === 4 ? 'ပြန်စစ်မယ်' : 'ပြန်သွားမယ်'}
            </button>
          )}
          {step === 1 ? (
            <button className="checkout-bottom-bar__primary" type="submit" form="checkout-delivery-form" disabled={checking}>မှန်ကန်ပါတယ်</button>
          ) : step === 2 ? (
            <button className="checkout-bottom-bar__primary" type="button" onClick={() => setStep(3)}>မှန်ကန်ပါတယ်</button>
          ) : step === 3 ? (
            <button className="checkout-bottom-bar__primary" type="submit" form="checkout-payment-form" disabled={!payment}>ငွေပေးချေမယ်</button>
          ) : (
            <button className="checkout-bottom-bar__primary" type="button" disabled={submitting || !payment} onClick={() => { void placeOrder() }}>
              {submitting ? 'အော်ဒါ တင်နေပါတယ်…' : 'အော်ဒါ တင်မယ်'}
            </button>
          )}
        </div>
      )}
    </section>
  )
}

import { type FormEvent, useEffect, useRef, useState } from 'react'
import { Navigate, useLocation, useMatch, useNavigate } from 'react-router'
import Link from '../components/StoreLink'
import { authMessage, CustomerAuthError, customerRequest, formatShippingAddress, isValidPhone, type DeliveryQuote } from '../auth/customerApi'
import { useCustomerSession } from '../auth/session'
import { useAuthAction } from '../auth/useAuthAction'
import LoadingSpinner from '../components/LoadingSpinner'
import PageHeading from '../components/PageHeading'
import CheckoutAddressPage, { CheckoutDetailIcon } from './CheckoutAddressDialog'
import KbzpayPaymentResult, { type PendingKbzpayOrder } from './KbzpayPaymentResult'
import { type CartItem, cartAmount, cartUnitPrice } from '../store/shoppingItems'
import { useShopping, useShoppingStore } from '../store/shoppingStore'
import { formatCatalogCurrency } from '../utils/currency'
import { trustedKbzpayPaymentUrl } from '../utils/kbzpayUrl'
import { getKbzpayWebViewOpener } from '../utils/kbzpayWebView'
import './CheckoutPage.css'

interface DeliveryDetails {
  name: string
  phone: string
  address: string
}

const paymentOptions = {
  cod: 'အိမ်အရောက်ငွေချေ',
  kbz: 'KBZPay',
} as const

const guestPaymentIssues: Record<string, string> = {
  ALL_DISABLED: 'ဆိုင်က ငွေချေနည်းအားလုံးကို ခေတ္တပိတ်ထားပါတယ်။',
  KPAY_UNAVAILABLE: 'KBZPay ကို လောလောဆယ် အသုံးပြုလို့ မရသေးပါ။',
  'guest-expired': 'ဧည့်သည်အဖြစ် အသုံးပြုချိန် ကုန်ဆုံးသွားပါပြီ။ ပြန်စစ်ပေးပါ။',
  'checkout-paused': 'လက်ရှိ အော်ဒါလက်ခံခြင်း ခေတ္တရပ်ထားပါတယ်။',
  unavailable: 'ဆာဗာနဲ့ ချိတ်ဆက်လို့ မရသေးပါ။ အင်တာနက်လိုင်းကို စစ်ပြီး ပြန်စမ်းပေးပါ။',
}
const settingsUnavailable = 'ငွေချေနည်းတွေကို လောလောဆယ် စစ်ဆေးလို့ မရသေးပါ။ ခဏနေရင် ပြန်စစ်ပေးပါ။'

const paymentChoices = [
  { value: 'cod', label: paymentOptions.cod },
  { value: 'kbz', label: 'ငွေကြိုရှင်း' },
] as const

type Payment = keyof typeof paymentOptions
type CheckoutStep = 1 | 2 | 3 | 4
type OrderAttempt = 'submitting' | PendingKbzpayOrder | null

function readOrderAttempt(key: string | null, includeSettled = false): OrderAttempt {
  if (!key) return null
  try {
    const stored = localStorage.getItem(key)
    if (stored === 'submitting') return stored
    const order = stored ? JSON.parse(stored) : null
    if (order?.settled === true && !includeSettled) return null
    if (typeof order?.orderId !== 'string' || !/^[a-f\d]{24}$/i.test(order.orderId)
      || typeof order.finalAmount !== 'number' || !Number.isFinite(order.finalAmount)) return null
    const items = Array.isArray(order.items) ? order.items.flatMap((item: unknown) => {
      if (typeof item !== 'object' || item === null) return []
      const { id, quantity } = item as Record<string, unknown>
      return typeof id === 'string' && id && typeof quantity === 'number'
        && Number.isSafeInteger(quantity) && quantity > 0 ? [{ id, quantity }] : []
    }) : undefined
    return { orderId: order.orderId, finalAmount: order.finalAmount, paymentMethod: order.paymentMethod,
      items: items?.length === order.items?.length ? items : undefined,
      paymentUrl: order.settled === true ? undefined : trustedKbzpayPaymentUrl(order.paymentUrl) ?? undefined }
  } catch {
    return null
  }
}

type PaymentLink = { url: string; blocked: boolean; sentToApp?: boolean }

function readPaymentLink(key: string | null, attempt: OrderAttempt): PaymentLink | null {
  if (!key || !attempt || attempt === 'submitting') return null
  try {
    const saved = sessionStorage.getItem(key)
    if (saved) {
      const { orderId, url, blocked } = JSON.parse(saved)
      const href = trustedKbzpayPaymentUrl(url)
      if (orderId === attempt.orderId && href) return { url: href, blocked: blocked === true }
    }
  } catch { /* The pending order may still have a payment link. */ }
  return attempt.paymentUrl ? { url: attempt.paymentUrl, blocked: false } : null
}

function isWaitingPaymentTab(tab: Window | null): tab is Window {
  try { return !!tab && !tab.closed && tab.location.href === 'about:blank' } catch { return false }
}

function openPaymentLink(key: string, orderId: string, url: string, tab?: Window | null): PaymentLink {
  const openInWebView = getKbzpayWebViewOpener()
  function saveLink(blocked: boolean) {
    try {
      sessionStorage.setItem(key, JSON.stringify({ orderId, url, blocked }))
    } catch { /* The current page can still retry without session storage. */ }
  }

  saveLink(false)
  try {
    if (openInWebView) {
      openInWebView(url)
      // Native launches are asynchronous. Keep a fallback until the WebView returns.
      return { url, blocked: false, sentToApp: true }
    }
    // Only an explicit retry may open a fresh tab after order creation.
    const target = tab === undefined ? window.open('about:blank', '_blank') : tab
    if (!isWaitingPaymentTab(target)) {
      if (tab === undefined) {
        window.location.assign(url)
        return { url, blocked: false }
      }
      throw new Error('Payment tab unavailable')
    }
    target.opener = null
    target.location.replace(url)
    return { url, blocked: false }
  } catch {
    saveLink(true)
    return { url, blocked: true }
  }
}

const orderRejectedBeforeCreation = new Set([
  'checkout-unavailable', 'checkout-orders-disabled', 'session-required', 'address-unavailable', 'invalid-input',
  'delivery-unavailable', 'checkout-stock-unavailable', 'checkout-weight-unavailable',
  'payment-unavailable', 'checkout-quote-changed', 'checkout-order-rejected', 'secure-origin-required',
])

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

function PurchasedItems({ items, review = false, quote }: { items: CartItem[]; review?: boolean; quote?: DeliveryQuote | null }) {
  const subtotal = quote?.subTotal ?? cartAmount(items)
  const courier = quote?.policyVersion === 2
  const prices = new Map(quote?.prices.map(({ productCode, unitPrice }) => [productCode, unitPrice]))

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
              <strong>{quote === null ? '—' : formatCatalogCurrency((prices.get(item.id) ?? cartUnitPrice(item)) * item.quantity)}</strong>
            </li>
          ))}
        </ul>
      </section>
      <section className="checkout-purchased__summary" aria-labelledby="checkout-purchased-summary-title">
        <h3 id="checkout-purchased-summary-title">အော်ဒါ အကျဉ်းချုပ်</h3>
        <dl>
          {quote?.policyVersion === 1 && <>
            <div><dt>ပစ္စည်းဖိုး</dt><dd>{formatCatalogCurrency(subtotal)}</dd></div>
            <div><dt>အခြေခံပို့ဆောင်ခ</dt><dd>{formatCatalogCurrency(quote.baseDeliveryFee)}</dd></div>
            <div><dt>ဝန်ပိုကြေး <small>({quote.totalWeight} kg)</small></dt><dd>{formatCatalogCurrency(quote.additionalWeightCharge)}</dd></div>
            <div><dt>ပို့ဆောင်ခ စုစုပေါင်း</dt><dd>{formatCatalogCurrency(quote.calculatedDeliveryFee)}</dd></div>
          </>}
          <div className="checkout-purchased__total"><dt>{courier ? 'ပစ္စည်းဖိုး စုစုပေါင်း' : 'စုစုပေါင်း'}</dt><dd>{quote === null ? '—' : formatCatalogCurrency(quote?.finalAmount ?? subtotal)}</dd></div>
        </dl>
        {courier && <p>ပစ္စည်းဖိုးတွင် ပို့ဆောင်ခ မပါဝင်ပါ။ ပစ္စည်းရောက်ချိန်တွင် ပို့ဆောင်ခနှင့် ဝန်ပိုကြေးရှိပါက ထိုကြေးကိုပါ ပို့ဆောင်သူထံ တိုက်ရိုက်ပေးချေပါ။</p>}
      </section>
    </>
  )
}

function CheckoutReview({ delivery, items, payment, submitting, onChangePayment, quote }: {
  delivery: DeliveryDetails
  items: CartItem[]
  payment: Payment
  submitting: boolean
  onChangePayment: () => void
  quote?: DeliveryQuote | null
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
      <PurchasedItems items={items} review quote={quote} />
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
        <p className="checkout-payment__note">{paymentOptions[payment]}</p>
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
          <div className="terms-delivery">
            <h2>၃။ ပို့ဆောင်ခနှင့် ပတ်သက်၍</h2>
            <p>ပို့ဆောင်သူထံ ပို့ခတိုက်ရိုက်ပေးရမည့် အော်ဒါများတွင် Delivery ပို့ဆောင်ခ ထည့်မတွက်ထားပါ။ ပစ္စည်းလက်ခံချိန်တွင် ပို့ဆောင်သူထံ ပေးချေရပါမည်။</p>
          </div>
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
  const { scope } = useShoppingStore()
  return <CheckoutFlow key={scope ?? 'checking'} />
}

function CheckoutFlow() {
  const { cart } = useShopping()
  const { checking, session } = useCustomerSession()
  const { state } = useLocation()
  const successPage = useMatch('/order-success') !== null
  const kbzpayReturn = successPage || state?.kbzpayReturn === true
  const navigate = useNavigate()
  const orderKey = session ? 'komin-kbzpay-order:' + session.user.id : checking ? null : 'komin-guest-order'
  const [orderAttempt, setOrderAttempt] = useState(() => readOrderAttempt(orderKey, kbzpayReturn))
  const [paymentLink, setPaymentLink] = useState(() => readPaymentLink(orderKey, orderAttempt))
  const [draft, setDraft] = useState<Partial<DeliveryDetails>>({})
  const [errors, setErrors] = useState<DeliveryErrors>({})
  const [submissionError, setSubmissionError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [step, setStep] = useState<CheckoutStep>(1)
  const [selection, setPayment] = useState<Payment | ''>('')
  const [methods, setMethods] = useState<string[]>([])
  const [zones, setZones] = useState<{ id: string; city: string; township: string }[]>([])
  const [city, setCity] = useState('')
  const [reload, setReload] = useState(0)
  const guest = !session
  const [optionsError, setOptionsError] = useState(false)
  const [loadingOptions, setLoadingOptions] = useState(false)
  const [paymentIssue, setPaymentIssue] = useState('')
  const [addressId, setAddressId] = useState('')
  const [savedQuote, setSavedQuote] = useState<{ key: string; value: DeliveryQuote } | null>(null)
  const quoteAction = useAuthAction()
  const addingAddress = useMatch('/checkout/add-address') !== null
  const [review, setReview] = useState<DeliveryDetails | null>(null)
  const attempt = useRef<AbortController | null>(null)
  const reviewPanel = useRef<HTMLDivElement>(null)
  const addresses = session?.addresses ?? []
  const zone = zones.find(z => z.id === addressId && z.city === city)
  const shippingAddress = session ? addresses.find(({ id }) => id === addressId) ?? addresses[0]
    : zone && { ...zone, note: '', address: draft.address?.trim() ?? '' }
  const quoteItems = cart.map(({ id, quantity }) => ({ productCode: id, quantity }))
  const quoteKey = (version: number) => JSON.stringify([session?.user.id, shippingAddress, quoteItems, version])
  const quote = savedQuote && (savedQuote.key === quoteKey(savedQuote.value.policyVersion) || submitting) ? savedQuote.value : null
  const choices = paymentChoices.filter(({ value }) => value === 'cod'
    ? quote?.policyVersion === 2 && methods.includes('cash-on-delivery') : methods.includes('k-pay'))
  const payment = loadingOptions ? '' : choices.some(c => c.value === selection) ? selection : choices.length === 1 && !selection ? choices[0].value : ''

  const reviewedPayment = step === 4 ? selection : ''
  useEffect(() => {
    if (checking || orderAttempt || (step < 3 && (!guest || step !== 1))) return
    const controller = new AbortController()
    let version = 0
    async function load() {
      const current = ++version
      const currentRequest = () => !controller.signal.aborted && current === version
      const addressStep = step === 1
      setLoadingOptions(true)
      if (!addressStep) {
        setMethods([])
        setPaymentIssue('')
      }
      try {
        const request = { body: {}, signal: controller.signal }
        if (addressStep) {
          const data = await customerRequest<{ zones: typeof zones }>('guest-zones', request)
          if (!currentRequest()) return
          setZones(data.zones)
          setOptionsError(false)
          return
        }
        const { methods: allowed, reason } = await customerRequest<{ methods: string[]; reason?: string }>(
          guest ? 'guest-payment-methods' : 'checkout-methods', request)
        if (!currentRequest()) return
        setMethods(allowed)
        if (!allowed.length) setPaymentIssue(guestPaymentIssues[reason ?? ''] ?? settingsUnavailable)
        if (guest) {
          const available = (choice: Payment) => allowed.includes(choice === 'cod' ? 'cash-on-delivery' : 'k-pay')
          setPayment(previous => previous && available(previous) ? previous : '')
          if (reviewedPayment && !available(reviewedPayment)) setStep(3)
        }
      } catch (failure) {
        if (!currentRequest()) return
        if (addressStep) setOptionsError(true)
        else if (guest) {
          const reason = failure instanceof CustomerAuthError ? failure.code : 'unavailable'
          setPaymentIssue(guestPaymentIssues[reason] ?? settingsUnavailable)
          setPayment('')
          setStep(3)
        }
      } finally {
        if (currentRequest()) setLoadingOptions(false)
      }
    }
    void load()
    window.addEventListener('focus', load)
    return () => { controller.abort(); window.removeEventListener('focus', load) }
  }, [guest, step, checking, reload, orderAttempt, reviewedPayment])

  const values = session ? {
    name: session.user.name,
    phone: session.user.phoneNumber,
    address: shippingAddress ? formatShippingAddress(shippingAddress) : '',
  } : {
    name: draft.name ?? '',
    phone: draft.phone ?? '',
    address: draft.address ?? '',
  }

  useEffect(() => () => attempt.current?.abort(), [])

  useEffect(() => {
    if (step > 1) {
      reviewPanel.current?.focus()
      window.scrollTo(0, 0)
    }
  }, [step])

  function edit(field: keyof DeliveryDetails, value: string) {
    setDraft((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
    setSubmissionError('')
  }

  function reviewDelivery(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (checking || quoteAction.pending) return

    const form = event.currentTarget
    const delivery = { name: values.name.trim(), phone: values.phone.trim(), address: values.address.trim() }
    const invalid: DeliveryErrors = {}
    if (!delivery.name) invalid.name = 'နာမည် ထည့်ပါ'
    if (session && !isValidPhone(delivery.phone)) {
      invalid.phone = 'ဂဏန်း ၇ လုံးမှ ၁၅ လုံးအတွင်း ဖုန်းနံပါတ် ထည့်ပါ'
    }
    if (!delivery.address) invalid.address = session ? 'ပို့ဆောင်ရမယ့် လိပ်စာ ထည့်ပြီး ရွေးပါ' : 'ပို့ဆောင်ရမည့် လိပ်စာ ထည့်ပါ'
    if (!session && !zone) invalid.address = 'မြို့နှင့် မြို့နယ် ရွေးပါ'
    if (!session && !/^09\d{7,9}$/.test(delivery.phone.replace(/[၀-၉]/g, d => String(d.charCodeAt(0) - 4160)).replace(/[ -]/g, '').replace(/^\+959/, '09'))) {
      invalid.phone = 'မြန်မာ ဖုန်းနံပါတ် မှန်ကန်စွာ ထည့်ပါ'
    }
    setErrors(invalid)

    const firstError = Object.keys(invalid)[0]
    if (firstError) {
      const field = firstError === 'address' && session
        ? form.querySelector('.checkout-address-add') : form.elements.namedItem(firstError)
      if (field instanceof HTMLElement) field.focus()
      return
    }

    if (shippingAddress) {
      void quoteAction.run(
        (signal) => customerRequest<{ quote: DeliveryQuote }>('delivery-quote', {
          body: { guest, address: shippingAddress.address, addressId: shippingAddress.id, items: quoteItems }, signal,
        }),
        ({ quote }) => {
          setSavedQuote({ key: quoteKey(quote.policyVersion), value: quote })
          setReview({ ...delivery, address: formatShippingAddress(shippingAddress) })
          setPayment('')
          setMethods(quote.methods)
          setStep(2)
        },
      )
      return
    }
  }

  async function recoverAttempt() {
    if (!orderKey || submitting) return
    setSubmitting(true)
    try {
      const key = orderKey + ':lookup'
      const saved = localStorage.getItem(key)
      if (!saved) throw new Error("No lookup reference")
      const { attemptId, expectedTotal, items } = JSON.parse(saved)
      const { order } = await customerRequest<{ order: PendingKbzpayOrder }>('checkout-attempt', {
        body: { guest, attemptId, expectedTotal },
      })
      if (localStorage.getItem(key) !== saved || localStorage.getItem(orderKey) !== 'submitting') return
      const pending = { ...order, items }
      localStorage.setItem(orderKey, JSON.stringify(pending))
      localStorage.removeItem(key)
      setOrderAttempt(pending)
      void navigate('/checkout', { replace: true, state: { kbzpayReturn: true } })
    } catch {
      setSubmissionError('အော်ဒါကို အတည်မပြုနိုင်သေးပါ။ ဆိုင်နှင့် ဆက်သွယ်ပါ။')
    } finally {
      setSubmitting(false)
    }
  }

  async function placeOrder() {
    if (attempt.current || !review || !payment || step !== 4 || quote === null) return
    // Recheck storage in case another tab submitted while this tab was reviewing.
    const previous = readOrderAttempt(orderKey)
    if (previous) {
      if (previous !== 'submitting') void navigate('/checkout', { replace: true, state: { kbzpayReturn: true } })
      setOrderAttempt(previous)
      return
    }
    const controller = new AbortController()
    attempt.current = controller
    setSubmitting(true)
    setSubmissionError('')

    try {
      if (shippingAddress && orderKey) {
        const attemptId = quote.policyVersion === 2 ? crypto.randomUUID() : undefined
        try {
          if (attemptId) localStorage.setItem(orderKey + ':lookup', JSON.stringify({
            attemptId, expectedTotal: quote.finalAmount,
            items: quoteItems.map(({ productCode: id, quantity }) => ({ id, quantity })),
          }))
          else localStorage.removeItem(orderKey + ':lookup')
          localStorage.setItem(orderKey, 'submitting')
        } catch {
          setSubmissionError('Browser storage မရနိုင်သဖြင့် အော်ဒါတင်၍ မရပါ။')
          return
        }
        // Reserve the tab during the click. Opening it after the API response may be blocked.
        const openInWebView = getKbzpayWebViewOpener()
        let paymentTab: Window | null = null
        try {
          if (payment === 'kbz' && !openInWebView) paymentTab = window.open('about:blank', '_blank')
          if (paymentTab) {
            paymentTab.opener = null
            paymentTab.document.title = 'KBZPay'
            if (paymentTab.document.body) paymentTab.document.body.textContent = 'KBZPay ငွေချေမှု ပြင်ဆင်နေပါတယ်…'
          }
        } catch { /* A blocked tab does not stop order creation. */ }
        try {
          const { order } = await customerRequest<{ order: PendingKbzpayOrder }>('checkout-order', {
            body: { guest, ...(guest && { name: review.name, phone: review.phone }),
              paymentMethod: payment === 'cod' ? 'cash-on-delivery' : 'k-pay',
              addressId: shippingAddress.id, items: quoteItems,
              expectedTotal: quote.finalAmount, policyVersion: quote.policyVersion,
              ...(quote.policyVersion === 2 ? { attemptId, deliveryZone: quote.deliveryZone, address: shippingAddress.address }
                : { expectedDeliveryFee: quote.calculatedDeliveryFee }) },
            signal: controller.signal,
          })
          const paymentUrl = trustedKbzpayPaymentUrl(order.paymentUrl)
          const pending = { orderId: order.orderId, paymentMethod: order.paymentMethod, finalAmount: order.finalAmount,
            items: quoteItems.map(({ productCode: id, quantity }) => ({ id, quantity })),
            paymentUrl: guest ? undefined : paymentUrl ?? undefined }
          try {
            localStorage.setItem(orderKey, JSON.stringify(pending))
            localStorage.removeItem(orderKey + ':lookup')
          } catch { /* The pending marker still guards against submitting again. */ }
          if (!controller.signal.aborted) {
            setOrderAttempt(pending)
            if (paymentUrl) {
              const link = openPaymentLink(orderKey, order.orderId, paymentUrl, paymentTab)
              setPaymentLink(link)
              if (!link.blocked && !link.sentToApp) paymentTab = null
            }
            void navigate('/checkout', { replace: true, state: { kbzpayReturn: true } })
          }
        } catch (failure) {
          if (controller.signal.aborted) return
          if (failure instanceof CustomerAuthError && orderRejectedBeforeCreation.has(failure.code)) {
            try {
              localStorage.removeItem(orderKey)
              localStorage.removeItem(orderKey + ':lookup')
            } catch { /* Retain the marker if storage cannot be updated. */ }
            setOrderAttempt(readOrderAttempt(orderKey))
            setSubmissionError(authMessage(failure))
            if (failure.code === 'payment-unavailable') {
              setPayment('')
              setMethods([])
              setSubmissionError('')
              setStep(3)
            } else if (['checkout-quote-changed', 'delivery-unavailable', 'checkout-unavailable', 'address-unavailable'].includes(failure.code)) {
              setSavedQuote(null)
              setStep(1)
              quoteAction.setError(authMessage(failure))
            }
          } else {
            setOrderAttempt('submitting')
            void navigate('/checkout', { replace: true, state: { kbzpayReturn: true } })
          }
        } finally {
          if (isWaitingPaymentTab(paymentTab)) paymentTab.close()
        }
        return
      }
    } catch {
      attempt.current = null
      if (!controller.signal.aborted) setSubmissionError('အော်ဒါတင်မရပါ။ ပြန်စမ်းပါ။')
    } finally {
      attempt.current = null
      if (!controller.signal.aborted) setSubmitting(false)
    }
  }

  if (orderAttempt && orderAttempt !== 'submitting' && orderKey) {
    return <KbzpayPaymentResult pending={orderAttempt} orderKey={orderKey} successPage={successPage}
      blocked={paymentLink?.blocked === true}
      reopen={paymentLink
        ? () => setPaymentLink(openPaymentLink(orderKey, orderAttempt.orderId, paymentLink.url)) : undefined} />
  }

  const recovery = orderAttempt === 'submitting' && <>
    <button className="account-secondary" disabled={submitting} onClick={() => void recoverAttempt()}>အော်ဒါ ပြန်စစ်မယ်</button>
    {submissionError && <p role="alert">{submissionError}</p>}
  </>
  if (kbzpayReturn && orderAttempt === 'submitting') {
    return (
      <section className="checkout-page checkout-flow">
        <PageHeading title="အော်ဒါ အခြေအနေ စစ်ပါ" />
        <div className="checkout-panel checkout-confirmation">
          {recovery}
          <p role="status">အော်ဒါတင်ပြီးမပြီး အတည်မပြုနိုင်ပါ။ ထပ်မတင်ခင် အမှာစာစာရင်းကို စစ်ပါ။</p>
          <Link className="store-button" to="/order-history">မှာယူမှု အနှစ်ချုပ် ကြည့်မယ်</Link>
        </div>
      </section>
    )
  }

  if (kbzpayReturn) {
    if (checking) return <LoadingSpinner label="အကောင့် စစ်ဆေးနေပါတယ်…" />
    return (
      <section className="checkout-page checkout-flow">
        <PageHeading title="အော်ဒါ အခြေအနေ စစ်ပါ" />
        {session ? <Link className="store-button" to="/order-history">မှာယူမှု အနှစ်ချုပ် ကြည့်မယ်</Link>
          : <Link className="store-button" to="/login" state={{ returnToCheckout: true }}>အကောင့်ဝင်မယ်</Link>}
      </section>
    )
  }

  if (addingAddress) {
    if (checking) return <LoadingSpinner label="အကောင့် စစ်ဆေးနေပါတယ်…" />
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

  const title = 'စစ်ဆေးပါ'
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
    <section className="checkout-page checkout-flow" data-delivery-step={step === 1 && cart.length > 0 || undefined}
      data-items-step={step === 2 && cart.length > 0 || undefined}
      data-payment-step={step === 3 && cart.length > 0 || undefined}
      data-review-step={step === 4 && (cart.length > 0 || submitting) || undefined}>
      <header className="checkout-page__header">
        {step > 1 ? (
          <button className="collection-page__back checkout-page__back" type="button" disabled={submitting}
            aria-label="ယခင်အဆင့်သို့ ပြန်မယ်" onClick={goBack}>{backIcon}</button>
        ) : (
          <Link className="collection-page__back" to="/cart" aria-label="စျေးခြင်းသို့ ပြန်မယ်">{backIcon}</Link>
        )}
        <PageHeading title={title} />
        {cart.length > 0 && <span className="checkout-page__progress">စုစုပေါင်း အဆင့် ၄ ဆင့်</span>}
      </header>

      {(cart.length > 0 || submitting) && (
        <div className="checkout-step-heading">
          <h2>{stepTitles[step]}</h2>
          <span className="checkout-step-heading__badge">အဆင့် နံပါတ် {['', '၁', '၂', '၃', '၄'][step]}</span>
        </div>
      )}

      {orderAttempt === 'submitting' && (
        <aside className="checkout-pending-order">
          {recovery}
          <p role="status">အရင်အော်ဒါ တင်ပြီးမပြီး အတည်မပြုနိုင်ပါ။ အော်ဒါအသစ်မတင်ခင် မှာယူမှုစာရင်းကို စစ်ပါ။</p>
          <Link className="account-secondary" to="/order-history">မှာယူမှုစာရင်း ကြည့်မယ်</Link>
        </aside>
      )}

      {!cart.length && !submitting ? (
        <div className="shopping-empty">
          <p>စျေးခြင်းထဲ ပစ္စည်း မရှိသေးပါ</p>
          <Link className="store-button" to="/">ပစ္စည်း ဆက်ကြည့်မယ်</Link>
        </div>
      ) : review && step > 1 ? (
        <>
          <div className={step === 2 ? 'checkout-purchased' : step === 3 ? 'checkout-payment' : 'checkout-review'}
            ref={reviewPanel} tabIndex={-1} aria-label={stepTitles[step]} aria-busy={submitting}>
            {step === 2 ? (
              <PurchasedItems items={cart} quote={quote} />
            ) : step === 3 ? (
              <form id="checkout-payment-form" onSubmit={(event) => {
                event.preventDefault()
                if (payment && quote !== null) {
                  setPayment(payment)
                  setStep(4)
                }
              }}>
                <fieldset className="checkout-payment__group">
                  <legend>ငွေပေးချေမှု</legend>
                  <div className="checkout-payment__card">
                    {loadingOptions && <LoadingSpinner label="ငွေချေနည်း စစ်နေပါတယ်…" inline />}
                    {!loadingOptions && guest && !choices.length && (
                      <div className="checkout-payment__issue" role="status">
                        <p>{paymentIssue || settingsUnavailable}</p>
                        <button type="button" className="account-secondary"
                          onClick={() => { setLoadingOptions(true); setReload(n => n + 1) }}>ပြန်စစ်မယ်</button>
                        <a href="tel:09665055889">ဆိုင်ကို ဖုန်းခေါ်မယ် · 09 665 055 889</a>
                      </div>
                    )}
                    {choices.map(({ value, label }) => (
                      <label key={value}>
                        <input type="radio" name="checkout-payment" value={value} checked={payment === value}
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
                        <input type="radio" name="checkout-provider" value="kbzpay" defaultChecked />
                      </label>
                    </div>
                  </fieldset>
                )}
                {!loadingOptions && (!guest || choices.length > 0) && <p className="checkout-payment__note">{payment ? paymentOptions[payment] : choices.length ? 'ငွေချေနည်း ရွေးပါ' : 'လက်ရှိ ငွေချေနည်း မရနိုင်သေးပါ'}</p>}
              </form>
            ) : payment && (
              <>
                <CheckoutReview delivery={review} items={cart} payment={payment} submitting={submitting} onChangePayment={goBack} quote={quote} />
                {submissionError && <p className="checkout-submit-error" role="alert">{submissionError}</p>}
              </>
            )}
            {step >= 3 && !loadingOptions && (!guest || step === 4) && !payment && <div className="checkout-submit-error">
              {!choices.length && <button type="button" className="account-secondary" onClick={() => setReload(n => n + 1)}>ပြန်စစ်မယ်</button>}
              {step === 4 && <button type="button" onClick={goBack}>ငွေချေနည်း ပြန်ရွေးပါ</button>}
            </div>}
            {quote === null && <p className="checkout-submit-error" role="alert">စျေးခြင်း သို့မဟုတ် လိပ်စာ ပြောင်းသွားပါပြီ။ အဆင့် ၁ မှာ ပြန်စစ်ပါ။</p>}
          </div>
        </>
      ) : (
        <>
          <form id="checkout-delivery-form" className="checkout-grid checkout-contact" noValidate onSubmit={reviewDelivery}>
            {checking ? <LoadingSpinner label="အကောင့် စစ်ဆေးနေပါတယ်…" /> : session ? (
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
                            disabled={quoteAction.pending} onChange={() => {
                              setAddressId(address.id)
                              setErrors((current) => ({ ...current, address: undefined }))
                              quoteAction.setError('')
                            }} />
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
                  {(errors.address || quoteAction.error) && <p className="checkout-submit-error" role="alert">{errors.address || quoteAction.error}</p>}
                </section>
              </>
            ) : (
              <section className="checkout-panel checkout-form" aria-labelledby="checkout-delivery-title">
                <h3 id="checkout-delivery-title">ဆက်သွယ်ရန်</h3>
                <fieldset>
                  <div className="checkout-field">
                    <label htmlFor="checkout-name">နာမည်</label>
                    <input maxLength={80} id="checkout-name" name="name" value={values.name} onChange={(event) => edit('name', event.target.value)}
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
                    <label htmlFor="guest-city">မြို့</label>
                    <select id="guest-city" required value={city} onChange={e => { setCity(e.target.value); setAddressId('') }}>
                      <option value="">မြို့ ရွေးပါ</option>
                      {[...new Set(zones.map(z => z.city))].map(c => <option key={c}>{c}</option>)}
                    </select>
                  </div>
                  <div className="checkout-field">
                    <label htmlFor="guest-township">မြို့နယ်</label>
                    <select id="guest-township" disabled={!city} required value={addressId} onChange={e => setAddressId(e.target.value)}>
                      <option value="">မြို့နယ် ရွေးပါ</option>
                      {zones.filter(z => z.city === city).map(z => <option value={z.id} key={z.id}>{z.township}</option>)}
                    </select>
                    {loadingOptions ? <LoadingSpinner label="မြို့နယ်စာရင်း ရယူနေသည်…" inline /> : (optionsError || !zones.length) && <>
                      <p role="alert">{optionsError ? 'မြို့နယ်စာရင်း ရယူ၍ မရသေးပါ။' : 'ပို့ဆောင်နိုင်သော မြို့နယ် မရှိသေးပါ။'}</p>
                      <button type="button" onClick={() => setReload(n => n + 1)}>ပို့ဆောင်နိုင်မှု ပြန်စစ်မယ်</button>
                    </>}
                    {quoteAction.error && <p role="alert">{quoteAction.error}</p>}
                  </div>
                  <div className="checkout-field">
                    <label htmlFor="checkout-address">ပို့ဆောင်ရမည့် လိပ်စာ</label>
                    <textarea maxLength={300} id="checkout-address" name="address" rows={3} value={values.address} onChange={(event) => edit('address', event.target.value)}
                      autoComplete="street-address" required aria-invalid={Boolean(errors.address)} aria-describedby={errors.address ? 'checkout-address-error' : undefined} />
                    {errors.address && <p id="checkout-address-error" role="alert">{errors.address}</p>}
                  </div>
                </fieldset>
              </section>
            )}
          </form>
        </>
      )}
      {(cart.length > 0 || submitting) && (
        <div className="checkout-bottom-bar">
          {step === 1 ? (
            <Link className="checkout-bottom-bar__back" to="/cart">ပြန်သွားမယ်</Link>
          ) : (
            <button className="checkout-bottom-bar__back" type="button" disabled={submitting} onClick={goBack}>
              {step === 4 ? 'ပြန်စစ်မယ်' : 'ပြန်သွားမယ်'}
            </button>
          )}
          {step === 1 ? (
            <button className="checkout-bottom-bar__primary" type="submit" form="checkout-delivery-form" disabled={checking || quoteAction.pending || (guest && (loadingOptions || optionsError || !zones.length))}>
              {quoteAction.pending ? <LoadingSpinner label="ပို့ဆောင်နိုင်မှု စစ်နေပါတယ်…" inline /> : 'မှန်ကန်ပါတယ်'}
            </button>
          ) : step === 2 ? (
            <button className="checkout-bottom-bar__primary" type="button" disabled={quote === null} onClick={(event) => {
              event.preventDefault()
              setMethods([])
              setStep(3)
            }}>မှန်ကန်ပါတယ်</button>
          ) : step === 3 ? (
            <button className="checkout-bottom-bar__primary" type="submit" form="checkout-payment-form" disabled={!payment || quote === null}>ငွေပေးချေမယ်</button>
          ) : (
            <button className="checkout-bottom-bar__primary" type="button" disabled={submitting || orderAttempt === 'submitting' || !payment || quote === null} onClick={() => { void (navigator.locks ? navigator.locks.request('komin-checkout', { ifAvailable: true }, lock => lock ? placeOrder() : setSubmissionError('အခြားစာမျက်နှာတွင် အော်ဒါတင်နေပါသည်')) : placeOrder()) }}>
              {submitting ? <LoadingSpinner label="အော်ဒါ တင်နေပါတယ်…" inline /> : 'အော်ဒါ တင်မယ်'}
            </button>
          )}
        </div>
      )}
    </section>
  )
}

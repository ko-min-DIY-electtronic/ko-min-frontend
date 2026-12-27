import { type FormEvent, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import Link from '../components/StoreLink'
import { CustomerAuthError, authMessage, customerRequest } from '../auth/customerApi'
import { useCustomerSession } from '../auth/session'
import LoadingSpinner from '../components/LoadingSpinner'
import PageHeading from '../components/PageHeading'
import { getProductRetailPrice, loadProductDetail } from '../data/products'
import { sampleOrders } from '../data/sampleOrders'
import { type CartItem, shoppingItem } from '../store/shoppingItems'
import { useShoppingStore } from '../store/shoppingStore'
import { formatCatalogCurrency } from '../utils/currency'
import './OrderPages.css'

interface OrderSummary {
  courier?: boolean
  status?: string
  id: string
  date: string
  total: number | null
  paymentMethod: string
}

interface OrderDetail extends OrderSummary {
  paidAmount?: number | null
  discount?: number | null
  tax?: number | null
  kbzTradeStatus?: string
  subtotal?: number | null
  baseDeliveryFee?: number | null
  deliveryFee?: number | null
  extraDeliveryFee?: number | null
  checkoutItems?: Pick<CartItem, 'id' | 'quantity'>[]
  items: { name: string; price: number; quantity: number }[]
}

interface ChatMessage {
  id: string
  own: boolean
  date: string
  kind: string
  text: string
}

function useCustomerResource<T>(action: string, scope: string | undefined) {
  const requestKey = scope ? JSON.stringify([scope, action]) : ''
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<{ key: string; data?: T; error?: string }>()
  useEffect(() => {
    if (!requestKey) return
    const controller = new AbortController()

    void customerRequest<T>(action, { signal: controller.signal }).then(
      (data) => { if (!controller.signal.aborted) setResult({ key: requestKey, data }) },
      (error: unknown) => {
        if (!controller.signal.aborted) setResult({
          key: requestKey, error: error instanceof CustomerAuthError ? error.code : 'unavailable',
        })
      },
    )
    return () => controller.abort()
  }, [action, requestKey, attempt])

  return {
    ...(requestKey && result?.key === requestKey ? result : {}),
    reload: () => { setResult(undefined); setAttempt((value) => value + 1) },
  }
}

function Status({ error, retry }: { error?: string; retry: () => void }) {
  if (!error) return <LoadingSpinner label="အချက်အလက် ရယူနေပါတယ်…" />
  if (error === 'order-unavailable') return <p role="status">အမှာစာ မတွေ့ပါ</p>
  return <><p role="alert">အချက်အလက် ရယူလို့ မရသေးပါ</p><button className="account-secondary" type="button" onClick={retry}>ပြန်စမ်းမယ်</button></>
}

const demoOrders: OrderDetail[] = sampleOrders.map((order) => ({
  id: 'demo-' + order.id, date: order.date, total: order.total,
  paymentMethod: '', subtotal: order.total, baseDeliveryFee: 0, items: order.items.map((item) => ({ ...item, price: order.total / item.quantity })),
}))

function ActivityHeader({ title, to, label }: { title: string; to: string; label: string }) {
  return (
    <header className="collection-page__header">
      <Link className="collection-page__back" to={to} aria-label={label}>
        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <path d="M19 12H5m7 7-7-7 7-7" />
        </svg>
      </Link>
      <PageHeading title={title} />
    </header>
  )
}

const orderDateFormat = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Asia/Yangon',
})

function orderTitle(date: string) {
  const time = Date.parse(date)
  return Number.isFinite(time) ? orderDateFormat.format(time) + ' မှ အော်ဒါ' : 'အော်ဒါ အသေးစိတ်'
}

function OrderIcon({ payment = false }: { payment?: boolean }) {
  return <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
    {payment ? <><rect x="3" y="5" width="18" height="12" rx="1" /><circle cx="12" cy="11" r="2.5" />
      <path d="M3 8c2 0 3-1 3-3m12 0c0 2 1 3 3 3M5 20h14" /></>
      : <><rect x="4" y="8" width="16" height="13" rx="2" /><path d="M8 8V6a4 4 0 0 1 8 0v2" /></>}
  </svg>
}

export function OrderHistoryPage() {
  const { session, demoProfile, checking } = useCustomerSession()
  const lookup = useCustomerResource<{ orders: OrderSummary[] }>('orders', session?.user.id)
  const orders = session ? lookup.data?.orders : demoProfile ? demoOrders : undefined
  const { reorderCart, getSnapshot } = useShoppingStore()
  const navigate = useNavigate()
  const active = useRef<AbortController | null>(null)
  const [pendingId, setPendingId] = useState('')
  const [reorderError, setReorderError] = useState('')

  useEffect(() => () => active.current?.abort(), [session?.user.id])

  async function reorder(id: string) {
    if (!session || active.current) return
    const controller = new AbortController()
    active.current = controller
    setPendingId(id)
    setReorderError('')

    try {
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(12000)])
      const { order } = await customerRequest<{ order: OrderDetail }>('orders/' + encodeURIComponent(id), { signal })
      if (order.status !== 'success') throw new CustomerAuthError('order-unavailable')
      const quantities = new Map<string, number>()
      for (const item of order.checkoutItems ?? []) {
        quantities.set(item.id, (quantities.get(item.id) ?? 0) + item.quantity)
      }
      const cart = new Map(getSnapshot().cart.map(item => [item.id, item.quantity]))
      const changes: string[] = []
      const reviewed = await Promise.all([...quantities].map(async ([code, requested]): Promise<CartItem | null> => {
        const product = await loadProductDetail(code, signal)
        const quantity = Math.min(requested, Math.max(0, (product?.stockQuantity ?? 0) - (cart.get(code) ?? 0)))
        if (quantity < requested) changes.push(code + ' · ' + requested + ' → ' + quantity)
        if (!product || !quantity) return null
        return {
          ...shoppingItem(product), quantity, price: getProductRetailPrice(product),
          stockLimit: product.stockQuantity ?? 0, wholesaleTiers: product.wholesaleTiers,
          unitWeight: product.unitWeight ?? undefined, weightUnit: product.weightUnit,
        }
      }))
      const items = reviewed.filter((item): item is CartItem => item !== null)
      if (!items.length) throw new CustomerAuthError('checkout-stock-unavailable')
      if (signal.aborted || (changes.length && !window.confirm(
        changes.join('\n') + '\nလက်ကျန်ရှိသလောက်သာ စျေးခြင်းထဲ ထည့်မလား။'
      ))) return
      const result = await reorderCart(items, signal)
      if (controller.signal.aborted) return
      if (result === 'stock') throw new CustomerAuthError('checkout-stock-unavailable')
      if (result === 'unavailable') {
        setReorderError('စျေးခြင်းထဲ ပစ္စည်းများ မသိမ်းနိုင်သေးပါ။ ပြန်စမ်းပါ။')
        return
      }
      void navigate('/cart')
    } catch (error) {
      if (!controller.signal.aborted) setReorderError(authMessage(error))
    } finally {
      if (active.current === controller) {
        active.current = null
        setPendingId('')
      }
    }
  }

  return (
    <section className="profile-page order-page">
      <ActivityHeader title="အော်ဒါ အနှစ်ချုပ်" to="/profile" label="မိမိအကောင့်သို့ ပြန်မယ်" />
      <div className="order-page__body">
        <h2 className="order-page__subheading">မှာယူထားသော အော်ဒါများ</h2>
        {demoProfile && !session && <p>နမူနာ အမှာစာများ</p>}
        {reorderError && <p className="order-page__error" role="alert">{reorderError}</p>}
        {checking ? <LoadingSpinner label="အကောင့် စစ်ဆေးနေပါတယ်…" />
          : !session && !demoProfile ? <p><Link to="/login">အကောင့်ဝင်မယ်</Link></p>
          : orders ? (
            orders.length ? <ul className="order-history__list">
              {orders.map((order) => (
                <li className="order-history__card" key={order.id}>
                  <h3><span className="order-history__icon"><OrderIcon /></span>{orderTitle(order.date)}</h3>
                  {order.courier && <small>ပို့ခကို ပို့ဆောင်သူထံ ပေးရန်</small>}
                  <div className="order-history__actions">
                    {order.status === 'success' && <button className="account-secondary" type="button" disabled={!session || !!pendingId}
                      onClick={() => { void reorder(order.id) }}>
                      {pendingId === order.id ? <LoadingSpinner inline label="စျေးခြင်းထဲ ထည့်နေပါတယ်…" /> : 'အော်ဒါ ပြန်မှာမယ်'}
                    </button>}
                    <Link className="account-primary" to={'/order-detail/' + encodeURIComponent(order.id)}>အော်ဒါ အသေးစိတ်</Link>
                  </div>
                </li>
              ))}
            </ul> : <p role="status">မှာယူမှု မရှိသေးပါ</p>
          ) : <Status error={lookup.error} retry={lookup.reload} />}
      </div>
    </section>
  )
}

function OrderBreakdown({ order }: { order: OrderDetail }) {
  const subtotal = order.subtotal ?? (order.items.length
    ? order.items.reduce((sum, item) => sum + item.price * item.quantity, 0) : null)
  const delivery = order.baseDeliveryFee ?? order.deliveryFee ?? null
  // Older orders may omit delivery fees, so only show recorded amounts.
  const extra = order.baseDeliveryFee == null ? null : order.extraDeliveryFee
    ?? (order.deliveryFee == null ? null : order.deliveryFee - order.baseDeliveryFee)
  const payment = order.paymentMethod === 'cash-on-delivery' ? 'အိမ်အရောက်ငွေချေ'
    : order.paymentMethod === 'k-pay' ? 'ငွေကြိုရှင်း' : order.paymentMethod || '—'
  const amount = (value: number | null) => value === null ? '—' : formatCatalogCurrency(value)

  return (
    <div className="order-detail__sections">
      <section className="order-detail__card order-detail__payment">
        <h2><OrderIcon payment />ငွေပေးချေမှု</h2>
        <strong>{payment}</strong>
      </section>
      <section className="order-detail__card">
        <h2>ဝယ်ယူထားသောပစ္စည်းများ</h2>
        {order.items.length ? <ul className="order-detail__items">
          {order.items.map(({ name, quantity, price }, index) => (
            <li key={name + index}><span>{quantity} ခု</span><span>{name}</span><strong>{amount(price * quantity)}</strong></li>
          ))}
        </ul> : <p role="status">ပစ္စည်းစာရင်း မရရှိသေးပါ</p>}
      </section>
      <section className="order-detail__card">
        <h2>အော်ဒါ အကျဉ်းချုပ်</h2>
        <dl className="order-detail__totals">
          {order.courier ? (
            <div><dt>ဆိုင်သို့ ပေးပြီးငွေ</dt><dd>{amount(order.paidAmount ?? null)}</dd></div>
          ) : <>
            <div><dt>ပစ္စည်းဖိုး</dt><dd>{amount(subtotal)}</dd></div>
            <div><dt>ပို့ဆောင်ခ</dt><dd>{amount(delivery)}</dd></div>
            {extra !== null && extra > 0 && <div><dt>အပိုဝန်ဆောင်ခ</dt><dd>{amount(extra)}</dd></div>}
            {!!order.discount && <div><dt>လျှော့ငွေ</dt><dd>−{amount(order.discount)}</dd></div>}
            {!!order.tax && <div><dt>အခွန်</dt><dd>{amount(order.tax)}</dd></div>}
          </>}
          <div className="order-detail__total"><dt>{order.courier ? 'ပစ္စည်းဖိုး စုစုပေါင်း' : 'စုစုပေါင်း'}</dt><dd>{amount(order.total)}</dd></div>
        </dl>
        {order.courier && order.status !== 'cancelled' && (
          <p>{order.kbzTradeStatus === 'PAY_SUCCESS' && order.paidAmount === order.total && 'ပစ္စည်းဖိုး ထပ်ပေးရန် မလိုပါ။ '}
            ပစ္စည်းလက်ခံချိန်တွင် ပို့ခနှင့် ဝန်ပိုကြေးရှိပါက ပို့ဆောင်သူထံ တိုက်ရိုက်ပေးချေပါ။</p>
        )}
      </section>
    </div>
  )
}

export function OrderDetailPage() {
  const { orderId = '' } = useParams()
  const { session, demoProfile, checking } = useCustomerSession()
  const validId = /^[a-f\d]{24}$/i.test(orderId)
  const lookup = useCustomerResource<{ order: OrderDetail }>('orders/' + encodeURIComponent(orderId), validId ? session?.user.id : undefined)
  const demo = !session && demoProfile ? demoOrders.find(({ id }) => id === orderId) : undefined
  const order = demo ?? lookup.data?.order

  return (
    <section className="profile-page order-page order-page--detail">
      <ActivityHeader title={order ? orderTitle(order.date) : 'အော်ဒါ အသေးစိတ်'} to="/order-history" label="မှာယူမှုစာရင်းသို့ ပြန်မယ်" />
      <div className="order-page__body">
        {demo && <p>နမူနာ အမှာစာ</p>}
        {order ? <OrderBreakdown order={order} />
          : checking ? <LoadingSpinner label="အကောင့် စစ်ဆေးနေပါတယ်…" />
          : session && validId ? <Status error={lookup.error} retry={lookup.reload} />
          : <p role="status">အမှာစာ မတွေ့ပါ</p>}
      </div>
    </section>
  )
}

export function ChatPage() {
  const { session, demoProfile, checking } = useCustomerSession()
  const chat = useCustomerResource<{ messages: ChatMessage[] }>('chat-messages', session?.user.phoneNumber)
  const [draft, setDraft] = useState('')
  const [sendError, setSendError] = useState(false)
  const [pending, setPending] = useState(false)
  const activeSend = useRef<AbortController | null>(null)

  useEffect(() => () => activeSend.current?.abort(), [session])

  async function send(event: FormEvent) {
    event.preventDefault()
    const message = draft.trim()
    if (!session || !message || activeSend.current) return
    const controller = new AbortController()
    activeSend.current = controller
    setPending(true)
    setSendError(false)
    try {
      await customerRequest('chat-send', { body: { message }, signal: controller.signal })
      if (controller.signal.aborted) return
      setDraft('')
      chat.reload()
    } catch {
      if (!controller.signal.aborted) setSendError(true)
    } finally {
      if (activeSend.current === controller) {
        activeSend.current = null
        if (!controller.signal.aborted) setPending(false)
      }
    }
  }

  return (
    <section className="profile-page">
      <ActivityHeader title="Chat" to="/profile" label="မိမိအကောင့်သို့ ပြန်မယ်" />
      {checking ? <LoadingSpinner label="အကောင့် စစ်ဆေးနေပါတယ်…" /> : !session ? (
        <p>{demoProfile && 'စမ်းသပ်အကောင့်မှ Chat ကို ဖွင့်ရန် '}<Link to="/login">အကောင့်ဝင်မယ်</Link></p>
      ) : (
        <>
          {chat.data ? (
            chat.data.messages.length ? <ul className="account-records chat-messages" aria-label="စကားပြောမှတ်တမ်း">
              {chat.data.messages.map((message) => (
                <li key={message.id} data-own={message.own || undefined}>
                  <strong>{message.own ? 'မိမိ' : 'ဖောက်သည်ဝန်ဆောင်မှု'}</strong>
                  <p>{message.kind === 'text' ? message.text : 'တွဲပို့ထားသော ဖိုင်'}</p>
                </li>
              ))}
            </ul> : <p role="status">စကားပြောမှတ်တမ်း မရှိသေးပါ</p>
          ) : <Status error={chat.error} retry={chat.reload} />}
          {chat.data && <button className="account-secondary" type="button" onClick={chat.reload}>စာများ ပြန်ဖတ်မယ်</button>}
          <form className="account-form chat-compose" onSubmit={send}>
            <label>စာတို<textarea name="message" maxLength={1000} rows={3} value={draft} disabled={pending}
              onChange={(event) => setDraft(event.target.value)} /></label>
            {sendError && <p role="alert" className="account-error">စာပို့လို့ မရသေးပါ</p>}
            <button className="account-primary" type="submit" disabled={pending || !draft.trim()}>{pending ? 'ပို့နေပါတယ်…' : 'စာပို့မယ်'}</button>
          </form>
        </>
      )}
    </section>
  )
}

import { type FormEvent, useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router'
import Link from '../components/StoreLink'
import { CustomerAuthError, customerRequest } from '../auth/customerApi'
import { useCustomerSession } from '../auth/session'
import LoadingSpinner from '../components/LoadingSpinner'
import PageHeading from '../components/PageHeading'
import { sampleOrders } from '../data/sampleOrders'
import { formatCatalogCurrency } from '../utils/currency'

interface OrderSummary {
  id: string
  date: string
  status: string
  total: number | null
  paymentMethod: string
}

interface OrderDetail extends OrderSummary {
  address: string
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
  id: 'demo-' + order.id, date: order.date, status: order.status, total: order.total, address: '',
  paymentMethod: '', items: order.items.map((item) => ({ ...item, price: order.total / item.quantity })),
}))

const orderStatuses: Record<string, string> = {
  pending: 'စောင့်ဆိုင်းနေသည်', confirmed: 'အတည်ပြုပြီး', 'on-delivery': 'ပို့ဆောင်နေဆဲ',
  cancelled: 'ပယ်ဖျက်ပြီး', success: 'ပြီးစီးပြီ', Delivered: 'ပို့ဆောင်ပြီး', 'In Transit': 'ပို့ဆောင်နေဆဲ',
}

function orderStatus(value: string) {
  return Object.hasOwn(orderStatuses, value) ? orderStatuses[value] : value || 'အခြေအနေ မသိရသေးပါ'
}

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

export function OrderHistoryPage() {
  const { session, demoProfile, checking } = useCustomerSession()
  const lookup = useCustomerResource<{ orders: OrderSummary[] }>('orders', session?.user.phoneNumber)
  const orders = session ? lookup.data?.orders : demoProfile ? demoOrders : undefined

  return (
    <section className="profile-page">
      <ActivityHeader title="မှာယူမှု အနှစ်ချုပ်" to="/profile" label="မိမိအကောင့်သို့ ပြန်မယ်" />
      {demoProfile && !session && <p>နမူနာ အမှာစာများ</p>}
      {checking ? <LoadingSpinner label="အကောင့် စစ်ဆေးနေပါတယ်…" />
        : !session && !demoProfile ? <p><Link to="/login">အကောင့်ဝင်မယ်</Link></p>
        : orders ? (
          orders.length ? <ul className="account-records">
            {orders.map((order) => (
              <li key={order.id}>
                <Link className="account-record" to={'/order-detail/' + encodeURIComponent(order.id)}>
                  <strong>{orderStatus(order.status)}</strong>
                  <span>{order.date.slice(0, 10)} · {order.total === null ? 'ဈေးနှုန်း မရရှိသေးပါ' : formatCatalogCurrency(order.total)}</span>
                </Link>
              </li>
            ))}
          </ul> : <p role="status">မှာယူမှု မရှိသေးပါ</p>
        ) : <Status error={lookup.error} retry={lookup.reload} />}
    </section>
  )
}

export function OrderDetailPage() {
  const { orderId = '' } = useParams()
  const { session, demoProfile, checking } = useCustomerSession()
  const validId = /^[a-f\d]{24}$/i.test(orderId)
  const lookup = useCustomerResource<{ order: OrderDetail }>('orders/' + encodeURIComponent(orderId), validId ? session?.user.phoneNumber : undefined)
  const demo = !session && demoProfile ? demoOrders.find(({ id }) => id === orderId) : undefined
  const order = demo ?? lookup.data?.order

  return (
    <section className="profile-page">
      <ActivityHeader title="အမှာစာ အသေးစိတ်" to="/order-history" label="မှာယူမှုစာရင်းသို့ ပြန်မယ်" />
      {order ? (
        <div className="account-record">
          {demo && <strong>နမူနာ အမှာစာ</strong>}
          <strong>{orderStatus(order.status)}</strong>
          <span>{order.date.slice(0, 10)}</span>
          {order.address && <span>လိပ်စာ · {order.address}</span>}
          {order.paymentMethod && <span>ငွေပေးချေမှု · {order.paymentMethod}</span>}
          <ul>{order.items.map(({ name, quantity, price }, index) => <li key={name + index}>{name} · {quantity} ခု · {formatCatalogCurrency(price)}</li>)}</ul>
          {order.total !== null && <strong>စုစုပေါင်း · {formatCatalogCurrency(order.total)}</strong>}
        </div>
      ) : checking ? <LoadingSpinner label="အကောင့် စစ်ဆေးနေပါတယ်…" />
        : session && validId ? <Status error={lookup.error} retry={lookup.reload} />
        : <p role="status">အမှာစာ မတွေ့ပါ</p>}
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

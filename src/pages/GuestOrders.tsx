import { useEffect, useState } from 'react'
import { customerRequest } from '../auth/customerApi'
import Link from '../components/StoreLink'

const states: Record<string, string> = {
  pending: 'အတည်ပြုရန် စောင့်နေသည်', confirmed: 'အတည်ပြုပြီး', 'on-delivery': 'ပို့ဆောင်နေသည်',
  success: 'ပို့ဆောင်ပြီး', cancelled: 'ပယ်ဖျက်ပြီး',
}
type Progress = { id: string; total: number; paidAmount: number; paymentReview: boolean; paymentMethod: string; status: string }

function Receipt({ id, remove }: { id: string; remove: () => void }) {
  const [order, setOrder] = useState<Progress>()
  const [error, setError] = useState(false)
  const [refresh, setRefresh] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    void customerRequest<{ order: Progress }>('guest-status', { body: { orderId: id }, signal: controller.signal })
      .then(({ order }) => {
        if (order.id !== id || !(order.total > 0)) throw Error()
        if (!controller.signal.aborted) { setOrder(order); setError(false) }
      }).catch(() => { if (!controller.signal.aborted) setError(true) })
    return () => controller.abort()
  }, [id, refresh])
  async function forget() {
    if (!window.confirm('ဒီစက်မှ ဖယ်လျှင် နောက်တစ်ကြိမ် ပြန်စစ်၍မရပါ။ ဆိုင်ရှိ အော်ဒါကို မဖျက်ပါ။')) return
    try {
      await customerRequest('guest-forget', { body: { orderId: id } })
      const key = 'komin-guest-order'
      const stored = localStorage.getItem(key)
      if (stored && stored !== 'submitting' && JSON.parse(stored).orderId === id) {
        localStorage.removeItem(key)
        sessionStorage.removeItem(key)
      }
      remove()
    } catch { setError(true) }
  }
  return <section className="checkout-panel">
    <strong>#{id}</strong>
    {error ? <p>ပြန်စစ်၍မရပါ။ အော်ဒါအမှတ်ဖြင့် ဆိုင်သို့ ဆက်သွယ်ပါ။</p>
      : order && <>
        <p>အော်ဒါ · {states[order.status] ?? 'ပြန်စစ်ရန်'}</p>
        <p>ငွေချေမှု · {order.paymentReview ? 'ဆိုင်မှ ပြန်စစ်ရန်'
          : order.status === 'cancelled' ? 'ပယ်ဖျက်ပြီး'
          : order.paidAmount === order.total ? 'ငွေချေပြီး'
          : order.paymentMethod === 'cash-on-delivery' ? 'အိမ်အရောက် ရှင်းရန်' : 'KBZPay စောင့်နေသည်'}</p>
        <p>ပစ္စည်းဖိုး · {order.total.toLocaleString()} MMK</p>
      </>}
    <button type="button" className="account-secondary" onClick={() => setRefresh(n => n + 1)}>ပြန်စစ်မယ်</button>
    <button type="button" className="account-secondary" onClick={() => void forget()}>ဒီစက်မှ ဖယ်မယ်</button>
  </section>
}

export default function GuestOrders() {
  const [ids, setIds] = useState<string[]>([])
  const [open, setOpen] = useState(false)
  const pending = (() => {
    try {
      const value = localStorage.getItem('komin-guest-order')
      return value === 'submitting' || (!!value && !JSON.parse(value).settled)
    } catch { return false }
  })()
  useEffect(() => {
    const controller = new AbortController()
    void customerRequest<{ ids: string[] }>('guest-list', { body: {}, signal: controller.signal })
      .then(data => { if (!controller.signal.aborted) setIds(data.ids) }).catch(() => {})
    return () => controller.abort()
  }, [])
  if (!ids.length && !pending) return null
  return <>
    {pending && <Link className="account-secondary" to="/checkout">မပြီးသေးသော အော်ဒါ ပြန်စစ်မယ်</Link>}
    {!!ids.length && <button type="button" className="account-secondary" aria-expanded={open}
      onClick={() => setOpen(value => !value)}>ဒီစက်မှ အော်ဒါအခြေအနေ</button>}
    {open && ids.map(id => <Receipt key={id} id={id} remove={() => setIds(list => list.filter(item => item !== id))} />)}
  </>
}

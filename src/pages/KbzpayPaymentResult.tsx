import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { CustomerAuthError, customerRequest } from '../auth/customerApi'
import { useCustomerSession } from '../auth/session'
import PageHeading from '../components/PageHeading'
import { useShoppingStore } from '../store/shoppingStore'
import { formatCatalogCurrency } from '../utils/currency'

type PurchasedQuantity = { id: string; quantity: number }
export type PendingKbzpayOrder = {
  orderId: string
  finalAmount: number
  items?: PurchasedQuantity[]
}

type PaymentOrderDetail = {
  id: string
  paymentMethod: string
  status: string
  total: number | null
  kbzTradeStatus?: string
  checkoutItems?: PurchasedQuantity[]
}

type Result = 'checking' | 'pending' | 'paid' | 'paid-cart-pending' | 'cancelled' | 'error' | 'sign-in'

const titles: Record<Result, string> = {
  checking: 'KBZPay ငွေချေမှု စစ်နေပါတယ်',
  pending: 'KBZPay ငွေချေရန် စောင့်ဆိုင်းနေပါတယ်',
  paid: 'KBZPay ငွေချေမှု အတည်ပြုပြီးပါပြီ',
  'paid-cart-pending': 'KBZPay ငွေချေမှု အတည်ပြုပြီးပါပြီ',
  cancelled: 'KBZPay အော်ဒါ ပယ်ဖျက်ထားပါတယ်',
  error: 'KBZPay အခြေအနေ စစ်မရသေးပါ',
  'sign-in': 'အော်ဒါ အခြေအနေ စစ်ရန် အကောင့်ဝင်ပါ',
}

const paidStatuses = new Set(['confirmed', 'on-delivery', 'success'])
const failedStatuses = new Set(['cancelled', 'failed'])
const failedTrades = new Set(['PAY_FAIL', 'PAY_CLOSED', 'PAY_CANCEL', 'PAY_TIMEOUT'])
const pollDelay = 3000
const maxChecks = 21

function forgetPendingOrder(key: string, orderId: string) {
  try {
    const stored = localStorage.getItem(key)
    if (!stored || JSON.parse(stored)?.orderId !== orderId) return
    localStorage.removeItem(key)
    sessionStorage.removeItem(key)
  } catch { /* The cart has its own durable marker for a later reconciliation retry. */ }
}

export default function KbzpayPaymentResult({ pending, orderKey, paymentHref }: {
  pending: PendingKbzpayOrder
  orderKey: string
  paymentHref: string | null
}) {
  const { reconcilePaidOrder } = useShoppingStore()
  const { clear } = useCustomerSession()
  const [result, setResult] = useState<Result>('checking')
  const [run, setRun] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    let checks = 0
    let timer: number | undefined
    let active = false
    let finished = false

    async function check() {
      if (controller.signal.aborted || active || finished || document.visibilityState === 'hidden') return
      active = true
      checks++

      try {
        const { order } = await customerRequest<{ order: PaymentOrderDetail }>(
          'orders/' + encodeURIComponent(pending.orderId), { signal: controller.signal },
        )
        if (controller.signal.aborted) return
        if (order.id !== pending.orderId || order.paymentMethod !== 'k-pay' || order.total !== pending.finalAmount) {
          finished = true
          setResult('error')
          return
        }

        if (failedStatuses.has(order.status) || failedTrades.has(order.kbzTradeStatus ?? '')) {
          finished = true
          forgetPendingOrder(orderKey, pending.orderId)
          setResult('cancelled')
          return
        }

        if (paidStatuses.has(order.status) && (!order.kbzTradeStatus || order.kbzTradeStatus === 'PAY_SUCCESS')) {
          finished = true
          const items = pending.items?.length ? pending.items : order.checkoutItems
          const applied = items?.length
            ? await reconcilePaidOrder(pending.orderId, items, controller.signal)
            : false
          if (controller.signal.aborted) return
          if (applied) forgetPendingOrder(orderKey, pending.orderId)
          setResult(applied ? 'paid' : 'paid-cart-pending')
          return
        }

        if (order.status !== 'pending') {
          finished = true
          setResult('error')
          return
        }
        setResult('pending')
        finished = checks >= maxChecks
        if (!finished && document.visibilityState === 'visible') timer = window.setTimeout(check, pollDelay)
      } catch (failure) {
        if (controller.signal.aborted) return
        finished = true
        setResult(failure instanceof CustomerAuthError && failure.code === 'session-required' ? 'sign-in' : 'error')
      } finally {
        active = false
      }
    }

    function resume() {
      window.clearTimeout(timer)
      void check()
    }

    void check()
    window.addEventListener('pageshow', resume)
    document.addEventListener('visibilitychange', resume)
    return () => {
      controller.abort()
      window.clearTimeout(timer)
      window.removeEventListener('pageshow', resume)
      document.removeEventListener('visibilitychange', resume)
    }
  }, [orderKey, pending, reconcilePaidOrder, run])

  const awaiting = result === 'checking' || result === 'pending' || result === 'error'
  const retry = result === 'pending' || result === 'error' || result === 'paid-cart-pending'

  return (
    <section className="checkout-page checkout-flow">
      <PageHeading title={titles[result]} />
      <div className="checkout-panel checkout-confirmation">
        <p className="checkout-confirmation__reference"><span>အော်ဒါအမှတ်</span><strong>{pending.orderId}</strong>
          <span>ကျသင့်ငွေ</span><strong>{formatCatalogCurrency(pending.finalAmount)}</strong></p>
        {result === 'paid-cart-pending' && <p role="status">ငွေချေပြီးပါပြီ။ စျေးခြင်းကို update လုပ်မရသေးလို့ ပြန်စစ်ပေးပါ။</p>}
        {result === 'cancelled' && <p role="status">စျေးခြင်းထဲက ပစ္စည်းတွေကို ဆက်ဝယ်နိုင်ပါတယ်။</p>}
        {awaiting && paymentHref && (
          <a className="store-button checkout-action" href={paymentHref} target="_blank" rel="noopener noreferrer">KBZPay ဖြင့် ဆက်ငွေချေမယ်</a>
        )}
        {awaiting && !paymentHref && <p role="status">ဒီ tab မှာ KBZPay link မရနိုင်ပါ။ အမှာစာ အခြေအနေကို ဆက်စစ်နိုင်ပါတယ်။</p>}
        {retry && (
          <button className="account-secondary checkout-action" type="button" onClick={() => {
            setResult('checking')
            setRun((current) => current + 1)
          }}>ငွေချေမှု ပြန်စစ်မယ်</button>
        )}
        {result === 'sign-in' && (
          <Link className="store-button checkout-action" to="/login" state={{ returnToCheckout: true }} onClick={clear}>အကောင့်ဝင်မယ်</Link>
        )}
        {(result === 'paid' || result === 'cancelled') && (
          <Link className="store-button checkout-action" to="/cart">စျေးခြင်းသို့ သွားမယ်</Link>
        )}
        <Link className="account-secondary checkout-action" to={'/order-detail/' + pending.orderId}>အမှာစာ အသေးစိတ် ကြည့်မယ်</Link>
      </div>
    </section>
  )
}

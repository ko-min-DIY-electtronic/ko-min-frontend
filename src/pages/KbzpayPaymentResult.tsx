import { useEffect, useState } from 'react'
import { Navigate } from 'react-router'
import Link from '../components/StoreLink'
import { CustomerAuthError, customerRequest } from '../auth/customerApi'
import { useCustomerSession } from '../auth/session'
import PageHeading from '../components/PageHeading'
import { useShoppingStore } from '../store/shoppingStore'
import OrderSuccessPage from './OrderSuccessPage'
import './KbzpayPaymentResult.css'

type PurchasedQuantity = { id: string; quantity: number }
export type PendingKbzpayOrder = {
  orderId: string
  finalAmount: number
  items?: PurchasedQuantity[]
  paymentUrl?: string
  paymentMethod?: string
}

type PaymentOrderDetail = {
  id: string
  paymentMethod: string
  status: string
  total: number | null
  courier?: boolean
  paidAmount?: number | null
  kbzTradeStatus?: string
  paymentReview?: boolean
  checkoutItems?: PurchasedQuantity[]
}

const pendingMessage = {
  title: 'ငွေပေးချေမှု စောင့်ဆိုင်းနေဆဲဖြစ်သည်',
  subtitle: 'သင်၏ ငွေပေးချေမှုကို စစ်ဆေးနေပါသည်။',
}

const messages = {
  checking: pendingMessage,
  pending: pendingMessage,
  confirming: pendingMessage,
  blocked: {
    title: 'KBZPay ကို ဖွင့်မရပါ',
    subtitle: 'မူလအော်ဒါအတွက် KBZPay ကို ပြန်ဖွင့်ပြီး ငွေချေနိုင်ပါတယ်။',
  },
  timeout: {
    title: 'ငွေပေးချေမှု အတည်ပြုချက် မရရှိသေးပါ',
    subtitle: 'ငွေချေပြီးပါက ထပ်မချေဘဲ ခဏစောင့်ပြီး အခြေအနေ ပြန်စစ်ပေးပါ။',
  },
  'paid-cart-pending': {
    title: 'ငွေပေးချေမှု အတည်ပြုပြီးပါပြီ',
    subtitle: 'စျေးခြင်းထဲက ပစ္စည်းစာရင်းကို ပြင်မရသေးပါ။ ငွေထပ်ချေရန် မလိုပါ။',
  },
  cancelled: {
    title: 'ငွေပေးချေမှု မအောင်မြင်ပါ',
    subtitle: 'စျေးခြင်းထဲက ပစ္စည်းတွေကို ပြန်စစ်ပြီး ထပ်မံကြိုးစားနိုင်ပါတယ်။',
  },
  error: {
    title: 'KBZPay အခြေအနေ စစ်မရသေးပါ',
    subtitle: 'ခဏစောင့်ပြီး မူလအော်ဒါကို ပြန်စစ်ပေးပါ။',
  },
  'sign-in': {
    title: 'အော်ဒါ အခြေအနေ စစ်ရန် အကောင့်ဝင်ပါ',
    subtitle: 'အော်ဒါတင်ထားတဲ့ အကောင့်နဲ့ ပြန်ဝင်ပေးပါ။',
  },
}

type Result = Exclude<keyof typeof messages, 'blocked'> | { paidStatus: string; courier?: boolean }

const paidStatuses = new Set(['confirmed', 'on-delivery', 'success'])
const failedStatuses = new Set(['cancelled', 'failed'])
const failedTrades = new Set(['PAY_FAIL', 'PAY_CLOSED', 'PAY_CANCEL', 'PAY_TIMEOUT'])
const pollDelay = 3000
const maxChecks = 21

function rememberSettledOrder(key: string, order: PendingKbzpayOrder) {
  try {
    const stored = localStorage.getItem(key)
    if (!stored || JSON.parse(stored)?.orderId !== order.orderId) return
    // A WebView return can arrive after the original tab already showed the result.
    localStorage.setItem(key, JSON.stringify({ orderId: order.orderId, finalAmount: order.finalAmount, paymentMethod: order.paymentMethod, items: order.items, settled: true }))
    sessionStorage.removeItem(key)
  } catch { /* The cart has its own durable marker for a later reconciliation retry. */ }
}

export default function KbzpayPaymentResult({ pending, orderKey, successPage, blocked, reopen }: {
  pending: PendingKbzpayOrder
  orderKey: string
  successPage: boolean
  blocked: boolean
  reopen?: () => void
}) {
  const guest = orderKey === 'komin-guest-order'
  const cash = pending.paymentMethod === 'cash-on-delivery'
  const { reconcilePaidOrder } = useShoppingStore()
  const { clear } = useCustomerSession()
  const [result, setResult] = useState<Result>('checking')
  const [run, setRun] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    let checks = 0
    let timer: number | undefined
    let active = false
    let stopped = false
    let suspended = document.visibilityState === 'hidden'
    let restartAfterCheck = false
    let retryOnReturn = false

    async function check() {
      if (controller.signal.aborted || active || stopped || suspended || document.visibilityState === 'hidden') return
      active = true
      checks++
      let poll = false

      try {
        const { order } = await customerRequest<{ order: PaymentOrderDetail }>(
          guest ? 'guest-status' : 'orders/' + encodeURIComponent(pending.orderId),
          { ...(guest && { body: { orderId: pending.orderId } }), signal: controller.signal },
        )
        if (controller.signal.aborted) return
        if (order.id !== pending.orderId || order.paymentReview || order.paymentMethod !== (pending.paymentMethod ?? 'k-pay') || order.total !== pending.finalAmount) {
          retryOnReturn = true
          setResult('error')
          return
        }

        if (failedStatuses.has(order.status) || failedTrades.has(order.kbzTradeStatus ?? '')) {
          stopped = true
          rememberSettledOrder(orderKey, pending)
          setResult('cancelled')
          return
        }

        const status = order.status === 'confirm' ? 'confirmed' : order.status
        if (cash ? status === 'pending' || paidStatuses.has(status)
          : paidStatuses.has(status) && (guest || order.kbzTradeStatus === 'PAY_SUCCESS')
            && (!order.courier || order.paidAmount === pending.finalAmount)) {
          const items = pending.items?.length ? pending.items : order.checkoutItems
          const applied = items?.length
            ? await reconcilePaidOrder(pending.orderId, items, controller.signal)
            : false
          if (controller.signal.aborted) return
          stopped = applied
          retryOnReturn = !applied
          if (applied) rememberSettledOrder(orderKey, pending)
          setResult(applied ? { paidStatus: status, courier: order.courier } : 'paid-cart-pending')
          return
        }

        if (order.status !== 'pending') {
          retryOnReturn = true
          setResult('error')
          return
        }
        poll = checks < maxChecks
        if (order.kbzTradeStatus === 'PAY_SUCCESS') {
          setResult(poll ? 'confirming' : 'error')
        } else {
          setResult(poll ? 'pending' : 'timeout')
        }
        retryOnReturn = !poll
      } catch (failure) {
        if (controller.signal.aborted) return
        stopped = failure instanceof CustomerAuthError && failure.code === 'session-required'
        retryOnReturn = !stopped
        setResult(stopped ? 'sign-in' : 'error')
      } finally {
        active = false
        if (!controller.signal.aborted && !stopped && !suspended) {
          if (restartAfterCheck) {
            restartAfterCheck = false
            void check()
          } else if (poll && document.visibilityState === 'visible') {
            timer = window.setTimeout(check, pollDelay)
          }
        }
      }
    }

    function suspend() {
      suspended = true
      window.clearTimeout(timer)
    }

    function resume() {
      if (stopped) return
      if (document.visibilityState === 'hidden') {
        suspend()
        return
      }
      suspended = false
      retryOnReturn = false
      checks = 0
      window.clearTimeout(timer)
      // A response already in flight may describe the state before payment.
      restartAfterCheck = active
      if (!active) void check()
    }

    function onFocus() {
      if (suspended || retryOnReturn) resume()
    }

    function onVisibilityChange() {
      if (document.visibilityState === 'hidden') suspend()
      else onFocus()
    }

    function onPageShow(event: PageTransitionEvent) {
      if (event.persisted) resume()
    }

    void check()
    window.addEventListener('blur', suspend)
    window.addEventListener('focus', onFocus)
    window.addEventListener('pagehide', suspend)
    window.addEventListener('pageshow', onPageShow)
    // The native host can signal a return when its WebView stays visible.
    window.addEventListener('komin:kbzpay-return', resume)
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      controller.abort()
      window.clearTimeout(timer)
      window.removeEventListener('blur', suspend)
      window.removeEventListener('focus', onFocus)
      window.removeEventListener('pagehide', suspend)
      window.removeEventListener('pageshow', onPageShow)
      window.removeEventListener('komin:kbzpay-return', resume)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [orderKey, pending, reconcilePaidOrder, run, guest, cash])

  if (typeof result === 'object') {
    return successPage
      ? <>
          <OrderSuccessPage guest={guest} orderId={pending.orderId} amount={pending.finalAmount} status={result.paidStatus} />
          {result.courier && <p>{cash ? 'ပစ္စည်းလက်ခံချိန်တွင် ပစ္စည်းဖိုး ပေးချေပါ။' : 'ပစ္စည်းဖိုး ထပ်ပေးရန် မလိုပါ။'}  ပို့ခကို ပစ္စည်းလက်ခံချိန်တွင် ပို့ဆောင်သူထံ ပေးပါ။</p>}
        </>
      : <Navigate to="/order-success" replace />
  }

  const display = result === 'pending' && blocked ? 'blocked' : result
  const { title, subtitle } = messages[display]
  const failed = display === 'cancelled'
  const retry = display === 'timeout' || display === 'error' || display === 'paid-cart-pending'
  const waitingForPayment = display === 'pending' || display === 'blocked' || display === 'timeout'
  const paymentLinkMissing = waitingForPayment && !reopen
  const checking = display === 'checking'

  function checkAgain() {
    setResult('checking')
    setRun((current) => current + 1)
  }

  return (
    <section className="payment-result" data-status={display}>
      <div className="payment-result__content">
        <div className="payment-result__icon" aria-hidden="true">
          {checking ? <span className="payment-result__spinner" /> : (
            <svg viewBox="0 0 80 80" width="80" height="80">
              <circle cx="40" cy="40" r="35" fill="currentColor" />
              <path stroke="white" strokeWidth="5" strokeLinecap="round" fill="none"
                d={failed ? 'M28 28l24 24M52 28 28 52'
                  : display === 'paid-cart-pending' ? 'M23 40l11 11 23-24' : 'M40 19v22l15 9'} />
            </svg>
          )}
        </div>
        <div role="status" aria-atomic="true">
          <PageHeading title={title} />
          <p className="payment-result__subtitle">{subtitle}</p>
          {paymentLinkMissing && <p className="payment-result__subtitle">မူလအော်ဒါအတွက် KBZPay လင့်ခ် မရှိတော့ပါ။ အမှာစာအသေးစိတ်မှာ အခြေအနေ ကြည့်နိုင်ပါတယ်။</p>}
        </div>
        {display !== 'sign-in' && (
          <dl className="payment-result__details">
            <div><dt>Order ID</dt><dd>{pending.orderId}</dd></div>
            <div><dt>ပမာဏ</dt><dd>{pending.finalAmount.toLocaleString('en-US')} MMK</dd></div>
          </dl>
        )}
      </div>
      <div className="payment-result__actions">
        {failed && <>
          <Link className="payment-result__button" to="/" replace>ပင်မစာမျက်နှာသို့ သွားမည်</Link>
          <Link className="payment-result__button payment-result__button--outline" to="/cart" replace>ထပ်မံကြိုးစားမည်</Link>
        </>}
        {display === 'sign-in' && (
          <Link className="payment-result__button" to="/login" state={{ returnToCheckout: true }} onClick={clear}>အကောင့်ဝင်မယ်</Link>
        )}
        {retry && (
          <button className="payment-result__button" type="button" onClick={checkAgain}>
            {display === 'paid-cart-pending' ? 'စျေးခြင်း ပြန်ပြင်မယ်' : 'ငွေချေမှု ပြန်စစ်မယ်'}
          </button>
        )}
        {waitingForPayment && reopen && (
          <button className={retry ? 'payment-result__button payment-result__button--outline' : 'payment-result__button'}
            type="button" onClick={reopen}>KBZPay ဖြင့် ဆက်ငွေချေမယ်</button>
        )}
        {!guest && (retry || paymentLinkMissing) && (
          <Link className="payment-result__button payment-result__button--outline" to={'/order-detail/' + pending.orderId}>
            အမှာစာ အသေးစိတ် ကြည့်မယ်
          </Link>
        )}
        {!checking && !failed && display !== 'sign-in' && (
          <Link className="payment-result__button payment-result__button--outline" to="/checkout" replace>
            Checkout သို့ ပြန်မယ်
          </Link>
        )}
      </div>
    </section>
  )
}

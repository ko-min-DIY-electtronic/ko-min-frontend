import Link from '../components/StoreLink'
import PageHeading from '../components/PageHeading'
import { formatCatalogCurrency } from '../utils/currency'

interface OrderSuccessProps {
  orderId: string
  amount: number
  status: string
  guest?: boolean
}

export default function OrderSuccessPage({ orderId, amount, status, guest }: OrderSuccessProps) {
  return (
    <section className="payment-result payment-result--success">
      <div className="payment-result__content">
        <div className="payment-result__icon" aria-hidden="true">
          <svg viewBox="0 0 48 48" width="48" height="48">
            <path d="M6 25l12 12L42 11" fill="none" stroke="white" strokeWidth="4"
              strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <PageHeading title="အော်ဒါ လက်ခံရရှိပါတယ်" />
        <p className="payment-result__thanks">
          အခုလို ဝယ်ယူအားပေးတဲ့အတွက်<br />ကျေးဇူးအများကြီးတင်ရှိပါတယ်။
        </p>
        <div className="payment-result__receipt">
          <strong>Order ID: {orderId}</strong>
          {guest && <span>အော်ဒါအမှတ်ကို သိမ်းထားပါ။ ဒီစက်မှသာ ပြန်စစ်နိုင်ပါသည်။</span>}
          <span>Status: {status}</span>
          <span>Total: {formatCatalogCurrency(amount)}</span>
        </div>
      </div>
      <div className="payment-result__actions">
        <Link className="payment-result__button payment-result__button--outline" to={guest ? '/cart' : '/order-detail/' + orderId}>
          အော်ဒါအသေးစိတ်
        </Link>
        <Link className="payment-result__button" to="/">အခြား ပစ္စည်းတွေကြည့်မယ်</Link>
      </div>
    </section>
  )
}

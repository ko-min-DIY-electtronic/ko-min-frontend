export interface ShippingAddress {
  id: string
  note: string
  address: string
  township: string
  city: string
}

export interface CustomerSession {
  user: { id: string; name: string; phoneNumber: string }
  addresses?: ShippingAddress[]
  expiresAt: number
}

export type DeliveryQuote = ({
  policyVersion: 1
  totalWeight: number
  baseDeliveryFee: number
  additionalWeightCharge: number
  calculatedDeliveryFee: number
} | { policyVersion: 2 }) & {
  deliveryZone: string
  subTotal: number
  finalAmount: number
  prices: { productCode: string; unitPrice: number }[]
  kbzpayOrdersEnabled: boolean
}

export class CustomerAuthError extends Error {
  readonly code: string

  constructor(code: string) {
    super(code)
    this.code = code
  }
}

export const signupPhoneFormatMessage = 'မြန်မာဖုန်းနံပါတ်ကို 09 နောက် ဂဏန်း ၉ လုံး သို့မဟုတ် +959 နောက် ဂဏန်း ၉ လုံးဖြင့် ထည့်ပါ။'

export async function customerRequest<T>(
  action: string,
  { body, signal, method = body ? 'POST' : 'GET' }: {
    body?: Record<string, unknown>
    signal?: AbortSignal
    method?: 'GET' | 'POST'
  } = {},
): Promise<T> {
  const response = await fetch('/api/customer-auth/' + action, {
    method,
    signal,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  const payload = await response.json().catch(() => null)
  if (!response.ok || !payload) {
    throw new CustomerAuthError(typeof payload?.code === 'string' ? payload.code : 'unavailable')
  }

  return payload as T
}

export function authMessage(error: unknown) {
  const code = error instanceof CustomerAuthError ? error.code : 'unavailable'
  switch (code) {
    case 'invalid-credentials': return 'ဖုန်းနံပါတ် သို့မဟုတ် စကားဝှက် မှားနေပါတယ်။'
    case 'incorrect-password': return 'လက်ရှိ လျှို့ဝှက်နံပါတ် မှားနေပါတယ်။'
    case 'inactive-customer': return 'ဤအကောင့်ဖြင့် ဝင်ရောက်မရပါ။ ဝန်ဆောင်မှုသို့ ဆက်သွယ်ပါ။'
    case 'account-exists': return 'ဒီဖုန်းနံပါတ်နဲ့ အကောင့်ရှိပြီးသားပါ။ အကောင့်ဝင်ပါ။'
    case 'invalid-phone-format': return signupPhoneFormatMessage
    case 'expired-code': return 'ကုဒ်သက်တမ်း ကုန်ဆုံးသွားပါပြီ။ ကုဒ်အသစ် တောင်းဆိုပါ သို့မဟုတ် ပြန်စပါ။'
    case 'invalid-code': return 'SMS ကုဒ် မှားနေပါတယ်။ ပြန်စစ်ပြီး ထပ်ကြိုးစားပါ။'
    case 'active-code': return 'ကုဒ်တစ်ခု ပို့ပြီးသား ရှိနေပါတယ်။ ထည့်သွင်းပါ သို့မဟုတ် နောက်တစ်ခု တောင်းဆိုပါ။'
    case 'rate-limited': return 'တောင်းဆိုမှု များနေပါတယ်။ ခဏစောင့်ပြီး ထပ်ကြိုးစားပါ။'
    case 'session-required': return 'အကောင့်သက်တမ်း ကုန်ဆုံးသွားပါပြီ။ ပြန်လည်ဝင်ရောက်ပါ။'
    case 'address-unavailable': return 'သိမ်းထားသော လိပ်စာ ပြောင်းလဲသွားပါတယ်။ ပရိုဖိုင်တွင် စစ်ဆေးပြီး ထပ်ကြိုးစားပါ။'
    case 'invalid-input': return 'ထည့်သွင်းထားသော အချက်အလက်များကို ပြန်စစ်ပြီး ထပ်ကြိုးစားပါ။'
    case 'delivery-unavailable': return 'ဤမြို့နယ်သို့ ပို့ဆောင်၍မရပါ။ အခြားလိပ်စာ ရွေးပါ။'
    case 'checkout-stock-unavailable': return 'စျေးခြင်းထဲက ပစ္စည်းအချို့ မလုံလောက်တော့ပါ။ အရေအတွက် ပြန်စစ်ပါ။'
    case 'checkout-weight-unavailable': return 'ပစ္စည်းအချို့ရဲ့ အလေးချိန်ကို kg ဖြင့် မတွက်နိုင်သေးပါ။ ဆိုင်ကို ဆက်သွယ်ပါ။'
    case 'checkout-unavailable': return 'အော်ဒါ လက်ခံမှုကို ခဏရပ်ထားပါတယ်။ ပြန်စမ်းပါ။'
    case 'checkout-quote-changed': return 'အော်ဒါအချက်အလက် ပြောင်းသွားပါပြီ။ စာမျက်နှာကို ပြန်ဖွင့်ပြီး ထပ်အတည်ပြုပါ။'
    case 'checkout-orders-disabled': return 'KBZPay အော်ဒါတင်ခြင်း မဖွင့်ရသေးပါ။'
    case 'checkout-order-rejected': return 'အော်ဒါတင်၍ မရပါ။ လိပ်စာနဲ့ ပစ္စည်းစာရင်းကို ပြန်စစ်ပါ။'
    case 'checkout-order-unknown': return 'အော်ဒါတင်ပြီးမပြီး အတည်မပြုနိုင်ပါ။ ထပ်မတင်ခင် အမှာစာစာရင်းကို စစ်ပါ။'
    case 'secure-origin-required': return 'အကောင့်အသုံးပြုရန် HTTPS သို့မဟုတ် localhost ဖြင့် ဖွင့်ပါ။'
    default: return 'တောင်းဆိုမှု မအောင်မြင်ပါ။ ထပ်မံကြိုးစားပါ။'
  }
}

function asciiDigits(value: string) {
  return value.replace(/[၀-၉]/g, (digit) => String(digit.charCodeAt(0) - 0x1040))
}

export function normalizePhone(value: string) {
  return asciiDigits(value).replace(/[\s()-]/g, '')
}

export function normalizeOtp(value: string) {
  return asciiDigits(value).replace(/\s/g, '')
}

export function isValidPhone(value: string) {
  return /^\+?\d{7,15}$/.test(normalizePhone(value))
}

export function isValidSignupPhone(value: string) {
  // Match the Myanmar number formats accepted by the signup API.
  return /^(?:\+?95|0)?9\d{9}$/.test(normalizePhone(value))
}

export function formatShippingAddress(address: ShippingAddress) {
  return [address.address, address.township, address.city].join(', ')
}

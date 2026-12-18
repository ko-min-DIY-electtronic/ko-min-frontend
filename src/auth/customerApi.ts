export interface ShippingAddress {
  id: string
  note: string
  address: string
  township: string
  city: string
}

export interface CustomerSession {
  user: { name: string; phoneNumber: string }
  addresses?: ShippingAddress[]
  expiresAt: number
}

export class CustomerAuthError extends Error {
  readonly code: string

  constructor(code: string) {
    super(code)
    this.code = code
  }
}

export async function customerRequest<T>(
  action: string,
  { body, signal, method = body ? 'POST' : 'GET' }: {
    body?: Record<string, string>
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
    case 'inactive-customer': return 'ဤအကောင့်ဖြင့် ဝင်ရောက်မရပါ။ ဖုန်းနံပါတ် အတည်ပြုပါ သို့မဟုတ် ဝန်ဆောင်မှုသို့ ဆက်သွယ်ပါ။'
    case 'expired-code': return 'ကုဒ်သက်တမ်း ကုန်ဆုံးသွားပါပြီ။ ကုဒ်အသစ် တောင်းဆိုပါ သို့မဟုတ် ပြန်စပါ။'
    case 'invalid-code': return 'SMS ကုဒ် မှားနေပါတယ်။ ပြန်စစ်ပြီး ထပ်ကြိုးစားပါ။'
    case 'active-code': return 'ကုဒ်တစ်ခု ပို့ပြီးသား ရှိနေပါတယ်။ ထည့်သွင်းပါ သို့မဟုတ် နောက်တစ်ခု တောင်းဆိုပါ။'
    case 'rate-limited': return 'တောင်းဆိုမှု များနေပါတယ်။ ခဏစောင့်ပြီး ထပ်ကြိုးစားပါ။'
    case 'session-required': return 'အကောင့်သက်တမ်း ကုန်ဆုံးသွားပါပြီ။ ပြန်လည်ဝင်ရောက်ပါ။'
    case 'address-unavailable': return 'သိမ်းထားသော လိပ်စာ ပြောင်းလဲသွားပါတယ်။ ပရိုဖိုင်တွင် စစ်ဆေးပြီး ထပ်ကြိုးစားပါ။'
    case 'invalid-input': return 'ထည့်သွင်းထားသော အချက်အလက်များကို ပြန်စစ်ပြီး ထပ်ကြိုးစားပါ။'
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

export function formatShippingAddress(address: ShippingAddress) {
  return [address.address, address.township, address.city].join(', ')
}

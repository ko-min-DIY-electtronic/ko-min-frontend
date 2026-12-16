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
    case 'invalid-credentials': return 'The phone number or password is incorrect.'
    case 'inactive-customer': return 'This account cannot sign in. Verify your phone number or contact support.'
    case 'expired-code': return 'The code session has expired. Request a new code or start again.'
    case 'invalid-code': return 'The SMS code is incorrect. Check it and try again.'
    case 'active-code': return 'A code is already active. Enter it or request another.'
    case 'rate-limited': return 'Too many requests. Wait a moment and try again.'
    case 'session-required': return 'Your session expired. Log in again.'
    case 'address-unavailable': return 'This saved address changed. Check your profile and try again.'
    case 'invalid-input': return 'Check the information you entered and try again.'
    case 'secure-origin-required': return 'Open the store over HTTPS or on localhost to use your account.'
    default: return 'We could not complete the request. Please try again.'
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

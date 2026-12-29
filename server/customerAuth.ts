import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Plugin } from 'vite'
import { kbzpayRedirectFields, trustedKbzpayPaymentUrl } from '../src/utils/kbzpayUrl.ts'

export const customerAuthPrefix = '/api/customer-auth/'
const cookieName = '__Host-komin-customer'
const postFields = {
  login: ['phoneNumber', 'password'],
  signup: ['userName', 'phoneNumber', 'password', 'confirmPassword'],
} as const

type AuthAction = keyof typeof postFields
type AccountAction = 'profile-name' | 'shipping-address' | 'delete-address' | 'phone-change/start'
  | 'phone-change/resend' | 'phone-change/verify' | 'password-change'
type RecordValue = Record<string, unknown>
type ShippingAddress = { id: string; note: string; address: string; township: string; city: string }
type Session = { user: { id: string; name: string; phoneNumber: string }; addresses: ShippingAddress[]; expiresAt: number }

function record(value: unknown): RecordValue | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? value as RecordValue
    : null
}

function json(res: ServerResponse, status: number, payload: object) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  })
  res.end(JSON.stringify(payload))
}

function setCookie(res: ServerResponse, token: string, seconds: number) {
  res.setHeader('Set-Cookie', cookieName + '=' + token
    + '; Path=/; Max-Age=' + seconds + '; HttpOnly; Secure; SameSite=Strict')
}

function tokenFrom(req: IncomingMessage) {
  const cookies = req.headers.cookie?.split(';') ?? []
  return cookies.find((cookie) => cookie.trim().startsWith(cookieName + '='))
    ?.trim().slice(cookieName.length + 1) ?? ''
}

const opaque = /^[\w-]{43}$/
function guestCookie(req: IncomingMessage, id = '') {
  const prefix = '__Host-komin-guest-' + id + '='
  const value = req.headers.cookie?.split(';').map(v => v.trim()).find(v => v.startsWith(prefix))?.slice(prefix.length)
  return value && opaque.test(value) ? value : ''
}

function setGuestCookie(res: ServerResponse, id: string, key: string, seconds = 2592000) {
  if (seconds && !opaque.test(key)) throw new Error('Missing guest credential')
  res.setHeader('Set-Cookie', '__Host-komin-guest-' + id + '=' + key
    + '; Path=/; Max-Age=' + seconds + '; HttpOnly; Secure; SameSite=Lax')
}

function tokenClaims(token: unknown) {
  if (typeof token !== 'string' || token.length > 2048
    || !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token)) return null

  try {
    const payload = record(JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8')))
    const id = payload?.id
    const seconds = payload?.exp
    if (payload?.role !== 'user' || typeof id !== 'string' || !/^[a-f\d]{24}$/i.test(id)
      || typeof seconds !== 'number' || !Number.isSafeInteger(seconds)) return null

    const expiresAt = seconds * 1000
    return expiresAt > Date.now() ? { id, expiresAt } : null
  } catch {
    return null
  }
}

function trimField(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function shippingFields(data: RecordValue | null) {
  const address = trimField(data?.address)
  const township = trimField(data?.township)
  const city = trimField(data?.city)
  return address && township && city ? { note: trimField(data?.note) || 'Home', address, township, city } : null
}

function ownedAddress(value: unknown, userId: string): ShippingAddress | null {
  const raw = record(value)
  if (!raw || typeof raw._id !== 'string' || !/^[a-f\d]{24}$/i.test(raw._id)) return null

  const owner = typeof raw.userId === 'string' ? raw.userId : record(raw.userId)?._id
  const fields = shippingFields(raw)
  return owner === userId && fields ? { id: raw._id, ...fields } : null
}

function customerProfile(
  profile: RecordValue | null, expiresAt: number, addresses: ShippingAddress[] = [],
): Session | null {
  // Direct signup does not verify the phone. The backend authenticates the token before this runs.
  if (profile?.role !== 'user' || profile.isBanned === true || typeof profile._id !== 'string'
    || typeof profile.userName !== 'string' || typeof profile.phoneNumber !== 'string') return null

  return { user: { id: profile._id, name: profile.userName, phoneNumber: profile.phoneNumber }, addresses, expiresAt }
}

function isLoopback(host: string) {
  return host === 'localhost' || host === '127.0.0.1' || host === '[::1]'
}

function trustedPost(req: IncomingMessage, trustForwardedHttps: boolean) {
  try {
    const origin = new URL(req.headers.origin ?? '')
    if (origin.host.toLowerCase() !== req.headers.host?.toLowerCase()) return false
    const https = (req.socket as { encrypted?: boolean }).encrypted
      || (trustForwardedHttps && req.headers['x-forwarded-proto'] === 'https')
    if (https) return origin.protocol === 'https:'

    const remote = req.socket.remoteAddress
    return origin.protocol === 'http:' && isLoopback(origin.hostname)
      && (remote === '127.0.0.1' || remote === '::1' || remote === '::ffff:127.0.0.1')
  } catch {
    return false
  }
}

async function readJson(req: IncomingMessage) {
  const chunks: Buffer[] = []
  let length = 0
  for await (const chunk of req) {
    const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    length += bytes.length
    if (length > 10_000) return null
    chunks.push(bytes)
  }

  try {
    return record(JSON.parse(Buffer.concat(chunks).toString('utf8')))
  } catch {
    return null
  }
}

function authBody(body: RecordValue | null, action: AuthAction) {
  const result: Record<string, string> = {}
  for (const field of postFields[action]) {
    const value = body?.[field]
    if (typeof value !== 'string' || !value.length) return null
    result[field] = value
  }

  if (!/^\+?\d{7,15}$/.test(result.phoneNumber)) return null
  if (action === 'signup') {
    result.userName = result.userName.trim()
    if (!result.userName || result.password.length < 6 || result.password !== result.confirmPassword) return null
  }

  return result
}

function failureCode(action: AuthAction, status: number, payload: RecordValue | null) {
  if (status === 429) return 'rate-limited'
  if (status === 400 || status === 422) {
    const message = trimField(payload?.message)
    if (/invalid (?:myanmar )?phone\s*number/i.test(message)) return 'invalid-phone-format'
    if (action === 'signup' && /phone\s*number/i.test(message) && /already (?:in use|registered|exists)|duplicate key/i.test(message)) {
      return 'account-exists'
    }
    if (action === 'signup' && /^invalid input data:|^missing required fields/i.test(message)) return 'invalid-input'
  }
  if (action === 'signup' && status === 409) return 'account-exists'
  if (action === 'login' && [400, 401, 403].includes(status)) return 'invalid-credentials'
  return status >= 500 ? 'unavailable' : 'request-failed'
}

export function createCustomerAuthHandler(
  configuredBase: string | undefined,
  localDeliveryWeightStep?: string,
  { trustForwardedHttps = false }: { trustForwardedHttps?: boolean } = {},
) {
  const apiBase = configuredBase?.trim().replace(/\/+$/, '')
  if (localDeliveryWeightStep && localDeliveryWeightStep !== '1' && localDeliveryWeightStep !== '0.5') {
    throw new Error('KOMIN_LOCAL_DELIVERY_WEIGHT_STEP_KG must be 1 or 0.5')
  }
  if (localDeliveryWeightStep === '0.5' && (!apiBase || !isLoopback(new URL(apiBase).hostname))) {
    throw new Error('The half-kilo test rule requires a loopback Komin API URL')
  }
  const deliveryWeightStepKg = localDeliveryWeightStep === '0.5' ? 0.5 : 1
  const accountWrites = new Map<string, Promise<void>>()
  const submittingOrders = new Set<string>()

  async function upstream(path: string, init: RequestInit = {}) {
    if (!apiBase) throw new Error('Missing Komin API URL')

    const target = new URL(apiBase + path)
    if (target.protocol !== 'https:' && !(target.protocol === 'http:' && isLoopback(target.hostname))) {
      throw new Error('Customer API requires HTTPS')
    }

    const response = await fetch(target, {
      ...init,
      headers: { Accept: 'application/json', ...init.headers },
      signal: AbortSignal.timeout(12_000),
      redirect: 'error',
    })
    const payload = record(await response.json().catch(() => null))
    return { response, payload }
  }

  async function sessionFor(token: string): Promise<Session | null> {
    const claims = tokenClaims(token)
    if (!claims) return null

    // Komin verifies the bearer token. Only the profile ID in that token is queried.
    const { response, payload } = await upstream('/user-profile/' + claims.id, {
      headers: { Authorization: 'Bearer ' + token },
    })
    if ([401, 403, 404].includes(response.status)) return null
    if (!response.ok || payload?.success !== true) throw new Error('Komin profile unavailable')

    const data = record(payload.data)
    const profile = record(data?.user)
    if (profile?._id !== claims.id) return null
    const addresses = Array.isArray(data?.userAddressInfo)
      ? data.userAddressInfo.map((address) => ownedAddress(address, claims.id))
        .filter((address) => address !== null).sort((left, right) => left.id.localeCompare(right.id))
      : []

    return customerProfile(profile, claims.expiresAt, addresses)
  }

  async function updateAccount(req: IncomingMessage, res: ServerResponse, action: AccountAction) {
    const token = tokenFrom(req)
    const claims = tokenClaims(token)
    if (!claims) {
      setCookie(res, '', 0)
      json(res, 401, { code: 'session-required' })
      return
    }

    const input = await readJson(req)
    const previous = accountWrites.get(claims.id) ?? Promise.resolve()
    const save = previous.then(() => saveAccount(res, action, token, claims.id, input))
    const tail = save.catch(() => {})
    accountWrites.set(claims.id, tail)
    try {
      await save
    } finally {
      if (accountWrites.get(claims.id) === tail) accountWrites.delete(claims.id)
    }
  }

  async function saveAccount(
    res: ServerResponse, action: AccountAction, token: string, userId: string,
    input: RecordValue | null,
  ) {
    const current = await sessionFor(token)
    if (!current) {
      setCookie(res, '', 0)
      json(res, 401, { code: 'session-required' })
      return
    }

    const headers = { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }
    if (action === 'password-change') {
      const oldPassword = typeof input?.oldPassword === 'string' ? input.oldPassword : ''
      const newPassword = typeof input?.newPassword === 'string' ? input.newPassword : ''
      if (!oldPassword || oldPassword.length > 256 || newPassword.length < 6 || newPassword.length > 128) {
        json(res, 400, { code: 'invalid-input' })
        return
      }
      const check = await upstream('/confirm-old-password', {
        method: 'POST', headers, body: JSON.stringify({ phoneNumber: current.user.phoneNumber, oldPassword }),
      })
      if (check.response.status === 401) {
        json(res, 400, { code: 'incorrect-password' })
        return
      }
      if (!accountWriteSucceeded(res, check.response, check.payload)) return
      const passwordChangeToken = trimField(record(check.payload.data)?.token)
      if (!passwordChangeToken) throw new Error('Missing password change token')
      const update = await upstream('/update-password', {
        method: 'POST', headers, body: JSON.stringify({ passwordChangeToken, newPassword }),
      })
      if (accountWriteSucceeded(res, update.response, update.payload)) json(res, 200, { saved: true })
      return
    }

    if (action === 'phone-change/start' || action === 'phone-change/resend' || action === 'phone-change/verify') {
      await changePhone(res, action, headers, current, userId, input)
      return
    }

    if (action === 'delete-address') {
      const addressId = trimField(input?.addressId)
      if (!current.addresses.some(({ id }) => id === addressId)) {
        json(res, 404, { code: 'address-unavailable' })
        return
      }
      const { response, payload } = await upstream('/addresses/' + encodeURIComponent(addressId), {
        method: 'DELETE', headers,
      })
      if (response.status === 404) {
        json(res, 404, { code: 'address-unavailable' })
        return
      }
      if (!accountWriteSucceeded(res, response, payload)) return
      const addresses = current.addresses.filter(({ id }) => id !== addressId)
      json(res, 200, { session: { ...current, addresses } })
      return
    }

    let update: Session
    let savedAddressId: string | undefined
    if (action === 'profile-name') {
      const userName = trimField(input?.userName)
      if (!userName) {
        json(res, 400, { code: 'invalid-input' })
        return
      }

      const { response, payload } = await upstream('/username-change', {
        method: 'PATCH', headers, body: JSON.stringify({ userName }),
      })
      if (!accountWriteSucceeded(res, response, payload)) return

      const saved = record(record(payload.data)?.user)
      if (saved?._id !== userId || !trimField(saved.userName)) throw new Error('Invalid Komin profile response')
      update = { ...current, user: { ...current.user, name: trimField(saved.userName) } }
    } else {
      const fields = shippingFields(input)
      const addressId = input?.addressId
      if (!fields || (addressId !== undefined && typeof addressId !== 'string')) {
        json(res, 400, { code: 'invalid-input' })
        return
      }
      if (addressId !== undefined && !current.addresses.some(({ id }) => id === addressId)) {
        json(res, 404, { code: 'address-unavailable' })
        return
      }

      if (addressId === undefined && current.addresses.length) {
        const alreadySaved = current.addresses.find((address) =>
          address.note === fields.note && address.address === fields.address
          && address.township === fields.township && address.city === fields.city)
        if (alreadySaved || input?.create !== 'true') {
          json(res, alreadySaved ? 200 : 409, alreadySaved
            ? { session: current, addressId: alreadySaved.id } : { code: 'address-unavailable' })
          return
        }
      }

      const { response, payload } = await upstream(
        addressId ? '/addresses/' + encodeURIComponent(addressId) : '/addresses',
        { method: addressId ? 'PATCH' : 'POST', headers, body: JSON.stringify(fields) },
      )
      if (!accountWriteSucceeded(res, response, payload)) return

      const saved = ownedAddress(payload.data, userId)
      if (!saved || (addressId && saved.id !== addressId)) throw new Error('Invalid Komin shipping response')
      savedAddressId = saved.id
      update = {
        ...current,
        addresses: addressId ? current.addresses.map((address) => address.id === addressId ? saved : address) : [...current.addresses, saved],
      }
    }

    json(res, 200, { session: update, addressId: savedAddressId })
  }

  async function changePhone(
    res: ServerResponse, action: 'phone-change/start' | 'phone-change/resend' | 'phone-change/verify',
    headers: Record<string, string>, current: Session, userId: string, input: RecordValue | null,
  ) {
    const newPhoneNumber = trimField(input?.newPhoneNumber)
    const otpCode = trimField(input?.otpCode)
    if ((action === 'phone-change/start' && !/^\+?\d{7,15}$/.test(newPhoneNumber))
      || (action === 'phone-change/verify' && !/^\d{4,8}$/.test(otpCode))) {
      json(res, 400, { code: 'invalid-input' })
      return
    }
    const body = action === 'phone-change/start' ? { newPhoneNumber }
      : action === 'phone-change/verify' ? { otpCode } : {}
    const { response, payload } = await upstream('/' + action, { method: 'POST', headers, body: JSON.stringify(body) })
    if (action === 'phone-change/verify' && response.status === 400) {
      json(res, 400, { code: 'invalid-code' })
      return
    }
    if (!accountWriteSucceeded(res, response, payload)) return
    const data = record(payload.data)
    if (action !== 'phone-change/verify') {
      const phoneNumber = trimField(data?.newPhoneNumber)
      if (!phoneNumber) throw new Error('Missing phone change target')
      json(res, 200, { phoneNumber })
      return
    }
    const profile = record(data?.user)
    const session = profile?._id === userId ? customerProfile(profile, current.expiresAt, current.addresses) : null
    if (!session) throw new Error('Invalid phone change profile')
    json(res, 200, { session })
  }

  function accountWriteSucceeded(
    res: ServerResponse, response: Response, payload: RecordValue | null,
  ): payload is RecordValue {
    if (response.ok && payload?.success === true) return true

    if (response.status === 401 || response.status === 403) {
      setCookie(res, '', 0)
      json(res, 401, { code: 'session-required' })
    } else if (response.status === 429) {
      json(res, 429, { code: 'rate-limited' })
    } else if (response.status >= 500) {
      json(res, 502, { code: 'unavailable' })
    } else {
      json(res, 400, { code: 'request-failed' })
    }
    return false
  }

  function orderSummary(value: unknown) {
    const item = record(value)
    const id = trimField(item?._id)
    if (!/^[a-f\d]{24}$/i.test(id)) return null
    return {
      id,
      status: trimField(item?.status),
      courier: item?.deliveryPaymentType === 'pay_to_courier',
      date: trimField(item?.createdAt),
      total: nonNegativeAmount(item?.finalAmount) ?? nonNegativeAmount(item?.totalAmount),
      paymentMethod: trimField(item?.paymentMethod),
    }
  }

  function nonNegativeAmount(value: unknown): number | null {
    return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null
  }

  async function guestCheckout(token: string, resource: 'zones' | 'payment-methods' | 'options') {
    const { response, payload } = await upstream('/guest/checkout/' + resource, {
      headers: { Authorization: 'Bearer ' + token },
    })
    const data = record(payload?.data)
    if (response.status === 401) return { error: 'guest-expired' } as const
    if (payload?.code === 'CHECKOUT_PAUSED') return { error: 'checkout-paused' } as const
    if (!response.ok || !payload?.success || data?.policyVersion !== 2) {
      return { error: resource === 'payment-methods' ? 'settings-unavailable' : 'checkout-unavailable' } as const
    }
    const zones = resource === 'payment-methods' ? [] : data.zones
    const methods = resource === 'zones' ? [] : data.methods
    if (!Array.isArray(zones)) return { error: 'checkout-unavailable' } as const
    if (!Array.isArray(methods) || new Set(methods).size !== methods.length ||
      methods.some(m => m !== 'cash-on-delivery' && m !== 'k-pay')) return { error: 'settings-unavailable' } as const
    const reason = data.reason === 'KPAY_UNAVAILABLE' || data.reason === 'ALL_DISABLED' ? data.reason : undefined
    return { methods: methods as string[], reason, zones: zones.flatMap(value => {
      const row = record(value)
      return row && typeof row.city === 'string' && row.city.trim() && typeof row.township === 'string' &&
        row.township.trim() && typeof row._id === 'string' && /^[a-f\d]{24}$/i.test(row._id)
        ? [{ city: row.city, township: row.township, id: row._id }] : []
    }) }
  }

  async function customerMethods() {
    const { response, payload } = await upstream('/switches')
    if (!response.ok || payload?.status !== 'success' || !Array.isArray(payload.data)) return []
    const rows = payload.data.map(record).filter(row => row?.name === 'cod' || row?.name === 'kpay')
    const cod = rows.find(row => row?.name === 'cod')?.value
    const kbz = rows.find(row => row?.name === 'kpay')?.value
    return rows.length === 2 && typeof cod === 'boolean' && typeof kbz === 'boolean'
      ? [...(cod ? ['cash-on-delivery'] : []), ...(kbz && payload.kpayAvailable !== false ? ['k-pay'] : [])] : []
  }

  async function guestAction(req: IncomingMessage, res: ServerResponse, action: string) {
    if (tokenFrom(req)) return json(res, 409, { code: 'session-required' })
    if (action === 'guest-list') {
      const ids = (req.headers.cookie ?? '').split(';').flatMap(pair => {
        const match = /^__Host-komin-guest-([a-f0-9]{24})=[\w-]{43}$/.exec(pair.trim())
        return match ? [match[1]] : []
      })
      return json(res, 200, { ids: [...new Set(ids)].sort().reverse() })
    }
    if (action === 'guest-options' || action === 'guest-zones' || action === 'guest-payment-methods') {
      let key = guestCookie(req)
      if (!key) {
        const { response, payload } = await upstream('/guest/session', { method: 'POST' })
        key = trimField(record(payload?.data)?.token)
        if (!response.ok || !opaque.test(key)) return json(res, 503, { code: 'checkout-unavailable' })
        setGuestCookie(res, '', key, 86300)
      }
      const resource = action === 'guest-zones' ? 'zones' : action === 'guest-payment-methods' ? 'payment-methods' : 'options'
      const options = await guestCheckout(key, resource)
      if (options.error) {
        if (options.error === 'guest-expired') setGuestCookie(res, '', '', 0)
        return json(res, options.error === 'guest-expired' ? 401 : 503, { code: options.error })
      }
      if (resource === 'zones') return json(res, 200, { zones: options.zones })
      if (resource === 'payment-methods') return json(res, 200, { methods: options.methods, reason: options.reason })
      return json(res, 200, options)
    }
    const orderId = trimField((await readJson(req))?.orderId)
    if (!/^[a-f0-9]{24}$/.test(orderId)) return json(res, 400, { code: 'invalid-input' })
    const key = guestCookie(req, orderId)
    if (!key) return json(res, 404, { code: 'unavailable' })
    if (action === 'guest-forget') {
      setGuestCookie(res, orderId, '', 0)
      return json(res, 200, { removed: true })
    }
    const { response, payload } = await upstream('/guest/orders/' + orderId + '/status',
      { headers: { Authorization: 'Bearer ' + key } })
    const data = record(payload?.data)
    if (!response.ok || !payload?.success || data?.orderId !== orderId) return json(res, 404, { code: 'unavailable' })
    return json(res, 200, { order: { id: orderId, total: data.finalAmount, status: data.status,
      paidAmount: data.paidAmount, paymentReview: data.paymentReview === true, paymentMethod: data.paymentMethod,
      courier: true } })
  }

  async function deliveryCheckout(req: IncomingMessage, res: ServerResponse, submit: boolean) {
    const input = await readJson(req)
    const guest = input?.guest === true
    const customer = tokenFrom(req)
    const token = guest ? guestCookie(req) : customer
    const session = !guest && customer ? await sessionFor(customer) : null
    if (!token || (guest ? !!customer : !session)) return json(res, 401, { code: 'session-required' })
    const owner = session?.user.id ?? token
    const areas = guest ? await guestCheckout(token, 'zones') : null
    if (areas?.error) {
      if (areas.error === 'guest-expired') setGuestCookie(res, '', '', 0)
      return json(res, 503, { code: 'checkout-unavailable' })
    }
    const place = areas?.zones.find(z => z.id === input?.addressId)
    const address = guest ? place && { ...place, address: trimField(input?.address) }
      : session?.addresses.find(({ id }) => id === input?.addressId)
    if (!address) {
      json(res, 404, { code: 'address-unavailable' })
      return
    }

    const items = new Map<string, number>()
    if (!Array.isArray(input?.items) || input.items.length < 1 || input.items.length > 50) {
      json(res, 400, { code: 'invalid-input' })
      return
    }
    for (const value of input.items) {
      const item = record(value)
      const code = trimField(item?.productCode)
      const quantity = item?.quantity
      if (!code || code === '.' || code === '..' || code.length > 128 || items.has(code)
        || typeof quantity !== 'number' || !Number.isSafeInteger(quantity) || quantity < 1) {
        json(res, 400, { code: 'invalid-input' })
        return
      }
      items.set(code, quantity)
    }

    const policy = guest ? { response: { ok: true }, payload: { success: true,
      data: { mode: 'pay_to_courier', policyVersion: 2 } } } : await upstream('/checkout/policy', { headers: { Authorization: 'Bearer ' + token } })
    const settings = record(policy.payload?.data)
    const courier = settings?.mode === 'pay_to_courier' && settings.policyVersion === 2
    if (!policy.response.ok || !policy.payload?.success ||
      !(courier || (settings?.mode === 'legacy' && settings.policyVersion === 1))) {
      json(res, 503, { code: 'checkout-unavailable' })
      return
    }
    const policyVersion = courier ? 2 : 1
    const attemptId = trimField(input?.attemptId)
    if (submit && (courier ? input?.policyVersion !== 2 || !/^[a-zA-Z0-9_-]{12,96}$/.test(attemptId)
      : (input?.policyVersion ?? 1) !== 1)) {
      json(res, 409, { code: 'checkout-quote-changed' })
      return
    }
    const query = new URLSearchParams({ city: address.city, township: address.township })
    const matched = guest ? { response: { ok: true, status: 200 },
      payload: { status: 'success', data: { ...place, _id: place?.id, reachable: true } } }
      : await upstream('/delivery/matcher?' + query, { headers: { Authorization: 'Bearer ' + token } })
    const zone = record(matched.payload?.data)
    if (matched.response.status === 404 || zone?.reachable === false) {
      json(res, 404, { code: 'delivery-unavailable' })
      return
    }
    if (matched.response.status === 401 || matched.response.status === 403) {
      json(res, 401, { code: 'session-required' })
      return
    }
    const deliveryZone = trimField(zone?._id)
    if (!matched.response.ok || matched.payload?.status !== 'success' || !/^[a-f\d]{24}$/i.test(deliveryZone)
      || (courier && (zone?.reachable !== true || zone.city !== address.city || zone.township !== address.township))) {
      json(res, 409, { code: 'delivery-unavailable' })
      return
    }

    let totalWeight = 0
    let subTotal = 0
    const products: { stockId: string; quantity: number }[] = []
    const prices: { productCode: string; unitPrice: number }[] = []
    for (const [code, quantity] of items) {
      const { response, payload } = await upstream('/stocks/' + encodeURIComponent(code))
      const stock = record(payload?.data)
      if (response.status === 404 || response.ok && (stock?.onSale !== true || stock.isDeleted === true
        || stock.productCode !== code || typeof stock.stockQuantity !== 'number' || stock.stockQuantity < quantity)) {
        json(res, 409, { code: 'checkout-stock-unavailable' })
        return
      }
      if (!response.ok || payload?.success !== true) throw new Error('Komin stock unavailable')
      const weight = nonNegativeAmount(stock?.unitWeight)
      const unit = trimField(stock?.weightUnit).toLowerCase()
      if (!weight || (unit !== 'kg' && unit !== 'g')) {
        json(res, 422, { code: 'checkout-weight-unavailable' })
        return
      }
      totalWeight += (unit === 'g' ? weight / 1000 : weight) * quantity
      const stockId = trimField(stock?._id)
      const retail = nonNegativeAmount(stock?.retailUnitPrice)
      if (retail === null || !/^[a-f\d]{24}$/i.test(stockId)) throw new Error('Invalid checkout stock data')
      const discount = nonNegativeAmount(stock?.discountPercentage)
      let unitPrice = stock?.isDiscounted === true && discount !== null && discount <= 100
        ? (courier ? retail * (1 - discount / 100) : Math.round(retail * (100 - discount)) / 100) : retail
      let bestThreshold = courier ? 0 : 1
      if (Array.isArray(stock?.wholeSale)) {
        for (const value of stock.wholeSale) {
          const tier = record(value)
          const threshold = tier?.wholeSaleQuantity
          const price = nonNegativeAmount(tier?.wholeSaleUnitPrice)
          if (typeof threshold === 'number' && Number.isSafeInteger(threshold) && (courier ? threshold > bestThreshold : threshold >= bestThreshold)
            && quantity >= Math.max(2, threshold) && price !== null) {
            bestThreshold = threshold
            unitPrice = price
          }
        }
      }
      products.push({ stockId, quantity })
      prices.push({ productCode: code, unitPrice })
      subTotal += unitPrice * quantity
    }

    if (guest) {
      const { response, payload } = await upstream('/guest/checkout/quote', {
        method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ products, deliveryZone }),
      })
      const quote = record(payload?.data)
      const lines = Array.isArray(quote?.items) ? quote.items.map(record) : []
      if (!response.ok || !payload?.success || typeof quote?.subTotal !== 'number' || !products.every((p, i) => {
        const line = lines.find(row => row?.stockId === p.stockId)
        if (!line || line.quantity !== p.quantity || typeof line.unitPrice !== 'number') return false
        prices[i].unitPrice = line.unitPrice
        return true
      })) return json(res, 409, { code: 'checkout-quote-changed' })
      subTotal = quote.subTotal
    }
    // A guest quote depends on the address and cart only. Recheck payment on submit.
    const payments = guest && submit ? await guestCheckout(token, 'payment-methods').catch(() => null) : null
    if (payments?.error === 'guest-expired') setGuestCookie(res, '', '', 0)
    const methods = guest ? payments?.methods ?? [] : await customerMethods()
    const paymentMethod = input?.paymentMethod ?? 'k-pay'
    if (submit && (typeof paymentMethod !== 'string' || !methods.includes(paymentMethod)
      || (!courier && paymentMethod !== 'k-pay'))) {
      return json(res, 409, { code: guest ? 'payment-unavailable' : 'checkout-quote-changed' })
    }
    if (!Number.isFinite(totalWeight)) throw new Error('Invalid delivery weight')
    let delivery
    if (!courier) {
      const baseDeliveryFee = nonNegativeAmount(zone?.deliveryFee)
      const rate = nonNegativeAmount(zone?.additionalWeightCharge)
      if (baseDeliveryFee === null || rate === null) throw new Error('Invalid Komin delivery quote')
      totalWeight = Number(totalWeight.toFixed(9))
      const additionalWeightCharge = Math.ceil(Math.max(0, totalWeight - 2) / deliveryWeightStepKg) * rate
      delivery = { totalWeight, baseDeliveryFee, additionalWeightCharge,
        calculatedDeliveryFee: baseDeliveryFee + additionalWeightCharge }
    }
    subTotal = Math.round(subTotal * 100) / 100
    const finalAmount = delivery ? Math.round((subTotal + delivery.calculatedDeliveryFee) * 100) / 100 : subTotal
    if (!Number.isFinite(finalAmount) || finalAmount <= 0) throw new Error('Invalid checkout total')
    if (!submit) {
      json(res, 200, { quote: { ...delivery, deliveryZone, policyVersion, subTotal, finalAmount, prices, methods: courier ? methods : methods.filter(m => m === 'k-pay') } })
      return
    }

    if (input?.expectedTotal !== finalAmount || (courier ? input.deliveryZone !== deliveryZone
      || input.address !== address.address : input.expectedDeliveryFee !== delivery?.calculatedDeliveryFee)) {
      json(res, 409, { code: 'checkout-quote-changed' })
      return
    }
    if (submittingOrders.has(owner)) {
      json(res, 409, { code: 'checkout-order-unknown' })
      return
    }
    submittingOrders.add(owner)
    try {
      const { response, payload } = await upstream(guest ? '/guest/orders' : '/order', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify(courier ? {
          products, address: address.address, ...(guest ? { recipient: { name: trimField(input?.name),
            phoneNumber: trimField(input?.phone) } } : { addressId: address.id }), policyVersion, attemptId,
          expectedTotal: finalAmount, deliveryZone, platform: 'ecommerce', paymentMethod,
        } : {
          products, address: [address.address, address.township, address.city].join(', '),
          deliveryZone, platform: 'ecommerce', paymentMethod: 'k-pay', delivery,
          subTotal, tax: 0, discount: 0, finalAmount, paidAmount: finalAmount,
        }),
      })
      if (guest && response.status === 422 && payload?.code === 'PAYMENT_DISABLED') {
        return json(res, 409, { code: 'payment-unavailable' })
      }
      if (response.status === 422 && ['CHECKOUT_UPDATE_REQUIRED', 'POLICY_CHANGED', 'PRICE_CHANGED', 'ZONE_UNAVAILABLE', 'PAYMENT_DISABLED', 'STOCK_CHANGED']
        .includes(trimField(payload?.code))) {
        json(res, 409, { code: 'checkout-quote-changed' })
        return
      }
      if ([400, 401, 403, 404, 422, 429].includes(response.status)) {
        json(res, 400, { code: 'checkout-order-rejected' })
        return
      }
      const data = record(payload?.data)
      const orderId = trimField(data?.orderId)
      const orderTotal = nonNegativeAmount(data?.finalAmount) ?? nonNegativeAmount(data?.totalAmount)
      if ((response.status !== 201 && !(courier && response.status === 200))
        || (courier && (data?.deliveryPaymentType !== 'pay_to_courier' || data.paymentMethod !== paymentMethod))
        || payload?.success !== true || !data || (data.status !== 'pending' && !(paymentMethod === 'cash-on-delivery' && data.status === 'confirmed'))
        || !/^[a-f\d]{24}$/i.test(orderId) || orderTotal !== finalAmount) throw new Error('Uncertain order response')

      if (guest) setGuestCookie(res, orderId, trimField(data.trackingToken))
      const kpay = record(data.kpay)
      const paymentUrl = kpay?.result === 'SUCCESS' && trimField(kpay.prepay_id) ? kbzpayPaymentUrl(kpay) : null
      json(res, 201, { order: { orderId, finalAmount, paymentMethod, paymentUrl: paymentUrl ?? undefined } })
    } catch {
      json(res, 502, { code: 'checkout-order-unknown' })
    } finally {
      submittingOrders.delete(owner)
    }
  }

  function kbzpayPaymentUrl(data: RecordValue) {
    const direct = trustedKbzpayPaymentUrl(data.payment_url)
    if (direct) return direct

    const redirect = new URL('https://komindiystore.com/kpay-redirect')
    for (const key of kbzpayRedirectFields) {
      const value = trimField(data[key])
      if (!value) return null
      redirect.searchParams.set(key, value)
    }
    return redirect.href
  }

  async function customerActivity(req: IncomingMessage, res: ServerResponse, action: string) {
    const token = tokenFrom(req)
    const claims = tokenClaims(token)
    if (!claims || !await sessionFor(token)) {
      setCookie(res, '', 0)
      json(res, 401, { code: 'session-required' })
      return
    }
    const headers = { Authorization: 'Bearer ' + token }
    if (action === 'chat-send') {
      const message = trimField((await readJson(req))?.message)
      if (!message || message.length > 1000) {
        json(res, 400, { code: 'invalid-input' })
        return
      }
      const { response, payload } = await upstream('/chat/message', {
        method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ message }),
      })
      if (accountWriteSucceeded(res, response, payload)) json(res, 200, { sent: true })
      return
    }

    if (action === 'chat-messages') {
      const { response, payload } = await upstream('/messages?page=1&limit=20', { headers })
      if (!accountWriteSucceeded(res, response, payload)) return
      const messages = record(payload.data)?.messages
      if (!Array.isArray(messages)) throw new Error('Invalid chat response')
      json(res, 200, { messages: messages.flatMap((value) => {
        const item = record(value)
        const id = trimField(item?._id)
        if (!id || !item) return []
        return [{
          id, own: item.senderModel === 'User', date: trimField(item.createdAt),
          kind: trimField(item.messageType) || 'text',
          text: !item.messageType || item.messageType === 'text' ? trimField(item.message) : '',
        }]
      }).reverse() })
      return
    }

    const { response, payload } = await upstream('/user/orders', { headers })
    if (!accountWriteSucceeded(res, response, payload)) return
    const orders = record(payload.data)?.orders
    if (!Array.isArray(orders)) throw new Error('Invalid orders response')
    const summaries = orders.map(orderSummary).filter((entry) => entry !== null)
    if (action === 'orders') {
      json(res, 200, { orders: summaries })
      return
    }

    const orderId = action.slice('orders/'.length)
    if (!summaries.some(({ id }) => id === orderId)) {
      json(res, 404, { code: 'order-unavailable' })
      return
    }
    const detail = await upstream('/order/' + encodeURIComponent(orderId), { headers })
    if (detail.response.status === 404) {
      json(res, 404, { code: 'order-unavailable' })
      return
    }
    if (!accountWriteSucceeded(res, detail.response, detail.payload)) return
    const data = record(detail.payload.data)
    const owner = record(data?.userId)?._id ?? data?.userId
    const summary = orderSummary(data)
    if (!data || !summary || summary.id !== orderId || owner !== claims.id) {
      json(res, 404, { code: 'order-unavailable' })
      return
    }
    const items = Array.isArray(data.products) ? data.products.flatMap((value) => {
      const item = record(value)
      const name = trimField(item?.name)
      const unit = nonNegativeAmount(item?.unitPrice)
      const discount = item?.isDiscounted ? nonNegativeAmount(item?.discountPercentage) : 0
      const price = unit !== null && discount !== null && discount <= 100 ? unit * (1 - discount / 100) : null
      const quantity = nonNegativeAmount(item?.quantity)
      return name && price !== null && quantity ? [{ name, price, quantity }] : []
    }) : []
    const checkoutItems = Array.isArray(data.products) ? data.products.flatMap((value) => {
      const item = record(value)
      const id = trimField(item?.productCode)
      const quantity = item?.quantity
      return id && typeof quantity === 'number' && Number.isSafeInteger(quantity) && quantity > 0 ? [{ id, quantity }] : []
    }) : []
    const delivery = record(data.delivery)
    json(res, 200, { order: {
      ...summary, address: trimField(data.address), items, checkoutItems,
      subtotal: nonNegativeAmount(data.subTotal) ?? nonNegativeAmount(data.subtotal),
      baseDeliveryFee: nonNegativeAmount(delivery?.baseDeliveryFee),
      deliveryFee: nonNegativeAmount(delivery?.calculatedDeliveryFee),
      extraDeliveryFee: nonNegativeAmount(delivery?.additionalWeightCharge),
      paidAmount: nonNegativeAmount(data.paidAmount),
      discount: nonNegativeAmount(data.discount),
      tax: nonNegativeAmount(data.tax),
      kbzTradeStatus: trimField(data.kbz_trade_status),
    } })
  }

  async function handle(req: IncomingMessage, res: ServerResponse, action: string) {
    if (action === 'delivery-locations' && req.method === 'GET') {
      const token = tokenFrom(req)
      if (!tokenClaims(token)) {
        setCookie(res, '', 0)
        json(res, 401, { code: 'session-required' })
        return
      }

      const { response, payload } = await upstream('/delivery', {
        headers: { Authorization: 'Bearer ' + token },
      })
      if (response.status === 401 || response.status === 403) {
        setCookie(res, '', 0)
        json(res, 401, { code: 'session-required' })
        return
      }
      if (!response.ok || payload?.status !== 'success' || !Array.isArray(payload.data)) {
        json(res, 502, { code: 'unavailable' })
        return
      }
      const locations = payload.data.flatMap((value) => {
        const entry = record(value)
        const city = trimField(entry?.city)
        const township = trimField(entry?.township)
        return city && township ? [{ city, township }] : []
      })
      json(res, 200, { locations })
      return
    }
    if (action === 'session' && req.method === 'GET') {
      const token = tokenFrom(req)
      const session = token ? await sessionFor(token) : null
      if (token && !session) setCookie(res, '', 0)
      json(res, 200, { session })
      return
    }

    if (req.method === 'GET' && (action === 'orders' || /^orders\/[a-f\d]{24}$/i.test(action) || action === 'chat-messages')) {
      await customerActivity(req, res, action)
      return
    }
    if (req.method !== 'POST') {
      json(res, 405, { code: 'request-failed' })
      return
    }
    if (!trustedPost(req, trustForwardedHttps)) {
      json(res, 403, { code: 'secure-origin-required' })
      return
    }
    if (['guest-options', 'guest-zones', 'guest-payment-methods', 'guest-status', 'guest-forget', 'guest-list'].includes(action)) {
      await guestAction(req, res, action)
      return
    }
    if (action === 'checkout-methods') {
      const token = tokenFrom(req)
      if (!token || !await sessionFor(token)) return json(res, 401, { code: 'session-required' })
      return json(res, 200, { methods: await customerMethods() })
    }
    if (action === 'logout') {
      setCookie(res, '', 0)
      json(res, 200, { session: null })
      return
    }
    if (req.headers['content-type']?.split(';')[0] !== 'application/json') {
      json(res, 415, { code: 'request-failed' })
      return
    }
    if (action === 'checkout-attempt') {
      const input = await readJson(req)
      const guest = input?.guest === true
      const token = guest ? !tokenFrom(req) && guestCookie(req) : tokenFrom(req)
      const attemptId = trimField(input?.attemptId)
      if (!token || !/^[a-zA-Z0-9_-]{12,96}$/.test(attemptId)) {
        json(res, 400, { code: 'invalid-input' })
        return
      }
      const { response, payload } = await upstream((guest ? '/guest' : '') + '/checkout/attempt/' + attemptId,
        { headers: { Authorization: 'Bearer ' + token } })
      const data = record(payload?.data)
      const orderId = trimField(data?.orderId)
      if (!response.ok || !payload?.success || !data || !['cash-on-delivery', 'k-pay'].includes(trimField(data.paymentMethod))
        || data.deliveryPaymentType !== 'pay_to_courier' || !/^[a-f\d]{24}$/i.test(orderId)
        || !data.finalAmount || data.finalAmount !== input?.expectedTotal) {
        json(res, 409, { code: 'checkout-order-unknown' })
        return
      }
      if (guest) setGuestCookie(res, orderId, trimField(data.trackingToken))
      json(res, 200, { order: { orderId, finalAmount: data.finalAmount, paymentMethod: data.paymentMethod } })
      return
    }
    if (action === 'delivery-quote' || action === 'checkout-order') {
      await deliveryCheckout(req, res, action === 'checkout-order')
      return
    }
    if (action === 'chat-send') {
      await customerActivity(req, res, action)
      return
    }
    if (action === 'profile-name' || action === 'shipping-address' || action === 'delete-address'
      || action === 'phone-change/start' || action === 'phone-change/resend'
      || action === 'phone-change/verify' || action === 'password-change') {
      await updateAccount(req, res, action)
      return
    }
    if (!Object.hasOwn(postFields, action)) {
      json(res, 404, { code: 'request-failed' })
      return
    }

    const endpoint = action as AuthAction
    const body = authBody(await readJson(req), endpoint)
    if (!body) {
      json(res, 400, { code: 'invalid-input' })
      return
    }

    const { response, payload } = await upstream('/' + endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })

    if (!response.ok || payload?.success !== true) {
      const code = failureCode(endpoint, response.status, payload)
      const status = code === 'unavailable' ? 502 : code === 'rate-limited' ? 429 : code === 'account-exists' ? 409 : 400
      json(res, status, { code })
      return
    }

    if (endpoint === 'signup') {
      json(res, 200, { phoneNumber: body.phoneNumber })
      return
    }

    const data = record(payload.data)
    const token = data?.token
    const claims = tokenClaims(token)
    if (typeof token !== 'string' || !claims) throw new Error('Invalid customer token')

    const session = await sessionFor(token)
    if (!session) {
      json(res, 403, { code: 'inactive-customer' })
      return
    }

    setCookie(res, token, Math.max(0, Math.floor((session.expiresAt - Date.now()) / 1000)))
    json(res, 200, { session })
  }

  return async function customerAuth(req: IncomingMessage, res: ServerResponse, action: string) {
    try {
      await handle(req, res, action)
    } catch {
      if (!res.headersSent) json(res, 502, { code: 'unavailable' })
    }
  }
}

export function customerAuthPlugin(
  configuredBase: string | undefined,
  localDeliveryWeightStep?: string,
): Plugin {
  const handle = createCustomerAuthHandler(configuredBase, localDeliveryWeightStep)

  function middleware(req: IncomingMessage, res: ServerResponse, next: () => void) {
    const path = req.url?.split('?')[0] ?? ''
    if (!path.startsWith(customerAuthPrefix)) {
      next()
      return
    }

    void handle(req, res, path.slice(customerAuthPrefix.length))
  }

  return {
    name: 'komin-customer-auth',
    configureServer(server) {
      server.middlewares.use(middleware)
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware)
    },
  }
}

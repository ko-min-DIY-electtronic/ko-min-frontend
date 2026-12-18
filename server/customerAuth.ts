import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Plugin } from 'vite'

const prefix = '/api/customer-auth/'
const cookieName = '__Host-komin-customer'
const postFields = {
  login: ['phoneNumber', 'password'],
  'otp-signup': ['userName', 'phoneNumber', 'password'],
  'verify-otp': ['phoneNumber', 'otpCode'],
  'resend-otp': ['phoneNumber'],
  'forgot-password': ['phoneNumber'],
  'resend-reset-otp': ['phoneNumber'],
  'reset-password': ['phoneNumber', 'otpCode', 'newPassword'],
} as const

type AuthAction = keyof typeof postFields
type AccountAction = 'profile-name' | 'shipping-address' | 'delete-address' | 'phone-change/start'
  | 'phone-change/resend' | 'phone-change/verify' | 'password-change'
type RecordValue = Record<string, unknown>
type ShippingAddress = { id: string; note: string; address: string; township: string; city: string }
type Session = { user: { name: string; phoneNumber: string }; addresses: ShippingAddress[]; expiresAt: number }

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
  if (profile?.role !== 'user' || profile.isVerified !== true || profile.isBanned === true
    || typeof profile.userName !== 'string' || typeof profile.phoneNumber !== 'string') return null

  return { user: { name: profile.userName, phoneNumber: profile.phoneNumber }, addresses, expiresAt }
}

function isLoopback(host: string) {
  return host === 'localhost' || host === '127.0.0.1' || host === '[::1]'
}

function trustedPost(req: IncomingMessage) {
  try {
    const origin = new URL(req.headers.origin ?? '')
    if (origin.host.toLowerCase() !== req.headers.host?.toLowerCase()) return false
    if ((req.socket as { encrypted?: boolean }).encrypted) return origin.protocol === 'https:'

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
  if ('otpCode' in result && !/^\d+$/.test(result.otpCode)) return null
  if (action === 'otp-signup' && (!result.userName.trim() || result.password.length < 6)) return null
  if (action === 'reset-password' && result.newPassword.length < 6) return null

  return result
}

function failureCode(action: AuthAction, status: number, payload: RecordValue | null) {
  const message = typeof payload?.message === 'string' ? payload.message.toLowerCase() : ''
  if (status === 429) return 'rate-limited'
  if (/no active|not found or.*expired|otp (?:has |session )?expired|session not found or expired/.test(message)) {
    return 'expired-code'
  }
  if (message.includes('already active')) return 'active-code'
  if (message.includes('invalid otp')) return 'invalid-code'
  if (action === 'login' && [400, 401, 403].includes(status)) return 'invalid-credentials'
  return status >= 500 ? 'unavailable' : 'request-failed'
}

export function customerAuthPlugin(configuredBase: string | undefined): Plugin {
  const apiBase = configuredBase?.trim().replace(/\/+$/, '')
  const accountWrites = new Map<string, Promise<void>>()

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
      date: trimField(item?.createdAt),
      total: nonNegativeAmount(item?.finalAmount) ?? nonNegativeAmount(item?.totalAmount),
      paymentMethod: trimField(item?.paymentMethod),
    }
  }

  function nonNegativeAmount(value: unknown): number | null {
    return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null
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
      const price = nonNegativeAmount(item?.unitPrice)
      const quantity = nonNegativeAmount(item?.quantity)
      return name && price !== null && quantity ? [{ name, price, quantity }] : []
    }) : []
    json(res, 200, { order: { ...summary, address: trimField(data.address), items } })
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
    if (!trustedPost(req)) {
      json(res, 403, { code: 'secure-origin-required' })
      return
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
      json(res, code === 'unavailable' ? 502 : response.status === 429 ? 429 : 400, { code })
      return
    }

    if (endpoint !== 'login' && endpoint !== 'verify-otp') {
      json(res, 200, { phoneNumber: body.phoneNumber })
      return
    }

    const data = record(payload.data)
    const token = data?.token
    const claims = tokenClaims(token)
    if (typeof token !== 'string' || !claims) throw new Error('Invalid customer token')

    const session = endpoint === 'verify-otp'
      ? customerProfile(record(data?.user), claims.expiresAt)
      : await sessionFor(token)
    if (!session) {
      json(res, 403, { code: 'inactive-customer' })
      return
    }

    setCookie(res, token, Math.max(0, Math.floor((session.expiresAt - Date.now()) / 1000)))
    json(res, 200, { session })
  }

  function middleware(req: IncomingMessage, res: ServerResponse, next: () => void) {
    const path = req.url?.split('?')[0] ?? ''
    if (!path.startsWith(prefix)) {
      next()
      return
    }

    void handle(req, res, path.slice(prefix.length)).catch(() => {
      if (!res.headersSent) json(res, 502, { code: 'unavailable' })
    })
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

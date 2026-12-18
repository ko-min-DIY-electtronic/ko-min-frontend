export const kbzpayRedirectFields = ['appid', 'merch_code', 'nonce_str', 'prepay_id', 'timestamp', 'sign'] as const

export function trustedKbzpayPaymentUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null
  try {
    const url = new URL(value)
    if (url.username || url.password) return null
    if (url.origin === 'https://static.kbzpay.com' && url.pathname.startsWith('/pgw/pwa/')) return url.href

    if (url.origin === 'https://komindiystore.com' && url.pathname === '/kpay-redirect'
      && !url.hash && url.searchParams.size === kbzpayRedirectFields.length
      && kbzpayRedirectFields.every((field) => url.searchParams.get(field)?.trim())) return url.href
  } catch {
    return null
  }
  return null
}

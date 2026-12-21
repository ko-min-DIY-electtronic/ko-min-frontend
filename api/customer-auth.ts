import type { IncomingMessage, ServerResponse } from 'node:http'
import { createCustomerAuthHandler, customerAuthPrefix } from '../server/customerAuth.ts'

const handle = createCustomerAuthHandler(
  process.env.VITE_API_BASE_URL,
  process.env.KOMIN_KBZPAY_ORDER_ENABLED === 'true',
  process.env.KOMIN_LOCAL_DELIVERY_WEIGHT_STEP_KG,
  // Vercel terminates TLS before forwarding the request to the Node.js function.
  { trustForwardedHttps: true },
)

export default async function customerAuth(req: IncomingMessage, res: ServerResponse) {
  const url = new URL(req.url ?? '/', 'http://localhost')
  const actions = url.searchParams.getAll('__customerAction')
  const action = url.pathname.startsWith(customerAuthPrefix)
    ? url.pathname.slice(customerAuthPrefix.length)
    : actions.length === 1 ? actions[0] : ''

  if (!action) {
    res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
    res.end(JSON.stringify({ code: 'request-failed' }))
    return
  }

  await handle(req, res, action)
}

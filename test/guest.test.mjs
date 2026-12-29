import test from 'node:test'
import assert from 'node:assert/strict'
import { createCustomerAuthHandler } from '../server/customerAuth.ts'

const id = n => String(n).repeat(24)
const session = 'a'.repeat(43)
const tracking = 'b'.repeat(43)
for (const guest of [true, false]) for (const cod of [false, true]) for (const kpay of [false, true]) {
  test(`web guest=${guest} COD=${cod} KBZ=${kpay}`, async t => {
    const methods = [cod && 'cash-on-delivery', kpay && 'k-pay'].filter(Boolean)
    const zone = { _id: id(3), reachable: true, city: 'A', township: 'B' }
    const claims = Buffer.from(JSON.stringify({ id: id(1), role: 'user', exp: 4102444800 })).toString('base64url')
    const cookies = new Map(guest ? [] : [['__Host-komin-customer', 'a.' + claims + '.b']])
    const handle = createCustomerAuthHandler('https://mock.invalid')
    let order, count = 0, kpayAvailable = true
    const calls = []
    let unavailable = false, revoked = false
    t.mock.method(globalThis, 'fetch', async (url, init) => {
      const ok = data => Response.json({ success: true, data })
      const path = url.pathname
      calls.push(path)
      if (path === '/guest/checkout/payment-methods' && unavailable) {
        return Response.json({ success: false, code: 'SETTINGS_UNAVAILABLE' }, { status: 503 })
      }
      if (path === '/guest/orders' && revoked) {
        return Response.json({ success: false, code: 'PAYMENT_DISABLED' }, { status: 422 })
      }
      if (path === '/guest/session') return ok({ token: session })
      if (path.startsWith('/guest/')) assert.equal(init.headers.Authorization,
        'Bearer ' + (path.endsWith('/status') ? tracking : session))
      if (path === '/guest/checkout/zones') return ok({ policyVersion: 2, zones: [zone] })
      if (path === '/guest/checkout/payment-methods') {
        return ok({ policyVersion: 2, methods, reason: methods.length ? undefined : 'ALL_DISABLED' })
      }
      if (path === '/guest/checkout/options') return ok({ policyVersion: 2, methods, zones: [zone] })
      if (path === '/guest/checkout/quote') return ok({ items: [{ stockId: id(4), unitPrice: 1000, quantity: 2 }], subTotal: 2000 })
      if (path === '/switches') return Response.json({ status: 'success', kpayAvailable, data: [{ name: 'cod', value: cod }, { name: 'kpay', value: kpay }] })
      if (path === '/user-profile/' + id(1)) return ok({
        user: { _id: id(1), userName: 'Test', phoneNumber: '09000000000', role: 'user' },
        userAddressInfo: [{ ...zone, address: 'Road', userId: id(1) }],
      })
      if (path === '/checkout/policy') return ok({ mode: 'pay_to_courier', policyVersion: 2 })
      if (path === '/delivery/matcher') return Response.json({ status: 'success', data: zone })
      if (path === '/stocks/LED') return ok({ _id: id(4), stockQuantity: 5, onSale: true, productCode: 'LED',
        unitWeight: 1, weightUnit: 'kg', retailUnitPrice: 1000 })
      if (path === (guest ? '/guest/orders' : '/order')) {
        const body = JSON.parse(init.body)
        count++
        assert.equal(body.recipient?.name, guest ? 'Guest' : undefined)
        assert.equal(body.paidAmount, undefined)
        order = { orderId: id(5), paymentMethod: body.paymentMethod, deliveryPaymentType: 'pay_to_courier',
          status: !guest && body.paymentMethod === 'cash-on-delivery' ? 'confirmed' : 'pending',
          finalAmount: 2000, trackingToken: tracking }
        return ok(order)
      }
      if (path.includes('/attempt/') || path.endsWith('/status')) return ok(order)
      throw Error('unexpected route ' + path)
    })
    async function call(action, input = {}, origin = 'http://localhost') {
      const req = { method: 'POST', headers: { origin, host: 'localhost', 'content-type': 'application/json',
        cookie: [...cookies].map(([k,v]) => k + '=' + v).join('; ') }, socket: { remoteAddress: '127.0.0.1' },
        async *[Symbol.asyncIterator]() { yield JSON.stringify(input) } }
      let result
      await handle(req, { writeHead(status, headers) { assert.equal(headers['Cache-Control'], 'no-store') },
        setHeader(name, value) {
          assert.match(value, /HttpOnly; Secure; SameSite=Lax/)
          const [key, token] = value.split(';')[0].split('=')
          cookies.set(key, token)
        }, end(value) { result = JSON.parse(value) } }, action)
      assert.ok(!JSON.stringify(result).includes(tracking) && !JSON.stringify(result).includes(session))
      return result
    }
    assert.equal((await call('guest-options', {}, 'https://bad.invalid')).code, 'secure-origin-required')
    if (guest) {
      assert.equal((await call('guest-zones')).zones[0].id, id(3))
      assert.deepEqual(calls, ['/guest/session', '/guest/checkout/zones'])
      unavailable = true
      assert.equal((await call('guest-payment-methods')).code, 'settings-unavailable')
      unavailable = false
      const payments = await call('guest-payment-methods')
      assert.deepEqual(payments.methods, methods)
      if (!methods.length) assert.equal(payments.reason, 'ALL_DISABLED')
      assert.deepEqual(calls.slice(2), ['/guest/checkout/payment-methods', '/guest/checkout/payment-methods'])
      assert.deepEqual((await call('guest-options')).methods, methods)
    }
    const draft = { guest, addressId: id(3), deliveryZone: id(3), address: 'Road', name: 'Guest',
      phone: '09000000000', items: [{ productCode: 'LED', quantity: 2 }], policyVersion: 2, expectedTotal: 2000 }
    calls.length = 0
    unavailable = true
    const { quote } = await call('delivery-quote', draft)
    assert.deepEqual(quote.methods, guest ? [] : methods)
    if (guest) {
      assert.equal(quote.finalAmount, 2000)
      assert.deepEqual(calls, ['/guest/checkout/zones', '/stocks/LED', '/guest/checkout/quote'])
      const submit = { ...draft, paymentMethod: methods[0] ?? 'k-pay', attemptId: 'fail_before_submit' }
      assert.equal((await call('checkout-order', submit)).code, 'payment-unavailable')
      assert.ok(!calls.includes('/guest/orders'))
      unavailable = false
      if (methods.length) {
        revoked = true
        assert.equal((await call('checkout-order', submit)).code, 'payment-unavailable')
        revoked = false
        assert.ok(calls.includes('/guest/orders'))
      }
      assert.equal(count, 0)
    }
    for (const paymentMethod of ['cash-on-delivery','k-pay']) {
      const body = { ...draft, paymentMethod, attemptId: 'test_attempt_' + paymentMethod }
      const result = await call('checkout-order', body)
      if (!methods.includes(paymentMethod)) { assert.equal(result.code, guest ? 'payment-unavailable' : 'checkout-quote-changed'); continue }
      assert.equal(result.order.paymentMethod, paymentMethod)
      assert.equal((await call('checkout-attempt', body)).order.orderId, id(5))
      if (guest) {
        assert.equal((await call('guest-status', { orderId: id(5) })).order.paymentMethod, paymentMethod)
        assert.deepEqual((await call('guest-list')).ids, [id(5)])
        await call('guest-forget', { orderId: id(5) })
        assert.deepEqual((await call('guest-list')).ids, [])
        assert.equal((await call('guest-status', { orderId: id(5) })).code, 'unavailable')
      }
    }
    assert.equal(count, methods.length)
    if (!guest) {
      kpayAvailable = false
      assert.deepEqual((await call('checkout-methods')).methods, methods.filter(m => m !== 'k-pay'))
      assert.equal((await call('checkout-order', { ...draft, paymentMethod: 'k-pay', attemptId: 'unavailable_kpay' })).code, 'checkout-quote-changed')
      assert.equal(count, methods.length)
    }
  })
}

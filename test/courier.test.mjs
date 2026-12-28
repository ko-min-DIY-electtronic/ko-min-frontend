import { trustedKbzpayPaymentUrl } from '../src/utils/kbzpayUrl.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createCustomerAuthHandler } from '../server/customerAuth.ts'

test('web quote, old tab, goods-only checkout and timeout lookup use the same policy', async t => {
  const user = { _id: '1'.repeat(24), userName: 'Test', role: 'user', phoneNumber: '0000000' }
  const address = { _id: '2'.repeat(24), city: 'X', township: 'Y', address: 'Street', userId: user._id }
  const zone = { _id: '3'.repeat(24), city: 'X', township: 'Y', reachable: true }
  const product = { _id: '4'.repeat(24), productCode: 'LED', stockQuantity: 10, onSale: true, unitWeight: 1,
    weightUnit: 'kg', retailUnitPrice: 1000, isDiscounted: true, discountPercentage: 5,
    wholeSale: [{ wholeSaleQuantity: 5, wholeSaleUnitPrice: 900 }] }
  const saved = { orderId: '5'.repeat(24), finalAmount: 6300, status: 'pending',
    paymentMethod: 'k-pay', deliveryPaymentType: 'pay_to_courier' }
  const posts = []
  let courier = false
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    const path = url.pathname
    const ok = data => Response.json({ success: true, data })
    if (path === '/user-profile/' + user._id) return ok({ user, userAddressInfo: [address] })
    if (path === '/switches') return Response.json({ status: 'success', data: [{ name: 'cod', value: true }, { name: 'kpay', value: true }] })
    if (path === '/checkout/policy') return ok(courier ? { mode: 'pay_to_courier', policyVersion: 2 }
      : { mode: 'legacy', policyVersion: 1 })
    if (path === '/delivery/matcher') return Response.json({ status: 'success',
      data: courier ? zone : { ...zone, deliveryFee: 3000, additionalWeightCharge: 1000 } })
    if (path === '/stocks/LED') return ok(product)
    const details = { ...saved, _id: saved.orderId, userId: user._id, status: 'confirmed',
      products: [{ name: 'Lamp', productCode: 'LED', unitPrice: 900, quantity: 7 }], subTotal: 6300,
      paidAmount: 6300, kbz_trade_status: 'PAY_SUCCESS', delivery: { calculatedDeliveryFee: null } }
    if (path === '/user/orders') return ok({ orders: [details, { _id: '6'.repeat(24), finalAmount: 54000 }] })
    if (path === '/order/' + saved.orderId) return ok(details)
    if (path === '/checkout/attempt/test_attempt_id') return ok(saved)
    if (path === '/order') {
      posts.push(JSON.parse(init.body))
      return Response.json({ success: true, data: { ...saved, kpay: {
        result: 'SUCCESS', appid: 'mock', merch_code: 'shop', nonce_str: 'mock', prepay_id: 'fixture',
        timestamp: '123456', sign: 'mock+test',
      } } }, { status: 201 })
    }
    throw Error('Unexpected mock path ' + path)
  })
  const claims = Buffer.from(JSON.stringify({ id: user._id, role: 'user', exp: 4102444800 })).toString('base64url')
  const handler = createCustomerAuthHandler('https://mock.invalid')
  async function call(action, body) {
    const req = { method: action.startsWith('orders') ? 'GET' : 'POST', headers: { host: 'localhost', origin: 'http://localhost',
      cookie: '__Host-komin-customer=a.' + claims + '.b', 'content-type': 'application/json' },
      socket: { remoteAddress: '127.0.0.1' }, async *[Symbol.asyncIterator]() { yield JSON.stringify(body) } }
    let result
    await handler(req, { writeHead() {}, end(value) { result = JSON.parse(value) } }, action)
    return result
  }
  const input = { addressId: address._id, items: [{ productCode: 'LED', quantity: 7 }] }
  const old = await call('delivery-quote', input)
  assert.equal(old.quote.finalAmount, 14300)
  courier = true
  assert.equal((await call('checkout-order', input)).code, 'checkout-quote-changed')
  const { quote } = await call('delivery-quote', input)
  assert.equal(quote.finalAmount, 6300)
  assert.equal('calculatedDeliveryFee' in quote, false)
  const draft = { ...input, attemptId: 'test_attempt_id', deliveryZone: zone._id,
    policyVersion: 2, expectedTotal: 6300, address: address.address }
  zone.reachable = false
  assert.equal((await call('checkout-order', draft)).code, 'delivery-unavailable')
  zone.reachable = true
  const { order: submitted } = await call('checkout-order', draft)
  assert.equal(submitted.orderId, saved.orderId)
  const payment = new URL(trustedKbzpayPaymentUrl(submitted.paymentUrl))
  assert.equal(payment.origin + payment.pathname, 'https://komindiystore.com/kpay-redirect')
  assert.equal(payment.searchParams.get('sign'), 'mock+test')
  assert.equal(trustedKbzpayPaymentUrl('https://mock.invalid/kpay-redirect'), null)
  assert.equal((await call('checkout-attempt', draft)).order.orderId, saved.orderId)
  const history = await call('orders')
  assert.deepEqual(history.orders.map(o => [o.courier, o.total]), [[true, 6300], [false, 54000]])
  const { order } = await call('orders/' + saved.orderId)
  assert.equal(order.kbzTradeStatus, 'PAY_SUCCESS')
  assert.equal(order.paidAmount, 6300)
  assert.equal(order.deliveryFee, null)
  assert.equal(order.items[0].price * order.items[0].quantity, 6300)
  assert.equal(posts.length, 1)
  assert.equal(posts[0].address, 'Street')
  assert.equal(posts[0].expectedTotal, 6300)
  assert.ok(!('delivery' in posts[0]) && !('paidAmount' in posts[0]))
})

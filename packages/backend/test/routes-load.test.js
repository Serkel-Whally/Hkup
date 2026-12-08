const test = require('node:test');
const assert = require('node:assert/strict');


test('Paystack refund webhook forwards signed refund events to the refund status handler', async () => {
  const crypto = require('node:crypto');
  const Refund = require('../src/models/Refund');
  const finance = require('../src/routes/adminFinance');
  const originalFindOne = Refund.findOne;
  const originalApply = finance.applyProviderRefundStatus;
  const originalSecret = process.env.PAYSTACK_SECRET_KEY;
  const calls = [];

  try {
    Refund.findOne = async () => ({ _id: 'refund-test-id' });
    finance.applyProviderRefundStatus = async (...args) => { calls.push(args); };
    process.env.PAYSTACK_SECRET_KEY = 'paystack-webhook-test-secret';
    delete require.cache[require.resolve('../src/routes/payments')];
    const router = require('../src/routes/payments');
    const route = router.stack.find((layer) => layer.route?.path === '/paystack/webhook');
    assert.ok(route, 'Paystack webhook route should be registered');
    const handler = route.route.stack[route.route.stack.length - 1].handle;

    const payload = { event: 'refund.processed', data: { id: 42, status: 'processed' } };
    const body = Buffer.from(JSON.stringify(payload));
    const signature = crypto.createHmac('sha512', process.env.PAYSTACK_SECRET_KEY).update(body).digest('hex');
    const req = { body, headers: { 'x-paystack-signature': signature } };
    const res = {
      statusCode: 200,
      status(code) { this.statusCode = code; return this; },
      end() { this.ended = true; return this; },
      json(value) { this.body = value; return this; },
    };

    await handler(req, res);
    assert.deepEqual(res.body, { received: true });
    assert.deepEqual(calls, [['refund-test-id', payload.data, payload.event]]);
  } finally {
    Refund.findOne = originalFindOne;
    finance.applyProviderRefundStatus = originalApply;
    if (originalSecret === undefined) delete process.env.PAYSTACK_SECRET_KEY;
    else process.env.PAYSTACK_SECRET_KEY = originalSecret;
    delete require.cache[require.resolve('../src/routes/payments')];
  }
});

test('administration and payment routers load without circular initialization errors', () => {
  assert.ok(require('../src/routes/admin'));
  const finance = require('../src/routes/adminFinance');
  assert.ok(finance.router);
  assert.equal(typeof finance.applyProviderRefundStatus, 'function');
  assert.equal(typeof finance.toAdjustmentPesewas, 'function');
  assert.equal(typeof finance.walletReconciliationPage, 'function');
  assert.ok(require('../src/models/WalletAdjustment'));
  assert.ok(require('../src/models/SecurityAlert'));
  assert.ok(require('../src/routes/payments'));
});

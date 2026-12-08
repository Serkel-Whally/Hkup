const test = require('node:test');
const assert = require('node:assert/strict');
const { buildPaymentRecord, getPaymentSettlement } = require('../src/services/payments');

test('builds a normalized pending order payment record', () => {
  const record = buildPaymentRecord({
    reference: 'CLD-ORDER-1',
    userId: 'user-1',
    purpose: 'ORDER_PAYMENT',
    orderId: 'CLD-ORDER-1',
    amount: 12.5,
    currency: 'ghs',
  });
  assert.equal(record.reference, 'CLD-ORDER-1');
  assert.equal(record.purpose, 'ORDER_PAYMENT');
  assert.equal(record.amount, 12.5);
  assert.equal(record.currency, 'GHS');
  assert.equal(record.status, 'PENDING');
  assert.equal(buildPaymentRecord({ reference: 'CLD-DECIMAL', userId: 'user-1', purpose: 'WALLET_FUNDING', amount: 1.1 }).amount, 1.1);
});

test('rejects invalid payment references, purposes and amounts', () => {
  assert.throws(() => buildPaymentRecord({ userId: 'u', purpose: 'ORDER_PAYMENT', amount: 1 }), /reference/);
  assert.throws(() => buildPaymentRecord({ reference: 'x', userId: 'u', purpose: 'OTHER', amount: 1 }), /purpose/);
  assert.throws(() => buildPaymentRecord({ reference: 'x', userId: 'u', purpose: 'ORDER_PAYMENT', amount: 0 }), /amount/);
  assert.throws(() => buildPaymentRecord({ reference: 'x', userId: 'u', purpose: 'ORDER_PAYMENT', amount: 1.001 }), /amount/);
});

test('settles only a matching successful Paystack payment', () => {
  const update = getPaymentSettlement(
    { amount: 12.5, currency: 'GHS' },
    { reference: 'CLD-1', status: 'success', amount: 1250, currency: 'GHS', id: 123 },
    'CLD-1',
  );
  assert.equal(update.status, 'SUCCESS');
  assert.equal(update.providerPaymentId, '123');
  assert.equal(update.failureReason, null);
  assert.ok(update.verifiedAt instanceof Date);
});

test('fails unsuccessful, mismatched and charge.failed payments', () => {
  const base = { amount: 10, currency: 'GHS' };
  const mismatch = getPaymentSettlement(base, { reference: 'R', status: 'success', amount: 999, currency: 'GHS' }, 'R');
  const failedEvent = getPaymentSettlement(base, { reference: 'R', status: 'success', amount: 1000, currency: 'GHS' }, 'R', 'charge.failed');
  const unsuccessful = getPaymentSettlement(base, { reference: 'R', status: 'failed', amount: 1000, currency: 'GHS' }, 'R');
  assert.equal(mismatch.status, 'FAILED');
  assert.equal(failedEvent.status, 'FAILED');
  assert.equal(unsuccessful.status, 'FAILED');
});

test('rejects missing or mismatched payment references', () => {
  assert.throws(() => getPaymentSettlement({ amount: 1, currency: 'GHS' }, null, 'R'), /reference mismatch/);
  assert.throws(() => getPaymentSettlement({ amount: 1, currency: 'GHS' }, { reference: 'X' }, 'R'), /reference mismatch/);
});

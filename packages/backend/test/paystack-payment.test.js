const test = require('node:test');
const assert = require('node:assert/strict');
const { isPaystackPaymentMatch } = require('../src/utils/paystackPayment');

const expected = { reference: 'CLD-123', amount: 12.5, currency: 'GHS' };

test('matches the exact reference, amount in pesewas and currency', () => {
  assert.equal(isPaystackPaymentMatch({
    reference: 'CLD-123', amount: 1250, currency: 'ghs',
  }, expected), true);
});

test('rejects a different or missing reference', () => {
  assert.equal(isPaystackPaymentMatch({
    reference: 'OTHER', amount: 1250, currency: 'GHS',
  }, expected), false);
  assert.equal(isPaystackPaymentMatch({
    amount: 1250, currency: 'GHS',
  }, expected), false);
});

test('rejects an incorrect amount, unsafe integer or currency', () => {
  assert.equal(isPaystackPaymentMatch({
    reference: 'CLD-123', amount: 1249, currency: 'GHS',
  }, expected), false);
  assert.equal(isPaystackPaymentMatch({
    reference: 'CLD-123', amount: Number.MAX_SAFE_INTEGER + 1, currency: 'GHS',
  }, expected), false);
  assert.equal(isPaystackPaymentMatch({
    reference: 'CLD-123', amount: 1250, currency: 'USD',
  }, expected), false);
});

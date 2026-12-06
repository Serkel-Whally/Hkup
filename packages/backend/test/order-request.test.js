const test = require('node:test');
const assert = require('node:assert/strict');
const { matchesOrderRequest } = require('../src/utils/orderRequest');

const existingOrder = {
  bundleId: 'mtn-5gb',
  recipientPhone: '0241234567',
  paymentMethod: 'Mobile Money',
};

test('checkout retry matches the original normalized order request', () => {
  assert.equal(matchesOrderRequest(existingOrder, {
    bundleId: 'mtn-5gb',
    recipientPhone: '0241234567',
    paymentMethod: 'Mobile Money',
  }), true);
});

test('checkout idempotency key cannot be reused for different order details', () => {
  assert.equal(matchesOrderRequest(existingOrder, {
    bundleId: 'mtn-10gb',
    recipientPhone: '0241234567',
    paymentMethod: 'Mobile Money',
  }), false);
  assert.equal(matchesOrderRequest(existingOrder, {
    bundleId: 'mtn-5gb',
    recipientPhone: '0201234567',
    paymentMethod: 'Mobile Money',
  }), false);
  assert.equal(matchesOrderRequest(existingOrder, {
    bundleId: 'mtn-5gb',
    recipientPhone: '0241234567',
    paymentMethod: 'Card',
  }), false);
});

test('missing existing order never matches a checkout retry', () => {
  assert.equal(matchesOrderRequest(null, {
    bundleId: 'mtn-5gb',
    recipientPhone: '0241234567',
    paymentMethod: 'Mobile Money',
  }), false);
});

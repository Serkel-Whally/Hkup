const test = require('node:test');
const assert = require('node:assert/strict');
const { mapPaystackStatus, toPesewas } = require('../src/routes/adminFinance');

test('maps Paystack refund lifecycle states explicitly', () => {
  assert.equal(mapPaystackStatus('pending'), 'PENDING');
  assert.equal(mapPaystackStatus('processing'), 'PROCESSING');
  assert.equal(mapPaystackStatus('needs-attention'), 'NEEDS_ATTENTION');
  assert.equal(mapPaystackStatus('processed'), 'SUCCEEDED');
  assert.equal(mapPaystackStatus('failed'), 'FAILED');
  assert.equal(mapPaystackStatus('unexpected'), 'UNKNOWN');
});

test('converts GHS refund amounts into safe integer pesewas', () => {
  assert.equal(toPesewas(1), 100);
  assert.equal(toPesewas(12.35), 1235);
  assert.throws(() => toPesewas(0));
  assert.throws(() => toPesewas(-1));
  assert.throws(() => toPesewas(1.001));
  assert.throws(() => toPesewas(Infinity));
});

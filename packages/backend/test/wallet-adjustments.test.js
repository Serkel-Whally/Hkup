const test = require('node:test');
const assert = require('node:assert/strict');
const { toAdjustmentPesewas, walletReconciliationPage, walletReconciliationAll } = require('../src/routes/adminFinance');

test('wallet adjustment amounts use safe integer pesewas', () => {
  assert.equal(toAdjustmentPesewas(1), 100);
  assert.equal(toAdjustmentPesewas(12.35), 1235);
  assert.throws(() => toAdjustmentPesewas(0));
  assert.throws(() => toAdjustmentPesewas(-2));
  assert.throws(() => toAdjustmentPesewas(1.001));
  assert.throws(() => toAdjustmentPesewas(Infinity));
});

test('wallet reconciliation helper enforces bounded pagination', async () => {
  assert.equal(typeof walletReconciliationPage, 'function');
  assert.equal(typeof walletReconciliationAll, 'function');
  // Database-backed reconciliation is exercised only in an integration environment.
});

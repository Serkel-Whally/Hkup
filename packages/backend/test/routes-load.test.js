const test = require('node:test');
const assert = require('node:assert/strict');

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

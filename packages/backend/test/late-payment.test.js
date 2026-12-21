const test = require('node:test');
const assert = require('node:assert/strict');
const Payment = require('../src/models/Payment');
const WalletTransaction = require('../src/models/WalletTransaction');
const WalletLedger = require('../src/models/WalletLedger');
const { settleWalletFunding } = require('../src/services/wallet');

function setup(t, status) {
  const funding = { _id: 'f', reference: 'r', userId: 'u', amount: 50, currency: 'GHS', status };
  const payment = { reference: 'r', userId: 'u', purpose: 'WALLET_FUNDING', amount: 50, currency: 'GHS', status };
  const apply = (doc) => async (filter, { $set }) => (filter.status === doc.status ? Object.assign(doc, $set) : null);
  t.mock.method(WalletTransaction, 'findOne', async () => funding);
  t.mock.method(WalletTransaction, 'findOneAndUpdate', apply(funding));
  t.mock.method(Payment, 'findOne', async () => payment);
  t.mock.method(Payment, 'findOneAndUpdate', apply(payment));
  // Pretend the ledger entry already exists so no database session is needed.
  const ledger = t.mock.method(WalletLedger, 'findOne', () => ({
    lean: async () => ({ userId: 'u', type: 'FUNDING', direction: 'CREDIT', amountPesewas: 5000 }),
  }));
  return { funding, payment, ledger };
}
const paystack = (status) => ({ reference: 'r', status, amount: 5000, currency: 'GHS' });

for (const status of ['pending', 'ongoing', 'abandoned']) {
  test(`${status} verification stays pending, then a success webhook completes it`, async (t) => {
    const { funding, payment, ledger } = setup(t, 'PENDING');
    await settleWalletFunding('r', paystack(status));
    assert.equal(funding.status, 'PENDING');
    await settleWalletFunding('r', paystack('success'), 'charge.success');
    assert.equal(funding.status, 'COMPLETED');
    assert.equal(payment.status, 'SUCCESS');
    assert.equal(ledger.mock.callCount(), 1);
  });
}

test('a late confirmed success recovers failed funding', async (t) => {
  const { funding, payment } = setup(t, 'FAILED');
  await settleWalletFunding('r', paystack('success'), 'charge.success');
  assert.equal(funding.status, 'COMPLETED');
  assert.equal(payment.status, 'SUCCESS');
});

test('a wrong amount does not recover failed funding', async (t) => {
  const { funding } = setup(t, 'FAILED');
  await settleWalletFunding('r', { ...paystack('success'), amount: 1 }, 'charge.success');
  assert.equal(funding.status, 'FAILED');
});

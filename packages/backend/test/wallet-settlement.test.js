const test = require('node:test');
const assert = require('node:assert/strict');
const { getWalletSettlement } = require('../src/services/wallet');

const funding = {
  amount: 25.5,
  currency: 'GHS',
};

test('wallet funding completes only for matching successful amount, currency and reference', () => {
  const update = getWalletSettlement(funding, {
    reference: 'CLD-WALLET-123',
    status: 'success',
    amount: 2550,
    currency: 'GHS',
    id: 98765,
  }, 'CLD-WALLET-123');

  assert.equal(update.status, 'COMPLETED');
  assert.equal(update.providerPaymentId, '98765');
  assert.equal(update.failureReason, null);
  assert.ok(update.completedAt instanceof Date);
});

test('wallet funding is failed when Paystack reports an unsuccessful charge', () => {
  const update = getWalletSettlement(funding, {
    reference: 'CLD-WALLET-123',
    status: 'failed',
    amount: 2550,
    currency: 'GHS',
  }, 'CLD-WALLET-123');

  assert.equal(update.status, 'FAILED');
  assert.equal(update.failureReason, 'Payment was not successful');
});

test('wallet funding is failed when successful charge amount or currency differs', () => {
  const wrongAmount = getWalletSettlement(funding, {
    reference: 'CLD-WALLET-123',
    status: 'success',
    amount: 2500,
    currency: 'GHS',
  }, 'CLD-WALLET-123');
  const wrongCurrency = getWalletSettlement(funding, {
    reference: 'CLD-WALLET-123',
    status: 'success',
    amount: 2550,
    currency: 'USD',
  }, 'CLD-WALLET-123');

  assert.equal(wrongAmount.status, 'FAILED');
  assert.equal(wrongCurrency.status, 'FAILED');
  assert.equal(wrongAmount.failureReason, 'Payment amount or currency mismatch');
});

test('wallet settlement rejects a payment for a different reference', () => {
  assert.throws(() => getWalletSettlement(funding, {
    reference: 'ANOTHER-REFERENCE',
    status: 'success',
    amount: 2550,
    currency: 'GHS',
  }, 'CLD-WALLET-123'), /reference mismatch/);
});

test('wallet settlement rejects missing payment data', () => {
  assert.throws(() => getWalletSettlement(funding, null, 'CLD-WALLET-123'), /reference mismatch/);
});

test('a charge.failed webhook cannot complete funding even if its data says success', () => {
  const update = getWalletSettlement(funding, {
    reference: 'CLD-WALLET-123',
    status: 'success',
    amount: 2550,
    currency: 'GHS',
  }, 'CLD-WALLET-123', 'charge.failed');

  assert.equal(update.status, 'FAILED');
  assert.equal(update.failureReason, 'Payment was not successful');
});

test('a charge.success webhook still requires Paystack success status', () => {
  const update = getWalletSettlement(funding, {
    reference: 'CLD-WALLET-123',
    status: 'failed',
    amount: 2550,
    currency: 'GHS',
  }, 'CLD-WALLET-123', 'charge.success');

  assert.equal(update.status, 'FAILED');
});

const test = require('node:test');
const assert = require('node:assert/strict');
const { toPesewas, fromPesewas } = require('../src/services/walletLedger');

test('converts Ghana cedis to exact integer pesewas', () => {
  assert.equal(toPesewas(1), 100);
  assert.equal(toPesewas(1.1), 110);
  assert.equal(toPesewas(25.55), 2555);
  assert.equal(fromPesewas(2555), 25.55);
});

test('rejects invalid or unsafe wallet amounts', () => {
  for (const value of [0, -1, NaN, Infinity, 1.001, Number.MAX_SAFE_INTEGER]) {
    assert.throws(() => toPesewas(value));
  }
});

test('formats an empty account balance as zero', () => {
  assert.equal(fromPesewas(0), 0);
  assert.equal(fromPesewas(null), 0);
});

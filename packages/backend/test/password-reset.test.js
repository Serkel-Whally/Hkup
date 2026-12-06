const test = require('node:test');
const assert = require('node:assert/strict');
const { createPasswordResetToken, hashPasswordResetToken } = require('../src/utils/passwordReset');

test('password reset tokens are cryptographically random and stored as hashes', () => {
  const first = createPasswordResetToken();
  const second = createPasswordResetToken();
  assert.match(first.token, /^[a-f0-9]{64}$/);
  assert.match(first.tokenHash, /^[a-f0-9]{64}$/);
  assert.notEqual(first.token, first.tokenHash);
  assert.notEqual(first.token, second.token);
  assert.equal(hashPasswordResetToken(first.token), first.tokenHash);
});

test('password reset token hashing rejects malformed values', () => {
  assert.equal(hashPasswordResetToken('not-a-token'), null);
  assert.equal(hashPasswordResetToken(null), null);
  assert.equal(hashPasswordResetToken(123), null);
});

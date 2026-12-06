const { createHash, randomBytes } = require('node:crypto');

function createPasswordResetToken() {
  const token = randomBytes(32).toString('hex');
  const tokenHash = createHash('sha256').update(token).digest('hex');
  return { token, tokenHash };
}

function hashPasswordResetToken(token) {
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/i.test(token)) return null;
  return createHash('sha256').update(token).digest('hex');
}

module.exports = { createPasswordResetToken, hashPasswordResetToken };

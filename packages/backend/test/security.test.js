const test = require('node:test');
const assert = require('node:assert/strict');
const { requireAuth, requireAdmin, getJwtSecret, isTokenVersionCurrent } = require('../src/middleware/auth');
const { normalizeGhanaPhone } = require('../src/utils/phone');

function responseRecorder() {
  return {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
}

test('JWT secret configuration rejects missing and weak secrets', () => {
  const previous = process.env.JWT_SECRET;
  try {
    delete process.env.JWT_SECRET;
    assert.throws(() => getJwtSecret(), /at least 32 characters/);
    process.env.JWT_SECRET = 'too-short';
    assert.throws(() => getJwtSecret(), /at least 32 characters/);
    process.env.JWT_SECRET = 'a'.repeat(48);
    assert.equal(getJwtSecret(), 'a'.repeat(48));
  } finally {
    if (previous === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previous;
  }
});

test('authentication middleware rejects requests without a bearer token', async () => {
  const res = responseRecorder();
  let continued = false;
  await requireAuth({ headers: {} }, res, () => { continued = true; });
  assert.equal(res.statusCode, 401);
  assert.equal(continued, false);
});

test('admin middleware denies customers and permits administrators', () => {
  const denied = responseRecorder();
  let continued = false;
  requireAdmin({ user: { roles: ['User'] } }, denied, () => { continued = true; });
  assert.equal(denied.statusCode, 403);
  assert.equal(continued, false);

  const allowed = responseRecorder();
  requireAdmin({ user: { roles: ['User', 'Admin'] } }, allowed, () => { continued = true; });
  assert.equal(continued, true);
});

test('Ghana phone validation strips common formatting and rejects invalid numbers', () => {
  assert.equal(normalizeGhanaPhone('024 123 4567'), '0241234567');
  assert.equal(normalizeGhanaPhone('+233 24-123-4567'), '+233241234567');
  assert.equal(normalizeGhanaPhone('12345'), null);
  assert.equal(normalizeGhanaPhone(null), null);
});

test('token versioning preserves legacy sessions until revoked and rejects stale sessions afterward', () => {
  assert.equal(isTokenVersionCurrent({}, { tokenVersion: 0 }), true);
  assert.equal(isTokenVersionCurrent({ ver: 2 }, { tokenVersion: 2 }), true);
  assert.equal(isTokenVersionCurrent({ ver: 1 }, { tokenVersion: 2 }), false);
  assert.equal(isTokenVersionCurrent({}, { tokenVersion: 1 }), false);
});

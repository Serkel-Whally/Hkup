const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { requireAuth } = require('./auth');

function response() {
  return {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
}

test('cookie-authenticated write rejects an untrusted origin before database access', async () => {
  const previousSecret = process.env.JWT_SECRET;
  const previousFrontend = process.env.FRONTEND_URL;
  process.env.JWT_SECRET = 'test-session-secret-that-is-at-least-32-characters';
  process.env.FRONTEND_URL = 'https://customer.example';
  const originalFindById = User.findById;
  let databaseCalled = false;
  User.findById = () => { databaseCalled = true; throw new Error('should not query database'); };
  try {
    const req = {
      method: 'POST',
      headers: {},
      cookies: { cellulite_session: 'any-token' },
      get(name) { return name === 'origin' ? 'https://attacker.example' : undefined; },
    };
    const res = response();
    let nextCalled = false;
    await requireAuth(req, res, () => { nextCalled = true; });
    assert.equal(res.statusCode, 403);
    assert.equal(res.body.error, 'Request origin could not be verified');
    assert.equal(databaseCalled, false);
    assert.equal(nextCalled, false);
  } finally {
    User.findById = originalFindById;
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
    if (previousFrontend === undefined) delete process.env.FRONTEND_URL;
    else process.env.FRONTEND_URL = previousFrontend;
  }
});

test('cookie-authenticated read validates JWT and attaches the current user', async () => {
  const previousSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'test-session-secret-that-is-at-least-32-characters';
  const originalFindById = User.findById;
  const user = { _id: 'user-123', tokenVersion: 2, email: 'customer@example.com' };
  const token = jwt.sign({ sub: user._id, ver: 2 }, process.env.JWT_SECRET, { expiresIn: '5m' });
  User.findById = () => ({ select: () => ({ lean: async () => user }) });
  try {
    const req = {
      method: 'GET',
      headers: {},
      cookies: { cellulite_session: token },
      get() { return undefined; },
    };
    const res = response();
    let nextCalled = false;
    await requireAuth(req, res, () => { nextCalled = true; });
    assert.equal(nextCalled, true);
    assert.equal(req.user, user);
  } finally {
    User.findById = originalFindById;
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
  }
});


test('logout token version revocation rejects an otherwise valid session', async () => {
  const previousSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'test-session-secret-that-is-at-least-32-characters';
  const originalFindById = User.findById;
  const token = jwt.sign({ sub: 'user-123', ver: 1 }, process.env.JWT_SECRET, { expiresIn: '5m' });
  const currentUser = { _id: 'user-123', tokenVersion: 2 };
  User.findById = () => ({ select: () => ({ lean: async () => currentUser }) });
  try {
    const req = {
      method: 'GET',
      headers: {},
      cookies: { cellulite_session: token },
      get() { return undefined; },
    };
    const res = response();
    let nextCalled = false;
    await requireAuth(req, res, () => { nextCalled = true; });
    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 401);
    assert.equal(res.body.error, 'Invalid session');
  } finally {
    User.findById = originalFindById;
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
  }
});

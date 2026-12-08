const test = require('node:test');
const assert = require('node:assert/strict');
const {
  SESSION_COOKIE_NAME,
  sessionCookieOptions,
  clearSessionCookieOptions,
  isAllowedRequestOrigin,
} = require('./session');

test('session cookie is HttpOnly, host-only, SameSite=Lax and seven days', () => {
  const options = sessionCookieOptions({ secure: true });
  assert.equal(SESSION_COOKIE_NAME, 'cellulite_session');
  assert.equal(options.httpOnly, true);
  assert.equal(options.secure, true);
  assert.equal(options.sameSite, 'lax');
  assert.equal(options.path, '/');
  assert.equal(options.maxAge, 7 * 24 * 60 * 60 * 1000);
  assert.equal(Object.hasOwn(options, 'domain'), false);
});

test('session cookie uses secure transport in production', () => {
  const previous = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  try {
    assert.equal(sessionCookieOptions({ secure: false }).secure, true);
  } finally {
    if (previous === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previous;
  }
});

test('clearing session cookie matches its security attributes', () => {
  const options = clearSessionCookieOptions({ secure: true });
  assert.equal(options.httpOnly, true);
  assert.equal(options.secure, true);
  assert.equal(options.sameSite, 'lax');
  assert.equal(options.path, '/');
  assert.equal(options.expires.getTime(), 0);
  assert.equal(Object.hasOwn(options, 'maxAge'), false);
});

test('cookie-authenticated writes require an allowlisted origin', () => {
  const previousFrontend = process.env.FRONTEND_URL;
  const previousAdmin = process.env.ADMIN_URL;
  process.env.FRONTEND_URL = 'https://hkup-frontend.vercel.app';
  process.env.ADMIN_URL = 'https://hkup-admin.vercel.app';
  try {
    const request = (origin) => ({ get: (name) => name === 'origin' ? origin : undefined });
    assert.equal(isAllowedRequestOrigin(request('https://hkup-frontend.vercel.app')), true);
    assert.equal(isAllowedRequestOrigin(request('https://hkup-admin.vercel.app')), true);
    assert.equal(isAllowedRequestOrigin(request('https://attacker.example')), false);
    assert.equal(isAllowedRequestOrigin(request(undefined)), false);
  } finally {
    if (previousFrontend === undefined) delete process.env.FRONTEND_URL;
    else process.env.FRONTEND_URL = previousFrontend;
    if (previousAdmin === undefined) delete process.env.ADMIN_URL;
    else process.env.ADMIN_URL = previousAdmin;
  }
});

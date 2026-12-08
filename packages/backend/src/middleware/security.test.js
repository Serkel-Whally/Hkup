const test = require('node:test');
const assert = require('node:assert/strict');
const { securityHeaders, createRateLimiter } = require('./security');

function response() {
  return {
    headers: {},
    statusCode: 200,
    setHeader(name, value) { this.headers[name] = value; return this; },
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
}

test('securityHeaders sets defensive API response headers', () => {
  const res = response();
  let continued = false;
  securityHeaders({ secure: true }, res, () => { continued = true; });
  assert.equal(continued, true);
  assert.equal(res.headers['X-Content-Type-Options'], 'nosniff');
  assert.equal(res.headers['X-Frame-Options'], 'DENY');
  assert.match(res.headers['Content-Security-Policy'], /default-src 'none'/);
  assert.match(res.headers['Strict-Transport-Security'], /max-age=31536000/);
});

test('rate limiter allows the configured number and rejects excess requests', () => {
  const limiter = createRateLimiter({ windowMs: 60000, max: 2 });
  const req = { ip: 'security-test-ip' };
  const first = response();
  const second = response();
  const third = response();
  let nextCalls = 0;
  limiter(req, first, () => { nextCalls += 1; });
  limiter(req, second, () => { nextCalls += 1; });
  limiter(req, third, () => { nextCalls += 1; });
  assert.equal(nextCalls, 2);
  assert.equal(third.statusCode, 429);
  assert.ok(Number(third.headers['Retry-After']) > 0);
});

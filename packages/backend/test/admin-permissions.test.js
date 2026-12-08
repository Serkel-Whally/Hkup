const test = require('node:test');
const assert = require('node:assert/strict');
const { requireAdminPermission } = require('../src/middleware/auth');

function invoke(permission, user) {
  let nextCalled = false;
  let response = null;
  const req = { user };
  const res = { status(code) { response = { status: code }; return this; }, json(body) { response.body = body; return this; } };
  requireAdminPermission(permission)(req, res, () => { nextCalled = true; });
  return { nextCalled, response };
}

test('administrator role retains full access', () => {
  assert.equal(invoke('finance:refund:approve', { roles: ['Admin'] }).nextCalled, true);
});

test('delegated finance permission grants only the requested capability', () => {
  assert.equal(invoke('finance:refund:request', { roles: ['User'], adminPermissions: ['finance:refund:request'] }).nextCalled, true);
  const denied = invoke('finance:refund:approve', { roles: ['User'], adminPermissions: ['finance:refund:request'] });
  assert.equal(denied.nextCalled, false);
  assert.equal(denied.response.status, 403);
});

test('wildcard permission is explicit and missing permissions fail closed', () => {
  assert.equal(invoke('finance:refund:process', { roles: ['User'], adminPermissions: ['*'] }).nextCalled, true);
  const denied = invoke('finance:read', { roles: ['User'], adminPermissions: [] });
  assert.equal(denied.nextCalled, false);
  assert.equal(denied.response.status, 403);
});

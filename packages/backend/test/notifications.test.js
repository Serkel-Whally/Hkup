const test = require('node:test');
const assert = require('node:assert/strict');
const Notification = require('../src/models/Notification');

test('notification schema scopes every record to a user', () => {
  const userId = Notification.schema.path('userId');
  assert.equal(userId.options.required, true);
  assert.equal(userId.options.ref, 'User');
});

test('notification schema constrains customer-facing content and categories', () => {
  assert.equal(Notification.schema.path('title').options.required, true);
  assert.equal(Notification.schema.path('title').options.maxlength, 120);
  assert.equal(Notification.schema.path('message').options.required, true);
  assert.equal(Notification.schema.path('message').options.maxlength, 1000);
  assert.deepEqual(Notification.schema.path('kind').enumValues, ['system', 'purchase', 'account', 'order']);
  assert.deepEqual(Notification.schema.path('tone').enumValues, ['green', 'blue', 'amber', 'slate']);
});

test('notification schema indexes account timelines and unread lookups', () => {
  const indexes = Notification.schema.indexes().map(([keys]) => keys);
  assert.ok(indexes.some((keys) => keys.userId === 1 && keys.createdAt === -1));
  assert.ok(indexes.some((keys) => keys.userId === 1 && keys.readAt === 1));
  assert.ok(indexes.some((keys) => keys.dedupeKey === 1));
});

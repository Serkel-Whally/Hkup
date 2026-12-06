const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const SupportTicket = require('../src/models/SupportTicket');

function validTicket(overrides = {}) {
  return new SupportTicket({
    ticketNumber: 'CLD-TEST-1234',
    userId: new mongoose.Types.ObjectId(),
    subject: 'Data bundle delivery issue',
    category: 'delivery',
    messages: [{ senderId: new mongoose.Types.ObjectId(), senderRole: 'customer', body: 'My paid bundle has not arrived yet.' }],
    ...overrides,
  });
}

test('support ticket accepts valid customer request and conversation message', () => {
  const error = validTicket().validateSync();
  assert.equal(error, undefined);
});

test('support ticket rejects unsupported category and status values', () => {
  assert.match(validTicket({ category: 'fraudulent' }).validateSync().message, /category/);
  assert.match(validTicket({ status: 'deleted' }).validateSync().message, /status/);
});

test('support ticket requires a subject, owner and initial message', () => {
  const ticket = new SupportTicket({ ticketNumber: 'CLD-TEST-5678', category: 'other' });
  const error = ticket.validateSync();
  assert.ok(error);
  assert.ok(error.errors.subject);
  assert.ok(error.errors.userId);
});

test('support ticket limits conversation growth to 500 messages', () => {
  const senderId = new mongoose.Types.ObjectId();
  const messages = Array.from({ length: 501 }, () => ({ senderId, senderRole: 'customer', body: 'A valid support message' }));
  assert.match(validTicket({ messages }).validateSync().message, /500 messages/);
});

test('support ticket messages enforce sender role and body length', () => {
  assert.match(validTicket({ messages: [{ senderId: new mongoose.Types.ObjectId(), senderRole: 'visitor', body: 'Hello there' }] }).validateSync().message, /senderRole/);
  assert.match(validTicket({ messages: [{ senderId: new mongoose.Types.ObjectId(), senderRole: 'customer', body: 'x'.repeat(5001) }] }).validateSync().message, /body/);
});

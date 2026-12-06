const { Schema, model } = require('mongoose');

const notificationSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  dedupeKey: { type: String, default: null },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  message: { type: String, required: true, trim: true, maxlength: 1000 },
  kind: { type: String, enum: ['system', 'purchase', 'account', 'order'], default: 'system' },
  tone: { type: String, enum: ['green', 'blue', 'amber', 'slate'], default: 'blue' },
  readAt: { type: Date, default: null },
  createdAt: { type: Date, default: Date.now, index: true },
});

notificationSchema.index({ userId: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, readAt: 1 });
notificationSchema.index({ dedupeKey: 1 }, { unique: true, partialFilterExpression: { dedupeKey: { $type: 'string' } } });

module.exports = model('Notification', notificationSchema);

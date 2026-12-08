const mongoose = require('mongoose');

const securityAlertSchema = new mongoose.Schema({
  fingerprint: { type: String, required: true, unique: true, maxlength: 180 },
  type: { type: String, required: true, maxlength: 80, index: true },
  severity: { type: String, enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'], required: true, index: true },
  title: { type: String, required: true, maxlength: 180 },
  description: { type: String, required: true, maxlength: 1000 },
  entityType: { type: String, enum: ['wallet', 'payment', 'refund', 'order', 'customer', 'system'], default: 'system' },
  entityId: { type: String, default: null, maxlength: 120 },
  active: { type: Boolean, default: true, index: true },
  occurrences: { type: Number, default: 1, min: 1 },
  firstSeenAt: { type: Date, default: Date.now },
  lastSeenAt: { type: Date, default: Date.now },
  resolvedAt: { type: Date, default: null },
}, { versionKey: false });

securityAlertSchema.index({ active: 1, severity: 1, lastSeenAt: -1 });

module.exports = mongoose.model('SecurityAlert', securityAlertSchema);

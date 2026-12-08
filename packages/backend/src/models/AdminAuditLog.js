const mongoose = require('mongoose');

const adminAuditLogSchema = new mongoose.Schema({
  actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  actorEmail: { type: String, required: true, maxlength: 254 },
  action: { type: String, required: true, maxlength: 80, index: true },
  entityType: { type: String, required: true, enum: ['order', 'bundle', 'support_ticket', 'refund', 'wallet', 'payment', 'security'] },
  actorRole: { type: String, default: 'Admin', maxlength: 40 },
  outcome: { type: String, enum: ['RECORDED', 'STARTED', 'SUCCEEDED', 'FAILED'], default: 'RECORDED' },
  entityId: { type: String, required: true, maxlength: 120, index: true },
  details: { type: mongoose.Schema.Types.Mixed, default: {} },
  createdAt: { type: Date, default: Date.now, index: true },
}, { versionKey: false });

adminAuditLogSchema.index({ createdAt: -1, action: 1 });

module.exports = mongoose.model('AdminAuditLog', adminAuditLogSchema);

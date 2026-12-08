const { Schema, model } = require('mongoose');

const refundSchema = new Schema({
  refundReference: { type: String, required: true, unique: true, maxlength: 64, index: true },
  orderId: { type: String, required: true, index: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  paymentReference: { type: String, required: true, maxlength: 120, index: true },
  method: { type: String, enum: ['PAYSTACK', 'WALLET'], required: true },
  amountPesewas: { type: Number, required: true, min: 1, validate: Number.isSafeInteger },
  currency: { type: String, default: 'GHS', uppercase: true, maxlength: 3 },
  reason: { type: String, required: true, maxlength: 500 },
  status: { type: String, enum: ['REQUESTED', 'APPROVED', 'PROCESSING', 'PENDING', 'NEEDS_ATTENTION', 'UNKNOWN', 'SUCCEEDED', 'FAILED', 'REJECTED'], default: 'REQUESTED', index: true },
  requestedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  approvedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  processedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  paystackRefundId: { type: String, default: null, maxlength: 120 },
  paystackStatus: { type: String, default: null, maxlength: 40 },
  providerResponse: { type: Schema.Types.Mixed, default: null },
  failureReason: { type: String, default: null, maxlength: 500 },
  requestedAt: { type: Date, default: Date.now },
  createdAt: { type: Date, default: Date.now },
  approvedAt: { type: Date, default: null },
  processedAt: { type: Date, default: null },
  completedAt: { type: Date, default: null },
  statusHistory: [{
    status: { type: String, required: true },
    actorType: { type: String, enum: ['ADMIN', 'PAYSTACK', 'SYSTEM'], required: true },
    actorId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    event: { type: String, maxlength: 80 },
    note: { type: String, maxlength: 500 },
    createdAt: { type: Date, default: Date.now },
  }],
}, { versionKey: false, autoIndex: false });

refundSchema.index({ status: 1, requestedAt: -1 });
refundSchema.index({ userId: 1, requestedAt: -1 });

module.exports = model('Refund', refundSchema);

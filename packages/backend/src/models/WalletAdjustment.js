const mongoose = require('mongoose');

const walletAdjustmentSchema = new mongoose.Schema({
  adjustmentReference: { type: String, required: true, unique: true, maxlength: 64, index: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  direction: { type: String, enum: ['CREDIT', 'DEBIT'], required: true },
  amountPesewas: { type: Number, required: true, min: 1, validate: Number.isSafeInteger },
  currency: { type: String, default: 'GHS', uppercase: true, maxlength: 3 },
  reason: { type: String, required: true, minlength: 8, maxlength: 500 },
  status: { type: String, enum: ['REQUESTED', 'APPLIED', 'REJECTED'], default: 'REQUESTED', index: true },
  requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  requestedAt: { type: Date, default: Date.now },
  approvedAt: { type: Date, default: null },
  appliedAt: { type: Date, default: null },
  rejectionReason: { type: String, default: null, maxlength: 500 },
}, { versionKey: false });

walletAdjustmentSchema.index({ status: 1, requestedAt: -1 });

module.exports = mongoose.model('WalletAdjustment', walletAdjustmentSchema);

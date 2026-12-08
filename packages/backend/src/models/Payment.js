const { Schema, model } = require('mongoose');

const paymentSchema = new Schema({
  reference: { type: String, required: true, unique: true, maxlength: 120, index: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  purpose: { type: String, enum: ['ORDER_PAYMENT', 'WALLET_FUNDING'], required: true, index: true },
  orderId: { type: String, default: null, index: true },
  walletTransactionId: { type: Schema.Types.ObjectId, ref: 'WalletTransaction', default: null },
  amount: { type: Number, required: true, min: 0.01 },
  currency: { type: String, default: 'GHS', uppercase: true, maxlength: 3 },
  provider: { type: String, default: 'Paystack', maxlength: 40 },
  channel: { type: String, default: null, maxlength: 40 },
  status: { type: String, enum: ['PENDING', 'SUCCESS', 'FAILED'], default: 'PENDING', index: true },
  providerPaymentId: { type: String, default: null, maxlength: 120 },
  failureReason: { type: String, default: null, maxlength: 240 },
  initiatedAt: { type: Date, default: Date.now },
  verifiedAt: { type: Date, default: null },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
}, { versionKey: false });

paymentSchema.index({ userId: 1, createdAt: -1 });
paymentSchema.index({ status: 1, createdAt: -1 });
paymentSchema.index({ purpose: 1, createdAt: -1 });

module.exports = model('Payment', paymentSchema);

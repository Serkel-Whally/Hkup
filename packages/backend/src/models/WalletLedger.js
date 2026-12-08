const { Schema, model } = require('mongoose');

const walletLedgerSchema = new Schema({
  reference: { type: String, required: true, unique: true, maxlength: 140, index: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  type: { type: String, enum: ['FUNDING', 'PURCHASE', 'REFUND', 'ADJUSTMENT'], required: true },
  direction: { type: String, enum: ['CREDIT', 'DEBIT'], required: true },
  amountPesewas: { type: Number, required: true, min: 1, validate: Number.isSafeInteger },
  balanceAfterPesewas: { type: Number, required: true, min: 0, validate: Number.isSafeInteger },
  currency: { type: String, default: 'GHS', uppercase: true, maxlength: 3 },
  orderId: { type: String, default: null, index: true },
  description: { type: String, maxlength: 240, default: null },
  createdAt: { type: Date, default: Date.now },
}, { versionKey: false });

walletLedgerSchema.index({ userId: 1, createdAt: -1 });

module.exports = model('WalletLedger', walletLedgerSchema);

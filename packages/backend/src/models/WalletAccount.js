const { Schema, model } = require('mongoose');

const walletAccountSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
  currency: { type: String, default: 'GHS', uppercase: true, maxlength: 3 },
  balancePesewas: { type: Number, default: 0, min: 0, validate: Number.isSafeInteger },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
  fundingMigrationCompletedAt: { type: Date, default: null },
}, { versionKey: false });

module.exports = model('WalletAccount', walletAccountSchema);

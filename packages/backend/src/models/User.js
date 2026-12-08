const { Schema, model } = require('mongoose');

const userSchema = new Schema({
  name: { type: String },
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String },
  phone: { type: String },
  roles: { type: [String], default: ['User'] },
  adminPermissions: { type: [String], default: [] },
  tokenVersion: { type: Number, default: 0 },
  passwordResetTokenHash: { type: String, select: false },
  passwordResetExpiresAt: { type: Date, select: false },
  passwordResetRequestedAt: { type: Date, select: false },
  createdAt: { type: Date, default: Date.now }
});

module.exports = model('User', userSchema);

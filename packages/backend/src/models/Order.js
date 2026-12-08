const { Schema, model } = require('mongoose');

const orderSchema = new Schema({
  orderId: { type: String, required: true, unique: true },
  requestId: { type: String, default: undefined },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  planId: { type: String, default: null },
  bundleId: { type: String, default: null },
  network: { type: String, default: null },
  bundleSize: { type: String, default: null },
  validity: { type: String, default: null },
  recipientPhone: { type: String, default: null },
  amount: { type: Number, required: true },
  currency: { type: String, default: 'GHS' },
  paymentStatus: {
    type: String,
    enum: ['UNPAID', 'PENDING', 'PAID', 'FAILED', 'REFUNDED'],
    default: 'UNPAID',
  },
  orderStatus: {
    type: String,
    enum: ['NEW', 'AWAITING_PAYMENT', 'PAID', 'PROCESSING', 'COMPLETED', 'FAILED', 'CANCELLED', 'REFUNDED'],
    default: 'NEW',
  },
  fulfillmentStatus: {
    type: String,
    enum: ['NOT_SUBMITTED', 'SUBMITTING', 'SUBMITTED', 'UNKNOWN', 'REJECTED', 'PROCESSING', 'COMPLETED', 'FAILED'],
    default: 'NOT_SUBMITTED',
  },
  fulfillmentProvider: { type: String, enum: ['DATAMINES', 'TECHLINK', null], default: null },
  paymentMethod: { type: String, default: 'Wallet' },
  paymentProvider: { type: String, default: null },
  providerPaymentId: { type: String, default: null },
  providerReference: { type: String, default: null },
  providerCallbackTokenHash: { type: String, default: null, select: false },
  failureReason: { type: String, default: null },
  createdAt: { type: Date, default: Date.now },
  paidAt: { type: Date, default: null },
  completedAt: { type: Date, default: null },
  refundedAt: { type: Date, default: null },
  refundedAmount: { type: Number, default: 0, min: 0 },
  refundReservedAmount: { type: Number, default: 0, min: 0 },
});

orderSchema.index({ userId: 1, requestId: 1 }, { unique: true, partialFilterExpression: { requestId: { $type: 'string' } } });
orderSchema.index({ userId: 1, createdAt: -1 });
orderSchema.index({ orderStatus: 1, createdAt: -1 });
orderSchema.index({ fulfillmentStatus: 1, createdAt: -1 });

module.exports = model('Order', orderSchema);

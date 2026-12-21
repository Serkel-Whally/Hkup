const Payment = require('../models/Payment');
const { isPaystackPaymentMatch } = require('../utils/paystackPayment');

function buildPaymentRecord(input) {
  if (!input || typeof input.reference !== 'string' || !input.reference.trim()) {
    throw new Error('A payment reference is required');
  }
  if (!input.userId || !['ORDER_PAYMENT', 'WALLET_FUNDING'].includes(input.purpose)) {
    throw new Error('A user and valid payment purpose are required');
  }
  const amount = Number(input.amount);
  const cents = Math.round(amount * 100);
  if (!Number.isFinite(amount) || amount <= 0 || !Number.isSafeInteger(cents) || Math.abs(amount - cents / 100) > 1e-8) {
    throw new Error('Payment amount must be positive with up to two decimal places');
  }
  return {
    reference: input.reference.trim(),
    userId: input.userId,
    purpose: input.purpose,
    orderId: input.orderId || null,
    walletTransactionId: input.walletTransactionId || null,
    amount,
    currency: String(input.currency || 'GHS').toUpperCase(),
    provider: input.provider || 'Paystack',
    channel: input.channel || null,
    status: 'PENDING',
  };
}

function getPaymentSettlement(payment, providerPayment, reference, event) {
  if (!payment || !providerPayment || String(providerPayment.reference || '') !== reference) {
    throw new Error('Paystack payment reference mismatch');
  }

  const successfulEvent = !event || event === 'charge.success';
  const successfulCharge = providerPayment.status === 'success' && successfulEvent;
  const detailsMatch = isPaystackPaymentMatch(providerPayment, {
    reference,
    amount: payment.amount,
    currency: payment.currency,
  });
  if (successfulCharge && detailsMatch) {
    return {
      status: 'SUCCESS',
      providerPaymentId: providerPayment.id ? String(providerPayment.id) : reference,
      failureReason: null,
      verifiedAt: new Date(),
      updatedAt: new Date(),
    };
  }
  return {
    status: 'FAILED',
    providerPaymentId: providerPayment.id ? String(providerPayment.id) : null,
    failureReason: successfulCharge ? 'Payment amount or currency mismatch' : 'Payment was not successful',
    verifiedAt: new Date(),
    updatedAt: new Date(),
  };
}

async function ensurePaymentRecord(input) {
  const record = buildPaymentRecord(input);
  const existing = await Payment.findOne({ reference: record.reference });
  if (existing) {
    const matches = String(existing.userId) === String(record.userId)
      && existing.purpose === record.purpose
      && existing.amount === record.amount
      && existing.currency === record.currency
      && (existing.orderId || null) === record.orderId;
    if (!matches) throw new Error('Payment reference is already associated with different payment details');
    return existing;
  }
  try {
    return await Payment.create(record);
  } catch (error) {
    if (error.code !== 11000) throw error;
    const raced = await Payment.findOne({ reference: record.reference });
    if (!raced) throw error;
    const matches = String(raced.userId) === String(record.userId)
      && raced.purpose === record.purpose
      && raced.amount === record.amount
      && raced.currency === record.currency
      && (raced.orderId || null) === record.orderId;
    if (!matches) throw new Error('Payment reference is already associated with different payment details');
    return raced;
  }
}

async function settlePayment(reference, providerPayment, event) {
  const payment = await Payment.findOne({ reference });
  if (!payment || !['PENDING', 'FAILED'].includes(payment.status)) return payment;
  const update = getPaymentSettlement(payment, providerPayment, reference, event);
  if (payment.status === 'FAILED' && update.status !== 'SUCCESS') return payment;
  const settled = await Payment.findOneAndUpdate(
    { reference, status: payment.status },
    { $set: update },
    { new: true }
  );
  return settled || Payment.findOne({ reference });
}

module.exports = { buildPaymentRecord, getPaymentSettlement, ensurePaymentRecord, settlePayment };

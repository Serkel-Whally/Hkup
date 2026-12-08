const express = require('express');
const mongoose = require('mongoose');
const Refund = require('../models/Refund');
const Order = require('../models/Order');
const Payment = require('../models/Payment');
const WalletAccount = require('../models/WalletAccount');
const WalletLedger = require('../models/WalletLedger');
const { requireAuth, requireAdminPermission } = require('../middleware/auth');
const { recordAdminAudit } = require('../services/adminAudit');
const { createRefund, fetchRefund, fetchRefundByReference } = require('../services/paystack');

const router = express.Router();
router.use(requireAuth);

function toPesewas(amount) {
  const value = Number(amount);
  const pesewas = Math.round(value * 100);
  if (!Number.isFinite(value) || value <= 0 || !Number.isSafeInteger(pesewas)
    || Math.abs(value - pesewas / 100) > 1e-8) throw new Error('Refund amount must be positive with up to two decimal places');
  return pesewas;
}

function mapPaystackStatus(value) {
  const status = String(value || '').toLowerCase();
  if (status === 'processed') return 'SUCCEEDED';
  if (status === 'failed') return 'FAILED';
  if (status === 'needs-attention') return 'NEEDS_ATTENTION';
  if (status === 'processing') return 'PROCESSING';
  if (status === 'pending') return 'PENDING';
  return 'UNKNOWN';
}

async function applyProviderRefundStatus(refundId, providerData, eventName) {
  const session = await mongoose.startSession();
  let result;
  try {
    await session.withTransaction(async () => {
      const refund = await Refund.findById(refundId).session(session);
      if (!refund) throw new Error('Refund request not found');
      const nextStatus = mapPaystackStatus(providerData?.status || eventName?.replace('refund.', ''));
      const terminal = ['SUCCEEDED', 'FAILED', 'REJECTED'].includes(refund.status);
      if (terminal) { result = refund; return; }
      if (nextStatus === 'UNKNOWN') throw new Error('Paystack returned an unrecognized refund status');
      const amount = providerData?.amount === undefined ? null : Number(providerData.amount);
      if (amount !== null && amount !== refund.amountPesewas) throw new Error('Paystack refund amount does not match the approved refund');
      const currency = providerData?.currency ? String(providerData.currency).toUpperCase() : null;
      if (currency && currency !== refund.currency) throw new Error('Paystack refund currency does not match the approved refund');

      if (nextStatus === 'SUCCEEDED') {
        const order = await Order.findOne({ orderId: refund.orderId }).session(session);
        if (!order) throw new Error('Associated order no longer exists');
        const refundedAmount = Number(order.refundedAmount || 0) + refund.amountPesewas / 100;
        const fullRefund = refundedAmount >= Number(order.amount) - 0.000001;
        await Order.updateOne(
          { _id: order._id, paymentStatus: { $in: ['PAID', 'REFUNDED'] } },
          { $set: {
            refundedAmount: Math.min(refundedAmount, Number(order.amount)),
            ...(fullRefund ? { paymentStatus: 'REFUNDED', orderStatus: 'REFUNDED', refundedAt: new Date() } : {}),
          } },
          { session },
        );
      }

      const history = {
        status: nextStatus, actorType: 'PAYSTACK', event: eventName || 'PAYSTACK_REFUND_STATUS',
        note: String(providerData?.status || nextStatus).slice(0, 500), createdAt: new Date(),
      };
      refund.status = nextStatus;
      refund.paystackStatus = String(providerData?.status || '').slice(0, 40) || refund.paystackStatus;
      if (providerData?.id !== undefined && providerData?.id !== null) refund.paystackRefundId = String(providerData.id);
      refund.providerResponse = providerData ? {
        id: providerData.id ?? null, status: providerData.status ?? null,
        amount: providerData.amount ?? null, currency: providerData.currency ?? null,
        expectedAt: providerData.expected_at ?? null,
      } : refund.providerResponse;
      refund.failureReason = nextStatus === 'FAILED' ? 'Paystack reported that the refund failed' : null;
      refund.completedAt = nextStatus === 'SUCCEEDED' || nextStatus === 'FAILED' ? new Date() : null;
      refund.statusHistory.push(history);
      await refund.save({ session });
      result = refund;
    });
  } finally {
    await session.endSession();
  }
  return result;
}

router.get('/permissions', requireAdminPermission('finance:read'), (req, res) => {
  const isAdmin = Array.isArray(req.user.roles) && req.user.roles.includes('Admin');
  const permissions = Array.isArray(req.user.adminPermissions) ? req.user.adminPermissions : [];
  return res.json({
    permissions: isAdmin ? ['finance:read', 'finance:refund:request', 'finance:refund:approve', 'finance:refund:process'] : permissions,
  });
});

router.get('/refunds', requireAdminPermission('finance:read'), async (req, res) => {
  try {
    const page = Math.max(1, Math.min(100000, Number.parseInt(req.query.page, 10) || 1));
    const limit = Math.max(1, Math.min(100, Number.parseInt(req.query.limit, 10) || 25));
    const filter = {};
    const allowed = ['REQUESTED', 'APPROVED', 'PROCESSING', 'PENDING', 'NEEDS_ATTENTION', 'UNKNOWN', 'SUCCEEDED', 'FAILED', 'REJECTED'];
    if (typeof req.query.status === 'string' && allowed.includes(req.query.status.toUpperCase())) filter.status = req.query.status.toUpperCase();
    const [refunds, total] = await Promise.all([
      Refund.find(filter).populate('userId', 'name email phone')
        .populate('requestedBy', 'name email').populate('approvedBy', 'name email')
        .sort({ requestedAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      Refund.countDocuments(filter),
    ]);
    return res.json({ refunds, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) {
    console.error('Admin refund list error:', error);
    return res.status(500).json({ error: 'Unable to load refund requests' });
  }
});

router.post('/refunds', requireAdminPermission('finance:refund:request'), async (req, res) => {
  const session = await mongoose.startSession();
  try {
    const orderId = String(req.body?.orderId || '').trim();
    const reason = String(req.body?.reason || '').trim();
    if (!orderId || reason.length < 8 || reason.length > 500) {
      return res.status(400).json({ error: 'Order reference and a reason of 8–500 characters are required' });
    }
    const amountPesewas = toPesewas(req.body?.amount);
    let created;
    await session.withTransaction(async () => {
      const order = await Order.findOne({ orderId }).session(session);
      if (!order) { const error = new Error('Order not found'); error.statusCode = 404; throw error; }
      if (order.paymentStatus !== 'PAID' || !['PAID', 'PROCESSING', 'COMPLETED', 'FAILED'].includes(order.orderStatus)) {
        const error = new Error('Only paid orders can be refunded'); error.statusCode = 409; throw error;
      }
      const alreadyRefunded = Math.round(Number(order.refundedAmount || 0) * 100);
      const remaining = toPesewas(order.amount) - alreadyRefunded;
      if (amountPesewas > remaining) {
        const error = new Error('Refund amount exceeds the remaining refundable order amount'); error.statusCode = 409; throw error;
      }
      const walletPayment = String(order.paymentMethod || '').toLowerCase() === 'wallet';
      let paymentReference = order.orderId;
      if (!walletPayment) {
        const payment = await Payment.findOne({ reference: order.orderId, status: 'SUCCESS', purpose: 'ORDER_PAYMENT' }).session(session);
        if (!payment) {
          const error = new Error('A successful Paystack payment record is required before a provider refund can be requested'); error.statusCode = 409; throw error;
        }
        paymentReference = payment.reference;
      }
      const refundReference = `CLDRFND-${require('crypto').randomUUID().replace(/-/g, '').slice(0, 24)}`;
      const [refund] = await Refund.create([{
        refundReference, orderId, userId: order.userId, paymentReference,
        method: walletPayment ? 'WALLET' : 'PAYSTACK',
        amountPesewas, currency: order.currency || 'GHS', reason,
        status: 'REQUESTED', requestedBy: req.user._id,
        statusHistory: [{ status: 'REQUESTED', actorType: 'ADMIN', actorId: req.user._id, event: 'REFUND_REQUESTED', note: reason }],
      }], { session });
      await recordAdminAudit({
        actor: req.user, action: 'REFUND_REQUESTED', entityType: 'refund', entityId: refund.refundReference,
        details: { orderId, amount: amountPesewas / 100, currency: order.currency || 'GHS', method: refund.method, reason },
        outcome: 'RECORDED', session,
      });
      created = refund;
    });
    return res.status(201).json({ refund: created });
  } catch (error) {
    console.error('Refund request creation error:', error);
    return res.status(error.statusCode || (error.code === 11000 ? 409 : 500)).json({
      error: error.statusCode ? error.message : error.code === 11000 ? 'A refund request already exists for this order' : 'Unable to create refund request',
    });
  } finally {
    await session.endSession();
  }
});

router.post('/refunds/:refundId/approve', requireAdminPermission('finance:refund:approve'), async (req, res) => {
  const session = await mongoose.startSession();
  try {
    let refund;
    await session.withTransaction(async () => {
      refund = await Refund.findById(req.params.refundId).session(session);
      if (!refund) { const error = new Error('Refund request not found'); error.statusCode = 404; throw error; }
      if (refund.status !== 'REQUESTED') { const error = new Error('Only requested refunds can be approved'); error.statusCode = 409; throw error; }
      if (String(refund.requestedBy) === String(req.user._id)) { const error = new Error('A different administrator must approve this refund'); error.statusCode = 403; throw error; }
      refund.status = 'APPROVED';
      refund.approvedBy = req.user._id;
      refund.approvedAt = new Date();
      refund.statusHistory.push({ status: 'APPROVED', actorType: 'ADMIN', actorId: req.user._id, event: 'REFUND_APPROVED' });
      await refund.save({ session });
      await recordAdminAudit({ actor: req.user, action: 'REFUND_APPROVED', entityType: 'refund', entityId: refund.refundReference, details: { orderId: refund.orderId, amount: refund.amountPesewas / 100 }, outcome: 'RECORDED', session });
    });
    return res.json({ refund });
  } catch (error) {
    return res.status(error.statusCode || 500).json({ error: error.statusCode ? error.message : 'Unable to approve refund' });
  } finally {
    await session.endSession();
  }
});

router.post('/refunds/:refundId/reject', requireAdminPermission('finance:refund:approve'), async (req, res) => {
  const session = await mongoose.startSession();
  try {
    let refund;
    await session.withTransaction(async () => {
      refund = await Refund.findById(req.params.refundId).session(session);
      if (!refund) { const error = new Error('Refund request not found'); error.statusCode = 404; throw error; }
      if (refund.status !== 'REQUESTED') { const error = new Error('Only requested refunds can be rejected'); error.statusCode = 409; throw error; }
      if (String(refund.requestedBy) === String(req.user._id)) { const error = new Error('A different administrator must reject this refund'); error.statusCode = 403; throw error; }
      const note = String(req.body?.reason || '').trim();
      if (note.length < 8 || note.length > 500) { const error = new Error('A rejection reason of 8–500 characters is required'); error.statusCode = 400; throw error; }
      refund.status = 'REJECTED';
      refund.approvedBy = req.user._id;
      refund.approvedAt = new Date();
      refund.failureReason = note;
      refund.statusHistory.push({ status: 'REJECTED', actorType: 'ADMIN', actorId: req.user._id, event: 'REFUND_REJECTED', note });
      await refund.save({ session });
      await recordAdminAudit({ actor: req.user, action: 'REFUND_REJECTED', entityType: 'refund', entityId: refund.refundReference, details: { orderId: refund.orderId, reason: note }, outcome: 'RECORDED', session });
    });
    return res.json({ refund });
  } catch (error) {
    return res.status(error.statusCode || 500).json({ error: error.statusCode ? error.message : 'Unable to reject refund' });
  } finally {
    await session.endSession();
  }
});

router.post('/refunds/:refundId/process', requireAdminPermission('finance:refund:process'), async (req, res) => {
  let refund;
  const session = await mongoose.startSession();
  try {
    const initialRefund = await Refund.findById(req.params.refundId);
    if (initialRefund?.method === 'PAYSTACK') {
      const originalPayment = await Payment.findOne({ reference: initialRefund.paymentReference, status: 'SUCCESS' });
      if (!originalPayment) return res.status(409).json({ error: 'The original successful payment record is unavailable. Refund was not submitted.' });
    }
    await session.withTransaction(async () => {
      refund = await Refund.findById(req.params.refundId).session(session);
      if (!refund) { const error = new Error('Refund request not found'); error.statusCode = 404; throw error; }
      if (refund.status !== 'APPROVED') { const error = new Error('Only approved refunds can be processed'); error.statusCode = 409; throw error; }
      if (refund.method === 'WALLET') {
        const order = await Order.findOne({ orderId: refund.orderId }).session(session);
        if (!order || order.paymentStatus !== 'PAID') { const error = new Error('The wallet-paid order is no longer refundable'); error.statusCode = 409; throw error; }
        const currentRefunded = Math.round(Number(order.refundedAmount || 0) * 100);
        if (currentRefunded + refund.amountPesewas > toPesewas(order.amount)) { const error = new Error('Refund exceeds the remaining order amount'); error.statusCode = 409; throw error; }
        const account = await WalletAccount.findOneAndUpdate(
          { userId: refund.userId },
          { $inc: { balancePesewas: refund.amountPesewas }, $set: { currency: refund.currency, updatedAt: new Date() }, $setOnInsert: { createdAt: new Date() } },
          { new: true, upsert: true, setDefaultsOnInsert: true, session },
        );
        await WalletLedger.create([{
          reference: `${refund.refundReference}-CREDIT`, userId: refund.userId,
          type: 'REFUND', direction: 'CREDIT', amountPesewas: refund.amountPesewas,
          balanceAfterPesewas: account.balancePesewas, currency: refund.currency,
          orderId: refund.orderId, description: 'Approved refund credited to CelluLite Wallet',
        }], { session });
        const nextRefunded = currentRefunded + refund.amountPesewas;
        const fullRefund = nextRefunded >= toPesewas(order.amount);
        await Order.updateOne({ _id: order._id, paymentStatus: 'PAID' }, { $set: {
          refundedAmount: nextRefunded / 100,
          ...(fullRefund ? { paymentStatus: 'REFUNDED', orderStatus: 'REFUNDED', refundedAt: new Date() } : {}),
        } }, { session });
        refund.status = 'SUCCEEDED';
        refund.processedBy = req.user._id;
        refund.processedAt = new Date();
        refund.completedAt = new Date();
        refund.statusHistory.push({ status: 'SUCCEEDED', actorType: 'ADMIN', actorId: req.user._id, event: 'WALLET_REFUND_CREDITED' });
        await refund.save({ session });
        await recordAdminAudit({ actor: req.user, action: 'WALLET_REFUND_CREDITED', entityType: 'wallet', entityId: refund.userId, details: { refundReference: refund.refundReference, orderId: refund.orderId, amount: refund.amountPesewas / 100, currency: refund.currency }, outcome: 'SUCCEEDED', session });
      } else {
        refund.status = 'PROCESSING';
        refund.processedBy = req.user._id;
        refund.processedAt = new Date();
        refund.statusHistory.push({ status: 'PROCESSING', actorType: 'ADMIN', actorId: req.user._id, event: 'PAYSTACK_REFUND_SUBMITTED' });
        await refund.save({ session });
        await recordAdminAudit({ actor: req.user, action: 'PAYSTACK_REFUND_SUBMITTED', entityType: 'refund', entityId: refund.refundReference, details: { orderId: refund.orderId, amount: refund.amountPesewas / 100, currency: refund.currency }, outcome: 'STARTED', session });
      }
    });

    if (refund.method === 'WALLET') return res.json({ refund, message: 'Refund credited to the customer wallet.' });

    const payment = await Payment.findOne({ reference: refund.paymentReference, status: 'SUCCESS' });
    if (!payment) return res.status(409).json({ error: 'The original successful payment record is unavailable. Refund was not submitted.' });
    try {
      const providerRefund = await createRefund({
        transaction: payment.providerPaymentId || payment.reference,
        amount: refund.amountPesewas,
        currency: refund.currency,
        reference: refund.refundReference,
        customer_note: 'CelluLite Data order refund',
        merchant_note: `Order ${refund.orderId}: ${refund.reason}`,
      });
      const updated = await applyProviderRefundStatus(refund._id, providerRefund, 'PAYSTACK_CREATE_REFUND_RESPONSE');
      return res.json({ refund: updated, message: 'Paystack accepted the refund request. Final completion will be confirmed by Paystack.' });
    } catch (providerError) {
      const ambiguous = !providerError.response;
      const status = ambiguous ? 'UNKNOWN' : 'FAILED';
      await Refund.updateOne({ _id: refund._id, status: 'PROCESSING' }, {
        $set: { status, failureReason: ambiguous ? 'Paystack response was not received. Reconcile before any retry.' : 'Paystack rejected the refund request.' },
        $push: { statusHistory: { status, actorType: 'SYSTEM', event: 'PAYSTACK_REFUND_REQUEST_ERROR', note: String(providerError.message || 'Provider error').slice(0, 500) } },
      });
      return res.status(ambiguous ? 202 : 502).json({
        error: ambiguous ? 'Refund submission outcome is uncertain. Do not submit again; reconcile the existing request.' : 'Paystack rejected the refund request.',
        status,
      });
    }
  } catch (error) {
    return res.status(error.statusCode || 500).json({ error: error.statusCode ? error.message : 'Unable to process refund' });
  } finally {
    await session.endSession();
  }
});

router.post('/refunds/:refundId/reconcile', requireAdminPermission('finance:refund:process'), async (req, res) => {
  try {
    const refund = await Refund.findById(req.params.refundId);
    if (!refund) return res.status(404).json({ error: 'Refund request not found' });
    if (refund.method !== 'PAYSTACK' || !['PROCESSING', 'PENDING', 'NEEDS_ATTENTION', 'UNKNOWN'].includes(refund.status)) {
      return res.status(409).json({ error: 'Only outstanding Paystack refunds can be reconciled' });
    }
    const providerRefund = refund.paystackRefundId
      ? await fetchRefund(refund.paystackRefundId)
      : await fetchRefundByReference(refund.refundReference);
    if (!providerRefund) return res.status(404).json({ error: 'Paystack refund was not found. No new refund was submitted.' });
    const updated = await applyProviderRefundStatus(refund._id, providerRefund, 'PAYSTACK_REFUND_RECONCILED');
    await recordAdminAudit({ actor: req.user, action: 'PAYSTACK_REFUND_RECONCILED', entityType: 'refund', entityId: refund.refundReference, details: { providerStatus: providerRefund.status || null }, outcome: 'RECORDED' });
    return res.json({ refund: updated });
  } catch (error) {
    console.error('Refund reconciliation error:', error);
    return res.status(502).json({ error: 'Unable to reconcile refund with Paystack' });
  }
});

module.exports = { router, applyProviderRefundStatus };

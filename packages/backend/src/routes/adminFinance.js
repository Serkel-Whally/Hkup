const express = require('express');
const mongoose = require('mongoose');
const Refund = require('../models/Refund');
const Order = require('../models/Order');
const Payment = require('../models/Payment');
const WalletAccount = require('../models/WalletAccount');
const WalletLedger = require('../models/WalletLedger');
const WalletAdjustment = require('../models/WalletAdjustment');
const SecurityAlert = require('../models/SecurityAlert');
const WalletTransaction = require('../models/WalletTransaction');
const User = require('../models/User');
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

async function applyProviderRefundStatus(refundId, providerData, eventName, actor = null) {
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

      if (nextStatus === 'SUCCEEDED' || nextStatus === 'FAILED') {
        const order = await Order.findOne({ orderId: refund.orderId }).session(session);
        if (!order) throw new Error('Associated order no longer exists');
        const amount = refund.amountPesewas / 100;
        if (nextStatus === 'SUCCEEDED') {
          const refundedAmount = Number(order.refundedAmount || 0) + amount;
          const fullRefund = refundedAmount >= Number(order.amount) - 0.000001;
          const updatedOrder = await Order.updateOne(
            { _id: order._id, paymentStatus: 'PAID', refundReservedAmount: { $gte: amount } },
            { $inc: { refundedAmount: amount, refundReservedAmount: -amount },
              $set: { refundedAt: new Date(), ...(fullRefund ? { paymentStatus: 'REFUNDED', orderStatus: 'REFUNDED' } : {}) } },
            { session },
          );
          if (!updatedOrder.matchedCount) throw new Error('Refund reservation or order payment state is inconsistent');
        } else {
          const released = await Order.updateOne(
            { _id: order._id, refundReservedAmount: { $gte: amount } },
            { $inc: { refundReservedAmount: -amount } },
            { session },
          );
          if (!released.matchedCount) throw new Error('Refund reservation could not be released');
        }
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
      if (actor) {
        await recordAdminAudit({
          actor, action: 'PAYSTACK_REFUND_STATUS_RECONCILED', entityType: 'refund',
          entityId: refund.refundReference,
          details: { orderId: refund.orderId, providerStatus: providerData?.status || nextStatus, event: eventName || null },
          outcome: nextStatus === 'SUCCEEDED' ? 'SUCCEEDED' : nextStatus === 'FAILED' ? 'FAILED' : 'RECORDED',
          session,
        });
      }
      result = refund;
    });
  } finally {
    await session.endSession();
  }
  return result;
}

async function markRefundUnknown(refundId, actor, note) {
  const session = await mongoose.startSession();
  let latest;
  try {
    await session.withTransaction(async () => {
      const refund = await Refund.findOne({ _id: refundId, status: 'PROCESSING' }).session(session);
      if (!refund) {
        latest = await Refund.findById(refundId).session(session);
        return;
      }
      refund.status = 'UNKNOWN';
      refund.failureReason = 'Paystack response was not received. Reconcile before any retry.';
      refund.statusHistory.push({
        status: 'UNKNOWN', actorType: 'SYSTEM', event: 'PAYSTACK_REFUND_REQUEST_UNCERTAIN',
        note: String(note || 'No provider response').slice(0, 500),
      });
      await refund.save({ session });
      await recordAdminAudit({
        actor, action: 'PAYSTACK_REFUND_REQUEST_UNCERTAIN', entityType: 'refund',
        entityId: refund.refundReference, details: { orderId: refund.orderId, note: String(note || '').slice(0, 300) },
        outcome: 'FAILED', session,
      });
      latest = refund;
    });
  } finally {
    await session.endSession();
  }
  return latest || Refund.findById(refundId);
}

router.get('/permissions', requireAdminPermission('finance:read'), (req, res) => {
  const isAdmin = Array.isArray(req.user.roles) && req.user.roles.includes('Admin');
  const permissions = Array.isArray(req.user.adminPermissions) ? req.user.adminPermissions : [];
  return res.json({
    permissions: isAdmin ? ['finance:read', 'finance:refund:request', 'finance:refund:approve', 'finance:refund:process', 'finance:reconcile', 'finance:wallet:adjust:request', 'finance:wallet:adjust:approve', 'security:read', 'security:scan', 'security:resolve'] : permissions,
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
      const outstanding = await Refund.findOne({
        orderId,
        status: { $in: ['REQUESTED', 'APPROVED', 'PROCESSING', 'PENDING', 'NEEDS_ATTENTION', 'UNKNOWN'] },
      }).session(session);
      if (outstanding) {
        const error = new Error('This order already has an outstanding refund request. Resolve it before creating another.'); error.statusCode = 409; throw error;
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
      const amountCedis = amountPesewas / 100;
      const reservation = await Order.updateOne({
        _id: order._id,
        paymentStatus: 'PAID',
        $expr: { $lte: [
          { $add: [{ $ifNull: ['$refundedAmount', 0] }, { $ifNull: ['$refundReservedAmount', 0] }, amountCedis] },
          '$amount',
        ] },
      }, { $inc: { refundReservedAmount: amountCedis } }, { session });
      if (!reservation.matchedCount) {
        const error = new Error('Refund amount exceeds the remaining refundable order amount'); error.statusCode = 409; throw error;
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
      const released = await Order.updateOne(
        { orderId: refund.orderId, refundReservedAmount: { $gte: refund.amountPesewas / 100 } },
        { $inc: { refundReservedAmount: -(refund.amountPesewas / 100) } },
        { session },
      );
      if (!released.matchedCount) throw new Error('Refund reservation could not be released');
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
  let originalPayment = null;
  const session = await mongoose.startSession();
  try {
    const initialRefund = await Refund.findById(req.params.refundId);
    if (initialRefund?.method === 'PAYSTACK') {
      originalPayment = await Payment.findOne({ reference: initialRefund.paymentReference, status: 'SUCCESS' });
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
        const orderUpdate = await Order.updateOne(
          { _id: order._id, paymentStatus: 'PAID', refundReservedAmount: { $gte: refund.amountPesewas / 100 } },
          { $inc: { refundedAmount: refund.amountPesewas / 100, refundReservedAmount: -(refund.amountPesewas / 100) },
            $set: { refundedAt: new Date(), ...(fullRefund ? { paymentStatus: 'REFUNDED', orderStatus: 'REFUNDED' } : {}) } },
          { session },
        );
        if (!orderUpdate.matchedCount) throw new Error('Refund reservation or order payment state is inconsistent');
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

    if (!originalPayment) return res.status(409).json({ error: 'The original successful payment record is unavailable. Refund was not submitted.' });
    try {
      const providerRefund = await createRefund({
        transaction: originalPayment.providerPaymentId || originalPayment.reference,
        amount: refund.amountPesewas,
        currency: refund.currency,
        reference: refund.refundReference,
        customer_note: 'CelluLite Data order refund',
        merchant_note: `Order ${refund.orderId}: ${refund.reason}`,
      });
      const updated = await applyProviderRefundStatus(refund._id, providerRefund, 'PAYSTACK_CREATE_REFUND_RESPONSE', req.user);
      return res.json({ refund: updated, message: 'Paystack accepted the refund request. Final completion will be confirmed by Paystack.' });
    } catch (providerError) {
      const ambiguous = !providerError.response;
      const status = ambiguous ? 'UNKNOWN' : 'FAILED';
      let latestRefund;
      if (ambiguous) {
        latestRefund = await markRefundUnknown(refund._id, req.user, providerError.message);
      } else {
        latestRefund = await applyProviderRefundStatus(refund._id, { status: 'failed' }, 'PAYSTACK_REFUND_REQUEST_REJECTED', req.user);
      }
      latestRefund = latestRefund?.toObject ? latestRefund.toObject() : latestRefund;
      return res.status(ambiguous ? 202 : 502).json({
        error: ambiguous ? 'Refund submission outcome is uncertain. Do not submit again; reconcile the existing request.' : 'Paystack rejected the refund request.',
        status: latestRefund?.status || status,
        refund: latestRefund,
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
    const updated = await applyProviderRefundStatus(refund._id, providerRefund, 'PAYSTACK_REFUND_RECONCILED', req.user);
    return res.json({ refund: updated });
  } catch (error) {
    console.error('Refund reconciliation error:', error);
    return res.status(502).json({ error: 'Unable to reconcile refund with Paystack' });
  }
});


function toAdjustmentPesewas(amount) {
  const value = Number(amount);
  const pesewas = Math.round(value * 100);
  if (!Number.isFinite(value) || value <= 0 || !Number.isSafeInteger(pesewas)
    || Math.abs(value - pesewas / 100) > 1e-8) throw new Error('Adjustment amount must be positive with up to two decimal places');
  return pesewas;
}

async function walletReconciliationPage(page = 1, limit = 100) {
  const safePage = Math.max(1, Math.min(100000, Number.parseInt(page, 10) || 1));
  const safeLimit = Math.max(1, Math.min(200, Number.parseInt(limit, 10) || 100));
  const [accounts, total] = await Promise.all([
    WalletAccount.find().sort({ updatedAt: -1 }).skip((safePage - 1) * safeLimit).limit(safeLimit).lean(),
    WalletAccount.countDocuments(),
  ]);
  const ids = accounts.map((account) => account.userId);
  const ledgerTotals = ids.length ? await WalletLedger.aggregate([
    { $match: { userId: { $in: ids } } },
    { $sort: { createdAt: 1, _id: 1 } },
    { $group: {
      _id: '$userId',
      credits: { $sum: { $cond: [{ $eq: ['$direction', 'CREDIT'] }, '$amountPesewas', 0] } },
      debits: { $sum: { $cond: [{ $eq: ['$direction', 'DEBIT'] }, '$amountPesewas', 0] } },
      lastBalance: { $last: '$balanceAfterPesewas' },
      lastEntryAt: { $last: '$createdAt' },
    } },
  ]) : [];
  const totalsByUser = new Map(ledgerTotals.map((row) => [String(row._id), row]));
  const discrepancies = accounts.flatMap((account) => {
    const ledger = totalsByUser.get(String(account.userId));
    const expected = Number(ledger?.credits || 0) - Number(ledger?.debits || 0);
    const stored = Number(account.balancePesewas || 0);
    const snapshot = ledger?.lastBalance === undefined ? null : Number(ledger.lastBalance);
    if (expected === stored && (snapshot === null || snapshot === expected)) return [];
    return [{
      userId: String(account.userId), balancePesewas: stored,
      ledgerBalancePesewas: expected, lastLedgerSnapshotPesewas: snapshot,
      differencePesewas: stored - expected, updatedAt: account.updatedAt,
      lastEntryAt: ledger?.lastEntryAt || null,
      issue: stored !== expected ? 'ACCOUNT_BALANCE_DIFFERS_FROM_LEDGER' : 'LAST_LEDGER_SNAPSHOT_MISMATCH',
    }];
  });
  return {
    page: safePage, limit: safeLimit, totalAccounts: total,
    pages: Math.ceil(total / safeLimit), checked: accounts.length,
    discrepancyCount: discrepancies.length, discrepancies,
  };
}

async function walletReconciliationAll() {
  const first = await walletReconciliationPage(1, 200);
  const discrepancies = [...first.discrepancies];
  for (let page = 2; page <= first.pages; page += 1) {
    const next = await walletReconciliationPage(page, 200);
    discrepancies.push(...next.discrepancies);
  }
  return {
    ...first, page: 1, checked: first.totalAccounts,
    discrepancyCount: discrepancies.length, discrepancies,
  };
}

router.get('/wallet-adjustments/customers', requireAdminPermission('finance:wallet:adjust:request'), async (req, res) => {
  try {
    const filter = { roles: 'User' };
    const term = String(req.query.q || '').trim().slice(0, 80);
    if (term) {
      const special = '.*+?^$' + '{}' + '()|[]' + String.fromCharCode(92);
      const safe = [...term].map((character) => special.includes(character)
        ? String.fromCharCode(92) + character : character).join('');
      filter.$or = [
        { name: { $regex: safe, $options: 'i' } },
        { email: { $regex: safe, $options: 'i' } },
        { phone: { $regex: safe, $options: 'i' } },
      ];
    }
    const customers = await User.find(filter).select('name email phone roles createdAt')
      .sort({ createdAt: -1 }).limit(100).lean();
    return res.json({ customers });
  } catch (error) {
    console.error('Wallet adjustment customer lookup error:', error);
    return res.status(500).json({ error: 'Unable to search customer accounts' });
  }
});

router.get('/wallet-adjustments', requireAdminPermission('finance:read'), async (req, res) => {');
      filter.$or = [
        { name: { $regex: safe, $options: 'i' } },
        { email: { $regex: safe, $options: 'i' } },
        { phone: { $regex: safe, $options: 'i' } },
      ];
    }
    const customers = await User.find(filter).select('name email phone roles createdAt')
      .sort({ createdAt: -1 }).limit(100).lean();
    return res.json({ customers });
  } catch (error) {
    console.error('Wallet adjustment customer lookup error:', error);
    return res.status(500).json({ error: 'Unable to search customer accounts' });
  }
});

router.get('/wallet-adjustments', requireAdminPermission('finance:read'), async (req, res) => {
  try {
    const status = String(req.query.status || '').toUpperCase();
    const filter = ['REQUESTED', 'APPLIED', 'REJECTED'].includes(status) ? { status } : {};
    const adjustments = await WalletAdjustment.find(filter)
      .populate('userId', 'name email phone').populate('requestedBy', 'name email')
      .populate('approvedBy', 'name email').sort({ requestedAt: -1 }).limit(100).lean();
    return res.json({ adjustments });
  } catch (error) {
    console.error('Wallet adjustment list error:', error);
    return res.status(500).json({ error: 'Unable to load wallet adjustments' });
  }
});

router.post('/wallet-adjustments', requireAdminPermission('finance:wallet:adjust:request'), async (req, res) => {
  const session = await mongoose.startSession();
  try {
    const customerId = String(req.body?.customerId || '');
    const direction = String(req.body?.direction || '').toUpperCase();
    const reason = String(req.body?.reason || '').trim();
    if (!mongoose.isValidObjectId(customerId) || !['CREDIT', 'DEBIT'].includes(direction)
      || reason.length < 8 || reason.length > 500) {
      return res.status(400).json({ error: 'A valid customer, CREDIT/DEBIT direction and reason of 8–500 characters are required' });
    }
    const amountPesewas = toAdjustmentPesewas(req.body?.amount);
    let adjustment;
    await session.withTransaction(async () => {
      const customer = await User.findById(customerId).session(session);
      if (!customer || !(customer.roles || []).includes('User') || (customer.roles || []).includes('Admin')) {
        const error = new Error('A customer account is required'); error.statusCode = 404; throw error;
      }
      const adjustmentReference = 'CLDADJ-' + require('crypto').randomUUID().replace(/-/g, '').slice(0, 24);
      const [created] = await WalletAdjustment.create([{
        adjustmentReference, userId: customer._id, direction, amountPesewas,
        currency: 'GHS', reason, requestedBy: req.user._id,
      }], { session });
      await recordAdminAudit({
        actor: req.user, action: 'WALLET_ADJUSTMENT_REQUESTED', entityType: 'wallet',
        entityId: adjustmentReference,
        details: { customerId: String(customer._id), direction, amount: amountPesewas / 100, reason },
        outcome: 'RECORDED', session,
      });
      adjustment = created;
    });
    return res.status(201).json({ adjustment });
  } catch (error) {
    console.error('Wallet adjustment request error:', error);
    return res.status(error.statusCode || 500).json({ error: error.statusCode ? error.message : 'Unable to request wallet adjustment' });
  } finally {
    await session.endSession();
  }
});

router.post('/wallet-adjustments/:adjustmentId/approve', requireAdminPermission('finance:wallet:adjust:approve'), async (req, res) => {
  const session = await mongoose.startSession();
  try {
    let adjustment;
    await session.withTransaction(async () => {
      adjustment = await WalletAdjustment.findById(req.params.adjustmentId).session(session);
      if (!adjustment) { const error = new Error('Wallet adjustment not found'); error.statusCode = 404; throw error; }
      if (adjustment.status !== 'REQUESTED') { const error = new Error('Only requested adjustments can be approved'); error.statusCode = 409; throw error; }
      if (String(adjustment.requestedBy) === String(req.user._id)) { const error = new Error('A different administrator must approve this adjustment'); error.statusCode = 403; throw error; }
      let account = await WalletAccount.findOne({ userId: adjustment.userId }).session(session);
      if (!account && adjustment.direction === 'DEBIT') {
        const error = new Error('The customer wallet has no available balance'); error.statusCode = 409; throw error;
      }
      if (!account) {
        const [created] = await WalletAccount.create([{ userId: adjustment.userId, currency: adjustment.currency, balancePesewas: 0 }], { session });
        account = created;
      }
      const balanceFilter = { _id: account._id };
      if (adjustment.direction === 'DEBIT') balanceFilter.balancePesewas = { $gte: adjustment.amountPesewas };
      const balanceAfter = await WalletAccount.findOneAndUpdate(balanceFilter, {
        $inc: { balancePesewas: adjustment.direction === 'CREDIT' ? adjustment.amountPesewas : -adjustment.amountPesewas },
        $set: { currency: adjustment.currency, updatedAt: new Date() },
      }, { new: true, session });
      if (!balanceAfter) { const error = new Error('Insufficient wallet balance; no adjustment was applied'); error.statusCode = 409; throw error; }
      await WalletLedger.create([{
        reference: adjustment.adjustmentReference + '-LEDGER', userId: adjustment.userId,
        type: 'ADJUSTMENT', direction: adjustment.direction, amountPesewas: adjustment.amountPesewas,
        balanceAfterPesewas: balanceAfter.balancePesewas, currency: adjustment.currency,
        description: 'Approved admin adjustment: ' + adjustment.reason,
      }], { session });
      adjustment.status = 'APPLIED';
      adjustment.approvedBy = req.user._id;
      adjustment.approvedAt = new Date();
      adjustment.appliedAt = new Date();
      await adjustment.save({ session });
      await recordAdminAudit({
        actor: req.user, action: 'WALLET_ADJUSTMENT_APPLIED', entityType: 'wallet',
        entityId: adjustment.adjustmentReference,
        details: { customerId: String(adjustment.userId), direction: adjustment.direction,
          amount: adjustment.amountPesewas / 100, currency: adjustment.currency,
          requestedBy: String(adjustment.requestedBy), reason: adjustment.reason },
        outcome: 'SUCCEEDED', session,
      });
    });
    return res.json({ adjustment, message: 'Wallet adjustment applied and recorded in the ledger.' });
  } catch (error) {
    return res.status(error.statusCode || 500).json({ error: error.statusCode ? error.message : 'Unable to approve wallet adjustment' });
  } finally {
    await session.endSession();
  }
});

router.post('/wallet-adjustments/:adjustmentId/reject', requireAdminPermission('finance:wallet:adjust:approve'), async (req, res) => {
  const session = await mongoose.startSession();
  try {
    const reason = String(req.body?.reason || '').trim();
    if (reason.length < 8 || reason.length > 500) return res.status(400).json({ error: 'A rejection reason of 8–500 characters is required' });
    let adjustment;
    await session.withTransaction(async () => {
      adjustment = await WalletAdjustment.findById(req.params.adjustmentId).session(session);
      if (!adjustment) { const error = new Error('Wallet adjustment not found'); error.statusCode = 404; throw error; }
      if (adjustment.status !== 'REQUESTED') { const error = new Error('Only requested adjustments can be rejected'); error.statusCode = 409; throw error; }
      if (String(adjustment.requestedBy) === String(req.user._id)) { const error = new Error('A different administrator must reject this adjustment'); error.statusCode = 403; throw error; }
      adjustment.status = 'REJECTED';
      adjustment.approvedBy = req.user._id;
      adjustment.approvedAt = new Date();
      adjustment.rejectionReason = reason;
      await adjustment.save({ session });
      await recordAdminAudit({
        actor: req.user, action: 'WALLET_ADJUSTMENT_REJECTED', entityType: 'wallet',
        entityId: adjustment.adjustmentReference,
        details: { customerId: String(adjustment.userId), reason, requestedBy: String(adjustment.requestedBy) },
        outcome: 'RECORDED', session,
      });
    });
    return res.json({ adjustment, message: 'Wallet adjustment rejected.' });
  } catch (error) {
    return res.status(error.statusCode || 500).json({ error: error.statusCode ? error.message : 'Unable to reject wallet adjustment' });
  } finally {
    await session.endSession();
  }
});

router.get('/reconciliation/wallets', requireAdminPermission('finance:reconcile'), async (req, res) => {
  try {
    const result = await walletReconciliationPage(req.query.page, req.query.limit);
    return res.json(result);
  } catch (error) {
    console.error('Wallet reconciliation error:', error);
    return res.status(500).json({ error: 'Unable to reconcile wallet ledger balances' });
  }
});

router.get('/reconciliation/summary', requireAdminPermission('finance:reconcile'), async (_req, res) => {
  try {
    const staleSince = new Date(Date.now() - 30 * 60 * 1000);
    const refundSince = new Date(Date.now() - 60 * 60 * 1000);
    const [stalePayments, missingFundingLedger, unresolvedRefunds, paidOrdersMissingPayment, walletPage] = await Promise.all([
      Payment.find({ status: 'PENDING', createdAt: { $lt: staleSince } }).select('reference amount currency createdAt purpose').sort({ createdAt: 1 }).limit(50).lean(),
      WalletTransaction.find({ status: 'COMPLETED' }).select('reference userId amount currency completedAt').sort({ completedAt: -1 }).limit(200).lean(),
      Refund.find({ method: 'PAYSTACK', status: { $in: ['UNKNOWN', 'NEEDS_ATTENTION', 'PENDING', 'PROCESSING'] }, requestedAt: { $lt: refundSince } })
        .select('refundReference orderId amountPesewas status requestedAt').sort({ requestedAt: 1 }).limit(50).lean(),
      Order.find({ paymentStatus: 'PAID', paymentMethod: { $not: /^wallet$/i } }).select('orderId amount createdAt').sort({ createdAt: -1 }).limit(200).lean(),
      walletReconciliationAll(),
    ]);
    const references = missingFundingLedger.map((item) => item.reference);
    const ledgerRefs = references.length ? await WalletLedger.find({ reference: { $in: references } }).distinct('reference') : [];
    const ledgerSet = new Set(ledgerRefs);
    const missingFunding = missingFundingLedger.filter((item) => !ledgerSet.has(item.reference));
    const orderRefs = paidOrdersMissingPayment.map((item) => item.orderId);
    const successfulPayments = orderRefs.length ? await Payment.find({ reference: { $in: orderRefs }, status: 'SUCCESS', purpose: 'ORDER_PAYMENT' }).distinct('reference') : [];
    const paymentSet = new Set(successfulPayments);
    const missingPayments = paidOrdersMissingPayment.filter((item) => !paymentSet.has(item.orderId));
    return res.json({
      generatedAt: new Date(), walletAccountsChecked: walletPage.checked,
      walletDiscrepancies: walletPage.discrepancyCount,
      stalePendingPayments: stalePayments, completedFundingMissingLedger: missingFunding,
      unresolvedPaystackRefunds: unresolvedRefunds, paidOrdersMissingPaymentRecord: missingPayments,
      note: 'Read-only checks only. No balances, payment records, orders or refunds are changed by reconciliation.',
    });
  } catch (error) {
    console.error('Financial reconciliation summary error:', error);
    return res.status(500).json({ error: 'Unable to build financial reconciliation summary' });
  }
});

router.post('/security/scan', requireAdminPermission('security:scan'), async (req, res) => {
  try {
    const now = new Date();
    const paymentStale = new Date(now.getTime() - 30 * 60 * 1000);
    const refundStale = new Date(now.getTime() - 60 * 60 * 1000);
    const failedSince = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const [stalePayments, failedPaymentGroups, stuckRefunds, unknownOrders, walletPage] = await Promise.all([
      Payment.find({ status: 'PENDING', createdAt: { $lt: paymentStale } }).limit(100).lean(),
      Payment.aggregate([
        { $match: { status: 'FAILED', createdAt: { $gte: failedSince } } },
        { $group: { _id: '$userId', count: { $sum: 1 }, lastFailure: { $max: '$createdAt' } } },
        { $match: { count: { $gte: 5 } } }, { $limit: 100 },
      ]),
      Refund.find({ status: { $in: ['UNKNOWN', 'NEEDS_ATTENTION', 'PENDING', 'PROCESSING'] }, requestedAt: { $lt: refundStale } }).limit(100).lean(),
      Order.find({ fulfillmentStatus: 'UNKNOWN', createdAt: { $lt: new Date(now.getTime() - 15 * 60 * 1000) } }).limit(100).lean(),
      walletReconciliationPage(1, 200),
    ]);
    const signals = [];
    for (const payment of stalePayments) signals.push({
      fingerprint: 'stale-payment:' + payment.reference, type: 'STALE_PENDING_PAYMENT', severity: 'MEDIUM',
      title: 'Payment pending for over 30 minutes', description: 'Payment ' + payment.reference + ' remains pending. Verify its Paystack status before taking action.',
      entityType: 'payment', entityId: payment.reference,
    });
    for (const group of failedPaymentGroups) signals.push({
      fingerprint: 'repeated-failed-payments:' + group._id, type: 'REPEATED_FAILED_PAYMENTS', severity: 'HIGH',
      title: 'Repeated failed payment attempts', description: 'This customer has ' + group.count + ' failed payment attempts in the last 24 hours.',
      entityType: 'customer', entityId: String(group._id),
    });
    for (const refund of stuckRefunds) signals.push({
      fingerprint: 'stuck-refund:' + refund.refundReference, type: 'REFUND_NEEDS_REVIEW', severity: refund.status === 'UNKNOWN' ? 'HIGH' : 'MEDIUM',
      title: 'Refund requires reconciliation', description: 'Refund ' + refund.refundReference + ' is ' + refund.status + ' and has remained unresolved for over one hour.',
      entityType: 'refund', entityId: refund.refundReference,
    });
    for (const order of unknownOrders) signals.push({
      fingerprint: 'unknown-fulfillment:' + order.orderId, type: 'UNKNOWN_FULFILLMENT', severity: 'HIGH',
      title: 'Data delivery outcome is uncertain', description: 'Order ' + order.orderId + ' has an UNKNOWN provider outcome. Do not submit it again before reconciliation.',
      entityType: 'order', entityId: order.orderId,
    });
    for (const discrepancy of walletPage.discrepancies) signals.push({
      fingerprint: 'wallet-ledger-mismatch:' + discrepancy.userId, type: 'WALLET_LEDGER_MISMATCH', severity: 'CRITICAL',
      title: 'Wallet balance differs from ledger', description: 'Stored balance and ledger totals differ by ' + discrepancy.differencePesewas + ' pesewas.',
      entityType: 'wallet', entityId: discrepancy.userId,
    });
    const fingerprints = signals.map((signal) => signal.fingerprint);
    for (const signal of signals) {
      await SecurityAlert.findOneAndUpdate({ fingerprint: signal.fingerprint }, {
        $set: { ...signal, active: true, lastSeenAt: now, resolvedAt: null },
        $setOnInsert: { firstSeenAt: now, occurrences: 1 },
      }, { upsert: true, new: true });
    }
    // Scans use bounded samples; never auto-resolve an alert based on an incomplete sample.
    await recordAdminAudit({
      actor: req.user, action: 'SECURITY_SCAN_COMPLETED', entityType: 'security',
      entityId: 'security-scan', details: { signalsDetected: signals.length },
      outcome: 'RECORDED',
    });
    const alerts = await SecurityAlert.find({ active: true }).sort({ severity: -1, lastSeenAt: -1 }).limit(200).lean();
    return res.json({ generatedAt: now, scannedSignals: signals.length, alerts });
  } catch (error) {
    console.error('Security scan error:', error);
    return res.status(500).json({ error: 'Unable to complete security scan' });
  }
});

router.post('/security/alerts/:alertId/resolve', requireAdminPermission('security:resolve'), async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.alertId)) return res.status(400).json({ error: 'Invalid security alert ID' });
  const session = await mongoose.startSession();
  try {
    let alert;
    await session.withTransaction(async () => {
      alert = await SecurityAlert.findOne({ _id: req.params.alertId, active: true }).session(session);
      if (!alert) { const error = new Error('Active security alert not found'); error.statusCode = 404; throw error; }
      alert.active = false;
      alert.resolvedAt = new Date();
      await alert.save({ session });
      await recordAdminAudit({
        actor: req.user, action: 'SECURITY_ALERT_RESOLVED', entityType: 'security',
        entityId: alert.fingerprint,
        details: { type: alert.type, entityType: alert.entityType, entityId: alert.entityId },
        outcome: 'RECORDED', session,
      });
    });
    return res.json({ alert, message: 'Security alert marked as reviewed and resolved.' });
  } catch (error) {
    return res.status(error.statusCode || 500).json({ error: error.statusCode ? error.message : 'Unable to resolve security alert' });
  } finally {
    await session.endSession();
  }
});

router.get('/security/alerts', requireAdminPermission('security:read'), async (_req, res) => {
  try {
    const alerts = await SecurityAlert.find().sort({ active: -1, lastSeenAt: -1 }).limit(200).lean();
    const activeCount = alerts.filter((alert) => alert.active).length;
    return res.json({ alerts, activeCount });
  } catch (error) {
    return res.status(500).json({ error: 'Unable to load security alerts' });
  }
});

module.exports = { router, applyProviderRefundStatus, mapPaystackStatus, toPesewas, toAdjustmentPesewas, walletReconciliationPage, walletReconciliationAll };

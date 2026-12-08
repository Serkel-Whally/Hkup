const express = require('express');
const Order = require('../models/Order');
const Payment = require('../models/Payment');
const Refund = require('../models/Refund');
const User = require('../models/User');
const Bundle = require('../models/Bundle');
const AdminAuditLog = require('../models/AdminAuditLog');
const SupportTicket = require('../models/SupportTicket');
const Notification = require('../models/Notification');
const WalletAccount = require('../models/WalletAccount');
const WalletLedger = require('../models/WalletLedger');
const { syncCompletedFundingForUser, fromPesewas } = require('../services/walletLedger');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { recordAdminAudit } = require('../services/adminAudit');
const ADMIN_PERMISSION_CATALOG = require('../config/adminPermissions');
const mongoose = require('mongoose');
const { submitPaidOrder, reconcileDataMinesOrder } = require('../services/fulfillment');
const { providerStatus, dataMines, techlink } = require('../services/providers');

const router = express.Router();
router.use(requireAuth, requireAdmin);

async function recordAdminAction(req, action, entityType, entityId, details = {}) {
  return recordAdminAudit({ actor: req.user, action, entityType, entityId, details });
}


function adminPublicTicket(ticket) {
  const user = ticket.userId && typeof ticket.userId === 'object' ? ticket.userId : null;
  return {
    _id: String(ticket._id),
    ticketNumber: ticket.ticketNumber,
    subject: ticket.subject,
    category: ticket.category,
    priority: ticket.priority,
    status: ticket.status,
    orderId: ticket.orderId || '',
    messages: (ticket.messages || []).map(({ _id, senderRole, senderName, body, createdAt }) => ({ _id, senderRole, senderName, body, createdAt })),
    createdAt: ticket.createdAt,
    updatedAt: ticket.updatedAt,
    lastMessageAt: ticket.lastMessageAt,
    customer: user ? { name: user.name, email: user.email, phone: user.phone } : null,
  };
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

router.get('/administrators', async (req, res) => {
  try {
    const filter = { roles: 'User' };
    if (typeof req.query.q === 'string' && req.query.q.trim()) {
      const query = escapeRegex(req.query.q.trim().slice(0, 80));
      filter.$or = [{ name: { $regex: query, $options: 'i' } }, { email: { $regex: query, $options: 'i' } }];
    }
    const administrators = await User.find(filter)
      .select('name email roles adminPermissions createdAt').sort({ createdAt: -1 }).limit(100).lean();
    return res.json({ administrators, permissionCatalog: ADMIN_PERMISSION_CATALOG });
  } catch (error) {
    console.error('Admin access list error:', error);
    return res.status(500).json({ error: 'Unable to load administrator access' });
  }
});

router.patch('/administrators/:adminId/permissions', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.adminId)) return res.status(400).json({ error: 'Invalid administrator ID' });
  const requested = req.body?.permissions;
  if (!Array.isArray(requested) || requested.length > ADMIN_PERMISSION_CATALOG.length
    || requested.some((permission) => !ADMIN_PERMISSION_CATALOG.includes(permission))
    || new Set(requested).size !== requested.length) {
    return res.status(400).json({ error: 'Permissions must be a unique list of supported administrator permissions' });
  }
  if (requested.some((permission) => permission !== 'finance:read') && !requested.includes('finance:read')) {
    return res.status(400).json({ error: 'Finance read permission is required alongside delegated finance actions' });
  }
  if (requested.some((permission) => permission.startsWith('security:') && permission !== 'security:read') && !requested.includes('security:read')) {
    return res.status(400).json({ error: 'Security read permission is required alongside delegated security actions' });
  }
  const session = await mongoose.startSession();
  try {
    let administrator;
    await session.withTransaction(async () => {
      administrator = await User.findById(req.params.adminId).session(session);
      if (!administrator) { const error = new Error('Administrator account not found'); error.statusCode = 404; throw error; }
      if (administrator.roles.includes('Admin')) { const error = new Error('Full administrators do not need delegated permissions'); error.statusCode = 409; throw error; }
      administrator.adminPermissions = requested;
      const roles = new Set(administrator.roles || []);
      if (requested.length) roles.add('Staff');
      else roles.delete('Staff');
      administrator.roles = [...roles];
      await administrator.save({ session });
      await recordAdminAudit({
        actor: req.user, action: 'ADMIN_PERMISSIONS_UPDATED', entityType: 'security',
        entityId: administrator._id, details: { permissions: requested },
        outcome: 'SUCCEEDED', session,
      });
    });
    return res.json({ administrator: {
      id: administrator._id, name: administrator.name, email: administrator.email,
      roles: administrator.roles, adminPermissions: administrator.adminPermissions,
    } });
  } catch (error) {
    return res.status(error.statusCode || 500).json({ error: error.statusCode ? error.message : 'Unable to update administrator permissions' });
  } finally {
    await session.endSession();
  }
});

router.get('/audit-logs', async (req, res) => {
  try {
    const page = Math.max(1, Math.min(100000, Number.parseInt(req.query.page, 10) || 1));
    const limit = Math.max(1, Math.min(100, Number.parseInt(req.query.limit, 10) || 25));
    const filter = {};
    if (typeof req.query.action === 'string' && req.query.action.trim()) filter.action = req.query.action.trim().slice(0, 80);
    const [logs, total] = await Promise.all([
      AdminAuditLog.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      AdminAuditLog.countDocuments(filter),
    ]);
    return res.json({ logs, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (err) {
    console.error('Admin audit log list error:', err);
    return res.status(500).json({ error: 'Unable to load audit history' });
  }
});

router.get('/providers/status', (_req, res) => res.json(providerStatus()));

router.get('/providers/datamines/products', async (_req, res) => {
  try {
    const catalogue = await dataMines.getProducts();
    return res.json(catalogue);
  } catch (err) {
    return res.status(502).json({ error: err.message || 'Unable to load Data Mines catalogue' });
  }
});

router.get('/providers/balances', async (_req, res) => {
  const results = await Promise.all([
    dataMines.getBalance()
      .then((data) => ({ provider: 'DATAMINES', ok: true, balance: data.balance, currency: data.currency || 'GHS' }))
      .catch((err) => ({ provider: 'DATAMINES', ok: false, error: err.message })),
    techlink.getBalance()
      .then((data) => {
        const wallet = data.wallet || data.data || data;
        return { provider: 'TECHLINK', ok: true, balance: wallet.balance ?? wallet.availableBalance ?? null, currency: wallet.currency || 'GHS' };
      })
      .catch((err) => ({ provider: 'TECHLINK', ok: false, error: err.message })),
  ]);
  return res.json({ providers: results });
});

router.patch('/bundles/:bundleId/provider', async (req, res) => {
  try {
    const { provider, dataMinesProductId, techlinkProductName } = req.body || {};
    const selected = String(provider || '').toUpperCase();
    if (!['DATAMINES', 'TECHLINK'].includes(selected)) {
      return res.status(400).json({ error: 'Provider must be DATAMINES or TECHLINK' });
    }
    if (selected === 'DATAMINES' && (!Number.isInteger(Number(dataMinesProductId)) || Number(dataMinesProductId) <= 0)) {
      return res.status(400).json({ error: 'A valid Data Mines product ID is required' });
    }
    if (selected === 'TECHLINK' && (typeof techlinkProductName !== 'string' || !techlinkProductName.trim())) {
      return res.status(400).json({ error: 'A Techlink product name is required' });
    }
    const update = {
      provider: selected,
      dataMinesProductId: selected === 'DATAMINES' ? Number(dataMinesProductId) : null,
      techlinkProductName: selected === 'TECHLINK' ? techlinkProductName.trim() : null,
    };
    const bundle = await Bundle.findOneAndUpdate(
      { bundleId: req.params.bundleId },
      { $set: update },
      { new: true, runValidators: true }
    ).lean();
    if (!bundle) return res.status(404).json({ error: 'Bundle not found' });
    await recordAdminAction(req, 'BUNDLE_PROVIDER_MAPPING_UPDATED', 'bundle', bundle.bundleId, { provider: selected });
    return res.json({ bundle });
  } catch (err) {
    console.error('Admin provider mapping error:', err);
    return res.status(500).json({ error: 'Unable to update bundle provider mapping' });
  }
});

router.post('/orders/:orderId/reconcile', async (req, res) => {
  try {
    const order = await reconcileDataMinesOrder(req.params.orderId);
    await recordAdminAction(req, 'ORDER_PROVIDER_RECONCILED', 'order', order.orderId, { provider: 'DATAMINES', fulfillmentStatus: order.fulfillmentStatus });
    return res.json({ order });
  } catch (err) {
    console.error('Admin provider reconciliation error:', err);
    return res.status(err.statusCode || 502).json({ error: err.message || 'Unable to reconcile provider order' });
  }
});

router.post('/orders/:orderId/fulfill', async (req, res) => {
  try {
    const order = await submitPaidOrder(req.params.orderId);
    await recordAdminAction(req, 'ORDER_FULFILLMENT_SUBMITTED', 'order', order.orderId, { provider: order.fulfillmentProvider, fulfillmentStatus: order.fulfillmentStatus });
    return res.json({ order });
  } catch (err) {
    console.error('Admin fulfillment dispatch error:', err);
    return res.status(err.statusCode || 500).json({ error: err.message || 'Unable to submit fulfillment' });
  }
});

router.get('/bundles', async (_req, res) => {
  try {
    const bundles = await Bundle.find({}).sort({ network: 1, price: 1 }).select('-__v').lean();
    return res.json({ bundles });
  } catch (err) {
    console.error('Admin list bundles error:', err);
    return res.status(500).json({ error: 'Unable to load bundle catalogue' });
  }
});

router.patch('/bundles/:bundleId/status', async (req, res) => {
  try {
    if (typeof req.body?.active !== 'boolean') {
      return res.status(400).json({ error: 'Bundle active status must be a boolean' });
    }
    const bundle = await Bundle.findOneAndUpdate(
      { bundleId: req.params.bundleId },
      { $set: { active: req.body.active } },
      { new: true, runValidators: true }
    ).select('-__v').lean();
    if (!bundle) return res.status(404).json({ error: 'Bundle not found' });
    await recordAdminAction(req, req.body.active ? 'BUNDLE_ACTIVATED' : 'BUNDLE_DEACTIVATED', 'bundle', bundle.bundleId, { active: bundle.active });
    return res.json({ bundle });
  } catch (err) {
    console.error('Admin bundle status error:', err);
    return res.status(500).json({ error: 'Unable to update bundle status' });
  }
});

router.get('/customers/:customerId', async (req, res) => {
  try {
    if (!/^[a-f\d]{24}$/i.test(req.params.customerId)) {
      return res.status(400).json({ error: 'Invalid customer ID' });
    }
    const customer = await User.findOne({ _id: req.params.customerId, roles: 'User' })
      .select('name email phone roles createdAt').lean();
    if (!customer) return res.status(404).json({ error: 'Customer not found' });
    const [summary, recentOrders] = await Promise.all([
      Order.aggregate([
        { $match: { userId: customer._id } },
        { $group: {
          _id: null,
          totalOrders: { $sum: 1 },
          paidOrders: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'PAID'] }, 1, 0] } },
          totalPaid: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'PAID'] }, '$amount', 0] } },
          totalRefunded: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'REFUNDED'] }, '$amount', 0] } },
        } },
      ]),
      Order.find({ userId: customer._id }).sort({ createdAt: -1 }).limit(20)
        .select('orderId network bundleSize amount paymentStatus orderStatus fulfillmentStatus createdAt paidAt completedAt').lean(),
    ]);
    return res.json({
      customer,
      summary: summary[0] || { totalOrders: 0, paidOrders: 0, totalPaid: 0, totalRefunded: 0 },
      recentOrders,
    });
  } catch (err) {
    console.error('Admin customer detail error:', err);
    return res.status(500).json({ error: 'Unable to load customer details' });
  }
});

router.get('/customers', async (req, res) => {
  try {
    const page = Math.max(1, Math.min(100000, Number.parseInt(req.query.page, 10) || 1));
    const limit = Math.max(1, Math.min(100, Number.parseInt(req.query.limit, 10) || 25));
    const filter = { roles: 'User' };
    if (typeof req.query.q === 'string' && req.query.q.trim()) {
      const query = escapeRegex(req.query.q.trim().slice(0, 80));
      filter.$or = [
        { name: { $regex: query, $options: 'i' } },
        { email: { $regex: query, $options: 'i' } },
        { phone: { $regex: query } },
      ];
    }
    const [customers, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit)
        .select('name email phone roles createdAt').lean(),
      User.countDocuments(filter),
    ]);
    return res.json({ customers, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (err) {
    console.error('Admin list customers error:', err);
    return res.status(500).json({ error: 'Unable to load customers' });
  }
});

router.get('/reports/financial', async (req, res) => {
  try {
    const end = req.query.to ? new Date(req.query.to) : new Date();
    const start = req.query.from ? new Date(req.query.from) : new Date(end.getTime() - 29 * 86400000);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) {
      return res.status(400).json({ error: 'A valid report date range is required' });
    }
    if (end.getTime() - start.getTime() > 366 * 86400000) {
      return res.status(400).json({ error: 'Financial reports are limited to 366 days per request' });
    }
    end.setHours(23, 59, 59, 999);
    const [collections, completedRefunds, legacyRefunds] = await Promise.all([
      Order.aggregate([
        { $match: { $or: [
          { paymentStatus: { $in: ['PAID', 'REFUNDED'] }, paidAt: { $gte: start, $lte: end } },
          { paymentStatus: { $in: ['PAID', 'REFUNDED'] }, paidAt: null, createdAt: { $gte: start, $lte: end } },
        ] } },
        { $project: {
          reportDate: { $dateToString: { format: '%Y-%m-%d', date: { $ifNull: ['$paidAt', '$createdAt'] }, timezone: 'Africa/Accra' } },
          amount: 1,
        } },
        { $group: { _id: '$reportDate', paidCount: { $sum: 1 }, grossCollected: { $sum: '$amount' } } },
      ]),
      Refund.aggregate([
        { $match: { status: 'SUCCEEDED', completedAt: { $gte: start, $lte: end } } },
        { $project: {
          reportDate: { $dateToString: { format: '%Y-%m-%d', date: '$completedAt', timezone: 'Africa/Accra' } },
          amount: { $divide: ['$amountPesewas', 100] },
        } },
        { $group: { _id: '$reportDate', refundedCount: { $sum: 1 }, refunds: { $sum: '$amount' } } },
      ]),
      Order.aggregate([
        { $match: {
          paymentStatus: 'REFUNDED',
          $and: [{ $or: [{ refundedAmount: { $exists: false } }, { refundedAmount: 0 }] }],
          $or: [
            { refundedAt: { $gte: start, $lte: end } },
            { refundedAt: null, createdAt: { $gte: start, $lte: end } },
          ],
        } },
        { $project: {
          reportDate: { $dateToString: { format: '%Y-%m-%d', date: { $ifNull: ['$refundedAt', '$createdAt'] }, timezone: 'Africa/Accra' } },
          amount: 1,
        } },
        { $group: { _id: '$reportDate', refundedCount: { $sum: 1 }, refunds: { $sum: '$amount' } } },
      ]),
    ]);
    const dailyMap = new Map();
    for (const row of collections) dailyMap.set(row._id, { date: row._id, paidCount: row.paidCount, refundedCount: 0, grossCollected: row.grossCollected, refunds: 0 });
    for (const row of [...completedRefunds, ...legacyRefunds]) {
      const current = dailyMap.get(row._id) || { date: row._id, paidCount: 0, refundedCount: 0, grossCollected: 0, refunds: 0 };
      current.refundedCount += row.refundedCount;
      current.refunds += row.refunds;
      dailyMap.set(row._id, current);
    }
    const rows = [...dailyMap.values()].sort((a, b) => a.date.localeCompare(b.date));
    const totals = rows.reduce((acc, row) => ({
      paidCount: acc.paidCount + row.paidCount,
      refundedCount: acc.refundedCount + row.refundedCount,
      grossCollected: acc.grossCollected + row.grossCollected,
      refunds: acc.refunds + row.refunds,
    }), { paidCount: 0, refundedCount: 0, grossCollected: 0, refunds: 0 });
    return res.json({
      currency: 'GHS',
      range: { from: start.toISOString(), to: end.toISOString() },
      totals: { ...totals, netCollected: totals.grossCollected - totals.refunds },
      daily: rows.map(row => ({ ...row, netCollected: row.grossCollected - row.refunds })),
      note: 'Gross collections are based on paid order records. Refunds are based on completed refund records plus legacy fully-refunded orders; this is not a bank settlement or provider wallet reconciliation report.',
    });
  } catch (err) {
    console.error('Admin financial report error:', err);
    return res.status(500).json({ error: 'Unable to generate financial report' });
  }
});

router.get('/overview', async (_req, res) => {
  try {
    const [orderStats, customerCount, activeBundleCount] = await Promise.all([
      Order.aggregate([
        {
          $group: {
            _id: null,
            totalOrders: { $sum: 1 },
            paidOrders: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'PAID'] }, 1, 0] } },
            processingOrders: { $sum: { $cond: [{ $eq: ['$orderStatus', 'PROCESSING'] }, 1, 0] } },
            completedOrders: { $sum: { $cond: [{ $eq: ['$orderStatus', 'COMPLETED'] }, 1, 0] } },
            failedOrders: { $sum: { $cond: [{ $eq: ['$orderStatus', 'FAILED'] }, 1, 0] } },
            paidVolume: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'PAID'] }, '$amount', 0] } },
          },
        },
      ]),
      User.countDocuments({ roles: 'User' }),
      Bundle.countDocuments({ active: true }),
    ]);

    return res.json({
      orders: orderStats[0] || {
        totalOrders: 0, paidOrders: 0, processingOrders: 0,
        completedOrders: 0, failedOrders: 0, paidVolume: 0,
      },
      customers: customerCount,
      activeBundles: activeBundleCount,
      currency: 'GHS',
    });
  } catch (err) {
    console.error('Admin overview error:', err);
    return res.status(500).json({ error: 'Unable to load administration overview' });
  }
});

router.get('/payments', async (req, res) => {
  try {
    const page = Math.max(1, Math.min(100000, Number.parseInt(req.query.page, 10) || 1));
    const limit = Math.max(1, Math.min(100, Number.parseInt(req.query.limit, 10) || 25));
    const filter = {};
    const allowedStatuses = ['PENDING', 'SUCCESS', 'FAILED'];
    const allowedPurposes = ['ORDER_PAYMENT', 'WALLET_FUNDING'];
    if (typeof req.query.status === 'string' && allowedStatuses.includes(req.query.status.toUpperCase())) {
      filter.status = req.query.status.toUpperCase();
    }
    if (typeof req.query.purpose === 'string' && allowedPurposes.includes(req.query.purpose.toUpperCase())) {
      filter.purpose = req.query.purpose.toUpperCase();
    }
    if (typeof req.query.q === 'string' && req.query.q.trim()) {
      const query = escapeRegex(req.query.q.trim().slice(0, 80));
      filter.$or = [
        { reference: { $regex: query, $options: 'i' } },
        { orderId: { $regex: query, $options: 'i' } },
      ];
    }
    const [payments, total] = await Promise.all([
      Payment.find(filter).populate('userId', 'name email phone')
        .sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      Payment.countDocuments(filter),
    ]);
    return res.json({
      payments: payments.map((payment) => ({
        ...payment,
        customer: payment.userId && typeof payment.userId === 'object' ? payment.userId : null,
        userId: payment.userId?._id || payment.userId,
      })),
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
      currency: 'GHS',
      note: 'Payment records are created from this release onward. Older orders and wallet funding entries may not have a separate payment record.',
    });
  } catch (err) {
    console.error('Admin payment list error:', err);
    return res.status(500).json({ error: 'Unable to load payment records' });
  }
});

router.get('/wallets', async (req, res) => {
  try {
    const page = Math.max(1, Math.min(100000, Number.parseInt(req.query.page, 10) || 1));
    const limit = Math.max(1, Math.min(100, Number.parseInt(req.query.limit, 10) || 25));
    const filter = { roles: 'User' };
    if (typeof req.query.q === 'string' && req.query.q.trim()) {
      const query = escapeRegex(req.query.q.trim().slice(0, 80));
      filter.$or = [
        { name: { $regex: query, $options: 'i' } },
        { email: { $regex: query, $options: 'i' } },
        { phone: { $regex: query } },
      ];
    }
    const [customers, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit)
        .select('name email phone createdAt').lean(),
      User.countDocuments(filter),
    ]);

    // Ensure completed legacy funding is included before displaying customer balances.
    await Promise.all(customers.map((customer) => syncCompletedFundingForUser(customer._id)));
    const accounts = await WalletAccount.find({ userId: { $in: customers.map((customer) => customer._id) } }).lean();
    const byUser = new Map(accounts.map((account) => [String(account.userId), account]));
    const wallets = customers.map((customer) => {
      const account = byUser.get(String(customer._id));
      return {
        customer,
        balance: fromPesewas(account?.balancePesewas || 0),
        currency: account?.currency || 'GHS',
        updatedAt: account?.updatedAt || null,
      };
    });
    const aggregate = await WalletAccount.aggregate([
      { $group: { _id: '$currency', balancePesewas: { $sum: '$balancePesewas' }, accounts: { $sum: 1 } } },
    ]);
    return res.json({
      wallets,
      totals: aggregate.map((row) => ({ currency: row._id, balance: fromPesewas(row.balancePesewas), accounts: row.accounts })),
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
      note: 'Balances reflect completed funding credits and wallet purchase debits recorded in the wallet ledger. Refund credits and manual adjustments are not enabled.',
    });
  } catch (err) {
    console.error('Admin wallet list error:', err);
    return res.status(500).json({ error: 'Unable to load customer wallets' });
  }
});

router.get('/wallets/:customerId/ledger', async (req, res) => {
  try {
    if (!/^[a-f\d]{24}$/i.test(req.params.customerId)) {
      return res.status(400).json({ error: 'Invalid customer ID' });
    }
    const customer = await User.findOne({ _id: req.params.customerId, roles: 'User' })
      .select('name email phone createdAt').lean();
    if (!customer) return res.status(404).json({ error: 'Customer not found' });
    await syncCompletedFundingForUser(customer._id);
    const [account, entries] = await Promise.all([
      WalletAccount.findOne({ userId: customer._id }).lean(),
      WalletLedger.find({ userId: customer._id }).sort({ createdAt: -1 }).limit(100).lean(),
    ]);
    return res.json({
      customer,
      balance: fromPesewas(account?.balancePesewas || 0),
      currency: account?.currency || 'GHS',
      entries: entries.map((entry) => ({
        ...entry,
        amount: fromPesewas(entry.amountPesewas),
        balanceAfter: fromPesewas(entry.balanceAfterPesewas),
      })),
    });
  } catch (err) {
    console.error('Admin wallet ledger error:', err);
    return res.status(500).json({ error: 'Unable to load wallet history' });
  }
});

router.get('/orders', async (req, res) => {
  try {
    const page = Math.max(1, Math.min(100000, Number.parseInt(req.query.page, 10) || 1));
    const limit = Math.max(1, Math.min(100, Number.parseInt(req.query.limit, 10) || 25));
    const filter = {};
    if (typeof req.query.status === 'string' && req.query.status) filter.orderStatus = req.query.status.toUpperCase();
    if (typeof req.query.paymentStatus === 'string' && req.query.paymentStatus) filter.paymentStatus = req.query.paymentStatus.toUpperCase();
    if (typeof req.query.q === 'string' && req.query.q.trim()) {
      const query = escapeRegex(req.query.q.trim().slice(0, 80));
      filter.$or = [{ orderId: { $regex: query, $options: 'i' } }, { recipientPhone: { $regex: query } }];
    }

    const [orders, total] = await Promise.all([
      Order.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).populate('userId', 'name email').select('-__v').lean(),
      Order.countDocuments(filter),
    ]);
    return res.json({ orders, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (err) {
    console.error('Admin list orders error:', err);
    return res.status(500).json({ error: 'Unable to load orders' });
  }
});

router.get('/orders/:orderId', async (req, res) => {
  try {
    const order = await Order.findOne({ orderId: req.params.orderId })
      .select('orderId network bundleSize validity recipientPhone amount currency paymentStatus orderStatus fulfillmentStatus fulfillmentProvider paymentMethod paymentProvider providerPaymentId providerReference failureReason createdAt paidAt completedAt refundedAt userId')
      .populate('userId', 'name email phone').lean();
    if (!order) return res.status(404).json({ error: 'Order not found' });
    const { userId, ...safeOrder } = order;
    return res.json({ order: { ...safeOrder, customer: userId ? { name: userId.name, email: userId.email, phone: userId.phone } : null } });
  } catch (err) {
    console.error('Admin get order error:', err);
    return res.status(500).json({ error: 'Unable to load order' });
  }
});


router.get('/support-tickets', async (req, res) => {
  try {
    const page = Math.max(1, Math.min(100000, Number.parseInt(req.query.page, 10) || 1));
    const limit = Math.max(1, Math.min(100, Number.parseInt(req.query.limit, 10) || 25));
    const filter = {};
    if (typeof req.query.status === 'string' && req.query.status) filter.status = req.query.status;
    if (typeof req.query.q === 'string' && req.query.q.trim()) {
      const query = escapeRegex(req.query.q.trim().slice(0, 80));
      filter.$or = [{ ticketNumber: { $regex: query, $options: 'i' } }, { subject: { $regex: query, $options: 'i' } }];
    }
    const [tickets, total] = await Promise.all([
      SupportTicket.find(filter).sort({ lastMessageAt: -1 }).skip((page - 1) * limit).limit(limit)
        .populate('userId', 'name email phone').lean(),
      SupportTicket.countDocuments(filter),
    ]);
    return res.json({ tickets: tickets.map(adminPublicTicket), pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (err) {
    console.error('Admin support ticket list error:', err);
    return res.status(500).json({ error: 'Unable to load support requests' });
  }
});

router.get('/support-tickets/:ticketId', async (req, res) => {
  try {
    const ticket = await SupportTicket.findById(req.params.ticketId)
      .populate('userId', 'name email phone').lean();
    if (!ticket) return res.status(404).json({ error: 'Support request not found' });
    return res.json({ ticket: adminPublicTicket(ticket) });
  } catch (err) {
    return res.status(400).json({ error: 'Invalid support request ID' });
  }
});

router.post('/support-tickets/:ticketId/messages', async (req, res) => {
  const body = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
  if (body.length < 2 || body.length > 5000) return res.status(400).json({ error: 'Reply must be between 2 and 5,000 characters' });
  try {
    const ticket = await SupportTicket.findById(req.params.ticketId);
    if (!ticket) return res.status(404).json({ error: 'Support request not found' });
    if (ticket.status === 'closed') return res.status(409).json({ error: 'Closed requests cannot receive replies' });
    if (ticket.messages.length >= 500) return res.status(409).json({ error: 'This conversation has reached its message limit. Ask the customer to create a new support request.' });
    ticket.messages.push({ senderId: req.user._id, senderRole: 'admin', senderName: req.user.name || req.user.email, body });
    ticket.status = 'waiting_customer';
    ticket.lastMessageAt = new Date();
    ticket.updatedAt = new Date();
    await ticket.save();
    await ticket.populate('userId', 'name email phone');
    try {
      await Notification.create({
        userId: ticket.userId._id,
        dedupeKey: `support:${ticket._id}:${ticket.messages[ticket.messages.length - 1]._id}`,
        title: 'Support team replied',
        message: `There is a new reply to your support request “${ticket.subject}”.`,
        kind: 'account',
        tone: 'blue',
      });
    } catch (notificationError) {
      console.error('Support reply notification failed:', notificationError.message);
    }
    await recordAdminAction(req, 'SUPPORT_TICKET_REPLIED', 'support_ticket', ticket.ticketNumber, {});
    return res.json({ ticket: adminPublicTicket(ticket) });
  } catch (err) {
    console.error('Admin support reply error:', err);
    return res.status(500).json({ error: 'Unable to send support reply' });
  }
});

router.patch('/support-tickets/:ticketId/status', async (req, res) => {
  const allowed = ['open', 'in_progress', 'waiting_customer', 'resolved', 'closed'];
  if (!allowed.includes(req.body?.status)) return res.status(400).json({ error: 'Choose a valid support status' });
  try {
    const ticket = await SupportTicket.findByIdAndUpdate(req.params.ticketId,
      { $set: { status: req.body.status, updatedAt: new Date() } }, { new: true, runValidators: true }).populate('userId', 'name email phone').lean();
    if (!ticket) return res.status(404).json({ error: 'Support request not found' });
    await recordAdminAction(req, 'SUPPORT_TICKET_STATUS_UPDATED', 'support_ticket', ticket.ticketNumber, { status: ticket.status });
    return res.json({ ticket: adminPublicTicket(ticket) });
  } catch (err) {
    return res.status(400).json({ error: 'Unable to update support status' });
  }
});

module.exports = router;

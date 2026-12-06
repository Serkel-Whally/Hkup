const express = require('express');
const Order = require('../models/Order');
const User = require('../models/User');
const Bundle = require('../models/Bundle');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { submitPaidOrder, reconcileDataMinesOrder } = require('../services/fulfillment');
const { providerStatus, dataMines, techlink } = require('../services/providers');

const router = express.Router();
router.use(requireAuth, requireAdmin);

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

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
    return res.json({ bundle });
  } catch (err) {
    console.error('Admin provider mapping error:', err);
    return res.status(500).json({ error: 'Unable to update bundle provider mapping' });
  }
});

router.post('/orders/:orderId/reconcile', async (req, res) => {
  try {
    const order = await reconcileDataMinesOrder(req.params.orderId);
    return res.json({ order });
  } catch (err) {
    console.error('Admin provider reconciliation error:', err);
    return res.status(err.statusCode || 502).json({ error: err.message || 'Unable to reconcile provider order' });
  }
});

router.post('/orders/:orderId/fulfill', async (req, res) => {
  try {
    const order = await submitPaidOrder(req.params.orderId);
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
    return res.json({ bundle });
  } catch (err) {
    console.error('Admin bundle status error:', err);
    return res.status(500).json({ error: 'Unable to update bundle status' });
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
    const order = await Order.findOne({ orderId: req.params.orderId }).select('-__v').lean();
    if (!order) return res.status(404).json({ error: 'Order not found' });
    return res.json({ order });
  } catch (err) {
    console.error('Admin get order error:', err);
    return res.status(500).json({ error: 'Unable to load order' });
  }
});

module.exports = router;

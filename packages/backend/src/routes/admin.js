const express = require('express');
const Order = require('../models/Order');
const User = require('../models/User');
const Bundle = require('../models/Bundle');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth, requireAdmin);

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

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
            paidVolume: {
              $sum: { $cond: [{ $eq: ['$paymentStatus', 'PAID'] }, '$amount', 0] },
            },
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
    if (typeof req.query.paymentStatus === 'string' && req.query.paymentStatus) {
      filter.paymentStatus = req.query.paymentStatus.toUpperCase();
    }
    if (typeof req.query.q === 'string' && req.query.q.trim()) {
      const query = escapeRegex(req.query.q.trim().slice(0, 80));
      filter.$or = [{ orderId: { $regex: query, $options: 'i' } }, { recipientPhone: { $regex: query } }];
    }

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .select('-__v')
        .lean(),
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

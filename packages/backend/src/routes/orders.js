const express = require('express');
const { v4: uuid } = require('uuid');
const Bundle = require('../models/Bundle');
const Order = require('../models/Order');
const { requireAuth } = require('../middleware/auth');
const { normalizeGhanaPhone } = require('../utils/phone');
const { matchesOrderRequest } = require('../utils/orderRequest');

const router = express.Router();

router.post('/', requireAuth, async (req, res) => {
  try {
    const { bundleId, recipientPhone, paymentMethod = 'Card', paymentProvider = 'Paystack', idempotencyKey } = req.body || {};
    if (!bundleId || typeof recipientPhone !== 'string' || typeof idempotencyKey !== 'string'
      || !/^[a-zA-Z0-9._:-]{8,100}$/.test(idempotencyKey)) {
      return res.status(400).json({ error: 'bundleId, recipientPhone and a valid idempotencyKey are required' });
    }
    const bundle = await Bundle.findOne({ bundleId, active: true }).lean();
    if (!bundle) return res.status(404).json({ error: 'Bundle not found or unavailable' });

    const normalizedRecipient = normalizeGhanaPhone(recipientPhone);
    if (!normalizedRecipient) {
      return res.status(400).json({ error: 'Invalid Ghana recipient phone number' });
    }
    if (!['Card', 'Mobile Money'].includes(paymentMethod) || paymentProvider !== 'Paystack') {
      return res.status(400).json({ error: 'Unsupported payment method' });
    }

    const existingOrder = await Order.findOne({ userId: req.user._id, requestId: idempotencyKey });
    if (existingOrder) {
      const sameRequest = matchesOrderRequest(existingOrder, {
        bundleId: bundle.bundleId, recipientPhone: normalizedRecipient, paymentMethod,
      });
      if (!sameRequest) return res.status(409).json({ error: 'This checkout request was already used for different order details' });
      return res.status(200).json({ order: existingOrder });
    }

    const orderId = `CLD-${Date.now()}-${uuid().slice(0, 8).toUpperCase()}`;
    const order = await Order.create({
      orderId, requestId: idempotencyKey, userId: req.user._id, planId: bundle.bundleId, bundleId: bundle.bundleId,
      network: bundle.network, bundleSize: bundle.size, validity: bundle.validity,
      recipientPhone: normalizedRecipient, amount: bundle.price, currency: 'GHS',
      paymentStatus: 'PENDING', orderStatus: 'AWAITING_PAYMENT', paymentMethod, paymentProvider,
    });
    return res.status(201).json({ order });
  } catch (err) {
    if (err.code === 11000 && req.body?.idempotencyKey) {
      const existingOrder = await Order.findOne({ userId: req.user._id, requestId: req.body.idempotencyKey });
      if (existingOrder) {
        const retryPhone = normalizeGhanaPhone(req.body?.recipientPhone);
        const retryPaymentMethod = req.body?.paymentMethod || 'Card';
        const sameRequest = matchesOrderRequest(existingOrder, {
          bundleId: req.body?.bundleId, recipientPhone: retryPhone, paymentMethod: retryPaymentMethod,
        });
        if (sameRequest) return res.status(200).json({ order: existingOrder });
        return res.status(409).json({ error: 'This checkout request was already used for different order details' });
      }
    }
    console.error('Create order error:', err);
    return res.status(500).json({ error: 'Unable to create order' });
  }
});

router.get('/', requireAuth, async (req, res) => {
  try {
    const orders = await Order.find({ userId: req.user._id }).sort({ createdAt: -1 }).lean();
    res.json({ orders });
  } catch (err) {
    console.error('List orders error:', err);
    res.status(500).json({ error: 'Unable to load orders' });
  }
});

router.get('/:orderId', requireAuth, async (req, res) => {
  try {
    const order = await Order.findOne({ orderId: req.params.orderId, userId: req.user._id }).lean();
    if (!order) return res.status(404).json({ error: 'Order not found' });
    return res.json(order);
  } catch (err) {
    console.error('Get order error:', err);
    return res.status(500).json({ error: 'Unable to load order' });
  }
});

module.exports = router;

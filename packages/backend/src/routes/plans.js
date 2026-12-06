const express = require('express');
const Plan = require('../models/Plan');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.get('/', requireAuth, async (_req, res) => {
  try {
    const plans = await Plan.find({ active: true }).sort({ price: 1 }).lean();
    return res.json(plans);
  } catch (err) {
    console.error('List plans error:', err);
    return res.status(500).json({ error: 'Unable to load plans' });
  }
});

router.post('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { id, title, description, price, currency = 'GHS', validityDays = 30 } = req.body || {};
    const amount = Number(price);
    if (typeof id !== 'string' || !id.trim() || typeof title !== 'string' || !title.trim()
      || !Number.isFinite(amount) || amount <= 0
      || !Number.isInteger(Number(validityDays)) || Number(validityDays) < 1
      || currency !== 'GHS') {
      return res.status(400).json({ error: 'Provide a valid plan id, title, GHS price and validity' });
    }

    const plan = await Plan.create({
      id: id.trim(),
      title: title.trim(),
      description: typeof description === 'string' ? description.trim().slice(0, 500) : '',
      price: amount,
      currency,
      validityDays: Number(validityDays),
      active: true,
    });
    return res.status(201).json(plan);
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ error: 'Plan already exists' });
    console.error('Create plan error:', err);
    return res.status(500).json({ error: 'Unable to create plan' });
  }
});

module.exports = router;

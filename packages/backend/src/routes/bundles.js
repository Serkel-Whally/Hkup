const express = require('express');
const Bundle = require('../models/Bundle');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const filter = { active: true };
    if (req.query.network) filter.network = req.query.network;
    const bundles = await Bundle.find(filter).sort({ price: 1 }).lean();
    res.json(bundles);
  } catch (err) {
    console.error('List bundles error:', err);
    res.status(500).json({ error: 'Unable to load bundles' });
  }
});

router.post('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { network, size, validity, price, providerCost = 0, isPopular = false } = req.body || {};
    const validNetworks = ['MTN', 'Telecel', 'AirtelTigo'];
    const amount = Number(price);
    const cost = Number(providerCost);
    if (!validNetworks.includes(network) || typeof size !== 'string' || !size.trim()
      || typeof validity !== 'string' || !validity.trim()
      || !Number.isFinite(amount) || amount <= 0
      || !Number.isFinite(cost) || cost < 0 || cost > amount) {
      return res.status(400).json({ error: 'Provide a valid network, size, validity and price' });
    }
    const bundleId = `${network.toLowerCase().replace(/\s+/g, '-')}-${size.trim().toLowerCase().replace(/\s+/g, '-')}`;
    if (await Bundle.findOne({ bundleId })) return res.status(409).json({ error: 'Bundle already exists' });
    const bundle = await Bundle.create({
      bundleId, network, size: size.trim(), validity: validity.trim(),
      price: amount, providerCost: cost, isPopular: Boolean(isPopular), active: true,
    });
    return res.status(201).json(bundle);
  } catch (err) {
    console.error('Create bundle error:', err);
    return res.status(500).json({ error: 'Unable to create bundle' });
  }
});

module.exports = router;

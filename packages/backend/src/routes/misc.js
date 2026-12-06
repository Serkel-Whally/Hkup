const express = require('express');

const router = express.Router();

router.get('/health', (_req, res) => res.json({ ok: true }));

router.get('/api-info', (_req, res) => {
  res.json({
    name: 'CelluLite Data API',
    status: 'online',
    version: '1.0.0',
    features: ['auth', 'bundles', 'orders', 'wallet', 'paystack'],
  });
});

module.exports = router;

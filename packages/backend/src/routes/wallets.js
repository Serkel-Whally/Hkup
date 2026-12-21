const express = require('express');
const { v4: uuid } = require('uuid');
const WalletTransaction = require('../models/WalletTransaction');
const WalletAccount = require('../models/WalletAccount');
const WalletLedger = require('../models/WalletLedger');
const Bundle = require('../models/Bundle');
const { syncCompletedFundingForUser, fromPesewas } = require('../services/walletLedger');
const { createWalletPurchase } = require('../services/walletPurchases');
const { submitPaidOrder } = require('../services/fulfillment');
const { normalizeGhanaPhone } = require('../utils/phone');
const Payment = require('../models/Payment');
const { ensurePaymentRecord } = require('../services/payments');
const { requireAuth } = require('../middleware/auth');
const { initializeTransaction, verifyTransaction } = require('../services/paystack');
const { settleWalletFunding } = require('../services/wallet');

const router = express.Router();

router.use(requireAuth);

router.get('/', async (req, res) => {
  try {
    const userId = req.user._id;
    // Idempotently bring all historical completed Paystack funding into the new ledger.
    await syncCompletedFundingForUser(userId);
    const [account, ledger, transactions] = await Promise.all([
      WalletAccount.findOne({ userId }).lean(),
      WalletLedger.find({ userId }).sort({ createdAt: -1 }).limit(50).lean(),
      WalletTransaction.find({ userId }).sort({ createdAt: -1 }).limit(25).lean(),
    ]);
    return res.json({
      balance: fromPesewas(account?.balancePesewas || 0),
      currency: account?.currency || 'GHS',
      ledger: ledger.map((entry) => ({ ...entry, amount: fromPesewas(entry.amountPesewas), balanceAfter: fromPesewas(entry.balanceAfterPesewas) })),
      transactions,
    });
  } catch (err) {
    console.error('Get wallet error:', err);
    return res.status(500).json({ error: 'Unable to load wallet' });
  }
});

router.post('/fund/initialize', async (req, res) => {
  let funding;
  try {
    const amountInput = Number(req.body?.amount);
    const amount = Math.round(amountInput * 100) / 100;
    if (!Number.isFinite(amountInput) || amount <= 0 || amount !== amountInput
      || !Number.isSafeInteger(Math.round(amount * 100))) {
      return res.status(400).json({ error: 'Enter an amount greater than zero with up to two decimal places' });
    }

    funding = await WalletTransaction.create({
      reference: `CLD-WALLET-${Date.now()}-${uuid().slice(0, 8).toUpperCase()}`,
      userId: req.user._id,
      amount,
      currency: 'GHS',
      status: 'PENDING',
      paymentProvider: 'Paystack',
    });

    await ensurePaymentRecord({
      reference: funding.reference, userId: funding.userId, purpose: 'WALLET_FUNDING',
      walletTransactionId: funding._id, amount: funding.amount, currency: funding.currency,
      provider: 'Paystack', channel: 'Wallet funding',
    });

    const data = await initializeTransaction({
      email: req.user.email,
      amount,
      reference: funding.reference,
      callback_url: new URL('/wallet', (process.env.FRONTEND_URL || 'http://localhost:3000')
        .split(',').map((origin) => origin.trim()).find(Boolean) || 'http://localhost:3000').toString(),
    });

    res.status(201).json({
      reference: funding.reference,
      authorizationUrl: data.authorization_url,
    });
  } catch (err) {
    if (funding) {
      try {
        funding.status = 'FAILED';
        funding.failureReason = 'Unable to initialize payment';
        await funding.save();
        await Payment.updateOne(
          { reference: funding.reference, status: 'PENDING' },
          { $set: { status: 'FAILED', failureReason: 'Unable to initialize payment', verifiedAt: new Date(), updatedAt: new Date() } }
        );
      } catch (saveError) {
        console.error('Unable to record failed wallet initialization:', saveError);
      }
    }
    console.error('Wallet funding initialization error:', err.message || err);
    res.status(502).json({ error: 'Unable to initialize wallet funding' });
  }
});

router.post('/purchase', async (req, res) => {
  try {
    const { bundleId, recipientPhone, idempotencyKey } = req.body || {};
    if (!bundleId || typeof recipientPhone !== 'string' || typeof idempotencyKey !== 'string'
      || !/^[a-zA-Z0-9._:-]{8,100}$/.test(idempotencyKey)) {
      return res.status(400).json({ error: 'bundleId, recipientPhone and a valid idempotencyKey are required' });
    }
    const normalizedRecipient = normalizeGhanaPhone(recipientPhone);
    if (!normalizedRecipient) return res.status(400).json({ error: 'Invalid Ghana recipient phone number' });
    const bundle = await Bundle.findOne({ bundleId, active: true }).lean();
    if (!bundle) return res.status(404).json({ error: 'Bundle not found or unavailable' });

    await syncCompletedFundingForUser(req.user._id);
    let order = await createWalletPurchase({
      userId: req.user._id, bundle, recipientPhone: normalizedRecipient, idempotencyKey,
    });
    if (process.env.AUTO_FULFILL_PAID_ORDERS === 'true'
      && ['PAID', 'PROCESSING'].includes(order.orderStatus)
      && ['NOT_SUBMITTED', 'REJECTED'].includes(order.fulfillmentStatus)) {
      try {
        order = await submitPaidOrder(order.orderId);
      } catch (dispatchError) {
        console.error('Wallet purchase fulfillment dispatch failed:', dispatchError.message || dispatchError);
      }
    }
    const account = await WalletAccount.findOne({ userId: req.user._id }).lean();
    return res.status(201).json({
      ok: true,
      order,
      balance: fromPesewas(account?.balancePesewas || 0),
      message: 'Your wallet payment was successful.',
    });
  } catch (err) {
    if (err.code === 'WALLET_INSUFFICIENT_FUNDS' || err.statusCode === 402) {
      return res.status(402).json({ error: 'Insufficient wallet balance' });
    }
    if (err.statusCode === 409) return res.status(409).json({ error: err.message });
    console.error('Wallet purchase error:', err.message || err);
    return res.status(500).json({ error: 'Unable to complete wallet purchase' });
  }
});

router.post('/fund/verify', async (req, res) => {
  try {
    const { reference } = req.body || {};
    if (!reference) return res.status(400).json({ error: 'reference required' });

    const funding = await WalletTransaction.findOne({
      reference,
      userId: req.user._id,
    });
    if (!funding) return res.status(404).json({ error: 'Wallet funding not found' });

    if (funding.status !== 'COMPLETED') {
      const verification = await verifyTransaction(reference);
      if (!verification) {
        return res.status(502).json({ error: 'Paystack verification failed' });
      }
      await settleWalletFunding(reference, verification);
    }

    const settled = await WalletTransaction.findOne({
      reference,
      userId: req.user._id,
    }).lean();
    if (!settled) return res.status(404).json({ error: 'Wallet funding not found' });
    if (settled.status === 'PENDING') return res.json({ ok: false, transaction: settled });
    if (settled.status !== 'COMPLETED') {
      return res.status(400).json({ error: settled.failureReason || 'Wallet funding is not complete', transaction: settled });
    }

    return res.json({ ok: true, transaction: settled });
  } catch (err) {
    console.error('Wallet funding verification error:', err.message || err);
    return res.status(500).json({ error: 'Unable to verify wallet funding' });
  }
});

module.exports = router;

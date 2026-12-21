const express = require('express');
const crypto = require('crypto');
const { initializeTransaction, verifyTransaction } = require('../services/paystack');
const Order = require('../models/Order');
const WalletTransaction = require('../models/WalletTransaction');
const Refund = require('../models/Refund');
const { ensurePaymentRecord, settlePayment } = require('../services/payments');
const { settleWalletFunding } = require('../services/wallet');
const { isPaystackPaymentMatch } = require('../utils/paystackPayment');
const { submitPaidOrder } = require('../services/fulfillment');
const { requireAuth } = require('../middleware/auth');
const { createNotification } = require('../services/notifications');
const { applyProviderRefundStatus } = require('./adminFinance');

async function notifyOrder(userId, orderId, event, title, message, tone) {
  try {
    await createNotification({
      userId, dedupeKey: `order:${orderId}:${event}`, title, message,
      kind: 'order', tone,
    });
  } catch (error) {
    console.error('Order notification error:', error.message || error);
  }
}

const router = express.Router();

function getPaymentCallbackUrl() {
  const configuredOrigins = (process.env.FRONTEND_URL || 'http://localhost:3000')
    .split(',').map((origin) => origin.trim()).filter(Boolean);
  return new URL('/payment/verify', configuredOrigins[0]).toString();
}

router.post('/techlink/webhook/:token', express.json({ limit: '32kb' }), async (req, res) => {
  try {
    const token = String(req.params.token || '');
    if (!/^[a-f0-9]{64}$/i.test(token)) return res.status(401).end();
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const order = await Order.findOne({
      providerCallbackTokenHash: tokenHash,
      fulfillmentProvider: 'TECHLINK',
      paymentStatus: 'PAID',
    });
    if (!order) return res.status(404).end();

    const payload = req.body || {};
    const providerOrder = payload.order || payload.data || payload;
    const status = String(providerOrder.status || payload.status || '').toLowerCase();
    if (!status) return res.status(400).json({ error: 'Provider status is required' });

    const completed = ['success', 'completed', 'delivered'].includes(status);
    const failed = ['failed', 'rejected', 'cancelled'].includes(status);
    const update = completed
      ? { orderStatus: 'COMPLETED', fulfillmentStatus: 'COMPLETED', completedAt: new Date(), failureReason: null }
      : failed
        ? { orderStatus: 'FAILED', fulfillmentStatus: 'FAILED', failureReason: `Techlink reported ${status}` }
        : { orderStatus: 'PROCESSING', fulfillmentStatus: 'PROCESSING' };

    await Order.updateOne(
      { _id: order._id, paymentStatus: 'PAID', orderStatus: { $nin: ['COMPLETED', 'FAILED', 'REFUNDED'] } },
      { $set: { ...update, ...(providerOrder.id || providerOrder.orderId || providerOrder.reference
        ? { providerReference: String(providerOrder.id || providerOrder.orderId || providerOrder.reference) } : {}) } }
    );
    if (completed || failed) {
      await notifyOrder(order.userId, order.orderId, `fulfillment-${completed ? 'completed' : 'failed'}`,
        completed ? 'Data delivered' : 'Data order needs attention',
        completed ? 'Your data order has been marked as delivered.' : 'Your provider reported a problem with this order. Please contact support with your order reference.',
        completed ? 'green' : 'amber');
    }
    return res.json({ received: true });
  } catch (err) {
    console.error('Techlink callback error:', err.message || err);
    return res.status(400).end();
  }
});

router.post('/datamines/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  try {
    const secret = process.env.DATAMINES_WEBHOOK_SECRET || '';
    const signature = req.get('X-DataMines-Signature') || '';
    if (!secret || !Buffer.isBuffer(req.body) || !/^sha256=[a-f0-9]{64}$/i.test(signature)) {
      return res.status(401).end();
    }
    const expected = `sha256=${crypto.createHmac('sha256', secret).update(req.body).digest('hex')}`;
    const expectedBuffer = Buffer.from(expected);
    const suppliedBuffer = Buffer.from(signature);
    if (expectedBuffer.length !== suppliedBuffer.length
      || !crypto.timingSafeEqual(expectedBuffer, suppliedBuffer)) return res.status(401).end();

    const payload = JSON.parse(req.body.toString('utf8'));
    const providerOrder = payload.order || {};
    const localOrderId = providerOrder.client_ref;
    const event = String(payload.event || req.get('X-DataMines-Event') || '').toLowerCase();
    if (!localOrderId || !['order.processing', 'order.delivered', 'order.failed', 'order.refunded'].includes(event)) {
      return res.json({ received: true });
    }

    const next = event === 'order.delivered'
      ? { orderStatus: 'COMPLETED', fulfillmentStatus: 'COMPLETED', completedAt: new Date(), failureReason: null }
      : event === 'order.failed' || event === 'order.refunded'
        ? { orderStatus: 'FAILED', fulfillmentStatus: 'FAILED', failureReason: `Data Mines reported ${event}` }
        : { orderStatus: 'PROCESSING', fulfillmentStatus: 'PROCESSING' };

    const matchedOrder = await Order.findOne({
      orderId: localOrderId,
      fulfillmentProvider: 'DATAMINES',
      paymentStatus: 'PAID',
      orderStatus: { $nin: ['COMPLETED', 'FAILED', 'REFUNDED'] },
    });
    if (matchedOrder) {
      await Order.updateOne(
        { _id: matchedOrder._id, paymentStatus: 'PAID', orderStatus: { $nin: ['COMPLETED', 'FAILED', 'REFUNDED'] } },
        { $set: { ...next, providerReference: providerOrder.reference || undefined } }
      );
      if (event === 'order.delivered' || event === 'order.failed' || event === 'order.refunded') {
        const delivered = event === 'order.delivered';
        await notifyOrder(matchedOrder.userId, matchedOrder.orderId, `fulfillment-${delivered ? 'completed' : 'failed'}`,
          delivered ? 'Data delivered' : 'Data order needs attention',
          delivered ? 'Your data order has been marked as delivered.' : 'Your provider reported a problem with this order. Please contact support with your order reference.',
          delivered ? 'green' : 'amber');
      }
    }
    return res.json({ received: true });
  } catch (err) {
    console.error('Data Mines webhook error:', err.message || err);
    return res.status(400).end();
  }
});

router.post('/paystack/initialize', express.json(), requireAuth, async (req, res) => {
  try {
    const { orderId } = req.body || {};
    if (!orderId) return res.status(400).json({ error: 'orderId required' });
    const order = await Order.findOne({ orderId, userId: req.user._id });
    if (!order) return res.status(404).json({ error: 'Order not found' });
    if (order.paymentStatus !== 'PENDING' || order.orderStatus !== 'AWAITING_PAYMENT') {
      return res.status(409).json({ error: 'Order is not awaiting payment' });
    }

    const channels = order.paymentMethod === 'Mobile Money' ? ['mobile_money'] : ['card'];
    await ensurePaymentRecord({
      reference: order.orderId, userId: order.userId, purpose: 'ORDER_PAYMENT',
      orderId: order.orderId, amount: order.amount, currency: order.currency,
      provider: 'Paystack', channel: order.paymentMethod,
    });
    const data = await initializeTransaction({
      email: req.user.email,
      amount: order.amount,
      reference: order.orderId,
      channels,
      callback_url: getPaymentCallbackUrl(),
    });
    return res.json({
      ok: true,
      data: {
        authorization_url: data.authorization_url,
        access_code: data.access_code,
        reference: data.reference,
      },
    });
  } catch (err) {
    console.error('Paystack init error:', err.message || err);
    return res.status(502).json({ error: 'Unable to initialize Paystack payment' });
  }
});

router.post('/paystack/verify', express.json(), requireAuth, async (req, res) => {
  try {
    const { reference } = req.body || {};
    if (!reference) return res.status(400).json({ error: 'reference required' });
    const order = await Order.findOne({ orderId: reference, userId: req.user._id });
    if (!order) return res.status(404).json({ error: 'Order not found' });
    if (order.paymentStatus === 'PAID') return res.json({ ok: true, order });
    const awaiting = order.paymentStatus === 'PENDING' && order.orderStatus === 'AWAITING_PAYMENT';
    const failedPayment = order.paymentStatus === 'FAILED' && order.orderStatus === 'FAILED';
    if (!awaiting && !failedPayment) {
      return res.status(409).json({ error: 'Order is no longer awaiting payment' });
    }
    await ensurePaymentRecord({
      reference: order.orderId, userId: order.userId, purpose: 'ORDER_PAYMENT',
      orderId: order.orderId, amount: order.amount, currency: order.currency,
      provider: 'Paystack', channel: order.paymentMethod,
    });

    const verification = await verifyTransaction(reference);
    if (!verification) return res.status(502).json({ error: 'Paystack verification unavailable' });
    if (verification.reference !== reference) {
      return res.status(502).json({ error: 'Paystack returned a mismatched payment reference' });
    }
    if (verification.status !== 'success') {
      if (verification.status === 'failed') {
        await Order.updateOne(
          { _id: order._id, paymentStatus: 'PENDING', orderStatus: 'AWAITING_PAYMENT' },
          { $set: { paymentStatus: 'FAILED', orderStatus: 'FAILED', failureReason: 'Payment was not successful' } }
        );
        await settlePayment(reference, verification);
        await notifyOrder(order.userId, order.orderId, 'payment-failed', 'Payment not completed', 'Your payment was not completed. You can place a new order and try again.', 'amber');
      }
      return res.status(400).json({ error: 'Payment has not been confirmed as successful' });
    }

    if (!isPaystackPaymentMatch(verification, {
      reference,
      amount: order.amount,
      currency: order.currency,
    })) {
      await Order.updateOne(
        { _id: order._id, paymentStatus: 'PENDING', orderStatus: 'AWAITING_PAYMENT' },
        { $set: { paymentStatus: 'FAILED', orderStatus: 'FAILED', failureReason: 'Payment amount or currency mismatch' } }
      );
      await settlePayment(reference, verification);
      await notifyOrder(order.userId, order.orderId, 'payment-failed', 'Payment could not be confirmed', 'We could not confirm the payment details. Please contact support before trying again.', 'amber');
      return res.status(400).json({ error: 'Payment amount or currency mismatch' });
    }

    await Order.updateOne(
      { _id: order._id, paymentStatus: { $in: ['PENDING', 'FAILED'] }, orderStatus: { $in: ['AWAITING_PAYMENT', 'FAILED'] } },
      { $set: {
        failureReason: null,
        paymentStatus: 'PAID',
        orderStatus: 'PAID',
        paidAt: new Date(),
        providerPaymentId: verification.id ? String(verification.id) : reference,
      } }
    );
    await settlePayment(reference, verification);
    let updatedOrder = await Order.findOne({ _id: order._id, userId: req.user._id });
    if (!updatedOrder || updatedOrder.paymentStatus !== 'PAID') {
      return res.status(409).json({ error: 'Payment state changed while verification was processing. Refresh your transactions.' });
    }
    await notifyOrder(req.user._id, order.orderId, 'payment-confirmed', 'Payment confirmed', 'Your payment was confirmed. Your data order is being prepared.', 'green');
    if (process.env.AUTO_FULFILL_PAID_ORDERS === 'true') {
      try {
        updatedOrder = await submitPaidOrder(updatedOrder.orderId);
      } catch (dispatchError) {
        console.error('Automatic fulfillment dispatch failed:', dispatchError.message || dispatchError);
      }
    }
    return res.json({ ok: true, order: updatedOrder });
  } catch (err) {
    console.error('Paystack verify error:', err.message || err);
    return res.status(502).json({ error: 'Unable to verify Paystack payment' });
  }
});

router.post('/paystack/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  try {
    const secret = process.env.PAYSTACK_SECRET_KEY || '';
    const signature = req.headers['x-paystack-signature'];
    const rawBody = req.body;
    if (typeof signature !== 'string' || !secret || !Buffer.isBuffer(rawBody)) return res.status(400).end();
    if (!/^[a-f0-9]{128}$/i.test(signature)) return res.status(400).end();

    const computed = crypto.createHmac('sha512', secret).update(rawBody).digest('hex');
    const expected = Buffer.from(computed, 'hex');
    const supplied = Buffer.from(signature, 'hex');
    if (expected.length !== supplied.length || !crypto.timingSafeEqual(expected, supplied)) return res.status(400).end();

    const payload = JSON.parse(rawBody.toString('utf8'));
    const event = payload.event;
    const data = payload.data || {};
    if (typeof event === 'string' && event.startsWith('refund.')) {
      const refundReference = data.refund_reference || data.reference;
      let refund = data.id !== undefined && data.id !== null
        ? await Refund.findOne({ paystackRefundId: String(data.id) }) : null;
      if (!refund && refundReference) refund = await Refund.findOne({ refundReference });
      if (!refund && data.transaction_reference) {
        const candidates = await Refund.find({
          paymentReference: String(data.transaction_reference),
        }).limit(2);
        const activeCandidates = candidates.filter((candidate) =>
          ['PROCESSING', 'PENDING', 'NEEDS_ATTENTION', 'UNKNOWN'].includes(candidate.status));
        // Some Paystack events omit refund_reference. Never guess if the transaction has multiple refund records.
        if (candidates.length === 1 && activeCandidates.length === 1) refund = activeCandidates[0];
      }
      if (!refund) return res.json({ received: true });
      await applyProviderRefundStatus(refund._id, data, event);
      return res.json({ received: true });
    }

    const reference = data.reference;
    if (!reference || !['charge.success', 'charge.failed'].includes(event)) return res.json({ received: true });

    const walletFunding = await WalletTransaction.findOne({ reference });
    if (walletFunding) {
      await settleWalletFunding(reference, data, event);
      return res.json({ received: true });
    }

    const order = await Order.findOne({ orderId: reference });
    if (!order) return res.json({ received: true });
    const awaitingPayment = order.paymentStatus === 'PENDING' && order.orderStatus === 'AWAITING_PAYMENT';
    const lateSuccessfulWebhook = order.paymentStatus === 'PAID' && event === 'charge.success'
      && data.status === 'success'
      && isPaystackPaymentMatch(data, { reference, amount: order.amount, currency: order.currency });
    const retryFailedWebhook = order.paymentStatus === 'FAILED' && event === 'charge.failed';
    const recoverable = order.paymentStatus === 'FAILED' && order.orderStatus === 'FAILED'
      && event === 'charge.success' && data.status === 'success'
      && isPaystackPaymentMatch(data, { reference, amount: order.amount, currency: order.currency });
    if (!awaitingPayment && !recoverable && !lateSuccessfulWebhook && !retryFailedWebhook) return res.json({ received: true });
    await ensurePaymentRecord({
      reference: order.orderId, userId: order.userId, purpose: 'ORDER_PAYMENT',
      orderId: order.orderId, amount: order.amount, currency: order.currency,
      provider: 'Paystack', channel: order.paymentMethod,
    });
    if (!awaitingPayment && !recoverable) {
      await settlePayment(reference, data, event);
      return res.json({ received: true });
    }

    const paymentSucceeded = event === 'charge.success' && data.status === 'success'
      && isPaystackPaymentMatch(data, {
        reference,
        amount: order.amount,
        currency: order.currency,
      });

    if (paymentSucceeded) {
      const updateResult = await Order.updateOne(
        { _id: order._id, paymentStatus: { $in: ['PENDING', 'FAILED'] }, orderStatus: { $in: ['AWAITING_PAYMENT', 'FAILED'] } },
        { $set: {
          failureReason: null,
          paymentStatus: 'PAID', orderStatus: 'PAID', paidAt: new Date(),
          providerPaymentId: data.id ? String(data.id) : reference,
        } }
      );
      await settlePayment(reference, data, event);
      if (updateResult.modifiedCount > 0) {
        await notifyOrder(order.userId, order.orderId, 'payment-confirmed', 'Payment confirmed', 'Your payment was confirmed. Your data order is being prepared.', 'green');
        if (process.env.AUTO_FULFILL_PAID_ORDERS === 'true') {
          try {
            await submitPaidOrder(reference);
          } catch (dispatchError) {
            console.error('Automatic fulfillment dispatch failed:', dispatchError.message || dispatchError);
          }
        }
      }
    } else {
      const updateResult = await Order.updateOne(
        { _id: order._id, paymentStatus: 'PENDING', orderStatus: 'AWAITING_PAYMENT' },
        { $set: {
          paymentStatus: 'FAILED', orderStatus: 'FAILED',
          failureReason: event === 'charge.success' ? 'Payment amount or currency mismatch' : 'Payment was not successful',
        } }
      );
      await settlePayment(reference, data, event);
      if (updateResult.modifiedCount > 0) {
        await notifyOrder(order.userId, order.orderId, 'payment-failed', 'Payment not completed', 'Your payment was not completed. You can place a new order and try again.', 'amber');
      }
    }
    return res.json({ received: true });
  } catch (err) {
    console.error('Paystack webhook handling error', err);
    return res.status(500).end();
  }
});

router.post('/hubtel/initialize', (_req, res) => res.status(410).json({
  error: 'Hubtel payments are not enabled. Please use Paystack.',
}));
router.post('/hubtel/webhook', (_req, res) => res.status(410).json({
  error: 'Hubtel webhook integration is not configured.',
}));

module.exports = router;

const crypto = require('crypto');
const Order = require('../models/Order');
const Bundle = require('../models/Bundle');
const { dataMines, techlink } = require('./providers');
const { createNotification } = require('./notifications');

async function notifyFulfillment(order, status) {
  try {
    const completed = status === 'COMPLETED';
    await createNotification({
      userId: order.userId,
      dedupeKey: `order:${order.orderId}:fulfillment-${status.toLowerCase()}`,
      title: completed ? 'Data delivered' : 'Data order needs attention',
      message: completed
        ? `Your ${order.network || ''} ${order.bundleSize || ''} data order has been marked as delivered.`.trim()
        : `Your data order ${order.orderId} could not be completed automatically. Please contact support with this order reference.`,
      kind: 'order', tone: completed ? 'green' : 'amber',
    });
  } catch (error) {
    console.error('Fulfillment notification error:', error.message || error);
  }
}

function mapDataMinesStatus(status) {
  if (['success', 'completed', 'delivered'].includes(status)) return 'COMPLETED';
  if (['failed', 'refunded', 'rejected', 'cancelled'].includes(status)) return 'FAILED';
  return 'PROCESSING';
}

async function submitPaidOrder(orderId) {
  const order = await Order.findOne({ orderId });
  if (!order) {
    const error = new Error('Order not found');
    error.statusCode = 404;
    throw error;
  }
  if (order.paymentStatus !== 'PAID') {
    const error = new Error('Only paid orders can be sent for fulfillment');
    error.statusCode = 409;
    throw error;
  }
  if (['COMPLETED', 'PROCESSING'].includes(order.orderStatus) && order.providerReference) {
    return order;
  }

  if (Number(order.refundReservedAmount || 0) > 0.000001) {
    const error = new Error('Resolve the outstanding refund before sending this order');
    error.statusCode = 409;
    throw error;
  }

  const bundle = await Bundle.findOne({ bundleId: order.bundleId }).lean();
  if (!bundle) throw new Error('The purchased bundle no longer exists');

  const providerName = String(bundle.provider || 'DATAMINES').toUpperCase();
  if (!['DATAMINES', 'TECHLINK'].includes(providerName)) {
    const error = new Error('Unsupported fulfillment provider configured for this bundle');
    error.statusCode = 409;
    throw error;
  }
  if (providerName === 'DATAMINES' && (!Number.isInteger(Number(bundle.dataMinesProductId)) || Number(bundle.dataMinesProductId) <= 0)) {
    const error = new Error('This bundle has no Data Mines product ID mapping');
    error.statusCode = 409;
    throw error;
  }
  if (providerName === 'TECHLINK' && !process.env.BACKEND_URL) {
    const error = new Error('BACKEND_URL must be configured to receive Techlink order callbacks');
    error.statusCode = 409;
    throw error;
  }
  if (providerName === 'TECHLINK' && !(bundle.techlinkProductName || `${order.network} ${order.bundleSize}`).trim()) {
    const error = new Error('This bundle has no Techlink product name mapping');
    error.statusCode = 409;
    throw error;
  }
  const callbackToken = providerName === 'TECHLINK' ? crypto.randomBytes(32).toString('hex') : null;
  const callbackTokenHash = callbackToken ? crypto.createHash('sha256').update(callbackToken).digest('hex') : null;
  const claim = await Order.findOneAndUpdate(
    { _id: order._id, paymentStatus: 'PAID', orderStatus: { $in: ['PAID', 'FAILED', 'PROCESSING'] }, fulfillmentStatus: { $in: ['NOT_SUBMITTED', 'REJECTED'] }, providerReference: null, refundReservedAmount: { $not: { $gt: 0.000001 } } },
    { $set: { orderStatus: 'PROCESSING', fulfillmentProvider: providerName, fulfillmentStatus: 'SUBMITTING', providerCallbackTokenHash: callbackTokenHash } },
    { new: true }
  );
  if (!claim) {
    const latest = await Order.findById(order._id);
    if (latest) return latest;
    throw new Error('Unable to claim order for fulfillment');
  }

  try {
    let submitted;
    if (providerName === 'DATAMINES') {
      submitted = await dataMines.createOrder({
        productId: bundle.dataMinesProductId,
        phone: claim.recipientPhone,
        clientRef: claim.orderId,
      });
    } else if (providerName === 'TECHLINK') {
      submitted = await techlink.createOrder({
        name: bundle.techlinkProductName || `${claim.network} ${claim.bundleSize}`,
        network: claim.network === 'AirtelTigo' ? 'AT' : claim.network.toUpperCase(),
        phone: claim.recipientPhone,
        size: String(claim.bundleSize).replace(/\s*GB/i, ''),
        callbackUrl: new URL(`/api/payments/techlink/webhook/${callbackToken}`, process.env.BACKEND_URL).toString(),
      });
    } else {
      throw new Error('Unsupported fulfillment provider configured for this bundle');
    }

    const orderStatus = mapDataMinesStatus(submitted.status);
    const updated = await Order.findOneAndUpdate(
      { _id: claim._id, fulfillmentStatus: 'SUBMITTING' },
      { $set: {
        providerReference: submitted.reference,
        fulfillmentStatus: orderStatus === 'COMPLETED' ? 'COMPLETED' : orderStatus === 'FAILED' ? 'FAILED' : 'SUBMITTED',
        orderStatus,
        ...(orderStatus === 'COMPLETED' ? { completedAt: new Date() } : {}),
        ...(orderStatus === 'FAILED' ? { failureReason: 'Provider reported a failed fulfillment' } : {}),
      } },
      { new: true }
    );
    const finalOrder = updated || await Order.findById(claim._id);
    if (finalOrder && ['COMPLETED', 'FAILED'].includes(finalOrder.fulfillmentStatus)) {
      await notifyFulfillment(finalOrder, finalOrder.fulfillmentStatus);
    }
    return finalOrder;
  } catch (error) {
    // An ambiguous network failure must not be retried or sent to the other provider:
    // the upstream service may already have accepted the purchase.
    const ambiguous = Boolean(error.ambiguous) || !error.definitive;
    const updated = await Order.findOneAndUpdate(
      { _id: claim._id, fulfillmentStatus: 'SUBMITTING' },
      { $set: {
        fulfillmentStatus: ambiguous ? 'UNKNOWN' : 'REJECTED',
        orderStatus: 'PROCESSING',
        failureReason: ambiguous ? 'Provider response is uncertain; manual reconciliation required' : error.message,
      } },
      { new: true }
    );
    if (updated) {
      if (!ambiguous) await notifyFulfillment(updated, 'FAILED');
      return updated;
    }
    throw error;
  }
}


async function reconcileDataMinesOrder(orderId) {
  const order = await Order.findOne({ orderId });
  if (!order) {
    const error = new Error('Order not found');
    error.statusCode = 404;
    throw error;
  }
  if (order.fulfillmentProvider !== 'DATAMINES') {
    const error = new Error('Only Data Mines orders can be reconciled through this endpoint');
    error.statusCode = 409;
    throw error;
  }
  const providerOrder = await dataMines.getOrder({
    reference: order.providerReference || undefined,
    clientRef: order.orderId,
  });
  const status = String(providerOrder?.status || '').toLowerCase();
  if (!status) throw new Error('Data Mines did not return an order status');
  const mapped = mapDataMinesStatus(status);
  const update = {
    orderStatus: mapped,
    fulfillmentStatus: mapped,
    providerReference: providerOrder.reference || order.providerReference,
    ...(mapped === 'COMPLETED' ? { completedAt: providerOrder.delivered_at ? new Date(providerOrder.delivered_at) : new Date(), failureReason: null } : {}),
    ...(mapped === 'FAILED' ? { failureReason: `Data Mines order status: ${status}` } : {}),
  };
  await Order.updateOne(
    { _id: order._id, orderStatus: { $nin: ['COMPLETED', 'FAILED', 'REFUNDED'] } },
    { $set: update }
  );
  return Order.findById(order._id);
}

module.exports = { submitPaidOrder, reconcileDataMinesOrder };

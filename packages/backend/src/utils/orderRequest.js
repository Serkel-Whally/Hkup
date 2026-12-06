function matchesOrderRequest(order, request) {
  return Boolean(order
    && order.bundleId === request.bundleId
    && order.recipientPhone === request.recipientPhone
    && order.paymentMethod === request.paymentMethod);
}

module.exports = { matchesOrderRequest };

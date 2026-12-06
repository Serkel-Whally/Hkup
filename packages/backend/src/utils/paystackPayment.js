function isPaystackPaymentMatch(payment, { reference, amount, currency }) {
  if (!payment || typeof reference !== 'string' || payment.reference !== reference) return false;

  const paymentAmount = Number(payment.amount);
  const expectedAmount = Math.round(Number(amount) * 100);
  if (!Number.isSafeInteger(paymentAmount) || !Number.isSafeInteger(expectedAmount)
    || paymentAmount !== expectedAmount) return false;

  return String(payment.currency || '').toUpperCase() === String(currency || '').toUpperCase();
}

module.exports = { isPaystackPaymentMatch };

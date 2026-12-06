const WalletTransaction = require('../models/WalletTransaction');
const { isPaystackPaymentMatch } = require('../utils/paystackPayment');

function getWalletSettlement(funding, payment, reference, event) {
  if (!payment || String(payment.reference || '') !== reference) {
    throw new Error('Paystack payment reference mismatch');
  }

  const succeeded = payment.status === 'success' && (!event || event === 'charge.success');
  const detailsMatch = isPaystackPaymentMatch(payment, {
    reference,
    amount: funding.amount,
    currency: funding.currency,
  });
  const isComplete = succeeded && detailsMatch;

  return isComplete
    ? {
        status: 'COMPLETED',
        providerPaymentId: payment.id ? String(payment.id) : reference,
        completedAt: new Date(),
        failureReason: null,
      }
    : {
        status: 'FAILED',
        failureReason: succeeded
          ? 'Payment amount or currency mismatch'
          : 'Payment was not successful',
      };
}

async function settleWalletFunding(reference, payment, event) {
  const funding = await WalletTransaction.findOne({ reference });
  if (!funding || funding.status !== 'PENDING') {
    return funding;
  }

  const update = getWalletSettlement(funding, payment, reference, event);
  const settled = await WalletTransaction.findOneAndUpdate(
    { reference, status: 'PENDING' },
    { $set: update },
    { new: true }
  );

  return settled || WalletTransaction.findOne({ reference });
}

module.exports = { settleWalletFunding, getWalletSettlement };

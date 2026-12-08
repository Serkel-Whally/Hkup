const WalletTransaction = require('../models/WalletTransaction');
const { ensurePaymentRecord, settlePayment } = require('./payments');
const { isPaystackPaymentMatch } = require('../utils/paystackPayment');
const { creditWalletFunding } = require('./walletLedger');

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
  if (!funding) return null;

  await ensurePaymentRecord({
    reference: funding.reference, userId: funding.userId, purpose: 'WALLET_FUNDING',
    walletTransactionId: funding._id, amount: funding.amount, currency: funding.currency,
    provider: funding.paymentProvider || 'Paystack', channel: 'Wallet funding',
  });
  const update = getWalletSettlement(funding, payment, reference, event);
  if (funding.status !== 'PENDING') {
    const matchesExistingOutcome = funding.status === 'COMPLETED'
      ? update.status === 'COMPLETED'
      : funding.status === 'FAILED' && update.status === 'FAILED';
    if (matchesExistingOutcome) {
      if (funding.status === 'COMPLETED') await creditWalletFunding(funding);
      await settlePayment(reference, payment, event);
    }
    return funding;
  }

  const settled = await WalletTransaction.findOneAndUpdate(
    { reference, status: 'PENDING' },
    { $set: update },
    { new: true }
  );

  const finalFunding = settled || await WalletTransaction.findOne({ reference });
  if (finalFunding?.status === 'COMPLETED') await creditWalletFunding(finalFunding);
  await settlePayment(reference, payment, event);
  return finalFunding;
}

module.exports = { settleWalletFunding, getWalletSettlement };

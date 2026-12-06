const WalletTransaction = require('../models/WalletTransaction');

function getWalletSettlement(funding, payment, reference, event) {
  if (!payment || String(payment.reference || '') !== reference) {
    throw new Error('Paystack payment reference mismatch');
  }

  const eventAllowsSuccess = !event || event === 'charge.success';
  const succeeded = eventAllowsSuccess && payment.status === 'success';
  const amountMatches = Number.isSafeInteger(Number(payment.amount))
    && Number(payment.amount) === Math.round(funding.amount * 100);
  const currencyMatches = String(payment.currency || '').toUpperCase() === funding.currency;
  const isComplete = succeeded && amountMatches && currencyMatches;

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

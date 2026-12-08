const mongoose = require('mongoose');
const WalletAccount = require('../models/WalletAccount');
const WalletLedger = require('../models/WalletLedger');
const WalletTransaction = require('../models/WalletTransaction');

function toPesewas(amount) {
  const value = Number(amount);
  const pesewas = Math.round(value * 100);
  if (!Number.isFinite(value) || value <= 0 || !Number.isSafeInteger(pesewas)
    || Math.abs(value - pesewas / 100) > 1e-8) {
    throw new Error('Wallet amount must be positive with up to two decimal places');
  }
  return pesewas;
}

function fromPesewas(value) {
  return Number((Number(value || 0) / 100).toFixed(2));
}

async function applyWalletEntry({ userId, reference, type, direction, amountPesewas, currency = 'GHS', orderId = null, description = null }) {
  if (!userId || !reference || !['FUNDING', 'PURCHASE', 'REFUND', 'ADJUSTMENT'].includes(type)
    || !['CREDIT', 'DEBIT'].includes(direction) || !Number.isSafeInteger(amountPesewas) || amountPesewas <= 0) {
    throw new Error('Invalid wallet ledger entry');
  }
  const existing = await WalletLedger.findOne({ reference }).lean();
  if (existing) {
    if (String(existing.userId) !== String(userId) || existing.type !== type
      || existing.direction !== direction || existing.amountPesewas !== amountPesewas) {
      throw new Error('Wallet reference is already associated with a different transaction');
    }
    return existing;
  }

  const session = await mongoose.startSession();
  let result;
  try {
    await session.withTransaction(async () => {
      const duplicate = await WalletLedger.findOne({ reference }).session(session).lean();
      if (duplicate) {
        if (String(duplicate.userId) !== String(userId) || duplicate.type !== type
          || duplicate.direction !== direction || duplicate.amountPesewas !== amountPesewas) {
          throw new Error('Wallet reference is already associated with a different transaction');
        }
        result = duplicate;
        return;
      }

      const filter = { userId, ...(direction === 'DEBIT' ? { balancePesewas: { $gte: amountPesewas } } : {}) };
      const update = {
        $inc: { balancePesewas: direction === 'CREDIT' ? amountPesewas : -amountPesewas },
        $set: { currency, updatedAt: new Date() },
        $setOnInsert: { createdAt: new Date() },
      };
      const account = await WalletAccount.findOneAndUpdate(filter, update, {
        new: true, upsert: direction === 'CREDIT', setDefaultsOnInsert: true, session,
      });
      if (!account) {
        const error = new Error('Insufficient wallet balance');
        error.code = 'WALLET_INSUFFICIENT_FUNDS';
        throw error;
      }

      const [entry] = await WalletLedger.create([{
        reference, userId, type, direction, amountPesewas,
        balanceAfterPesewas: account.balancePesewas, currency, orderId, description,
      }], { session });
      result = entry.toObject();
    });
  } catch (error) {
    if (error.code === 11000) {
      const raced = await WalletLedger.findOne({ reference }).lean();
      if (raced && String(raced.userId) === String(userId) && raced.type === type
        && raced.direction === direction && raced.amountPesewas === amountPesewas) return raced;
    }
    throw error;
  } finally {
    await session.endSession();
  }
  return result;
}

async function creditWalletFunding(funding) {
  if (!funding || funding.status !== 'COMPLETED') return null;
  return applyWalletEntry({
    userId: funding.userId,
    reference: funding.reference,
    type: 'FUNDING',
    direction: 'CREDIT',
    amountPesewas: toPesewas(funding.amount),
    currency: funding.currency || 'GHS',
    description: 'Wallet funding via Paystack',
  });
}

async function syncCompletedFundingForUser(userId) {
  const account = await WalletAccount.findOne({ userId }).lean();
  if (account?.fundingMigrationCompletedAt) return;
  const completed = await WalletTransaction.find({ userId, status: 'COMPLETED' })
    .sort({ createdAt: 1 }).lean();
  for (const funding of completed) await creditWalletFunding(funding);
  await WalletAccount.updateOne(
    { userId },
    { $set: { fundingMigrationCompletedAt: new Date(), updatedAt: new Date() }, $setOnInsert: { currency: 'GHS' } },
    { upsert: true, setDefaultsOnInsert: true },
  );
}

module.exports = { toPesewas, fromPesewas, applyWalletEntry, creditWalletFunding, syncCompletedFundingForUser };

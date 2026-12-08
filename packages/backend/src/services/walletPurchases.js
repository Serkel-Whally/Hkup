const mongoose = require('mongoose');
const Order = require('../models/Order');
const WalletAccount = require('../models/WalletAccount');
const WalletLedger = require('../models/WalletLedger');
const { toPesewas } = require('./walletLedger');
const { matchesOrderRequest } = require('../utils/orderRequest');

async function createWalletPurchase({ userId, bundle, recipientPhone, idempotencyKey }) {
  const orderId = `CLD-${Date.now()}-${require('crypto').randomUUID().slice(0, 8).toUpperCase()}`;
  const amountPesewas = toPesewas(bundle.price);
  const ledgerReference = `CLD-WALLET-PURCHASE-${orderId}`;
  const session = await mongoose.startSession();
  let order;
  try {
    await session.withTransaction(async () => {
      const existing = await Order.findOne({ userId, requestId: idempotencyKey }).session(session);
      if (existing) {
        const sameRequest = matchesOrderRequest(existing, {
          bundleId: bundle.bundleId, recipientPhone, paymentMethod: 'Wallet',
        });
        if (!sameRequest) {
          const error = new Error('This checkout request was already used for different order details');
          error.statusCode = 409;
          throw error;
        }
        order = existing;
        return;
      }

      const account = await WalletAccount.findOneAndUpdate(
        { userId, balancePesewas: { $gte: amountPesewas } },
        { $inc: { balancePesewas: -amountPesewas }, $set: { updatedAt: new Date(), currency: 'GHS' } },
        { new: true, session },
      );
      if (!account) {
        const error = new Error('Insufficient wallet balance');
        error.statusCode = 402;
        error.code = 'WALLET_INSUFFICIENT_FUNDS';
        throw error;
      }

      const [created] = await Order.create([{
        orderId, requestId: idempotencyKey, userId, planId: bundle.bundleId, bundleId: bundle.bundleId,
        network: bundle.network, bundleSize: bundle.size, validity: bundle.validity,
        recipientPhone, amount: bundle.price, currency: 'GHS',
        paymentStatus: 'PAID', orderStatus: 'PAID', paymentMethod: 'Wallet', paymentProvider: null,
        paidAt: new Date(),
      }], { session });
      await WalletLedger.create([{
        reference: ledgerReference, userId, type: 'PURCHASE', direction: 'DEBIT',
        amountPesewas, balanceAfterPesewas: account.balancePesewas,
        currency: 'GHS', orderId: created.orderId,
        description: `Wallet purchase for ${bundle.network} ${bundle.size}`,
      }], { session });
      order = created;
    });
  } catch (error) {
    if (error.code === 11000) {
      const existing = await Order.findOne({ userId, requestId: idempotencyKey });
      if (existing && matchesOrderRequest(existing, {
        bundleId: bundle.bundleId, recipientPhone, paymentMethod: 'Wallet',
      })) order = existing;
      else if (existing) {
        const conflict = new Error('This checkout request was already used for different order details');
        conflict.statusCode = 409;
        throw conflict;
      } else throw error;
    } else throw error;
  } finally {
    await session.endSession();
  }
  return order;
}

module.exports = { createWalletPurchase };

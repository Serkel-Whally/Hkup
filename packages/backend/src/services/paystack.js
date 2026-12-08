const axios = require('axios');

const PAYSTACK_INIT_URL = 'https://api.paystack.co/transaction/initialize';
const PAYSTACK_VERIFY_URL = 'https://api.paystack.co/transaction/verify';
const PAYSTACK_REFUND_URL = 'https://api.paystack.co/refund';

function getSecretKey() {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) throw new Error('PAYSTACK_SECRET_KEY is not configured');
  return key;
}

async function initializeTransaction({ email, amount, reference, channels, callback_url }) {
  const payload = {
    email,
    amount: Math.round(amount * 100),
    reference,
  };
  if (Array.isArray(channels) && channels.length) payload.channels = channels;
  if (callback_url) payload.callback_url = callback_url;

  const res = await axios.post(PAYSTACK_INIT_URL, payload, {
    headers: {
      Authorization: `Bearer ${getSecretKey()}`,
      'Content-Type': 'application/json',
    },
    timeout: 15000,
  });

  if (res.data && res.data.status && res.data.data?.authorization_url) return res.data.data;
  throw new Error('Paystack initialize failed');
}

async function verifyTransaction(reference) {
  if (typeof reference !== 'string' || !reference.trim()) throw new Error('Payment reference is required');
  const res = await axios.get(`${PAYSTACK_VERIFY_URL}/${encodeURIComponent(reference)}`, {
    headers: { Authorization: `Bearer ${getSecretKey()}` },
    timeout: 15000,
  });
  return res.data && res.data.status ? res.data.data : null;
}

async function createRefund({ transaction, amount, currency = 'GHS', reference, customer_note, merchant_note }) {
  if (!transaction || typeof transaction !== 'string') throw new Error('A Paystack transaction reference is required');
  if (!Number.isSafeInteger(amount) || amount <= 0) throw new Error('Refund amount must be a positive integer in pesewas');
  if (!/^[a-zA-Z0-9_-]{8,64}$/.test(reference || '')) throw new Error('A valid refund reference is required');
  const response = await axios.post(PAYSTACK_REFUND_URL, {
    transaction, amount, currency, reference,
    customer_note: String(customer_note || '').slice(0, 120),
    merchant_note: String(merchant_note || '').slice(0, 240),
  }, {
    headers: { Authorization: `Bearer ${getSecretKey()}`, 'Content-Type': 'application/json' },
    timeout: 15000,
  });
  if (response.data?.status && response.data?.data) return response.data.data;
  throw new Error('Paystack did not accept the refund request');
}

async function fetchRefundByReference(reference) {
  if (!/^[a-zA-Z0-9_-]{8,64}$/.test(reference || '')) throw new Error('A valid Paystack refund reference is required');
  const response = await axios.get(PAYSTACK_REFUND_URL, {
    params: { reference },
    headers: { Authorization: `Bearer ${getSecretKey()}` },
    timeout: 15000,
  });
  if (!response.data?.status) return null;
  const rows = Array.isArray(response.data.data) ? response.data.data : [];
  return rows.find((row) => String(row.reference || '') === reference) || rows[0] || null;
}

async function fetchRefund(refundId) {
  if (!/^\d+$/.test(String(refundId || ''))) throw new Error('A valid Paystack refund ID is required');
  const response = await axios.get(`${PAYSTACK_REFUND_URL}/${encodeURIComponent(refundId)}`, {
    headers: { Authorization: `Bearer ${getSecretKey()}` },
    timeout: 15000,
  });
  return response.data?.status ? response.data.data : null;
}

module.exports = { initializeTransaction, verifyTransaction, createRefund, fetchRefund, fetchRefundByReference };

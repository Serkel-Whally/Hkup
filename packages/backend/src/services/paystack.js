const axios = require('axios');

const PAYSTACK_INIT_URL = 'https://api.paystack.co/transaction/initialize';
const PAYSTACK_VERIFY_URL = 'https://api.paystack.co/transaction/verify';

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

module.exports = { initializeTransaction, verifyTransaction };

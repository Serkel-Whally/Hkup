const BASE_URL = process.env.TECHLINK_BASE_URL || 'https://api.techlinkgh.com/api/v1';

function getKey() {
  return process.env.TECHLINK_API_KEY || '';
}

async function request(path, options = {}) {
  const key = getKey();
  if (!key) throw new Error('Techlink API key is not configured');
  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      'x-api-key': key,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    signal: AbortSignal.timeout(15000),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload.ok === false || payload.success === false) {
    const error = new Error(payload.message || payload.error?.message || `Techlink request failed (${response.status})`);
    error.provider = 'TECHLINK';
    error.statusCode = response.status;
    error.definitive = response.status >= 400 && response.status < 500;
    throw error;
  }
  return payload;
}

async function getBalance() {
  return request('/wallet/balance');
}

async function createOrder({ name, network, phone, size, callbackUrl }) {
  if (!name || !network || !phone || !size) {
    throw new Error('A Techlink bundle name mapping is required');
  }
  // Techlink's published API does not document a client idempotency field.
  // A timeout is therefore treated as ambiguous and must never trigger an automatic second purchase.
  const result = await request('/orders', {
    method: 'POST',
    body: JSON.stringify({
      name, network, phone, size: String(size), paymentMethod: 'wallet',
      type: 'data', platform: 'api', ...(callbackUrl ? { callbackUrl } : {}),
    }),
  });
  const order = result.order || result.data || result;
  const reference = order.id || order.orderId || order.reference || order.order_id;
  if (!reference) {
    const error = new Error('Techlink accepted the request but returned no recognizable order reference');
    error.ambiguous = true;
    throw error;
  }
  return {
    reference: String(reference),
    status: String(order.status || 'pending').toLowerCase(),
    raw: order,
  };
}

module.exports = { getBalance, createOrder };

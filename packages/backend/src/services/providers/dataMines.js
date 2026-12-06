const BASE_URL = process.env.DATAMINES_BASE_URL || 'https://www.dataminesgh.com/api/reseller/v1';

function getKey() {
  return process.env.DATAMINES_API_KEY || '';
}

async function request(path, options = {}) {
  const key = getKey();
  if (!key) throw new Error('Data Mines API key is not configured');
  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    signal: AbortSignal.timeout(15000),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload.ok === false) {
    const error = new Error(payload.error?.message || `Data Mines request failed (${response.status})`);
    error.provider = 'DATAMINES';
    error.statusCode = response.status;
    error.definitive = response.status >= 400 && response.status < 500;
    throw error;
  }
  return payload;
}

async function getProducts() {
  return request('/products.php');
}

async function getBalance() {
  return request('/balance.php');
}

async function createOrder({ productId, phone, clientRef }) {
  if (!Number.isInteger(Number(productId)) || Number(productId) <= 0) throw new Error('A valid Data Mines product ID mapping is required');
  const result = await request('/orders.php', {
    method: 'POST',
    body: JSON.stringify({ product_id: Number(productId), phone, client_ref: clientRef }),
  });
  if (!result.order?.reference || !result.order?.status) {
    const error = new Error('Data Mines returned an incomplete order response');
    error.ambiguous = true;
    throw error;
  }
  return {
    reference: String(result.order.reference),
    status: String(result.order.status).toLowerCase(),
    raw: result.order,
  };
}

async function getOrder({ reference, clientRef }) {
  const query = reference
    ? `reference=${encodeURIComponent(reference)}`
    : `client_ref=${encodeURIComponent(clientRef)}`;
  const result = await request(`/order.php?${query}`);
  return result.order;
}

module.exports = { getProducts, getBalance, createOrder, getOrder };

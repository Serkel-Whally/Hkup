const test = require('node:test');
const assert = require('node:assert/strict');

const dataMines = require('../src/services/providers/dataMines');
const techlink = require('../src/services/providers/techlink');

test('Data Mines order submission uses the server key and client reference', async () => {
  const previousKey = process.env.DATAMINES_API_KEY;
  const previousFetch = global.fetch;
  process.env.DATAMINES_API_KEY = 'dm_test_example';
  let captured;
  global.fetch = async (url, options) => {
    captured = { url, options };
    return {
      ok: true,
      status: 201,
      json: async () => ({ ok: true, order: { reference: 'DM-123', status: 'processing' } }),
    };
  };
  try {
    const result = await dataMines.createOrder({
      productId: 123, phone: '0241234567', clientRef: 'HKUP-ORDER-123',
    });
    assert.equal(result.reference, 'DM-123');
    assert.equal(result.status, 'processing');
    assert.match(captured.url, /orders\.php$/);
    assert.equal(captured.options.headers.Authorization, 'Bearer dm_test_example');
    assert.deepEqual(JSON.parse(captured.options.body), {
      product_id: 123, phone: '0241234567', client_ref: 'HKUP-ORDER-123',
    });
  } finally {
    global.fetch = previousFetch;
    if (previousKey === undefined) delete process.env.DATAMINES_API_KEY;
    else process.env.DATAMINES_API_KEY = previousKey;
  }
});

test('Techlink order submission uses x-api-key and the documented data order fields', async () => {
  const previousKey = process.env.TECHLINK_API_KEY;
  const previousFetch = global.fetch;
  process.env.TECHLINK_API_KEY = 'tlg_test_example';
  let captured;
  global.fetch = async (url, options) => {
    captured = { url, options };
    return {
      ok: true,
      status: 200,
      json: async () => ({ order: { id: 'TL-123', status: 'pending' } }),
    };
  };
  try {
    const result = await techlink.createOrder({
      name: 'MTN 2GB', network: 'MTN', phone: '0241234567', size: '2',
    });
    assert.equal(result.reference, 'TL-123');
    assert.equal(result.status, 'pending');
    assert.match(captured.url, /\/orders$/);
    assert.equal(captured.options.headers['x-api-key'], 'tlg_test_example');
    assert.deepEqual(JSON.parse(captured.options.body), {
      name: 'MTN 2GB', network: 'MTN', phone: '0241234567', size: '2',
      paymentMethod: 'wallet', type: 'data', platform: 'api',
    });
  } finally {
    global.fetch = previousFetch;
    if (previousKey === undefined) delete process.env.TECHLINK_API_KEY;
    else process.env.TECHLINK_API_KEY = previousKey;
  }
});

test('provider adapters refuse to make requests without credentials', async () => {
  const previousDataMinesKey = process.env.DATAMINES_API_KEY;
  const previousTechlinkKey = process.env.TECHLINK_API_KEY;
  delete process.env.DATAMINES_API_KEY;
  delete process.env.TECHLINK_API_KEY;
  try {
    await assert.rejects(dataMines.getBalance(), /Data Mines API key is not configured/);
    await assert.rejects(techlink.getBalance(), /Techlink API key is not configured/);
  } finally {
    if (previousDataMinesKey === undefined) delete process.env.DATAMINES_API_KEY;
    else process.env.DATAMINES_API_KEY = previousDataMinesKey;
    if (previousTechlinkKey === undefined) delete process.env.TECHLINK_API_KEY;
    else process.env.TECHLINK_API_KEY = previousTechlinkKey;
  }
});

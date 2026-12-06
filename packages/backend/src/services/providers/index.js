const dataMines = require('./dataMines');
const techlink = require('./techlink');

function providerStatus() {
  return {
    defaultProvider: process.env.DATA_PROVIDER_DEFAULT || 'DATAMINES',
    dataMines: {
      configured: Boolean(process.env.DATAMINES_API_KEY),
      baseUrl: process.env.DATAMINES_BASE_URL || 'https://www.dataminesgh.com/api/reseller/v1',
    },
    techlink: {
      configured: Boolean(process.env.TECHLINK_API_KEY),
      environment: (process.env.TECHLINK_API_KEY || '').startsWith('tlg_test_') ? 'test' : 'live-or-unset',
      baseUrl: process.env.TECHLINK_BASE_URL || 'https://api.techlinkgh.com/api/v1',
    },
  };
}

module.exports = { dataMines, techlink, providerStatus };

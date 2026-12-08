const express = require('express');
require('dotenv').config();
const cookieParser = require('cookie-parser');
const cors = require('cors');

const { connect } = require('./db');
const { getJwtSecret } = require('./middleware/auth');
const authRoutes = require('./routes/auth');
const bundlesRoutes = require('./routes/bundles');
const ordersRoutes = require('./routes/orders');
const miscRoutes = require('./routes/misc');
const paymentsRoutes = require('./routes/payments');
const walletsRoutes = require('./routes/wallets');
const adminRoutes = require('./routes/admin');
const adminFinanceRoutes = require('./routes/adminFinance').router;
const notificationsRoutes = require('./routes/notifications');
const supportRoutes = require('./routes/support');

const PORT = process.env.PORT || 5000;

async function start() {
  getJwtSecret();
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI must be configured');
  await connect();
  console.log('Connected to MongoDB');

  const app = express();
  // Render health checks use this endpoint; MongoDB is already connected before the server starts.
  app.get('/health', (_req, res) => res.status(200).json({ status: 'ok' }));

  const allowedOrigins = [process.env.FRONTEND_URL || 'http://localhost:3000', process.env.ADMIN_URL || '']
    .flatMap((value) => value.split(','))
    .map((origin) => origin.trim()).filter(Boolean);

  app.use(cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
      return callback(new Error('Origin not allowed by CORS'));
    },
    credentials: true,
  }));
  app.use(cookieParser());
  // Mount signed webhook routes before JSON parsing to preserve the raw request body.
  app.use('/api/payments', paymentsRoutes);
  app.use(express.json({ limit: '100kb' }));

  app.use('/api/auth', authRoutes);
  app.use('/api/bundles', bundlesRoutes);
  app.use('/api/orders', ordersRoutes);
  app.use('/api/notifications', notificationsRoutes);
  app.use('/api/support', supportRoutes);
  // Finance routes must precede the Admin-only router so delegated finance permissions can be evaluated.
  app.use('/api/admin/finance', adminFinanceRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api', miscRoutes);
  app.use('/api/wallets', walletsRoutes);

  app.listen(PORT, () => console.log(`CelluLite Data backend listening on port ${PORT}`));
}

start().catch((err) => {
  console.error('Failed to start:', err.message || err);
  process.exit(1);
});

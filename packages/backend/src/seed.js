const { connect, mongoose } = require('./db');
const User = require('./models/User');
const Bundle = require('./models/Bundle');
const bcrypt = require('bcryptjs');

async function seed() {
  const adminEmail = process.env.SEED_ADMIN_EMAIL;
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  if (!adminEmail || !adminPassword || adminPassword.length < 16) {
    throw new Error('Set SEED_ADMIN_EMAIL and a SEED_ADMIN_PASSWORD of at least 16 characters before seeding');
  }
  await connect();
  console.log('Seeding Hkup database...');

  const normalizedEmail = adminEmail.trim().toLowerCase();
  let admin = await User.findOne({ email: normalizedEmail });
  if (!admin) {
    const passwordHash = await bcrypt.hash(adminPassword, 12);
    admin = await User.create({ name: 'Admin', email: normalizedEmail, passwordHash, roles: ['Admin'] });
    console.log('Created admin user:', normalizedEmail);
  } else {
    console.log('Admin user already exists:', normalizedEmail);
  }

  const bundleSeed = [
    { bundleId: 'mtn-1gb', network: 'MTN', size: '1GB', validity: '7 Days', price: 6.0, providerCost: 4.5, isPopular: false },
    { bundleId: 'mtn-5gb', network: 'MTN', size: '5GB', validity: '30 Days', price: 15.0, providerCost: 10.5, isPopular: true },
    { bundleId: 'mtn-10gb', network: 'MTN', size: '10GB', validity: '30 Days', price: 20.0, providerCost: 14.5, isPopular: true },
    { bundleId: 'telecel-3gb', network: 'Telecel', size: '3GB', validity: '14 Days', price: 10.0, providerCost: 7.0, isPopular: false },
    { bundleId: 'telecel-8gb', network: 'Telecel', size: '8GB', validity: '30 Days', price: 22.5, providerCost: 16.0, isPopular: true },
    { bundleId: 'airtel-2gb', network: 'AirtelTigo', size: '2GB', validity: '7 Days', price: 7.0, providerCost: 5.0, isPopular: false },
    { bundleId: 'airtel-12gb', network: 'AirtelTigo', size: '12GB', validity: '30 Days', price: 32.0, providerCost: 23.0, isPopular: true },
  ];
  for (const bundle of bundleSeed) {
    await Bundle.updateOne({ bundleId: bundle.bundleId }, { $setOnInsert: { ...bundle, active: true } }, { upsert: true });
  }
  console.log('Seeding complete');
}

seed()
  .catch((err) => { console.error(err); process.exitCode = 1; })
  .finally(async () => { await mongoose.disconnect(); });

const { connect, mongoose } = require('./db');
const User = require('./models/User');
const bcrypt = require('bcryptjs');

async function provisionAdmin() {
  const email = process.env.ADMIN_BOOTSTRAP_EMAIL;
  const password = process.env.ADMIN_BOOTSTRAP_PASSWORD;

  if (!email || !password || password.length < 16 || password.length > 128) {
    throw new Error('Set ADMIN_BOOTSTRAP_EMAIL and ADMIN_BOOTSTRAP_PASSWORD (16–128 characters) in the backend environment');
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    throw new Error('ADMIN_BOOTSTRAP_EMAIL must be a valid email address');
  }

  await connect();
  const passwordHash = await bcrypt.hash(password, 12);
  const existing = await User.findOne({ email: normalizedEmail }).select('_id roles');

  if (existing) {
    await User.updateOne(
      { _id: existing._id },
      {
        $set: { passwordHash },
        $addToSet: { roles: 'Admin' },
        $inc: { tokenVersion: 1 },
      }
    );
    console.log('Updated admin credentials and revoked existing sessions for:', normalizedEmail);
  } else {
    await User.create({
      name: 'Admin',
      email: normalizedEmail,
      passwordHash,
      roles: ['Admin'],
    });
    console.log('Created admin account:', normalizedEmail);
  }
}

provisionAdmin()
  .catch((error) => {
    console.error('Admin provisioning failed:', error.message || error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });

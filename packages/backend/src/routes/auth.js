const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { requireAuth, getJwtSecret } = require('../middleware/auth');
const { createNotification } = require('../services/notifications');
const { normalizeGhanaPhone } = require('../utils/phone');
const { createPasswordResetToken, hashPasswordResetToken } = require('../utils/passwordReset');
const { sendPasswordResetEmail } = require('../services/email');
const { setSessionCookie, clearSessionCookie } = require('../middleware/session');

const router = express.Router();
const JWT_EXPIRES_IN = '7d';

function signToken(user) {
  return jwt.sign({ sub: user._id, ver: Number(user.tokenVersion || 0) }, getJwtSecret(), { expiresIn: JWT_EXPIRES_IN });
}

router.post('/register', async (req, res) => {
  try {
    const { name, email, password, phone } = req.body || {};
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });
    if (typeof password !== 'string' || password.length < 10 || password.length > 128) {
      return res.status(400).json({ error: 'Password must be between 10 and 128 characters' });
    }
    const emailLower = String(email).trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailLower)) {
      return res.status(400).json({ error: 'Enter a valid email address' });
    }
    const existing = await User.findOne({ email: emailLower });
    if (existing) return res.status(409).json({ error: 'User already exists' });

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({
      name: typeof name === 'string' && name.trim() ? name.trim().slice(0, 100) : 'Customer',
      email: emailLower,
      passwordHash,
      phone: typeof phone === 'string' ? phone.trim().slice(0, 20) : '',
    });
    const token = signToken(user);
    setSessionCookie(res, req, token);
    try {
      await createNotification({
        userId: user._id,
        dedupeKey: `account:${user._id}:welcome`,
        title: 'Welcome to CelluLite Data',
        message: 'Your account is ready. Explore available bundles and keep track of your data orders here.',
        kind: 'account',
        tone: 'green',
      });
    } catch (notificationError) {
      console.error('Welcome notification error:', notificationError.message || notificationError);
    }
    return res.status(201).json({
      user: { id: user._id, email: user.email, name: user.name, phone: user.phone },
      // Temporary compatibility for already-deployed clients until both Vercel apps use cookie sessions.
      token,
    });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ error: 'Unable to register account' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });
    const user = await User.findOne({ email: String(email).trim().toLowerCase() });
    const ok = user && await bcrypt.compare(String(password), user.passwordHash || '');
    if (!ok) return res.status(401).json({ error: 'Invalid credentials' });
    const token = signToken(user);
    setSessionCookie(res, req, token);
    return res.json({
      user: { id: user._id, email: user.email, name: user.name, phone: user.phone },
      // Temporary compatibility for already-deployed clients until both Vercel apps use cookie sessions.
      token,
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Unable to sign in' });
  }
});

router.post('/forgot-password', async (req, res) => {
  const genericMessage = 'If an account exists for that email and password recovery is configured, a reset link will be sent shortly.';
  try {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(200).json({ message: genericMessage });
    }
    const user = await User.findOne({ email });
    if (!user || !process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) {
      return res.status(200).json({ message: genericMessage });
    }

    const { token, tokenHash } = createPasswordResetToken();
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
    const cooldownStart = new Date(Date.now() - 60 * 1000);
    const requestUpdate = await User.updateOne(
      {
        _id: user._id,
        $or: [
          { passwordResetRequestedAt: { $exists: false } },
          { passwordResetRequestedAt: { $lt: cooldownStart } },
        ],
      },
      { $set: { passwordResetTokenHash: tokenHash, passwordResetExpiresAt: expiresAt, passwordResetRequestedAt: new Date() } }
    );
    if (!requestUpdate.modifiedCount) return res.status(200).json({ message: genericMessage });

    const frontendBase = (process.env.FRONTEND_URL || 'http://localhost:3000').split(',')[0].trim().replace(/\/$/, '');
    const resetUrl = `${frontendBase}/reset-password?token=${encodeURIComponent(token)}`;
    try {
      await sendPasswordResetEmail({ to: user.email, resetUrl });
    } catch (emailError) {
      await User.updateOne(
        { _id: user._id, passwordResetTokenHash: tokenHash },
        { $unset: { passwordResetTokenHash: 1, passwordResetExpiresAt: 1, passwordResetRequestedAt: 1 } }
      );
      console.error('Password reset email delivery failed:', emailError.message || emailError);
    }
    return res.status(200).json({ message: genericMessage });
  } catch (err) {
    console.error('Password reset request error:', err.message || err);
    return res.status(200).json({ message: genericMessage });
  }
});

router.post('/reset-password', async (req, res) => {
  try {
    const { token, password } = req.body || {};
    const tokenHash = hashPasswordResetToken(token);
    if (!tokenHash || typeof password !== 'string' || password.length < 10 || password.length > 128) {
      return res.status(400).json({ error: 'This reset link is invalid or expired. Request a new link and use a password of 10 to 128 characters.' });
    }

    const user = await User.findOne({
      passwordResetTokenHash: tokenHash,
      passwordResetExpiresAt: { $gt: new Date() },
    }).select('+passwordResetTokenHash +passwordResetExpiresAt');
    if (!user) {
      return res.status(400).json({ error: 'This reset link is invalid or expired. Request a new link.' });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const updated = await User.findOneAndUpdate(
      {
        _id: user._id,
        passwordResetTokenHash: tokenHash,
        passwordResetExpiresAt: { $gt: new Date() },
      },
      {
        $set: { passwordHash },
        $inc: { tokenVersion: 1 },
        $unset: { passwordResetTokenHash: 1, passwordResetExpiresAt: 1, passwordResetRequestedAt: 1 },
      },
      { new: true }
    );
    if (!updated) {
      return res.status(400).json({ error: 'This reset link has already been used or expired. Request a new link.' });
    }
    return res.json({ message: 'Your password has been reset. Please log in with your new password.' });
  } catch (err) {
    console.error('Password reset completion error:', err.message || err);
    return res.status(500).json({ error: 'Unable to reset your password. Please try again.' });
  }
});

router.patch('/profile', requireAuth, async (req, res) => {
  try {
    const { name, phone } = req.body || {};
    if (typeof name !== 'string' || !name.trim() || name.trim().length > 100) {
      return res.status(400).json({ error: 'Enter a name between 1 and 100 characters' });
    }
    if (typeof phone !== 'string') {
      return res.status(400).json({ error: 'Enter a valid Ghana phone number' });
    }
    const trimmedPhone = phone.trim();
    const normalizedPhone = trimmedPhone ? normalizeGhanaPhone(trimmedPhone) : '';
    if (trimmedPhone && !normalizedPhone) {
      return res.status(400).json({ error: 'Enter a valid Ghana phone number, such as 0241234567' });
    }
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: { name: name.trim(), phone: normalizedPhone } },
      { new: true, runValidators: true, projection: { passwordHash: 0 } }
    ).lean();
    if (!user) return res.status(404).json({ error: 'Account not found' });
    return res.json({
      user: { id: user._id, email: user.email, name: user.name, phone: user.phone },
    });
  } catch (err) {
    console.error('Profile update error:', err.message || err);
    return res.status(500).json({ error: 'Unable to update profile' });
  }
});

router.post('/logout', requireAuth, async (req, res) => {
  try {
    await User.updateOne({ _id: req.user._id }, { $inc: { tokenVersion: 1 } });
    clearSessionCookie(res, req);
    return res.json({ ok: true });
  } catch (err) {
    console.error('Logout error:', err.message || err);
    return res.status(500).json({ error: 'Unable to end session' });
  }
});

router.get('/me', requireAuth, (req, res) => {
  res.json({
    user: {
      id: req.user._id,
      email: req.user.email,
      name: req.user.name,
      phone: req.user.phone,
      roles: req.user.roles,
      adminPermissions: req.user.adminPermissions || [],
    },
  });
});

module.exports = router;

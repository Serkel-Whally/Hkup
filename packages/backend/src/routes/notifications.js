const express = require('express');
const mongoose = require('mongoose');
const Notification = require('../models/Notification');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

router.get('/', async (req, res) => {
  try {
    const [notifications, unreadCount] = await Promise.all([
      Notification.find({ userId: req.user._id })
        .sort({ createdAt: -1 }).limit(100).lean(),
      Notification.countDocuments({ userId: req.user._id, readAt: null }),
    ]);
    return res.json({
      notifications: notifications.map((item) => ({
        id: String(item._id), title: item.title, message: item.message,
        kind: item.kind, tone: item.tone, createdAt: item.createdAt,
        unread: !item.readAt,
      })),
      unreadCount,
    });
  } catch (err) {
    console.error('List notifications error:', err);
    return res.status(500).json({ error: 'Unable to load notifications' });
  }
});

router.patch('/read-all', async (req, res) => {
  try {
    const result = await Notification.updateMany(
      { userId: req.user._id, readAt: null },
      { $set: { readAt: new Date() } },
    );
    return res.json({ ok: true, modifiedCount: result.modifiedCount });
  } catch (err) {
    console.error('Mark all notifications read error:', err);
    return res.status(500).json({ error: 'Unable to update notifications' });
  }
});

router.patch('/:notificationId/read', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.notificationId)) {
    return res.status(400).json({ error: 'Invalid notification ID' });
  }
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.notificationId, userId: req.user._id },
      { $set: { readAt: new Date() } },
      { new: true },
    ).lean();
    if (!notification) return res.status(404).json({ error: 'Notification not found' });
    return res.json({ ok: true, id: String(notification._id), readAt: notification.readAt });
  } catch (err) {
    console.error('Mark notification read error:', err);
    return res.status(500).json({ error: 'Unable to update notification' });
  }
});

module.exports = router;

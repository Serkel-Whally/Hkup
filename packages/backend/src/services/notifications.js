const Notification = require('../models/Notification');

async function createNotification({ userId, dedupeKey, title, message, kind = 'system', tone = 'blue' }) {
  if (!userId || !dedupeKey) return null;
  try {
    return await Notification.findOneAndUpdate(
      { dedupeKey },
      { $setOnInsert: { userId, dedupeKey, title, message, kind, tone } },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  } catch (error) {
    if (error.code === 11000) return Notification.findOne({ dedupeKey });
    throw error;
  }
}

module.exports = { createNotification };

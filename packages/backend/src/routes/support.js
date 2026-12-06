const express = require('express');
const SupportTicket = require('../models/SupportTicket');
const Order = require('../models/Order');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth, (req, res, next) => {
  if (!Array.isArray(req.user.roles) || !req.user.roles.includes('User')) return res.status(403).json({ error: 'Customer access required' });
  return next();
});

function publicTicket(ticket) {
  return {
    id: String(ticket._id), ticketNumber: ticket.ticketNumber, subject: ticket.subject,
    category: ticket.category, priority: ticket.priority, status: ticket.status,
    orderId: ticket.orderId || '', messages: (ticket.messages || []).map(({ _id, senderRole, senderName, body, createdAt }) => ({ _id, senderRole, senderName, body, createdAt })),
    lastMessageAt: ticket.lastMessageAt, createdAt: ticket.createdAt, updatedAt: ticket.updatedAt,
  };
}

router.get('/', async (req, res) => {
  try {
    const tickets = await SupportTicket.find({ userId: req.user._id })
      .sort({ lastMessageAt: -1 }).limit(100).lean();
    return res.json({ tickets: tickets.map(publicTicket) });
  } catch (err) {
    console.error('Customer support ticket list error:', err);
    return res.status(500).json({ error: 'Unable to load support requests' });
  }
});

router.post('/', async (req, res) => {
  const subject = typeof req.body?.subject === 'string' ? req.body.subject.trim() : '';
  const body = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
  const category = String(req.body?.category || '').toLowerCase();
  const orderId = typeof req.body?.orderId === 'string' ? req.body.orderId.trim().slice(0, 80) : '';
  if (subject.length < 4 || subject.length > 140) return res.status(400).json({ error: 'Subject must be between 4 and 140 characters' });
  if (body.length < 10 || body.length > 5000) return res.status(400).json({ error: 'Message must be between 10 and 5,000 characters' });
  if (!['order', 'payment', 'delivery', 'account', 'other'].includes(category)) return res.status(400).json({ error: 'Choose a valid support category' });
  try {
    if (orderId) {
      const matchingOrder = await Order.exists({ orderId, userId: req.user._id });
      if (!matchingOrder) return res.status(400).json({ error: 'That order reference was not found on your account' });
    }
    const count = await SupportTicket.countDocuments({ userId: req.user._id, createdAt: { $gte: new Date(Date.now() - 86400000) } });
    if (count >= 10) return res.status(429).json({ error: 'You have reached the daily support request limit. Please try again later.' });
    const ticket = await SupportTicket.create({
      ticketNumber: 'CLD-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).slice(2, 6).toUpperCase(),
      userId: req.user._id, subject, category, orderId, status: 'open',
      messages: [{ senderId: req.user._id, senderRole: 'customer', senderName: req.user.name || '', body }],
    });
    return res.status(201).json({ ticket: publicTicket(ticket.toObject()) });
  } catch (err) {
    console.error('Create support ticket error:', err);
    return res.status(500).json({ error: 'Unable to create support request' });
  }
});

router.get('/:ticketId', async (req, res) => {
  try {
    const ticket = await SupportTicket.findOne({ _id: req.params.ticketId, userId: req.user._id }).lean();
    if (!ticket) return res.status(404).json({ error: 'Support request not found' });
    return res.json({ ticket: publicTicket(ticket) });
  } catch (err) {
    return res.status(400).json({ error: 'Invalid support request ID' });
  }
});

router.post('/:ticketId/messages', async (req, res) => {
  const body = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
  if (body.length < 2 || body.length > 5000) return res.status(400).json({ error: 'Reply must be between 2 and 5,000 characters' });
  try {
    const ticket = await SupportTicket.findOne({ _id: req.params.ticketId, userId: req.user._id });
    if (!ticket) return res.status(404).json({ error: 'Support request not found' });
    if (['resolved', 'closed'].includes(ticket.status)) return res.status(409).json({ error: 'This request is closed. Open a new request if you still need help.' });
    if (ticket.messages.length >= 500) return res.status(409).json({ error: 'This conversation has reached its message limit. Please create a new support request.' });
    ticket.messages.push({ senderId: req.user._id, senderRole: 'customer', senderName: req.user.name || '', body });
    ticket.status = 'open';
    ticket.lastMessageAt = new Date();
    ticket.updatedAt = new Date();
    await ticket.save();
    return res.json({ ticket: publicTicket(ticket.toObject()) });
  } catch (err) {
    console.error('Customer support reply error:', err);
    return res.status(500).json({ error: 'Unable to send your reply' });
  }
});

module.exports = router;

const { Schema, model } = require('mongoose');

const messageSchema = new Schema({
  senderId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  senderRole: { type: String, enum: ['customer', 'admin'], required: true },
  senderName: { type: String, trim: true, maxlength: 120, default: '' },
  body: { type: String, required: true, trim: true, maxlength: 5000 },
  createdAt: { type: Date, default: Date.now },
}, { _id: true });

const supportTicketSchema = new Schema({
  ticketNumber: { type: String, required: true, unique: true, index: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  subject: { type: String, required: true, trim: true, maxlength: 140 },
  category: { type: String, enum: ['order', 'payment', 'delivery', 'account', 'other'], required: true },
  priority: { type: String, enum: ['low', 'normal', 'high'], default: 'normal' },
  status: { type: String, enum: ['open', 'in_progress', 'waiting_customer', 'resolved', 'closed'], default: 'open', index: true },
  orderId: { type: String, trim: true, maxlength: 80, default: '' },
  messages: {
    type: [messageSchema],
    default: [],
    validate: { validator: (messages) => messages.length <= 500, message: 'A support request cannot contain more than 500 messages' },
  },
  lastMessageAt: { type: Date, default: Date.now, index: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

supportTicketSchema.index({ userId: 1, lastMessageAt: -1 });
supportTicketSchema.index({ status: 1, lastMessageAt: -1 });

module.exports = model('SupportTicket', supportTicketSchema);

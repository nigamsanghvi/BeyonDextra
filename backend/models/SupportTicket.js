import mongoose from 'mongoose';

const supportTicketSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ['contact', 'accommodation', 'support'],
      default: 'contact',
    },
    subject: { type: String, required: true, trim: true },
    message: { type: String, required: true },
    accommodationDetails: { type: String, default: '' },
    status: {
      type: String,
      enum: ['open', 'in_progress', 'resolved'],
      default: 'open',
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

const SupportTicket = mongoose.model('SupportTicket', supportTicketSchema);
export default SupportTicket;

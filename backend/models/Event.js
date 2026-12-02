import mongoose from 'mongoose';

const eventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    dateLabel: { type: String, required: true },
    scheduledAt: { type: Date, default: () => new Date(Date.now() + 86400000) },
    instructor: { type: String, required: true },
    category: { type: String, default: 'Workshop' },
    accessibilitySupport: { type: [String], default: ['Live Captions', 'Sign Language Interpreter'] },
    attendees: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

const Event = mongoose.model('Event', eventSchema);
export default Event;

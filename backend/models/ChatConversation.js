import mongoose from 'mongoose';

const sourceSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['course', 'lesson', 'community', 'event', 'guide'], default: 'guide' },
    title: { type: String, required: true },
    subtitle: { type: String, default: '' },
    route: { type: String, default: '/' },
  },
  { _id: false }
);

const messageSchema = new mongoose.Schema({
  role: {
    type: String,
    enum: ['user', 'assistant'],
    required: true,
  },
  content: {
    type: String,
    required: true,
  },
  sources: {
    type: [sourceSchema],
    default: [],
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const chatConversationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      default: 'New Chat',
      trim: true,
    },
    messages: [messageSchema],
  },
  {
    timestamps: true,
  }
);

const ChatConversation = mongoose.model('ChatConversation', chatConversationSchema);
export default ChatConversation;

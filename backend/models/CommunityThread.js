import mongoose from 'mongoose';

const replySchema = new mongoose.Schema({
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  authorName: {
    type: String,
    required: true,
  },
  authorAvatar: {
    type: String,
    default: '',
  },
  content: {
    type: String,
    required: [true, 'Reply content cannot be empty'],
    trim: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const communityThreadSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Thread title is required'],
      trim: true,
    },
    content: {
      type: String,
      required: [true, 'Thread content is required'],
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    authorName: {
      type: String,
      required: true,
    },
    authorAvatar: {
      type: String,
      default: '👨‍🦯',
    },
    category: {
      type: String,
      enum: ['General', 'Technical Help', 'Study Groups', 'Accessibility', 'Career Advice'],
      default: 'General',
    },
    replies: [replySchema],
    views: {
      type: Number,
      default: 0,
    },
    isPinned: {
      type: Boolean,
      default: false,
    },
    isSolved: {
      type: Boolean,
      default: false,
    },
    likes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
  },
  {
    timestamps: true,
  }
);

communityThreadSchema.index({ title: 'text', content: 'text', category: 'text' });

const CommunityThread = mongoose.model('CommunityThread', communityThreadSchema);
export default CommunityThread;

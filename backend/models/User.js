import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email address'],
    },
    password: {
      type: String,
      required: [
        function () {
          return this.authProvider === 'local' && !this.googleId;
        },
        'Password is required',
      ],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },
    googleId: {
      type: String,
      sparse: true,
      index: true,
    },
    authProvider: {
      type: String,
      enum: ['local', 'google', 'both'],
      default: 'local',
    },
    role: {
      type: String,
      enum: ['learner', 'instructor', 'admin'],
      default: 'learner',
    },
    status: {
      type: String,
      enum: ['active', 'pending', 'inactive'],
      default: 'active',
    },
    avatar: {
      type: String,
      default: '',
    },
    bio: {
      type: String,
      default: '',
    },
    phone: {
      type: String,
      default: '',
    },
    location: {
      type: String,
      default: '',
    },
    xp: {
      type: Number,
      default: 0,
    },
    level: {
      type: Number,
      default: 1,
    },
    streak: {
      type: Number,
      default: 1,
    },
    twoFactorEnabled: {
      type: Boolean,
      default: false,
    },
    notificationsEnabled: {
      type: Boolean,
      default: true,
    },
    badges: [
      {
        id: String,
        name: String,
        description: String,
        icon: String,
        earnedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    redeemedRewards: [
      {
        rewardId: String,
        name: String,
        cost: Number,
        redeemedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    recentSearches: [{ type: String }],
    watchedYouTubeVideos: [
      {
        videoId: String,
        title: String,
        channelTitle: String,
        topic: String,
        watchedAt: { type: Date, default: Date.now },
      },
    ],
    dailyActivity: {
      date: { type: String, default: () => new Date().toISOString().slice(0, 10) },
      lessonsCompleted: { type: Number, default: 0 },
      quizzesPassed: { type: Number, default: 0 },
      communityPosts: { type: Number, default: 0 },
    },
    careerInterests: [{ type: String }],
    skillLevel: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced'],
      default: 'beginner',
    },
    leaderboardOptOut: {
      type: Boolean,
      default: false,
    },
    accessibilitySettings: {
      highContrast: { type: Boolean, default: false },
      colorBlindMode: { type: Boolean, default: false },
      dyslexiaFont: { type: Boolean, default: false },
      largeText: { type: Boolean, default: false },
      fontSize: { type: String, enum: ['small', 'normal', 'large', 'xlarge'], default: 'normal' },
      themeMode: { type: String, enum: ['light', 'dark'], default: 'light' },
      increasedSpacing: { type: Boolean, default: false },
      lineSpacing: { type: String, enum: ['normal', 'relaxed', 'loose'], default: 'normal' },
      reduceMotion: { type: Boolean, default: false },
      screenReaderOptimized: { type: Boolean, default: false },
      textToSpeech: { type: Boolean, default: false },
      speechToText: { type: Boolean, default: false },
      focusHighlight: { type: Boolean, default: true },
      keyboardAssist: { type: Boolean, default: true },
      speechRate: { type: Number, default: 1.0 },
      speechVoice: { type: String, default: '' },
      speechLang: { type: String, enum: ['en-US', 'hi-IN'], default: 'en-US' },
    },
  },
  {
    timestamps: true,
  }
);

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password') || !this.password) {
    return next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare password method
userSchema.methods.matchPassword = async function (enteredPassword) {
  if (!this.password) return false;
  return await bcrypt.compare(enteredPassword, this.password);
};

const User = mongoose.model('User', userSchema);
export default User;

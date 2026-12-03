import mongoose from 'mongoose';

const quizAttemptSchema = new mongoose.Schema({
  lessonId: { type: String, required: true },
  score: { type: Number, required: true },
  maxScore: { type: Number, required: true },
  passed: { type: Boolean, required: true },
  answers: { type: mongoose.Schema.Types.Mixed, default: {} },
  completedAt: { type: Date, default: Date.now },
});

const lessonNoteSchema = new mongoose.Schema({
  lessonId: { type: String, required: true },
  content: { type: String, default: '' },
  bookmarked: { type: Boolean, default: false },
  assignmentSubmission: { type: String, default: '' },
  updatedAt: { type: Date, default: Date.now },
});

const enrollmentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
    },
    progress: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    completedLessons: [
      {
        type: String,
      },
    ],
    lastAccessedLessonId: {
      type: String,
      default: null,
    },
    lastAccessedAt: {
      type: Date,
      default: Date.now,
    },
    watchTimeSeconds: {
      type: Map,
      of: Number,
      default: {},
    },
    notes: [lessonNoteSchema],
    quizAttempts: [quizAttemptSchema],
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

enrollmentSchema.index({ user: 1, course: 1 }, { unique: true });

const Enrollment = mongoose.model('Enrollment', enrollmentSchema);
export default Enrollment;

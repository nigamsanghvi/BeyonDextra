import mongoose from 'mongoose';

const quizAttemptSchema = new mongoose.Schema({
  lessonId: { type: String, required: true },
  score: { type: Number, required: true },
  maxScore: { type: Number, required: true },
  passed: { type: Boolean, required: true },
  answers: { type: Map, of: String, default: {} },
  completedAt: { type: Date, default: Date.now },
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
    watchTimeSeconds: {
      type: Map,
      of: Number,
      default: {},
    },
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

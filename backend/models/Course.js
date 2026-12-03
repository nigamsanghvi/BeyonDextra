import mongoose from 'mongoose';

const resourceSchema = new mongoose.Schema({
  title: { type: String, required: true },
  type: { type: String, enum: ['pdf', 'guide', 'code', 'checklist'], default: 'guide' },
  description: { type: String, default: '' },
  content: { type: String, default: '' },
  url: { type: String, default: '' },
});

const quizQuestionSchema = new mongoose.Schema({
  question_text: { type: String, required: true },
  question_type: {
    type: String,
    enum: ['multiple_choice', 'multiple_select', 'true_false'],
    default: 'multiple_choice',
  },
  options: [
    {
      text: { type: String, required: true },
      is_correct: { type: Boolean, default: false },
    },
  ],
  explanation: { type: String, default: '' },
  points: { type: Number, default: 1 },
});

const quizSchema = new mongoose.Schema({
  title: { type: String, default: 'Lesson Knowledge Check' },
  description: { type: String, default: 'Test your understanding of this lesson.' },
  passing_score: { type: Number, default: 70 },
  questions: [quizQuestionSchema],
});

const lessonSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Lesson title is required'],
    trim: true,
  },
  type: {
    type: String,
    enum: ['video', 'audio', 'text', 'quiz', 'interactive'],
    default: 'video',
  },
  duration: {
    type: String,
    default: '10 min',
  },
  duration_minutes: {
    type: Number,
    default: 10,
  },
  content_url: {
    type: String,
    default: '',
  },
  sign_language_url: {
    type: String,
    default: '',
  },
  lesson_notes: {
    type: String,
    default: '',
  },
  textContent: {
    type: String,
    default: '',
  },
  assignmentPrompt: {
    type: String,
    default: '',
  },
  transcript: {
    type: String,
    default: '',
  },
  hasTranscript: {
    type: Boolean,
    default: true,
  },
  hasSignLanguage: {
    type: Boolean,
    default: false,
  },
  hasAudioDescription: {
    type: Boolean,
    default: false,
  },
  order: {
    type: Number,
    default: 0,
  },
  resources: [resourceSchema],
  quiz: {
    type: quizSchema,
    default: null,
  },
});

const moduleSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Module title is required'],
    trim: true,
  },
  order: {
    type: Number,
    default: 0,
  },
  lessons: [lessonSchema],
});

const courseSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Course title is required'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Course description is required'],
    },
    instructor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    instructorName: {
      type: String,
      default: 'BeyonDextra Instructor',
    },
    thumbnail: {
      type: String,
      default: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop&q=60',
    },
    duration: {
      type: String,
      default: '4 weeks',
    },
    duration_hours: {
      type: Number,
      default: 4,
    },
    level: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced'],
      default: 'beginner',
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      default: 'Web Development',
    },
    rating: {
      type: Number,
      default: 4.8,
      min: 0,
      max: 5,
    },
    enrolledCount: {
      type: Number,
      default: 0,
    },
    isPublished: {
      type: Boolean,
      default: true,
    },
    accessibilityFeatures: {
      type: [String],
      default: ['Keyboard Navigation', 'Screen Reader Ready'],
    },
    skillTags: [{ type: String }],
    modules: [moduleSchema],
  },
  {
    timestamps: true,
  }
);

// Index for search filtering
courseSchema.index({ title: 'text', description: 'text', category: 'text' });

const Course = mongoose.model('Course', courseSchema);
export default Course;

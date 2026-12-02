import mongoose from 'mongoose';

const languageSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    native_name: { type: String, required: true, trim: true },
    flag_emoji: { type: String, default: '🌐' },
    is_active: { type: Boolean, default: true },
    translations: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

const Language = mongoose.model('Language', languageSchema);
export default Language;

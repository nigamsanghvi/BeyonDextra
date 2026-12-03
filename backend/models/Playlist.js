import mongoose from 'mongoose';

const chapterSchema = new mongoose.Schema({
  title: { type: String, required: true },
  startSeconds: { type: Number, default: 0 },
  endSeconds: { type: Number, default: 0 },
  durationSeconds: { type: Number, default: 0 },
  duration: { type: String, default: '' },
}, { _id: false });

const videoSchema = new mongoose.Schema({
  videoId: { type: String, required: true },
  title: { type: String, required: true },
  description: { type: String, default: '' },
  thumbnail: { type: String, default: '' },
  position: { type: Number, default: 1 },
  channelTitle: { type: String, default: '' },
  duration: { type: String, default: '' },
  durationSeconds: { type: Number, default: 0 },
  chapters: [chapterSchema],
});

const playlistSchema = new mongoose.Schema(
  {
    playlistId: { type: String, required: true, unique: true },
    tags: [{ type: String }],
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    thumbnail: { type: String, default: '' },
    channelTitle: { type: String, default: '' },
    videoCount: { type: Number, default: 0 },
    duration: { type: String, default: '' },
    totalDurationSeconds: { type: Number, default: 0 },
    videos: [videoSchema],
  },
  { timestamps: true }
);

playlistSchema.index({ title: 'text', description: 'text', tags: 'text' });

const Playlist = mongoose.model('Playlist', playlistSchema);
export default Playlist;

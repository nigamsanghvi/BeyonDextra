import Course from '../models/Course.js';
import { starterCatalog } from '../seed/starterCatalog.js';
import mongoose from 'mongoose';

let connectionPromise = null;

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  if (connectionPromise) return connectionPromise;

  connectionPromise = (async () => {
    try {
      const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/beyondextra';
      const conn = await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 10000,
      });
      const migrations = conn.connection.collection('catalog_migrations');
      const marker = { _id: 'starter-catalog-v1' };
      if (!(await migrations.findOne(marker))) {
        const catalog = starterCatalog();
        const ids = catalog.map((_, index) => new mongoose.Types.ObjectId((0xbede00 + index).toString(16).padStart(24, '0')));
        const existing = await Course.exists({ _id: { $nin: ids } });
        if (!existing) {
          for (const [index, item] of catalog.entries()) {
            const course = new Course({ ...item, _id: ids[index], enrolledCount: 0 });
            await course.validate();
            await Course.updateOne({ _id: course._id }, { $setOnInsert: course.toObject() }, { upsert: true });
          }
        }
        await migrations.updateOne(marker, { $setOnInsert: { completedAt: new Date() } }, { upsert: true });
      }
      const mode = uri.startsWith('mongodb+srv://') ? 'MongoDB Atlas (Shared Cloud)' : 'Local MongoDB';
      console.log(`✅ ${mode} Connected: ${conn.connection.host} (DB: ${conn.connection.name})`);
      return conn.connection;
    } catch (error) {
      connectionPromise = null;
      console.error('MongoDB connection or initialization failed:', error.name);
      console.log('⚠️ Ensure MongoDB is running locally or set a shared MONGODB_URI (e.g. MongoDB Atlas) in backend/.env.');
      if (!process.env.VERCEL && mongoose.connection.readyState === 0) {
        setTimeout(connectDB, 5000).unref();
      }
      return null;
    }
  })();

  return connectionPromise;
};

export default connectDB;

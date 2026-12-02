import mongoose from 'mongoose';

const connectDB = async () => {
  try {
    const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/beyondextra';
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000,
    });
    const mode = uri.startsWith('mongodb+srv://') ? 'MongoDB Atlas (Shared Cloud)' : 'Local MongoDB';
    console.log(`✅ ${mode} Connected: ${conn.connection.host} (DB: ${conn.connection.name})`);
  } catch (error) {
    console.error(`❌ MongoDB Connection Error: ${error.message}`);
    console.log('⚠️ Ensure MongoDB is running locally or set a shared MONGODB_URI (e.g. MongoDB Atlas) in backend/.env.');
  }
};

export default connectDB;

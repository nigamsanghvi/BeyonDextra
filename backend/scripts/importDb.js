import mongoose from 'mongoose';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../.env') });

function reviveExtendedJson(val) {
  if (Array.isArray(val)) return val.map(reviveExtendedJson);
  if (val && typeof val === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      if ((k === '_id' || k === 'user' || k === 'course' || k === 'instructor' || k === 'author') && typeof v === 'string' && /^[0-9a-fA-F]{24}$/.test(v)) {
        out[k] = new mongoose.Types.ObjectId(v);
      } else if ((k === 'createdAt' || k === 'updatedAt' || k === 'completedAt' || k === 'scheduledAt' || k === 'earnedAt' || k === 'redeemedAt') && typeof v === 'string') {
        const d = new Date(v);
        out[k] = Number.isNaN(d.getTime()) ? v : d;
      } else {
        out[k] = reviveExtendedJson(v);
      }
    }
    return out;
  }
  return val;
}

async function importDatabase() {
  const snapshotPath = path.join(__dirname, '../seed/snapshot.json');
  if (!fs.existsSync(snapshotPath)) {
    console.error('No snapshot.json found. Run "npm run db:export" first or use "npm run seed".');
    process.exit(1);
  }

  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/beyondextra';
  await mongoose.connect(uri);
  console.log(`Connected to ${mongoose.connection.name} (${mongoose.connection.host}) for import...`);

  const raw = JSON.parse(fs.readFileSync(snapshotPath, 'utf-8'));

  for (const [colName, docs] of Object.entries(raw)) {
    const collection = mongoose.connection.db.collection(colName);
    await collection.deleteMany({});
    if (Array.isArray(docs) && docs.length > 0) {
      const revived = docs.map(reviveExtendedJson);
      await collection.insertMany(revived);
      console.log(`  Imported ${revived.length} docs into ${colName}`);
    }
  }

  console.log('Full MongoDB snapshot import completed!');
  process.exit(0);
}

importDatabase().catch((err) => {
  console.error('Import failed:', err);
  process.exit(1);
});

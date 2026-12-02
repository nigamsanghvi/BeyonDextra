import mongoose from 'mongoose';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../.env') });

async function exportDatabase() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/beyondextra';
  await mongoose.connect(uri);
  console.log(`Connected to ${mongoose.connection.name} for export...`);

  const collections = await mongoose.connection.db.listCollections().toArray();
  const snapshot = {};

  for (const col of collections) {
    const docs = await mongoose.connection.db.collection(col.name).find({}).toArray();
    snapshot[col.name] = docs;
    console.log(`  Exported ${docs.length} docs from ${col.name}`);
  }

  const outPath = path.join(__dirname, '../seed/snapshot.json');
  fs.writeFileSync(outPath, JSON.stringify(snapshot, null, 2), 'utf-8');
  console.log(`Saved full MongoDB snapshot to ${outPath}`);
  process.exit(0);
}

exportDatabase().catch((err) => {
  console.error('Export failed:', err);
  process.exit(1);
});

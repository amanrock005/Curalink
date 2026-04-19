import 'dotenv/config';
import mongoose from 'mongoose';
import app from './app.js';

const PORT = Number(process.env.PORT) || 3000;

if (process.env.RENDER && !process.env.MONGODB_URI) {
  console.error(
    'Missing MONGODB_URI. In the Render dashboard → Environment, set MONGODB_URI to your MongoDB Atlas (or other) connection string.'
  );
  process.exit(1);
}

const uri =
  process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/curalink';

if (!process.env.MONGODB_URI) {
  console.warn(
    'MONGODB_URI is not set; using mongodb://127.0.0.1:27017/curalink (local dev only).'
  );
}

mongoose
  .connect(uri)
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Curalink API listening on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('MongoDB connection failed:', err.message);
    process.exit(1);
  });

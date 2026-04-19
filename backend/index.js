import 'dotenv/config';
import mongoose from 'mongoose';
import app from './app.js';

const PORT = Number(process.env.PORT) || 3000;
const uri =
  process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/curalink';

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

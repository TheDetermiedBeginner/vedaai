import mongoose from 'mongoose';
import { config } from '../config';

export async function connectDB() {
  try {
    await mongoose.connect(config.mongoUri);
    console.log('[MongoDB] Connected');
  } catch (err) {
    console.error('[MongoDB] Connection failed:', err);
    process.exit(1);
  }
}

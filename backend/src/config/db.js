import mongoose from 'mongoose';

/**
 * Connects Mongoose to the configured MongoDB URI.
 */
export async function connectDatabase(uri) {
  const targetUri = uri || process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/college_event_registration';
  mongoose.set('strictQuery', true);
  await mongoose.connect(targetUri);
  return mongoose.connection;
}

/**
 * Gracefully closes the active Mongoose connection.
 */
export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

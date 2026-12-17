import mongoose from 'mongoose';

const counterSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    seq: { type: Number, required: true, default: 0 },
  },
  { versionKey: false }
);

export const Counter = mongoose.model('Counter', counterSchema);

/**
 * Atomically increments and returns the next numeric sequence value for a domain entity.
 */
export async function getNextSequence(name) {
  const updated = await Counter.findByIdAndUpdate(
    name,
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return updated.seq;
}

/**
 * Ensures the sequence counter is at least `minValue` (used when seeding records).
 */
export async function syncSequence(name, minValue) {
  await Counter.findByIdAndUpdate(
    name,
    { $max: { seq: minValue } },
    { upsert: true }
  );
}

import mongoose from 'mongoose';
import { CATEGORIES } from '../utils/validators.js';

const collegeEventSchema = new mongoose.Schema(
  {
    eventId: {
      type: Number,
      required: true,
      unique: true,
      min: 1,
    },
    title: {
      type: String,
      required: [true, 'Event title is required.'],
      trim: true,
      maxlength: 150,
    },
    date: {
      type: String,
      required: [true, 'Event date is required.'],
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Date must use yyyy-MM-dd format.'],
    },
    category: {
      type: String,
      required: [true, 'Category is required.'],
      enum: {
        values: CATEGORIES,
        message: 'Invalid category.',
      },
    },
    capacity: {
      type: Number,
      required: [true, 'Capacity is required.'],
      min: [1, 'Capacity must be from 1 to 1000.'],
      max: [1000, 'Capacity must be from 1 to 1000.'],
    },
    venue: {
      type: String,
      trim: true,
      default: 'Main Auditorium',
      maxlength: 120,
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: 500,
    },
  },
  { timestamps: true }
);

collegeEventSchema.index({ category: 1, date: 1 });

export const CollegeEvent = mongoose.model('CollegeEvent', collegeEventSchema);

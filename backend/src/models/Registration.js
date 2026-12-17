import mongoose from 'mongoose';
import { REGISTRATION_STATUSES } from '../utils/validators.js';

const registrationSchema = new mongoose.Schema(
  {
    registrationId: {
      type: Number,
      required: true,
      unique: true,
      min: 1,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
    },
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CollegeEvent',
      required: true,
    },
    studentId: {
      type: Number,
      required: true,
      index: true,
    },
    eventId: {
      type: Number,
      required: true,
      index: true,
    },
    status: {
      type: String,
      required: true,
      enum: Object.values(REGISTRATION_STATUSES),
      default: REGISTRATION_STATUSES.ACTIVE,
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

// Prevent duplicate ACTIVE registrations for the same student and event at the DB layer
registrationSchema.index(
  { studentId: 1, eventId: 1 },
  {
    unique: true,
    partialFilterExpression: { status: REGISTRATION_STATUSES.ACTIVE },
  }
);

export const Registration = mongoose.model('Registration', registrationSchema);

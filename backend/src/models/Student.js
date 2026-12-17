import mongoose from 'mongoose';

const studentSchema = new mongoose.Schema(
  {
    studentId: {
      type: Number,
      required: true,
      unique: true,
      min: 1,
    },
    userId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    firstName: {
      type: String,
      required: [true, 'First name is required.'],
      trim: true,
      maxlength: 120,
    },
    name: {
      type: String,
      required: [true, 'Student name is required.'],
      trim: true,
      maxlength: 120,
    },
    department: {
      type: String,
      required: [true, 'Department is required.'],
      trim: true,
      maxlength: 80,
    },
    email: {
      type: String,
      required: [true, 'Email is required.'],
      unique: true,
      trim: true,
      lowercase: true,
      maxlength: 160,
    },
    passwordHash: {
      type: String,
      required: [true, 'Password is required.'],
      select: false,
    },
    role: {
      type: String,
      enum: ['student'],
      default: 'student',
      immutable: true,
    },
    resetCodeHash: {
      type: String,
      default: null,
      select: false,
    },
    resetCodeExpiresAt: {
      type: Date,
      default: null,
      select: false,
    },
  },
  { timestamps: true }
);

studentSchema.index({ department: 1 });

export const Student = mongoose.model('Student', studentSchema);

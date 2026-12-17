import { Admin } from '../models/Admin.js';
import { Student } from '../models/Student.js';
import { getNextSequence } from '../models/Counter.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  generateResetCode,
  hashPassword,
  hashResetCode,
  signJwt,
  verifyPassword,
} from '../utils/authCrypto.js';
import {
  validatePassword,
  validateRequiredEmail,
  validateRequiredText,
} from '../utils/validators.js';

export function formatStudentUserId(studentId) {
  return `STU-${String(studentId).padStart(4, '0')}`;
}

function sanitizeStudent(doc) {
  return {
    id: doc._id,
    studentId: doc.studentId,
    userId: doc.userId,
    firstName: doc.firstName || doc.name,
    name: doc.name,
    department: doc.department,
    email: doc.email,
    role: 'student',
    createdAt: doc.createdAt,
  };
}

function sanitizeAdmin(doc) {
  return {
    id: doc._id,
    userId: doc.userId,
    name: doc.name,
    email: doc.email,
    role: 'admin',
    createdAt: doc.createdAt,
  };
}

function buildStudentQuery(identifier) {
  const trimmed = String(identifier || '').trim();
  if (!trimmed) {
    return null;
  }
  const orConditions = [
    { email: trimmed.toLowerCase() },
    { userId: trimmed.toUpperCase() },
  ];
  const numeric = Number(trimmed);
  if (Number.isInteger(numeric) && numeric > 0) {
    orConditions.push({ studentId: numeric });
  }
  return { $or: orConditions };
}

/**
 * Ensures the default administrator account exists in MongoDB.
 */
export async function ensureDefaultAdmin() {
  const email = (process.env.ADMIN_EMAIL || 'admin@college.edu').trim().toLowerCase();
  const userId = (process.env.ADMIN_USER_ID || 'ADM-0001').trim().toUpperCase();
  const password = process.env.ADMIN_PASSWORD || 'Admin@123';

  const existing = await Admin.findOne({ $or: [{ email }, { userId }] });
  if (existing) {
    return existing;
  }

  return Admin.create({
    userId,
    name: 'System Administrator',
    email,
    passwordHash: hashPassword(password),
    role: 'admin',
  });
}

/**
 * Registers a new student, generates a unique userId, encrypts password, and issues a JWT.
 */
export async function registerStudent({
  firstName,
  name,
  department,
  email,
  password,
  confirmPassword,
}) {
  let cleanFirstName;
  let cleanDepartment;
  let cleanEmail;
  let cleanPassword;

  try {
    cleanFirstName = validateRequiredText(firstName ?? name, 'First Name', 120);
    cleanDepartment = validateRequiredText(department, 'Department', 80);
    cleanEmail = validateRequiredEmail(email);
    cleanPassword = validatePassword(password, 'Password');
  } catch (err) {
    throw new AppError(err.message, 400, 'VALIDATION_ERROR');
  }

  if (typeof confirmPassword !== 'string' || confirmPassword !== cleanPassword) {
    throw new AppError('Password and Confirm Password do not match.', 400, 'PASSWORD_MISMATCH');
  }

  const duplicateEmail = await Student.findOne({ email: cleanEmail }).lean();
  if (duplicateEmail) {
    throw new AppError('An account with this email already exists.', 409, 'EMAIL_EXISTS');
  }

  const studentId = await getNextSequence('studentId');
  const userId = formatStudentUserId(studentId);
  const passwordHash = hashPassword(cleanPassword);

  const created = await Student.create({
    studentId,
    userId,
    firstName: cleanFirstName,
    name: cleanFirstName,
    department: cleanDepartment,
    email: cleanEmail,
    passwordHash,
    role: 'student',
  });

  const user = sanitizeStudent(created.toObject());
  const token = signJwt({
    sub: String(created._id),
    role: 'student',
    studentId: user.studentId,
    userId: user.userId,
    email: user.email,
    firstName: user.firstName,
    department: user.department,
  });

  return { token, user };
}

/**
 * Authenticates a student by User ID (e.g. STU-0001 or 1) or Email + Password and issues a JWT.
 */
export async function loginStudent({ identifier, email, userId, password }) {
  const loginKey = identifier ?? email ?? userId;
  const query = buildStudentQuery(loginKey);
  if (!query || typeof password !== 'string' || !password) {
    throw new AppError('User ID or Email and password are required.', 400, 'VALIDATION_ERROR');
  }

  const student = await Student.findOne(query).select('+passwordHash');
  if (!student || !verifyPassword(password, student.passwordHash)) {
    throw new AppError('Invalid User ID/Email or password.', 401, 'INVALID_CREDENTIALS');
  }

  const user = sanitizeStudent(student.toObject());
  const token = signJwt({
    sub: String(student._id),
    role: 'student',
    studentId: user.studentId,
    userId: user.userId,
    email: user.email,
    firstName: user.firstName,
    department: user.department,
  });

  return { token, user };
}

/**
 * Authenticates an administrator by Admin User ID or Email + Password and issues an admin JWT.
 */
export async function loginAdmin({ identifier, email, userId, password }) {
  const loginKey = String(identifier ?? email ?? userId ?? '').trim();
  if (!loginKey || typeof password !== 'string' || !password) {
    throw new AppError('Admin User ID or Email and password are required.', 400, 'VALIDATION_ERROR');
  }

  await ensureDefaultAdmin();

  const admin = await Admin.findOne({
    $or: [{ email: loginKey.toLowerCase() }, { userId: loginKey.toUpperCase() }],
  }).select('+passwordHash');

  if (!admin || !verifyPassword(password, admin.passwordHash)) {
    throw new AppError('Invalid administrator credentials.', 401, 'INVALID_ADMIN_CREDENTIALS');
  }

  const user = sanitizeAdmin(admin.toObject());
  const token = signJwt({
    sub: String(admin._id),
    role: 'admin',
    userId: user.userId,
    email: user.email,
    name: user.name,
  });

  return { token, user };
}

/**
 * Initiates forgot-password flow by generating a time-limited reset code for a student.
 */
export async function requestPasswordReset({ identifier }) {
  const query = buildStudentQuery(identifier);
  if (!query) {
    throw new AppError('Please enter your User ID or Email.', 400, 'VALIDATION_ERROR');
  }

  const student = await Student.findOne(query);
  if (!student) {
    throw new AppError('No student account found with that User ID or Email.', 404, 'STUDENT_NOT_FOUND');
  }

  const { code, codeHash } = generateResetCode();
  student.resetCodeHash = codeHash;
  student.resetCodeExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
  await student.save();

  return {
    message: 'Password reset code generated. It expires in 15 minutes.',
    userId: student.userId,
    email: student.email,
    resetCodePreview: code,
    expiresInMinutes: 15,
  };
}

/**
 * Verifies the reset code and stores a new encrypted password.
 */
export async function resetStudentPassword({ identifier, resetCode, newPassword, confirmPassword }) {
  const query = buildStudentQuery(identifier);
  if (!query) {
    throw new AppError('User ID or Email is required.', 400, 'VALIDATION_ERROR');
  }
  if (typeof resetCode !== 'string' || !resetCode.trim()) {
    throw new AppError('Reset code is required.', 400, 'VALIDATION_ERROR');
  }

  let cleanPassword;
  try {
    cleanPassword = validatePassword(newPassword, 'New Password');
  } catch (err) {
    throw new AppError(err.message, 400, 'VALIDATION_ERROR');
  }

  if (confirmPassword !== cleanPassword) {
    throw new AppError('New Password and Confirm Password do not match.', 400, 'PASSWORD_MISMATCH');
  }

  const student = await Student.findOne(query).select('+resetCodeHash +resetCodeExpiresAt');
  if (!student || !student.resetCodeHash || !student.resetCodeExpiresAt) {
    throw new AppError('No active password reset request found for this account.', 400, 'RESET_INVALID');
  }
  if (student.resetCodeExpiresAt.getTime() < Date.now()) {
    throw new AppError('Reset code has expired. Please request a new one.', 400, 'RESET_EXPIRED');
  }
  if (hashResetCode(resetCode) !== student.resetCodeHash) {
    throw new AppError('Invalid reset code.', 400, 'RESET_INVALID');
  }

  student.passwordHash = hashPassword(cleanPassword);
  student.resetCodeHash = null;
  student.resetCodeExpiresAt = null;
  await student.save();

  return {
    message: 'Password updated successfully. You can now sign in with your new password.',
    userId: student.userId,
    email: student.email,
  };
}

/**
 * Fetches the authenticated user profile from MongoDB using the JWT claims.
 */
export async function getAuthenticatedProfile(claims) {
  if (claims.role === 'admin') {
    const admin = await Admin.findById(claims.sub).lean();
    if (!admin) {
      throw new AppError('Administrator account not found.', 401, 'UNAUTHORIZED');
    }
    return sanitizeAdmin(admin);
  }

  const student = await Student.findById(claims.sub).lean();
  if (!student) {
    throw new AppError('Student account not found.', 401, 'UNAUTHORIZED');
  }
  return sanitizeStudent(student);
}

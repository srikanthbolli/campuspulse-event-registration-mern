import { Student } from '../models/Student.js';
import { AppError } from '../middleware/errorHandler.js';
import { parsePositiveInt } from '../utils/validators.js';

/**
 * Lists all students sorted by studentId, with optional search and department filtering.
 */
export async function listStudents({ search = '', department = '' } = {}) {
  const query = {};
  if (department.trim()) {
    query.department = new RegExp(`^${escapeRegex(department.trim())}$`, 'i');
  }
  if (search.trim()) {
    const pattern = new RegExp(escapeRegex(search.trim()), 'i');
    const numericId = Number(search.trim());
    query.$or = [
      { firstName: pattern },
      { name: pattern },
      { userId: pattern },
      { department: pattern },
      { email: pattern },
    ];
    if (Number.isInteger(numericId) && numericId > 0) {
      query.$or.push({ studentId: numericId });
    }
  }

  return Student.find(query).sort({ studentId: 1 }).lean();
}

/**
 * Finds a single student by numeric studentId.
 */
export async function getStudentById(rawStudentId) {
  let studentId;
  try {
    studentId = parsePositiveInt(rawStudentId, 'Student ID');
  } catch (err) {
    throw new AppError(err.message, 400, 'VALIDATION_ERROR');
  }

  const student = await Student.findOne({ studentId }).lean();
  if (!student) {
    throw new AppError('Student not found.', 404, 'STUDENT_NOT_FOUND');
  }
  return student;
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import * as studentService from '../services/studentService.js';
import * as registrationService from '../services/registrationService.js';

export const listStudents = asyncHandler(async (req, res) => {
  const { search = '', department = '' } = req.query;
  const students = await studentService.listStudents({ search, department });
  res.json({ success: true, data: students });
});

export const getStudentById = asyncHandler(async (req, res) => {
  const student = await studentService.getStudentById(req.params.studentId);
  res.json({ success: true, data: student });
});

export const getStudentHistory = asyncHandler(async (req, res) => {
  const requestedId = Number(req.params.studentId);
  if (req.user.role !== 'admin' && req.user.studentId !== requestedId) {
    throw new AppError('You can view only your own registration history.', 403, 'FORBIDDEN');
  }
  const history = await registrationService.getStudentHistory(req.params.studentId);
  res.json({ success: true, data: history });
});

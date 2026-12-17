import { asyncHandler } from '../middleware/errorHandler.js';
import * as authService from '../services/authService.js';

export const registerStudent = asyncHandler(async (req, res) => {
  const result = await authService.registerStudent(req.body || {});
  res.status(201).json({ success: true, data: result });
});

export const loginStudent = asyncHandler(async (req, res) => {
  const result = await authService.loginStudent(req.body || {});
  res.json({ success: true, data: result });
});

export const loginAdmin = asyncHandler(async (req, res) => {
  const result = await authService.loginAdmin(req.body || {});
  res.json({ success: true, data: result });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const result = await authService.requestPasswordReset(req.body || {});
  res.json({ success: true, data: result });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const result = await authService.resetStudentPassword(req.body || {});
  res.json({ success: true, data: result });
});

export const getMe = asyncHandler(async (req, res) => {
  const user = await authService.getAuthenticatedProfile(req.user);
  res.json({ success: true, data: user });
});

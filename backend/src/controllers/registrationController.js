import { asyncHandler } from '../middleware/errorHandler.js';
import * as registrationService from '../services/registrationService.js';

export const getMyRegistrations = asyncHandler(async (req, res) => {
  const history = await registrationService.getStudentHistory(req.user.studentId);
  res.json({ success: true, data: history });
});

export const createRegistration = asyncHandler(async (req, res) => {
  const { eventId } = req.body || {};
  const result = await registrationService.registerStudentForEvent(req.user.studentId, eventId);
  res.status(201).json({ success: true, data: result });
});

export const cancelRegistration = asyncHandler(async (req, res) => {
  const result = await registrationService.cancelStudentRegistration(
    req.params.registrationId,
    req.user.studentId
  );
  res.json({ success: true, data: result });
});

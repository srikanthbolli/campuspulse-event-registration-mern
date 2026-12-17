import { Router } from 'express';
import {
  getStudentById,
  getStudentHistory,
  listStudents,
} from '../controllers/studentController.js';
import { authenticate, requireRole } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/', authenticate, requireRole('admin'), listStudents);
router.get('/:studentId', authenticate, requireRole('admin'), getStudentById);
router.get('/:studentId/registrations', authenticate, getStudentHistory);

export default router;

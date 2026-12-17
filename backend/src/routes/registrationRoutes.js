import { Router } from 'express';
import {
  cancelRegistration,
  createRegistration,
  getMyRegistrations,
} from '../controllers/registrationController.js';
import { authenticate, requireRole } from '../middleware/authMiddleware.js';

const router = Router();

router.use(authenticate, requireRole('student'));

router.get('/my', getMyRegistrations);
router.post('/', createRegistration);
router.patch('/:registrationId/cancel', cancelRegistration);

export default router;

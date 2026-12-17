import { Router } from 'express';
import {
  createEvent,
  deleteEvent,
  getEventById,
  getEventParticipants,
  listEvents,
  updateEvent,
} from '../controllers/eventController.js';
import { authenticate, requireRole } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/', listEvents);
router.get('/:eventId', getEventById);

router.post('/', authenticate, requireRole('admin'), createEvent);
router.put('/:eventId', authenticate, requireRole('admin'), updateEvent);
router.delete('/:eventId', authenticate, requireRole('admin'), deleteEvent);
router.get('/:eventId/participants', authenticate, requireRole('admin'), getEventParticipants);

export default router;

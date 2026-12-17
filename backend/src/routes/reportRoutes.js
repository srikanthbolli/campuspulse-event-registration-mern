import { Router } from 'express';
import { downloadReportText, getReport } from '../controllers/reportController.js';
import { authenticate, requireRole } from '../middleware/authMiddleware.js';

const router = Router();

router.use(authenticate, requireRole('admin'));

router.get('/', getReport);
router.get('/download', downloadReportText);

export default router;

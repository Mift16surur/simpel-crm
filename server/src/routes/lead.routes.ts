import { Router } from 'express';
import {
  addFollowUpLog,
  createLead,
  deleteLead,
  getCustomerAnalytics,
  getDailyReport,
  getDashboardStats,
  getLeadById,
  listLeads,
  updateLead,
} from '../controllers/lead.controller';
import { authenticateToken, requireRole } from '../middlewares/auth.middleware';

const router = Router();

router.use(authenticateToken);

router.get('/stats', getDashboardStats);
router.get('/daily-report', getDailyReport);
router.get('/customer-analytics', getCustomerAnalytics);
router.get('/', listLeads);
router.post('/', createLead);
router.get('/:id', getLeadById);
router.patch('/:id', updateLead);
router.delete('/:id', requireRole('ADMIN'), deleteLead);
router.post('/:id/follow-up', addFollowUpLog);

export default router;

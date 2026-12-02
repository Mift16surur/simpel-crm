import { Router } from 'express';
import {
  createCustomer,
  deleteCustomer,
  getMasterCustomerAnalytics,
  listCustomers,
  updateCustomer,
} from '../controllers/customer.controller';
import { authenticateToken, requireRole } from '../middlewares/auth.middleware';

const router = Router();

router.use(authenticateToken);

router.get('/analytics', getMasterCustomerAnalytics);
router.get('/', listCustomers);
router.post('/', createCustomer);
router.patch('/:id', updateCustomer);
router.delete('/:id', requireRole('ADMIN'), deleteCustomer);

export default router;

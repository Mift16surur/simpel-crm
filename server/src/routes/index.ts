import { Router } from 'express';
import authRoutes from './auth.routes';
import customerRoutes from './customer.routes';
import leadRoutes from './lead.routes';
import userRoutes from './user.routes';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'SIMPEL CRM API', timestamp: new Date().toISOString() });
});

router.use('/auth', authRoutes);
router.use('/customers', customerRoutes);
router.use('/leads', leadRoutes);
router.use('/users', userRoutes);

export default router;

import { Router } from 'express';
import {
  changePassword,
  getMe,
  login,
  updateMyProfile,
} from '../controllers/auth.controller';
import { authenticateToken } from '../middlewares/auth.middleware';

const router = Router();

router.post('/login', login);
router.get('/me', authenticateToken, getMe);
router.patch('/me', authenticateToken, updateMyProfile);
router.patch('/change-password', authenticateToken, changePassword);

export default router;

import { Router } from 'express';
import authRoutes from './auth.routes.js';
import userRoutes from './user.routes.js';
import taskRoutes from './task.routes.js';
import sessionRoutes from './session.routes.js';
import { authLimiter } from '../middlewares/rateLimiter.js';

const router = Router();

router.use('/auth', authLimiter, authRoutes);
router.use('/users', userRoutes);
router.use('/tasks', taskRoutes);
router.use('/sessions', sessionRoutes);

router.get('/health', (req, res) => res.json({ status: 'ok', timestamp: new Date() }));

export default router;

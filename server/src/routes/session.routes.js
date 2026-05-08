import { Router } from 'express';
import * as userController from '../controllers/user.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(authenticate);

/**
 * @openapi
 * /api/sessions:
 *   get:
 *     operationId: getSessions
 *     summary: List all active sessions
 *     tags: [Sessions]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of sessions
 */
router.get('/', userController.getSessions);

/**
 * @openapi
 * /api/sessions/{id}:
 *   delete:
 *     operationId: revokeSession
 *     summary: Revoke a specific session
 *     tags: [Sessions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Session revoked
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.delete('/:id', userController.revokeSession);

/**
 * @openapi
 * /api/sessions:
 *   delete:
 *     operationId: revokeAllSessions
 *     summary: Revoke all sessions (logout everywhere)
 *     tags: [Sessions]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: All sessions revoked
 */
router.delete('/', userController.revokeAllSessions);

export default router;

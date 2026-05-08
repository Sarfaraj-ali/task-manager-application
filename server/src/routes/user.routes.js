import { Router } from 'express';
import * as userController from '../controllers/user.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { handleUpload } from '../middlewares/upload.middleware.js';
import { updateProfileSchema } from '../validators/user.validator.js';
import { changePasswordSchema } from '../validators/auth.validator.js';

const router = Router();

router.use(authenticate);

/**
 * @openapi
 * /api/users/me:
 *   get:
 *     operationId: getMe
 *     summary: Get current user profile
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User profile
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 */
router.get('/me', userController.getMe);

/**
 * @openapi
 * /api/users/me:
 *   patch:
 *     operationId: updateMe
 *     summary: Update user profile
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Updated profile
 *       409:
 *         $ref: '#/components/responses/Conflict'
 */
router.patch('/me', validate(updateProfileSchema), userController.updateMe);

/**
 * @openapi
 * /api/users/me/avatar:
 *   post:
 *     operationId: uploadAvatar
 *     summary: Upload profile picture
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               avatar:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Avatar uploaded
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 */
router.post('/me/avatar', handleUpload, userController.uploadAvatar);

/**
 * @openapi
 * /api/users/me/password:
 *   patch:
 *     operationId: changePassword
 *     summary: Change password
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Password changed
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 */
router.patch('/me/password', validate(changePasswordSchema), userController.changePassword);

/**
 * @openapi
 * /api/users/search:
 *   get:
 *     operationId: searchUsers
 *     summary: Search users by username or email
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: q
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of matching users
 */
router.get('/search', userController.searchUsers);

export default router;

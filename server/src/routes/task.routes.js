import { Router } from 'express';
import * as taskController from '../controllers/task.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { validate, validateQuery } from '../middlewares/validate.middleware.js';
import {
  createTaskSchema,
  updateTaskSchema,
  statusUpdateSchema,
  bulkCreateSchema,
  bulkDeleteSchema,
  bulkStatusSchema,
  shareTaskSchema,
  taskQuerySchema,
} from '../validators/task.validator.js';

const router = Router();

router.use(authenticate);

/**
 * @openapi
 * /api/tasks:
 *   get:
 *     operationId: getTasks
 *     summary: List tasks with filtering, search, and pagination
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *       - in: query
 *         name: priority
 *         schema:
 *           type: string
 *       - in: query
 *         name: tags
 *         schema:
 *           type: string
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [createdAt, dueDate, priority, title]
 *       - in: query
 *         name: sortOrder
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *       - in: query
 *         name: shared
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Paginated list of tasks
 */
router.get('/', validateQuery(taskQuerySchema), taskController.getTasks);

router.post('/bulk/create', validate(bulkCreateSchema), taskController.bulkCreate);
router.delete('/bulk/delete', validate(bulkDeleteSchema), taskController.bulkDelete);
router.patch('/bulk/status', validate(bulkStatusSchema), taskController.bulkStatusUpdate);

/**
 * @openapi
 * /api/tasks/share:
 *   post:
 *     operationId: shareTasks
 *     summary: Share tasks with other users
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [taskIds, userIds]
 *             properties:
 *               taskIds:
 *                 type: array
 *                 items:
 *                   type: string
 *               userIds:
 *                 type: array
 *                 items:
 *                   type: string
 *     responses:
 *       200:
 *         description: Tasks shared
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 */
router.post('/share', validate(shareTaskSchema), taskController.shareTask);

/**
 * @openapi
 * /api/tasks:
 *   post:
 *     operationId: createTask
 *     summary: Create a new task
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateTaskInput'
 *     responses:
 *       201:
 *         description: Task created
 *       422:
 *         $ref: '#/components/responses/ValidationError'
 */
router.post('/', validate(createTaskSchema), taskController.createTask);

/**
 * @openapi
 * /api/tasks/{id}:
 *   get:
 *     operationId: getTask
 *     summary: Get a single task by ID
 *     tags: [Tasks]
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
 *         description: Task details
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.get('/:id', taskController.getTask);

/**
 * @openapi
 * /api/tasks/{id}:
 *   patch:
 *     operationId: updateTask
 *     summary: Update task fields
 *     tags: [Tasks]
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
 *         description: Task updated
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 */
router.patch('/:id', validate(updateTaskSchema), taskController.updateTask);

/**
 * @openapi
 * /api/tasks/{id}/status:
 *   patch:
 *     operationId: updateTaskStatus
 *     summary: Update task status (enforces done-lock rule)
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [status]
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [pending, in_progress, done]
 *     responses:
 *       200:
 *         description: Status updated
 *       400:
 *         description: Cannot revert done status
 */
router.patch('/:id/status', validate(statusUpdateSchema), taskController.updateTaskStatus);

/**
 * @openapi
 * /api/tasks/{id}:
 *   delete:
 *     operationId: deleteTask
 *     summary: Delete a task
 *     tags: [Tasks]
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
 *         description: Task deleted
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 */
router.delete('/:id', taskController.deleteTask);

/**
 * @openapi
 * /api/tasks/{id}/share/{userId}:
 *   delete:
 *     operationId: revokeShare
 *     summary: Revoke task share for a specific user
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Share revoked
 */
router.delete('/:id/share/:userId', taskController.revokeShare);

export default router;

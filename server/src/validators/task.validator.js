import { z } from 'zod';

export const createTaskSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200, 'Title must be at most 200 characters'),
  description: z.string().optional().default(''),
  status: z.enum(['pending', 'in_progress', 'done']).optional().default('pending'),
  priority: z.enum(['low', 'medium', 'high', 'critical']).optional().default('medium'),
  dueDate: z
    .string()
    .nullable()
    .optional()
    .transform((val) => (val ? new Date(val) : null))
    .refine((val) => !val || val > new Date(), { message: 'Due date must be in the future' }),
  tags: z.array(z.string()).optional().default([]),
});

export const updateTaskSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().optional(),
  status: z.enum(['pending', 'in_progress', 'done']).optional(),
  priority: z.enum(['low', 'medium', 'high', 'critical']).optional(),
  dueDate: z
    .string()
    .nullable()
    .optional()
    .transform((val) => (val ? new Date(val) : null)),
  tags: z.array(z.string()).optional(),
});

export const statusUpdateSchema = z.object({
  status: z.enum(['pending', 'in_progress', 'done'], {
    required_error: 'Status is required',
    invalid_type_error: 'Invalid status value',
  }),
});

export const bulkCreateSchema = z.object({
  tasks: z.array(createTaskSchema).min(1, 'At least one task is required'),
});

export const bulkDeleteSchema = z.object({
  ids: z.array(z.string()).min(1, 'At least one ID is required'),
});

export const bulkStatusSchema = z.object({
  ids: z.array(z.string()).min(1, 'At least one ID is required'),
  status: z.enum(['pending', 'in_progress', 'done']),
});

export const shareTaskSchema = z.object({
  taskIds: z.array(z.string()).min(1, 'At least one task ID is required'),
  userIds: z.array(z.string()).min(1, 'At least one user ID is required'),
});

export const taskQuerySchema = z.object({
  search: z.string().optional(),
  status: z.string().optional(),
  priority: z.string().optional(),
  tags: z.string().optional(),
  'dueDate[from]': z.string().optional(),
  'dueDate[to]': z.string().optional(),
  sortBy: z.enum(['createdAt', 'dueDate', 'priority', 'title']).optional().default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(10),
  shared: z.string().optional(),
});

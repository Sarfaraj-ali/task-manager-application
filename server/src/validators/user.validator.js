import { z } from 'zod';

export const updateProfileSchema = z.object({
  username: z
    .string()
    .min(3)
    .max(30)
    .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores')
    .optional(),
  email: z.string().email().optional(),
  fullName: z.string().max(100).optional(),
  bio: z.string().max(500).optional(),
});

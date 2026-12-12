import { z } from 'zod';

// Naam `commentBodySchema` rakha, taaki Mongoose ke commentSchema se confuse na ho
export const commentBodySchema = z.object({
  body: z.string().trim().min(1, 'Comment cannot be empty').max(2000),
});
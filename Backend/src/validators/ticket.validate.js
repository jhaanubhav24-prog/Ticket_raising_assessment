import { z } from 'zod';
import { PRIORITIES, STATUSES, CATEGORIES } from '../constants.js';
import { objectId } from './common.valid.js';

// POST /api/tickets
export const createTicketSchema = z.object({
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().min(10, 'Describe the issue in a bit more detail').max(5000),
  priority: z.enum(PRIORITIES).default('medium'),
  category: z.enum(CATEGORIES).default('general'),
  customerId: objectId.optional(), // sirf agent ke liye, check route mein hoga
});

// PATCH /api/tickets/:id
export const updateTicketSchema = z
  .object({
    status: z.enum(STATUSES),
    priority: z.enum(PRIORITIES),
    category: z.enum(CATEGORIES),
    assignedAgent: objectId.nullable(), // null = unassign
  })
  .partial()
  .refine((d) => Object.keys(d).length > 0, 'Provide at least one field to update');

// GET /api/tickets?status=&priority=&page=...
export const listQuerySchema = z.object({
  status: z.enum(STATUSES).optional(),
  priority: z.enum(PRIORITIES).optional(),
  category: z.enum(CATEGORIES).optional(),
  assignee: z.union([objectId, z.literal('unassigned'), z.literal('me')]).optional(),
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

// GET /api/tickets/:id  (URL ka :id check karne ke liye)
export const idParamSchema = z.object({ id: objectId });
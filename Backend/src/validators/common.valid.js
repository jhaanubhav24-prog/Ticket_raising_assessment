import { z } from 'zod';

// Mongo ObjectId = 24 hex characters
export const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid id');
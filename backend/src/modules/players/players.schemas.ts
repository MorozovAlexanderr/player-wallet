import { z } from 'zod';
import { currency } from '../../database/schema.js';

export const playerIdSchema = z.uuid();

export const createPlayerSchema = z.strictObject({
  currency: z.enum(currency.enumValues),
});

export type CreatePlayer = z.infer<typeof createPlayerSchema>;

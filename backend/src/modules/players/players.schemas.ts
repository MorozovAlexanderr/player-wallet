import { z } from 'zod';
import { currency } from '../../database/schema.js';

export const playerIdSchema = z.uuid();

export const currencySchema = z.enum(currency.enumValues);

export const createPlayerSchema = z.strictObject({
  currency: currencySchema,
});

export type CreatePlayer = z.infer<typeof createPlayerSchema>;

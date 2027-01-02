import { z } from 'zod';
import { transactionType } from '../../database/schema.js';
import { currencySchema } from '../players/players.schemas.js';

const MAX_AMOUNT_IN_MINOR_UNITS = 100_000_000;

const amount = z.int().positive().max(MAX_AMOUNT_IN_MINOR_UNITS);
const transactionId = z.int().positive();

export const idempotencyKeySchema = z.string().trim().min(1).max(255);

export const operationSchema = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.enum(['deposit', 'withdraw', 'bet']),
    currency: currencySchema,
    amount,
  }),
  z.strictObject({ type: z.literal('win'), amount, betId: transactionId }),
  z.strictObject({ type: z.literal('rollback'), betId: transactionId }),
]);

export const historyQuerySchema = z.strictObject({
  type: z.enum(transactionType.enumValues).optional(),
  currency: currencySchema.optional(),
  cursor: z.coerce.number().pipe(transactionId).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type Operation = z.infer<typeof operationSchema>;
export type HistoryQuery = z.infer<typeof historyQuerySchema>;

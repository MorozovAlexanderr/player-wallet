import { sql } from 'drizzle-orm';
import {
  type AnyPgColumn,
  bigint,
  check,
  foreignKey,
  index,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  timestamp,
  unique,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import type { Operation } from '../modules/transactions/transactions.schemas.js';

export const currency = pgEnum('currency', ['EUR', 'USD']);

export type Currency = (typeof currency.enumValues)[number];

export const transactionType = pgEnum('transaction_type', [
  'deposit',
  'withdraw',
  'bet',
  'win',
  'rollback',
]);

export const players = pgTable('players', {
  id: uuid().primaryKey().defaultRandom(),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

export const balances = pgTable(
  'balances',
  {
    playerId: uuid()
      .notNull()
      .references(() => players.id),
    currency: currency().notNull(),
    balance: bigint({ mode: 'number' }).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.playerId, table.currency] }),
    check(
      'balances_within_safe_range',
      sql`${table.balance} between 0 and ${sql.raw(String(Number.MAX_SAFE_INTEGER))}`,
    ),
  ],
);

export const transactions = pgTable(
  'transactions',
  {
    id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
    playerId: uuid()
      .notNull()
      .references(() => players.id),
    type: transactionType().notNull(),
    currency: currency().notNull(),
    amount: bigint({ mode: 'number' }).notNull(),
    balanceAfter: bigint({ mode: 'number' }).notNull(),
    betId: bigint({ mode: 'number' }).references(
      (): AnyPgColumn => transactions.id,
    ),
    idempotencyKey: varchar({ length: 255 }).notNull(),
    request: jsonb().$type<Operation>().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    foreignKey({
      columns: [table.playerId, table.currency],
      foreignColumns: [balances.playerId, balances.currency],
    }),
    unique('transactions_idempotency_key_unique').on(
      table.playerId,
      table.idempotencyKey,
    ),
    unique('transactions_single_settlement_per_bet').on(table.betId),
    index('transactions_player_history').on(table.playerId, table.id),
    check(
      'transactions_amount_sign_matches_type',
      sql`case when ${table.type} in ('withdraw', 'bet') then ${table.amount} < 0 else ${table.amount} > 0 end`,
    ),
  ],
);

import { Inject, Injectable } from '@nestjs/common';
import { and, desc, eq, lt } from 'drizzle-orm';
import {
  DATABASE,
  type Database,
  type DatabaseTransaction,
} from '../../database/database.js';
import { transactions } from '../../database/schema.js';
import type { HistoryQuery, Operation } from './transactions.schemas.js';

const walletTransactionColumns = {
  id: transactions.id,
  type: transactions.type,
  currency: transactions.currency,
  amount: transactions.amount,
  balanceAfter: transactions.balanceAfter,
  betId: transactions.betId,
  createdAt: transactions.createdAt,
};

export type WalletTransaction = Pick<
  typeof transactions.$inferSelect,
  keyof typeof walletTransactionColumns
>;

export interface ProcessedOperation {
  request: Operation;
  transaction: WalletTransaction;
}

@Injectable()
export class TransactionsRepository {
  constructor(@Inject(DATABASE) private readonly database: Database) {}

  async append(
    tx: DatabaseTransaction,
    values: typeof transactions.$inferInsert,
  ): Promise<WalletTransaction> {
    const [transaction] = await tx
      .insert(transactions)
      .values(values)
      .returning(walletTransactionColumns);
    return transaction;
  }

  async findProcessedOperation(
    tx: DatabaseTransaction,
    playerId: string,
    idempotencyKey: string,
  ): Promise<ProcessedOperation | undefined> {
    const [processed] = await tx
      .select({
        request: transactions.request,
        transaction: walletTransactionColumns,
      })
      .from(transactions)
      .where(
        and(
          eq(transactions.playerId, playerId),
          eq(transactions.idempotencyKey, idempotencyKey),
        ),
      );
    return processed;
  }

  async findBet(
    tx: DatabaseTransaction,
    playerId: string,
    betId: number,
  ): Promise<WalletTransaction | undefined> {
    const [bet] = await tx
      .select(walletTransactionColumns)
      .from(transactions)
      .where(
        and(
          eq(transactions.id, betId),
          eq(transactions.playerId, playerId),
          eq(transactions.type, 'bet'),
        ),
      );
    return bet;
  }

  async isBetSettled(tx: DatabaseTransaction, betId: number): Promise<boolean> {
    const settlements = await tx
      .select({ id: transactions.id })
      .from(transactions)
      .where(eq(transactions.betId, betId));
    return settlements.length > 0;
  }

  findNewestFirst(
    playerId: string,
    { type, currency, cursor, limit }: HistoryQuery,
  ): Promise<WalletTransaction[]> {
    return this.database
      .select(walletTransactionColumns)
      .from(transactions)
      .where(
        and(
          eq(transactions.playerId, playerId),
          type && eq(transactions.type, type),
          currency && eq(transactions.currency, currency),
          cursor ? lt(transactions.id, cursor) : undefined,
        ),
      )
      .orderBy(desc(transactions.id))
      .limit(limit);
  }
}

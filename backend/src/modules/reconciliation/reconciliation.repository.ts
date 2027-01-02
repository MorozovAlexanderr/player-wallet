import { Inject, Injectable } from '@nestjs/common';
import { and, eq, ne, sql } from 'drizzle-orm';
import { DATABASE, type Database } from '../../database/database.js';
import {
  balances,
  type Currency,
  transactions,
} from '../../database/schema.js';

export interface Discrepancy {
  playerId: string;
  currency: Currency;
  balance: number;
  ledgerBalance: number;
}

@Injectable()
export class ReconciliationRepository {
  constructor(@Inject(DATABASE) private readonly database: Database) {}

  findDiscrepancies(): Promise<Discrepancy[]> {
    const ledgerBalance = sql`coalesce(sum(${transactions.amount}), 0)`.mapWith(
      Number,
    );

    return this.database
      .select({
        playerId: balances.playerId,
        currency: balances.currency,
        balance: balances.balance,
        ledgerBalance,
      })
      .from(balances)
      .leftJoin(
        transactions,
        and(
          eq(transactions.playerId, balances.playerId),
          eq(transactions.currency, balances.currency),
        ),
      )
      .groupBy(balances.playerId, balances.currency)
      .having(ne(balances.balance, ledgerBalance));
  }
}

import { Inject, Injectable } from '@nestjs/common';
import { eq, ne, sql } from 'drizzle-orm';
import { DATABASE, type Database } from '../../database/database.js';
import { players, transactions } from '../../database/schema.js';

export interface Discrepancy {
  playerId: string;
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
        playerId: players.id,
        balance: players.balance,
        ledgerBalance,
      })
      .from(players)
      .leftJoin(transactions, eq(transactions.playerId, players.id))
      .groupBy(players.id)
      .having(ne(players.balance, ledgerBalance));
  }
}

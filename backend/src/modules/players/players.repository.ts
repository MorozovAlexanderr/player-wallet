import { Inject, Injectable } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import {
  DATABASE,
  type Database,
  type DatabaseTransaction,
} from '../../database/database.js';
import { balances, type Currency, players } from '../../database/schema.js';
import type { CreatePlayer } from './players.schemas.js';

export type Player = typeof players.$inferSelect;

export type Balance = Pick<
  typeof balances.$inferSelect,
  'currency' | 'balance'
>;

@Injectable()
export class PlayersRepository {
  constructor(@Inject(DATABASE) private readonly database: Database) {}

  create({ currency }: CreatePlayer): Promise<Player> {
    return this.database.transaction(async (tx) => {
      const [player] = await tx.insert(players).values({}).returning();
      await this.saveBalance(tx, player.id, { currency, balance: 0 });
      return player;
    });
  }

  async findById(id: string): Promise<Player | undefined> {
    const [player] = await this.database
      .select()
      .from(players)
      .where(eq(players.id, id));
    return player;
  }

  async findByIdForUpdate(
    tx: DatabaseTransaction,
    id: string,
  ): Promise<Player | undefined> {
    const [player] = await tx
      .select()
      .from(players)
      .where(eq(players.id, id))
      .for('update');
    return player;
  }

  findBalances(playerId: string): Promise<Balance[]> {
    return this.database
      .select({ currency: balances.currency, balance: balances.balance })
      .from(balances)
      .where(eq(balances.playerId, playerId))
      .orderBy(balances.currency);
  }

  async findBalance(
    tx: DatabaseTransaction,
    playerId: string,
    currency: Currency,
  ): Promise<number | undefined> {
    const [found] = await tx
      .select({ balance: balances.balance })
      .from(balances)
      .where(
        and(eq(balances.playerId, playerId), eq(balances.currency, currency)),
      );
    return found?.balance;
  }

  async saveBalance(
    tx: DatabaseTransaction,
    playerId: string,
    { currency, balance }: Balance,
  ): Promise<void> {
    await tx
      .insert(balances)
      .values({ playerId, currency, balance })
      .onConflictDoUpdate({
        target: [balances.playerId, balances.currency],
        set: { balance },
      });
  }
}

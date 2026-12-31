import { Inject, Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import {
  DATABASE,
  type Database,
  type DatabaseTransaction,
} from '../../database/database.js';
import { players } from '../../database/schema.js';
import type { CreatePlayer } from './players.schemas.js';

export type Player = typeof players.$inferSelect;

@Injectable()
export class PlayersRepository {
  constructor(@Inject(DATABASE) private readonly database: Database) {}

  async create(values: CreatePlayer): Promise<Player> {
    const [player] = await this.database
      .insert(players)
      .values(values)
      .returning();
    return player;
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

  async updateBalance(
    tx: DatabaseTransaction,
    id: string,
    balance: number,
  ): Promise<void> {
    await tx.update(players).set({ balance }).where(eq(players.id, id));
  }
}

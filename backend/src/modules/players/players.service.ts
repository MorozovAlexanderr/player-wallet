import { Injectable } from '@nestjs/common';
import type { DatabaseTransaction } from '../../database/database.js';
import type { Currency } from '../../database/schema.js';
import { PlayerNotFoundException } from '../../exceptions/wallet.exceptions.js';
import {
  type Balance,
  type Player,
  PlayersRepository,
} from './players.repository.js';
import type { CreatePlayer } from './players.schemas.js';

@Injectable()
export class PlayersService {
  constructor(private readonly playersRepository: PlayersRepository) {}

  create(values: CreatePlayer): Promise<Player> {
    return this.playersRepository.create(values);
  }

  async getById(id: string): Promise<Player> {
    return ensurePlayerExists(await this.playersRepository.findById(id));
  }

  async lockById(tx: DatabaseTransaction, id: string): Promise<Player> {
    return ensurePlayerExists(
      await this.playersRepository.findByIdForUpdate(tx, id),
    );
  }

  async getBalances(id: string): Promise<Balance[]> {
    await this.getById(id);
    return this.playersRepository.findBalances(id);
  }

  async getBalance(
    tx: DatabaseTransaction,
    id: string,
    currency: Currency,
  ): Promise<number> {
    return (await this.playersRepository.findBalance(tx, id, currency)) ?? 0;
  }

  saveBalance(
    tx: DatabaseTransaction,
    id: string,
    balance: Balance,
  ): Promise<void> {
    return this.playersRepository.saveBalance(tx, id, balance);
  }
}

function ensurePlayerExists(player: Player | undefined): Player {
  if (!player) {
    throw new PlayerNotFoundException();
  }
  return player;
}

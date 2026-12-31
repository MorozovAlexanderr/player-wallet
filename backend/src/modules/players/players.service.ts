import { Injectable } from '@nestjs/common';
import type { DatabaseTransaction } from '../../database/database.js';
import { PlayerNotFoundException } from '../../exceptions/wallet.exceptions.js';
import { type Player, PlayersRepository } from './players.repository.js';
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

  updateBalance(
    tx: DatabaseTransaction,
    id: string,
    balance: number,
  ): Promise<void> {
    return this.playersRepository.updateBalance(tx, id, balance);
  }
}

function ensurePlayerExists(player: Player | undefined): Player {
  if (!player) {
    throw new PlayerNotFoundException();
  }
  return player;
}

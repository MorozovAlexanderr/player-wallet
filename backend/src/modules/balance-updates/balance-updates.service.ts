import { EventEmitter } from 'node:events';
import { Injectable } from '@nestjs/common';
import type { Player } from '../players/players.repository.js';

export interface BalanceUpdate {
  balance: number;
  currency: Player['currency'];
  transactionId: number;
}

type BalanceListener = (update: BalanceUpdate) => void;

@Injectable()
export class BalanceUpdatesService {
  private readonly emitter = new EventEmitter().setMaxListeners(0);

  publish(playerId: string, update: BalanceUpdate): void {
    this.emitter.emit(playerId, update);
  }

  subscribe(playerId: string, listener: BalanceListener): () => void {
    this.emitter.on(playerId, listener);
    return () => this.emitter.off(playerId, listener);
  }
}

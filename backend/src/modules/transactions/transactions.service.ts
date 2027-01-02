import { isDeepStrictEqual } from 'node:util';
import { Inject, Injectable } from '@nestjs/common';
import {
  DATABASE,
  type Database,
  type DatabaseTransaction,
} from '../../database/database.js';
import {
  BetAlreadySettledException,
  BetNotFoundException,
  IdempotencyConflictException,
  InsufficientFundsException,
} from '../../exceptions/wallet.exceptions.js';
import { BalanceUpdatesService } from '../balance-updates/balance-updates.service.js';
import type { Player } from '../players/players.repository.js';
import { PlayersService } from '../players/players.service.js';
import {
  type ProcessedOperation,
  TransactionsRepository,
  type WalletTransaction,
} from './transactions.repository.js';
import type { HistoryQuery, Operation } from './transactions.schemas.js';

export interface TransactionsPage {
  items: WalletTransaction[];
  nextCursor: number | null;
}

interface ExecutionResult {
  player: Player;
  transaction: WalletTransaction;
  isRepeated: boolean;
}

@Injectable()
export class TransactionsService {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    private readonly playersService: PlayersService,
    private readonly transactionsRepository: TransactionsRepository,
    private readonly balanceUpdatesService: BalanceUpdatesService,
  ) {}

  async execute(
    playerId: string,
    idempotencyKey: string,
    operation: Operation,
  ): Promise<WalletTransaction> {
    const { player, transaction, isRepeated } = await this.executeOnce(
      playerId,
      idempotencyKey,
      operation,
    );
    if (!isRepeated) {
      this.balanceUpdatesService.publish(playerId, {
        balance: transaction.balanceAfter,
        currency: player.currency,
        transactionId: transaction.id,
      });
    }
    return transaction;
  }

  async getHistory(
    playerId: string,
    query: HistoryQuery,
  ): Promise<TransactionsPage> {
    await this.playersService.getById(playerId);

    const found = await this.transactionsRepository.findNewestFirst(playerId, {
      ...query,
      limit: query.limit + 1,
    });
    const items = found.slice(0, query.limit);
    const hasMore = found.length > items.length;

    return { items, nextCursor: hasMore ? items[items.length - 1].id : null };
  }

  private executeOnce(
    playerId: string,
    idempotencyKey: string,
    operation: Operation,
  ): Promise<ExecutionResult> {
    return this.database.transaction(async (tx) => {
      const player = await this.playersService.lockById(tx, playerId);

      const processed =
        await this.transactionsRepository.findProcessedOperation(
          tx,
          playerId,
          idempotencyKey,
        );
      if (processed) {
        return {
          player,
          transaction: replay(processed, operation),
          isRepeated: true,
        };
      }

      const amount = await this.resolveSignedAmount(tx, playerId, operation);
      const balanceAfter = player.balance + amount;
      if (balanceAfter < 0) {
        throw new InsufficientFundsException();
      }

      await this.playersService.updateBalance(tx, playerId, balanceAfter);
      const transaction = await this.transactionsRepository.append(tx, {
        playerId,
        type: operation.type,
        amount,
        balanceAfter,
        betId: 'betId' in operation ? operation.betId : null,
        idempotencyKey,
        request: operation,
      });
      return { player, transaction, isRepeated: false };
    });
  }

  private async resolveSignedAmount(
    tx: DatabaseTransaction,
    playerId: string,
    operation: Operation,
  ): Promise<number> {
    switch (operation.type) {
      case 'deposit':
        return operation.amount;
      case 'withdraw':
      case 'bet':
        return -operation.amount;
      case 'win':
        await this.getUnsettledBet(tx, playerId, operation.betId);
        return operation.amount;
      case 'rollback': {
        const bet = await this.getUnsettledBet(tx, playerId, operation.betId);
        return -bet.amount;
      }
    }
  }

  private async getUnsettledBet(
    tx: DatabaseTransaction,
    playerId: string,
    betId: number,
  ): Promise<WalletTransaction> {
    const bet = await this.transactionsRepository.findBet(tx, playerId, betId);
    if (!bet) {
      throw new BetNotFoundException();
    }
    if (await this.transactionsRepository.isBetSettled(tx, betId)) {
      throw new BetAlreadySettledException();
    }
    return bet;
  }
}

function replay(
  processed: ProcessedOperation,
  operation: Operation,
): WalletTransaction {
  if (!isDeepStrictEqual(processed.request, operation)) {
    throw new IdempotencyConflictException();
  }
  return processed.transaction;
}

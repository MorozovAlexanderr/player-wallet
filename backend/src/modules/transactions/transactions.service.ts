import { isDeepStrictEqual } from 'node:util';
import { Inject, Injectable } from '@nestjs/common';
import {
  DATABASE,
  type Database,
  type DatabaseTransaction,
} from '../../database/database.js';
import type { Currency } from '../../database/schema.js';
import {
  BetAlreadySettledException,
  BetNotFoundException,
  IdempotencyConflictException,
  InsufficientFundsException,
} from '../../exceptions/wallet.exceptions.js';
import { BalanceUpdatesService } from '../balance-updates/balance-updates.service.js';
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

interface MoneyMovement {
  currency: Currency;
  amount: number;
}

interface ExecutionResult {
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
    const { transaction, isRepeated } = await this.executeOnce(
      playerId,
      idempotencyKey,
      operation,
    );
    if (!isRepeated) {
      this.balanceUpdatesService.publish(playerId, {
        currency: transaction.currency,
        balance: transaction.balanceAfter,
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
      await this.playersService.lockById(tx, playerId);

      const processed =
        await this.transactionsRepository.findProcessedOperation(
          tx,
          playerId,
          idempotencyKey,
        );
      if (processed) {
        return {
          transaction: replay(processed, operation),
          isRepeated: true,
        };
      }

      const { currency, amount } = await this.resolveMovement(
        tx,
        playerId,
        operation,
      );
      const balance = await this.playersService.getBalance(
        tx,
        playerId,
        currency,
      );
      const balanceAfter = balance + amount;
      if (balanceAfter < 0) {
        throw new InsufficientFundsException();
      }

      await this.playersService.saveBalance(tx, playerId, {
        currency,
        balance: balanceAfter,
      });
      const transaction = await this.transactionsRepository.append(tx, {
        playerId,
        type: operation.type,
        currency,
        amount,
        balanceAfter,
        betId: 'betId' in operation ? operation.betId : null,
        idempotencyKey,
        request: operation,
      });
      return { transaction, isRepeated: false };
    });
  }

  private async resolveMovement(
    tx: DatabaseTransaction,
    playerId: string,
    operation: Operation,
  ): Promise<MoneyMovement> {
    switch (operation.type) {
      case 'deposit':
        return { currency: operation.currency, amount: operation.amount };
      case 'withdraw':
      case 'bet':
        return { currency: operation.currency, amount: -operation.amount };
      case 'win': {
        const bet = await this.getUnsettledBet(tx, playerId, operation.betId);
        return { currency: bet.currency, amount: operation.amount };
      }
      case 'rollback': {
        const bet = await this.getUnsettledBet(tx, playerId, operation.betId);
        return { currency: bet.currency, amount: -bet.amount };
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

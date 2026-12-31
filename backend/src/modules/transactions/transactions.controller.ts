import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { playerIdSchema } from '../players/players.schemas.js';
import { IdempotencyKey } from './idempotency-key.decorator.js';
import {
  type HistoryQuery,
  historyQuerySchema,
  type Operation,
  operationSchema,
} from './transactions.schemas.js';
import { TransactionsService } from './transactions.service.js';

@Controller('players/:id/transactions')
export class TransactionsController {
  constructor(private readonly transactionsService: TransactionsService) {}

  @Post()
  execute(
    @Param('id', { schema: playerIdSchema }) playerId: string,
    @IdempotencyKey() idempotencyKey: string,
    @Body({ schema: operationSchema }) operation: Operation,
  ) {
    return this.transactionsService.execute(
      playerId,
      idempotencyKey,
      operation,
    );
  }

  @Get()
  getHistory(
    @Param('id', { schema: playerIdSchema }) playerId: string,
    @Query({ schema: historyQuerySchema }) query: HistoryQuery,
  ) {
    return this.transactionsService.getHistory(playerId, query);
  }
}

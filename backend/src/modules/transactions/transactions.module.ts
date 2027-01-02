import { Module } from '@nestjs/common';
import { BalanceUpdatesModule } from '../balance-updates/balance-updates.module.js';
import { PlayersModule } from '../players/players.module.js';
import { TransactionsController } from './transactions.controller.js';
import { TransactionsRepository } from './transactions.repository.js';
import { TransactionsService } from './transactions.service.js';

@Module({
  imports: [PlayersModule, BalanceUpdatesModule],
  controllers: [TransactionsController],
  providers: [TransactionsService, TransactionsRepository],
})
export class TransactionsModule {}

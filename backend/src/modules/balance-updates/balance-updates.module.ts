import { Module } from '@nestjs/common';
import { BalanceUpdatesGateway } from './balance-updates.gateway.js';
import { BalanceUpdatesService } from './balance-updates.service.js';

@Module({
  providers: [BalanceUpdatesGateway, BalanceUpdatesService],
  exports: [BalanceUpdatesService],
})
export class BalanceUpdatesModule {}

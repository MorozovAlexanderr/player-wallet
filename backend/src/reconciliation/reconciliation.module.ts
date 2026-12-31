import { Module } from '@nestjs/common';
import { ReconciliationController } from './reconciliation.controller.js';
import { ReconciliationRepository } from './reconciliation.repository.js';

@Module({
  controllers: [ReconciliationController],
  providers: [ReconciliationRepository],
})
export class ReconciliationModule {}

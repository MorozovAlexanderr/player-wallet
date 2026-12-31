import { Controller, Get } from '@nestjs/common';
import { ReconciliationRepository } from './reconciliation.repository.js';

@Controller('reconciliation')
export class ReconciliationController {
  constructor(
    private readonly reconciliationRepository: ReconciliationRepository,
  ) {}

  @Get()
  async reconcile() {
    const discrepancies =
      await this.reconciliationRepository.findDiscrepancies();
    return { isConsistent: discrepancies.length === 0, discrepancies };
  }
}

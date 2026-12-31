import { Module, StandardSchemaValidationPipe } from '@nestjs/common';
import { APP_PIPE } from '@nestjs/core';
import { DatabaseModule } from './database/database.module.js';
import { ValidationFailedException } from './exceptions/wallet.exceptions.js';
import { PlayersModule } from './modules/players/players.module.js';
import { ReconciliationModule } from './modules/reconciliation/reconciliation.module.js';
import { TransactionsModule } from './modules/transactions/transactions.module.js';

@Module({
  imports: [
    DatabaseModule,
    PlayersModule,
    TransactionsModule,
    ReconciliationModule,
  ],
  providers: [
    {
      provide: APP_PIPE,
      useValue: new StandardSchemaValidationPipe({
        exceptionFactory: (issues) => new ValidationFailedException(issues),
      }),
    },
  ],
})
export class AppModule {}

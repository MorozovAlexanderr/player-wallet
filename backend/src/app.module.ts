import { Module, StandardSchemaValidationPipe } from '@nestjs/common';
import { APP_PIPE } from '@nestjs/core';
import { DatabaseModule } from './database/database.module.js';
import { ValidationFailedException } from './errors/wallet.exceptions.js';
import { PlayersModule } from './players/players.module.js';
import { ReconciliationModule } from './reconciliation/reconciliation.module.js';
import { TransactionsModule } from './transactions/transactions.module.js';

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

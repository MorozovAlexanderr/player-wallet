import { Global, Inject, Module, type OnModuleDestroy } from '@nestjs/common';
import { env } from '../env.js';
import { createDatabase, DATABASE, type Database } from './database.js';

@Global()
@Module({
  providers: [
    { provide: DATABASE, useFactory: () => createDatabase(env.DATABASE_URL) },
  ],
  exports: [DATABASE],
})
export class DatabaseModule implements OnModuleDestroy {
  constructor(@Inject(DATABASE) private readonly database: Database) {}

  async onModuleDestroy() {
    await this.database.$client.end();
  }
}

import { Logger } from '@nestjs/common';
import { drizzle } from 'drizzle-orm/node-postgres';

export const DATABASE = Symbol('DATABASE');

const logger = new Logger('Database');

export function createDatabase(connectionString: string) {
  const database = drizzle(connectionString, { casing: 'snake_case' });
  database.$client.on('error', (error) => logger.error(error.message));
  return database;
}

export type Database = ReturnType<typeof createDatabase>;

export type DatabaseTransaction = Parameters<
  Parameters<Database['transaction']>[0]
>[0];

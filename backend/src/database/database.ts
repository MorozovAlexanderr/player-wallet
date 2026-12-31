import { drizzle } from 'drizzle-orm/node-postgres';

export const DATABASE = Symbol('DATABASE');

export function createDatabase(connectionString: string) {
  return drizzle(connectionString, { casing: 'snake_case' });
}

export type Database = ReturnType<typeof createDatabase>;

export type DatabaseTransaction = Parameters<
  Parameters<Database['transaction']>[0]
>[0];

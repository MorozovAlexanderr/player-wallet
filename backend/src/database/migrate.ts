import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { env } from '../env.js';
import { createDatabase } from './database.js';

const database = createDatabase(env.DATABASE_URL);
await migrate(database, { migrationsFolder: 'migrations' });
await database.$client.end();

import { sql } from 'drizzle-orm';
import { createDatabase } from '../src/database/database.js';
import { env } from '../src/env.js';
import { WalletApi } from './support/wallet-api.js';

describe('database connection', () => {
  let api: WalletApi;

  beforeAll(async () => {
    api = await WalletApi.start();
  });

  afterAll(() => api.stop());

  it('is restored after the database drops it', async () => {
    const playerId = await api.createPlayer({ balance: 100 });
    const pool = api.database.$client;
    const { rows } = await pool.query('select pg_backend_pid() as pid');

    const otherConnection = createDatabase(env.DATABASE_URL);
    await otherConnection.execute(
      sql`select pg_terminate_backend(${rows[0].pid})`,
    );
    await otherConnection.$client.end();
    await vi.waitFor(() => expect(pool.totalCount).toBe(0));

    expect(await api.getBalance(playerId)).toBe(100);
  });
});

import { eq } from 'drizzle-orm';
import { balances, transactions } from '../src/database/schema.js';
import { WalletApi } from './support/wallet-api.js';

describe('ledger', () => {
  let api: WalletApi;

  beforeAll(async () => {
    api = await WalletApi.start();
  });

  afterAll(() => api.stop());

  it('cannot be updated or deleted', async () => {
    const playerId = await api.createPlayer({ balance: 100 });
    const ofPlayer = eq(transactions.playerId, playerId);
    const appendOnlyViolation = {
      cause: { message: 'transactions is append-only' },
    };

    await expect(
      api.database.update(transactions).set({ amount: 999 }).where(ofPlayer),
    ).rejects.toMatchObject(appendOnlyViolation);
    await expect(
      api.database.delete(transactions).where(ofPlayer),
    ).rejects.toMatchObject(appendOnlyViolation);
  });

  it('exposes a balance that diverged from the ledger', async () => {
    const playerId = await api.createPlayer({ balance: 100 });
    expect(await api.findDiscrepancy(playerId)).toBeUndefined();

    await api.database
      .update(balances)
      .set({ balance: 150 })
      .where(eq(balances.playerId, playerId));

    expect(await api.findDiscrepancy(playerId)).toEqual({
      playerId,
      currency: 'EUR',
      balance: 150,
      ledgerBalance: 100,
    });
  });
});

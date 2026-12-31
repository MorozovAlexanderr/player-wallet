import type { TransactionsPage } from '../src/modules/transactions/transactions.service.js';
import { WalletApi } from './support/wallet-api.js';

describe('history', () => {
  let api: WalletApi;

  beforeAll(async () => {
    api = await WalletApi.start();
  });

  afterAll(() => api.stop());

  async function getPage(
    playerId: string,
    query: string,
  ): Promise<TransactionsPage> {
    const response = await api.get(
      `/players/${playerId}/transactions?${query}`,
    );
    return response.body;
  }

  it('is not shifted by transactions added between page requests', async () => {
    const playerId = await api.createPlayer({ balance: 1_000 });
    const firstBetId = await api.placeBet(playerId, 10);
    const secondBetId = await api.placeBet(playerId, 20);

    const firstPage = await getPage(playerId, 'limit=1');
    await api.placeBet(playerId, 30);
    const secondPage = await getPage(
      playerId,
      `limit=1&cursor=${firstPage.nextCursor}`,
    );

    expect(firstPage.items.map(({ id }) => id)).toEqual([secondBetId]);
    expect(secondPage.items.map(({ id }) => id)).toEqual([firstBetId]);
  });

  it('filters by type and ends with an empty cursor', async () => {
    const playerId = await api.createPlayer({ balance: 1_000 });
    const firstBetId = await api.placeBet(playerId, 10);
    await api.execute(playerId, { type: 'withdraw', amount: 10 });
    const secondBetId = await api.placeBet(playerId, 20);

    const page = await getPage(playerId, 'type=bet&limit=2');

    expect(page.items.map(({ id }) => id)).toEqual([secondBetId, firstBetId]);
    expect(page.nextCursor).toBeNull();
  });
});

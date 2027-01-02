import { countByStatus, WalletApi } from './support/wallet-api.js';

describe('concurrency', () => {
  let api: WalletApi;

  beforeAll(async () => {
    api = await WalletApi.start();
  });

  afterAll(() => api.stop());

  it('records every one of 50 parallel bets when funds are sufficient', async () => {
    const playerId = await api.createPlayer({ balance: 5_000 });

    const responses = await Promise.all(
      Array.from({ length: 50 }, () =>
        api.execute(playerId, { type: 'bet', currency: 'EUR', amount: 100 }),
      ),
    );

    expect(countByStatus(responses)).toEqual({ 201: 50 });
    expect(await api.getBalance(playerId)).toBe(0);
    expect(await api.getTransactions(playerId)).toHaveLength(51);
    expect(await api.findDiscrepancy(playerId)).toBeUndefined();
  });

  it('never overdraws the balance when 50 parallel bets exceed it', async () => {
    const playerId = await api.createPlayer({ balance: 2_050 });

    const responses = await Promise.all(
      Array.from({ length: 50 }, () =>
        api.execute(playerId, { type: 'bet', currency: 'EUR', amount: 100 }),
      ),
    );

    expect(countByStatus(responses)).toEqual({ 201: 20, 422: 30 });
    expect(await api.getBalance(playerId)).toBe(50);
    expect(await api.getTransactions(playerId)).toHaveLength(21);
    expect(await api.findDiscrepancy(playerId)).toBeUndefined();
  });

  it('settles a bet once when wins and rollbacks race', async () => {
    const playerId = await api.createPlayer({ balance: 100 });
    const betId = await api.placeBet(playerId, 100);

    const responses = await Promise.all(
      Array.from({ length: 10 }, (_, index) =>
        api.execute(
          playerId,
          index % 2 === 0
            ? { type: 'win', amount: 100, betId }
            : { type: 'rollback', betId },
        ),
      ),
    );

    expect(countByStatus(responses)).toEqual({ 201: 1, 409: 9 });
    expect(await api.getBalance(playerId)).toBe(100);
  });
});

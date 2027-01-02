import { randomUUID } from 'node:crypto';
import { countByStatus, WalletApi } from './support/wallet-api.js';

describe('currencies', () => {
  let api: WalletApi;

  beforeAll(async () => {
    api = await WalletApi.start();
  });

  afterAll(() => api.stop());

  it('have independent balances', async () => {
    const playerId = await api.createPlayer({ balance: 1_000 });

    await api.execute(playerId, {
      type: 'deposit',
      currency: 'USD',
      amount: 500,
    });
    await api.execute(playerId, { type: 'bet', currency: 'USD', amount: 200 });

    expect(await api.getBalances(playerId)).toEqual([
      { currency: 'EUR', balance: 1_000 },
      { currency: 'USD', balance: 300 },
    ]);
    expect(await api.findDiscrepancy(playerId)).toBeUndefined();
  });

  it('do not cover each other', async () => {
    const playerId = await api.createPlayer({ balance: 1_000 });

    const response = await api.execute(playerId, {
      type: 'bet',
      currency: 'USD',
      amount: 100,
    });

    expect(response.status).toBe(422);
    expect(response.body.code).toBe('INSUFFICIENT_FUNDS');
    expect(await api.getBalances(playerId)).toEqual([
      { currency: 'EUR', balance: 1_000 },
    ]);
  });

  it.each([
    {
      settlement: 'win',
      operation: { type: 'win', amount: 250 },
      balance: 250,
    },
    { settlement: 'rollback', operation: { type: 'rollback' }, balance: 100 },
  ] as const)(
    'are taken from the bet for a $settlement',
    async ({ operation, balance }) => {
      const playerId = await api.createPlayer({ balance: 1_000 });
      await api.execute(playerId, {
        type: 'deposit',
        currency: 'USD',
        amount: 100,
      });
      const bet = await api.execute(playerId, {
        type: 'bet',
        currency: 'USD',
        amount: 100,
      });

      const response = await api.execute(playerId, {
        ...operation,
        betId: bet.body.id,
      });

      expect(response.body.currency).toBe('USD');
      expect(await api.getBalance(playerId, 'USD')).toBe(balance);
      expect(await api.getBalance(playerId, 'EUR')).toBe(1_000);
    },
  );

  it('are part of the idempotent request', async () => {
    const playerId = await api.createPlayer();
    const key = randomUUID();
    await api.execute(
      playerId,
      { type: 'deposit', currency: 'EUR', amount: 100 },
      key,
    );

    const response = await api.execute(
      playerId,
      { type: 'deposit', currency: 'USD', amount: 100 },
      key,
    );

    expect(response.status).toBe(409);
    expect(response.body.code).toBe('IDEMPOTENCY_CONFLICT');
  });

  it('are opened once by parallel first deposits', async () => {
    const playerId = await api.createPlayer();

    const responses = await Promise.all(
      Array.from({ length: 20 }, () =>
        api.execute(playerId, {
          type: 'deposit',
          currency: 'USD',
          amount: 100,
        }),
      ),
    );

    expect(countByStatus(responses)).toEqual({ 201: 20 });
    expect(await api.getBalance(playerId, 'USD')).toBe(2_000);
  });

  it.each([undefined, 'GBP'])('reject currency %j', async (currency) => {
    const playerId = await api.createPlayer();

    const response = await api
      .post(`/players/${playerId}/transactions`, {
        type: 'deposit',
        currency,
        amount: 100,
      })
      .set('Idempotency-Key', randomUUID());

    expect(response.status).toBe(400);
    expect(response.body.code).toBe('VALIDATION_FAILED');
  });
});

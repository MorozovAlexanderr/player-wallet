import { randomUUID } from 'node:crypto';
import { WalletApi } from './support/wallet-api.js';

describe('transactions', () => {
  let api: WalletApi;

  beforeAll(async () => {
    api = await WalletApi.start();
  });

  afterAll(() => api.stop());

  it('applies every operation type to the balance', async () => {
    const playerId = await api.createPlayer({ balance: 1_000 });

    await api.execute(playerId, {
      type: 'withdraw',
      currency: 'EUR',
      amount: 200,
    });
    const wonBetId = await api.placeBet(playerId, 300);
    await api.execute(playerId, { type: 'win', amount: 700, betId: wonBetId });
    const cancelledBetId = await api.placeBet(playerId, 400);
    await api.execute(playerId, { type: 'rollback', betId: cancelledBetId });

    const transactions = await api.getTransactions(playerId);
    expect(
      transactions.map(({ type, amount, balanceAfter }) => [
        type,
        amount,
        balanceAfter,
      ]),
    ).toEqual([
      ['rollback', 400, 1_200],
      ['bet', -400, 800],
      ['win', 700, 1_200],
      ['bet', -300, 500],
      ['withdraw', -200, 800],
      ['deposit', 1_000, 1_000],
    ]);
    expect(await api.getBalance(playerId)).toBe(1_200);
  });

  it('rejects a withdrawal exceeding the balance', async () => {
    const playerId = await api.createPlayer({ balance: 100 });

    const response = await api.execute(playerId, {
      type: 'withdraw',
      currency: 'EUR',
      amount: 101,
    });

    expect(response.status).toBe(422);
    expect(response.body.code).toBe('INSUFFICIENT_FUNDS');
    expect(await api.getBalance(playerId)).toBe(100);
  });

  it.each([0, -100, 10.5, '100'])('rejects amount %j', async (amount) => {
    const playerId = await api.createPlayer();

    const response = await api
      .post(`/players/${playerId}/transactions`, {
        type: 'deposit',
        currency: 'EUR',
        amount,
      })
      .set('Idempotency-Key', randomUUID());

    expect(response.status).toBe(400);
    expect(response.body.code).toBe('VALIDATION_FAILED');
  });

  it('reports malformed JSON with an error code', async () => {
    const response = await api
      .post('/players', '{malformed')
      .set('Content-Type', 'application/json');

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      code: 'BAD_REQUEST',
      message: expect.any(String),
    });
  });

  it('reports an unknown player', async () => {
    const response = await api.execute(randomUUID(), {
      type: 'deposit',
      currency: 'EUR',
      amount: 100,
    });

    expect(response.status).toBe(404);
    expect(response.body.code).toBe('PLAYER_NOT_FOUND');
  });

  describe('rollback', () => {
    it.each([
      { settlement: 'won', type: 'win', amount: 500 } as const,
      { settlement: 'rolled back', type: 'rollback' } as const,
    ])(
      'rejects a bet that is already $settlement',
      async ({ settlement: _settlement, ...operation }) => {
        const playerId = await api.createPlayer({ balance: 100 });
        const betId = await api.placeBet(playerId, 100);
        await api.execute(playerId, { ...operation, betId });
        const balance = await api.getBalance(playerId);

        const response = await api.execute(playerId, {
          type: 'rollback',
          betId,
        });

        expect(response.status).toBe(409);
        expect(response.body.code).toBe('BET_ALREADY_SETTLED');
        expect(await api.getBalance(playerId)).toBe(balance);
      },
    );

    it('rejects an unknown bet', async () => {
      const playerId = await api.createPlayer();

      const response = await api.execute(playerId, {
        type: 'rollback',
        betId: Number.MAX_SAFE_INTEGER,
      });

      expect(response.status).toBe(404);
      expect(response.body.code).toBe('BET_NOT_FOUND');
    });

    it('rejects a bet of another player', async () => {
      const ownerId = await api.createPlayer({ balance: 100 });
      const betId = await api.placeBet(ownerId, 100);
      const strangerId = await api.createPlayer();

      const response = await api.execute(strangerId, {
        type: 'rollback',
        betId,
      });

      expect(response.status).toBe(404);
      expect(response.body.code).toBe('BET_NOT_FOUND');
    });
  });
});

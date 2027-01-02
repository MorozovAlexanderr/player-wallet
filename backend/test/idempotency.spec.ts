import { randomUUID } from 'node:crypto';
import { countByStatus, WalletApi } from './support/wallet-api.js';

describe('idempotency', () => {
  let api: WalletApi;

  beforeAll(async () => {
    api = await WalletApi.start();
  });

  afterAll(() => api.stop());

  it('returns the original result when a request is repeated', async () => {
    const playerId = await api.createPlayer({ balance: 1_000 });
    const key = randomUUID();

    const original = await api.execute(
      playerId,
      { type: 'bet', currency: 'EUR', amount: 300 },
      key,
    );
    await api.execute(playerId, {
      type: 'deposit',
      currency: 'EUR',
      amount: 50,
    });
    const repeated = await api.execute(
      playerId,
      { type: 'bet', currency: 'EUR', amount: 300 },
      key,
    );

    expect(repeated.status).toBe(original.status);
    expect(repeated.body).toEqual(original.body);
    expect(await api.getBalance(playerId)).toBe(750);
  });

  it('applies an operation once when duplicates arrive in parallel', async () => {
    const playerId = await api.createPlayer();
    const key = randomUUID();

    const responses = await Promise.all(
      Array.from({ length: 20 }, () =>
        api.execute(
          playerId,
          { type: 'deposit', currency: 'EUR', amount: 100 },
          key,
        ),
      ),
    );

    expect(countByStatus(responses)).toEqual({ 201: 20 });
    expect(new Set(responses.map(({ body }) => body.id)).size).toBe(1);
    expect(await api.getBalance(playerId)).toBe(100);
    expect(await api.getTransactions(playerId)).toHaveLength(1);
  });

  it('repeats a rollback without refunding twice', async () => {
    const playerId = await api.createPlayer({ balance: 100 });
    const betId = await api.placeBet(playerId, 100);
    const key = randomUUID();

    const original = await api.execute(
      playerId,
      { type: 'rollback', betId },
      key,
    );
    const repeated = await api.execute(
      playerId,
      { type: 'rollback', betId },
      key,
    );

    expect(repeated.status).toBe(201);
    expect(repeated.body).toEqual(original.body);
    expect(await api.getBalance(playerId)).toBe(100);
  });

  it('rejects a reused key with a different body', async () => {
    const playerId = await api.createPlayer();
    const key = randomUUID();
    await api.execute(
      playerId,
      { type: 'deposit', currency: 'EUR', amount: 100 },
      key,
    );

    const response = await api.execute(
      playerId,
      { type: 'deposit', currency: 'EUR', amount: 200 },
      key,
    );

    expect(response.status).toBe(409);
    expect(response.body.code).toBe('IDEMPOTENCY_CONFLICT');
    expect(await api.getBalance(playerId)).toBe(100);
  });

  it('keeps keys of different players independent', async () => {
    const key = randomUUID();
    const playerIds = [await api.createPlayer(), await api.createPlayer()];

    for (const playerId of playerIds) {
      await api.execute(
        playerId,
        { type: 'deposit', currency: 'EUR', amount: 100 },
        key,
      );
    }

    expect(
      await Promise.all(playerIds.map((id) => api.getBalance(id))),
    ).toEqual([100, 100]);
  });

  it('requires an idempotency key', async () => {
    const playerId = await api.createPlayer();

    const response = await api.post(`/players/${playerId}/transactions`, {
      type: 'deposit',
      currency: 'EUR',
      amount: 100,
    });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe('INVALID_IDEMPOTENCY_KEY');
  });
});

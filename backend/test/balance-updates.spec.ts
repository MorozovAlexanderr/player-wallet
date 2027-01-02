import { randomUUID } from 'node:crypto';
import { type BalanceSubscription, WalletApi } from './support/wallet-api.js';

describe('balance updates', () => {
  let api: WalletApi;
  const subscriptions: BalanceSubscription[] = [];

  beforeAll(async () => {
    api = await WalletApi.start();
  });

  afterAll(() => api.stop());

  afterEach(() => {
    subscriptions.splice(0).forEach(({ socket }) => socket.close());
  });

  async function subscribe(playerId: string) {
    const subscription = await api.subscribeToBalance(playerId);
    subscriptions.push(subscription);
    return subscription;
  }

  it('reach every subscriber of the player', async () => {
    const playerId = await api.createPlayer({ balance: 1000 });
    const first = await subscribe(playerId);
    const second = await subscribe(playerId);

    const betId = await api.placeBet(playerId, 300);

    const expected = [{ balance: 700, currency: 'EUR', transactionId: betId }];
    await vi.waitFor(() => {
      expect(first.updates).toEqual(expected);
      expect(second.updates).toEqual(expected);
    });
  });

  it('are not sent for repeated, rejected or foreign operations', async () => {
    const playerId = await api.createPlayer({ balance: 1000 });
    const otherPlayerId = await api.createPlayer();
    const key = randomUUID();
    await api.execute(
      playerId,
      { type: 'bet', currency: 'EUR', amount: 100 },
      key,
    );
    const { updates } = await subscribe(playerId);

    await api.execute(
      playerId,
      { type: 'bet', currency: 'EUR', amount: 100 },
      key,
    );
    await api.execute(playerId, { type: 'bet', currency: 'EUR', amount: 5000 });
    await api.execute(otherPlayerId, {
      type: 'deposit',
      currency: 'EUR',
      amount: 100,
    });
    await api.execute(playerId, { type: 'bet', currency: 'EUR', amount: 200 });

    await vi.waitFor(() =>
      expect(updates.map(({ balance }) => balance)).toEqual([700]),
    );
  });

  it('report each of 50 parallel bets', async () => {
    const playerId = await api.createPlayer({ balance: 5000 });
    const { updates } = await subscribe(playerId);

    await Promise.all(
      Array.from({ length: 50 }, () => api.placeBet(playerId, 100)),
    );

    await vi.waitFor(() => expect(updates).toHaveLength(50));
    const latest = updates.toSorted(
      (left, right) => right.transactionId - left.transactionId,
    )[0];
    expect(latest.balance).toBe(0);
  });

  it('reject an invalid player id', async () => {
    const socket = api.openBalanceSocket('not-a-uuid');

    const code = await new Promise((resolve) => {
      socket.addEventListener('close', (event) => resolve(event.code));
    });

    expect(code).toBe(1008);
  });
});

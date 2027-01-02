import { randomUUID } from 'node:crypto';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { INestApplication } from '@nestjs/common';
import { WsAdapter } from '@nestjs/platform-ws';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../../src/app.module.js';
import { DATABASE, type Database } from '../../src/database/database.js';
import type { Currency } from '../../src/database/schema.js';
import type { BalanceUpdate } from '../../src/modules/balance-updates/balance-updates.service.js';
import type { Balance } from '../../src/modules/players/players.repository.js';
import type { WalletTransaction } from '../../src/modules/transactions/transactions.repository.js';
import type { Operation } from '../../src/modules/transactions/transactions.schemas.js';

export interface BalanceSubscription {
  socket: WebSocket;
  updates: BalanceUpdate[];
}

export class WalletApi {
  private constructor(private readonly app: INestApplication<Server>) {}

  static async start(): Promise<WalletApi> {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    const app = module.createNestApplication<INestApplication<Server>>();
    app.useWebSocketAdapter(new WsAdapter(app));
    await app.listen(0);
    return new WalletApi(app);
  }

  get database(): Database {
    return this.app.get<Database>(DATABASE);
  }

  stop() {
    return this.app.close();
  }

  get(path: string) {
    return request(this.app.getHttpServer()).get(path);
  }

  post(path: string, body: object | string) {
    return request(this.app.getHttpServer()).post(path).send(body);
  }

  async createPlayer({ balance = 0 } = {}): Promise<string> {
    const response = await this.post('/players', { currency: 'EUR' });
    const playerId: string = response.body.id;
    if (balance > 0) {
      await this.execute(playerId, {
        type: 'deposit',
        currency: 'EUR',
        amount: balance,
      });
    }
    return playerId;
  }

  execute(
    playerId: string,
    operation: Operation,
    idempotencyKey: string = randomUUID(),
  ) {
    return this.post(`/players/${playerId}/transactions`, operation).set(
      'Idempotency-Key',
      idempotencyKey,
    );
  }

  async placeBet(playerId: string, amount: number): Promise<number> {
    const response = await this.execute(playerId, {
      type: 'bet',
      currency: 'EUR',
      amount,
    });
    return response.body.id;
  }

  async getBalances(playerId: string): Promise<Balance[]> {
    const response = await this.get(`/players/${playerId}/balance`);
    return response.body;
  }

  async getBalance(
    playerId: string,
    currency: Currency = 'EUR',
  ): Promise<number | undefined> {
    const balances = await this.getBalances(playerId);
    return balances.find((balance) => balance.currency === currency)?.balance;
  }

  async getTransactions(playerId: string): Promise<WalletTransaction[]> {
    const response = await this.get(
      `/players/${playerId}/transactions?limit=100`,
    );
    return response.body.items;
  }

  openBalanceSocket(playerId: string): WebSocket {
    const { port } = this.app.getHttpServer().address() as AddressInfo;
    return new WebSocket(
      `ws://localhost:${port}/balance-updates?playerId=${playerId}`,
    );
  }

  async subscribeToBalance(playerId: string): Promise<BalanceSubscription> {
    const socket = this.openBalanceSocket(playerId);
    const updates: BalanceUpdate[] = [];
    socket.addEventListener('message', ({ data }) =>
      updates.push(JSON.parse(data)),
    );
    await new Promise((resolve, reject) => {
      socket.addEventListener('open', resolve);
      socket.addEventListener('error', reject);
    });
    return { socket, updates };
  }

  async findDiscrepancy(playerId: string) {
    const response = await this.get('/reconciliation');
    return response.body.discrepancies.find(
      (discrepancy: { playerId: string }) => discrepancy.playerId === playerId,
    );
  }
}

export function countByStatus(
  responses: { status: number }[],
): Record<number, number> {
  const counts: Record<number, number> = {};
  for (const { status } of responses) {
    counts[status] = (counts[status] ?? 0) + 1;
  }
  return counts;
}

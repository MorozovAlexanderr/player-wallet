import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../../src/app.module.js';
import { DATABASE, type Database } from '../../src/database/database.js';
import type { WalletTransaction } from '../../src/modules/transactions/transactions.repository.js';
import type { Operation } from '../../src/modules/transactions/transactions.schemas.js';

export class WalletApi {
  private constructor(private readonly app: INestApplication<App>) {}

  static async start(): Promise<WalletApi> {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    const app = module.createNestApplication<INestApplication<App>>();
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
      await this.execute(playerId, { type: 'deposit', amount: balance });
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
    const response = await this.execute(playerId, { type: 'bet', amount });
    return response.body.id;
  }

  async getBalance(playerId: string): Promise<number> {
    const response = await this.get(`/players/${playerId}/balance`);
    return response.body.balance;
  }

  async getTransactions(playerId: string): Promise<WalletTransaction[]> {
    const response = await this.get(
      `/players/${playerId}/transactions?limit=100`,
    );
    return response.body.items;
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

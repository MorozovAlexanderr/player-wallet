import type {
  Balance,
  Currency,
  Operation,
  Transaction,
  TransactionFilter,
  TransactionsPage,
} from './types';

const REQUEST_TIMEOUT_MS = 10_000;

export class ApiError extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

export function createPlayer(currency: Currency): Promise<{ id: string }> {
  return post('/players', { currency });
}

export function getBalances(playerId: string): Promise<Balance[]> {
  return request(playerPath(playerId, '/balance'));
}

export function getTransactions(
  playerId: string,
  { type, currency }: TransactionFilter,
  cursor: number | null,
): Promise<TransactionsPage> {
  const query = new URLSearchParams();
  if (type) query.set('type', type);
  if (currency) query.set('currency', currency);
  if (cursor) query.set('cursor', String(cursor));
  return request(playerPath(playerId, `/transactions?${query}`));
}

export function submitOperation(
  playerId: string,
  operation: Operation,
  idempotencyKey: string,
): Promise<Transaction> {
  return post(playerPath(playerId, '/transactions'), operation, {
    'Idempotency-Key': idempotencyKey,
  });
}

function playerPath(playerId: string, path: string): string {
  return `/players/${encodeURIComponent(playerId)}${path}`;
}

function post<T>(
  path: string,
  body: object,
  headers: Record<string, string> = {},
): Promise<T> {
  return request(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...init,
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (response.status >= 500) {
    throw new Error('Service is unavailable');
  }

  const body = await response.json();
  if (!response.ok) {
    throw new ApiError(body.code);
  }
  return body;
}

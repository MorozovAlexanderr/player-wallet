export const CURRENCIES = ['EUR', 'USD'] as const;
export type Currency = (typeof CURRENCIES)[number];

export const TRANSACTION_TYPES = [
  'deposit',
  'withdraw',
  'bet',
  'win',
  'rollback',
] as const;
export type TransactionType = (typeof TRANSACTION_TYPES)[number];

export type Operation =
  | { type: 'deposit' | 'withdraw' | 'bet'; amount: number }
  | { type: 'win'; amount: number; betId: number }
  | { type: 'rollback'; betId: number };

export interface Balance {
  balance: number;
  currency: Currency;
}

export interface Transaction {
  id: number;
  type: TransactionType;
  amount: number;
  balanceAfter: number;
  betId: number | null;
  createdAt: string;
}

export interface TransactionsPage {
  items: Transaction[];
  nextCursor: number | null;
}

export type Currency = 'EUR' | 'USD';

export type TransactionType =
  'deposit' | 'withdraw' | 'bet' | 'win' | 'rollback';

export type Operation =
  | { type: 'deposit' | 'withdraw' | 'bet'; amount: number }
  | { type: 'win'; amount: number; betId: number }
  | { type: 'rollback'; betId: number };

export interface Balance {
  balance: number;
  currency: Currency;
}

export interface BalanceUpdate extends Balance {
  transactionId: number;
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

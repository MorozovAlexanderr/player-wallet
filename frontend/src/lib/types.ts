export type Currency = 'EUR' | 'USD';

export type TransactionType =
  'deposit' | 'withdraw' | 'bet' | 'win' | 'rollback';

export type Operation =
  | { type: 'deposit' | 'withdraw' | 'bet'; currency: Currency; amount: number }
  | { type: 'win'; amount: number; betId: number }
  | { type: 'rollback'; betId: number };

export interface Balance {
  currency: Currency;
  balance: number;
}

export interface BalanceUpdate extends Balance {
  transactionId: number;
}

export interface Transaction {
  id: number;
  type: TransactionType;
  currency: Currency;
  amount: number;
  balanceAfter: number;
  betId: number | null;
  createdAt: string;
}

export interface TransactionFilter {
  type: TransactionType | null;
  currency: Currency | null;
}

export interface TransactionsPage {
  items: Transaction[];
  nextCursor: number | null;
}

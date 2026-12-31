import type { Currency, TransactionType } from './types';

export const CURRENCY_LABELS: Record<Currency, string> = {
  EUR: 'Euro',
  USD: 'US dollar',
};

export const TRANSACTION_TYPE_LABELS: Record<TransactionType, string> = {
  deposit: 'Deposit',
  withdraw: 'Withdrawal',
  bet: 'Bet',
  win: 'Win',
  rollback: 'Rollback',
};

export const SUBMIT_LABELS: Record<TransactionType, string> = {
  deposit: 'Deposit',
  withdraw: 'Withdraw',
  bet: 'Place bet',
  win: 'Record win',
  rollback: 'Roll back bet',
};

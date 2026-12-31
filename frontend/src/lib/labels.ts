import type { TransactionType } from './types';

export const TRANSACTION_TYPE_LABELS: Record<TransactionType, string> = {
  deposit: 'Deposit',
  withdraw: 'Withdrawal',
  bet: 'Bet',
  win: 'Win',
  rollback: 'Rollback',
};

import type { TransactionType } from './types';

export const TRANSACTION_TYPE_LABELS: Record<TransactionType, string> = {
  deposit: 'Пополнение',
  withdraw: 'Вывод',
  bet: 'Ставка',
  win: 'Выигрыш',
  rollback: 'Отмена ставки',
};

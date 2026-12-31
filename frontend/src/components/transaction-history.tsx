'use client';

import { useState } from 'react';
import { useTransactions } from '@/hooks/player-queries';
import { TRANSACTION_TYPE_LABELS } from '@/lib/labels';
import { formatMoney } from '@/lib/money';
import type { Currency, TransactionType } from '@/lib/types';
import { ErrorMessage } from './error-message';
import { TransactionTypeOptions } from './transaction-type-options';

interface TransactionHistoryProps {
  playerId: string;
  currency: Currency;
}

export function TransactionHistory({
  playerId,
  currency,
}: TransactionHistoryProps) {
  const [type, setType] = useState<TransactionType | null>(null);
  const history = useTransactions(playerId, type);
  const transactions = history.data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <section className="card">
      <h2>История</h2>
      <label>
        Показать
        <select
          value={type ?? ''}
          onChange={(event) =>
            setType((event.target.value || null) as TransactionType | null)
          }
        >
          <option value="">Все операции</option>
          <TransactionTypeOptions />
        </select>
      </label>

      {history.isPending && <p>Загрузка…</p>}
      {history.isSuccess && transactions.length === 0 && (
        <p className="muted">Операций пока нет.</p>
      )}
      {transactions.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>№</th>
              <th>Операция</th>
              <th>Сумма</th>
              <th>Баланс после</th>
              <th>Дата</th>
            </tr>
          </thead>
          <tbody>
            {transactions.map((transaction) => (
              <tr key={transaction.id}>
                <td>{transaction.id}</td>
                <td>
                  {TRANSACTION_TYPE_LABELS[transaction.type]}
                  {transaction.betId && ` №${transaction.betId}`}
                </td>
                <td>{formatMoney(transaction.amount, currency)}</td>
                <td>{formatMoney(transaction.balanceAfter, currency)}</td>
                <td>
                  {new Date(transaction.createdAt).toLocaleString('ru-RU')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <ErrorMessage error={history.error} />
      {history.hasNextPage && (
        <button
          onClick={() => history.fetchNextPage()}
          disabled={history.isFetching}
        >
          Показать ещё
        </button>
      )}
    </section>
  );
}

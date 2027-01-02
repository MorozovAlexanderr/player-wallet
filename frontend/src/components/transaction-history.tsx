'use client';

import { useState } from 'react';
import { useTransactions } from '@/hooks/player-queries';
import { CURRENCY_LABELS, TRANSACTION_TYPE_LABELS } from '@/lib/labels';
import type { Currency, TransactionType } from '@/lib/types';
import { ErrorMessage } from './error-message';
import { OptionChips } from './option-chips';
import { TransactionTable } from './transaction-table';

const TYPE_FILTER_LABELS = { all: 'All', ...TRANSACTION_TYPE_LABELS };
const CURRENCY_FILTER_LABELS = { all: 'All', ...CURRENCY_LABELS };

interface TransactionHistoryProps {
  playerId: string;
  hasSeveralCurrencies: boolean;
}

export function TransactionHistory({
  playerId,
  hasSeveralCurrencies,
}: TransactionHistoryProps) {
  const [type, setType] = useState<TransactionType | 'all'>('all');
  const [currency, setCurrency] = useState<Currency | 'all'>('all');
  const history = useTransactions(playerId, {
    type: type === 'all' ? null : type,
    currency: currency === 'all' ? null : currency,
  });
  const transactions = history.data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <section className="card">
      <h2>History</h2>
      <OptionChips
        legend="Type"
        labels={TYPE_FILTER_LABELS}
        value={type}
        onChange={setType}
      />
      {hasSeveralCurrencies && (
        <OptionChips
          legend="Currency"
          labels={CURRENCY_FILTER_LABELS}
          value={currency}
          onChange={setCurrency}
        />
      )}

      {history.isPending && <p className="muted">Loading…</p>}
      {history.isSuccess && transactions.length === 0 && (
        <p className="muted">No operations yet.</p>
      )}
      {transactions.length > 0 && (
        <TransactionTable transactions={transactions} />
      )}

      <ErrorMessage error={history.error} />
      {history.hasNextPage && (
        <button
          className="secondary"
          onClick={() => history.fetchNextPage()}
          disabled={history.isFetching}
        >
          Load more
        </button>
      )}
    </section>
  );
}

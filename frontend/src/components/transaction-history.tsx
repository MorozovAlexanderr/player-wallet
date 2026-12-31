'use client';

import { useState } from 'react';
import { useTransactions } from '@/hooks/player-queries';
import { TRANSACTION_TYPE_LABELS } from '@/lib/labels';
import type { Currency, TransactionType } from '@/lib/types';
import { ErrorMessage } from './error-message';
import { OptionChips } from './option-chips';
import { TransactionTable } from './transaction-table';

const FILTER_LABELS = { all: 'All', ...TRANSACTION_TYPE_LABELS };

interface TransactionHistoryProps {
  playerId: string;
  currency: Currency;
}

export function TransactionHistory({
  playerId,
  currency,
}: TransactionHistoryProps) {
  const [filter, setFilter] = useState<TransactionType | 'all'>('all');
  const history = useTransactions(playerId, filter === 'all' ? null : filter);
  const transactions = history.data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <section className="card">
      <h2>History</h2>
      <OptionChips
        legend="Show"
        labels={FILTER_LABELS}
        value={filter}
        onChange={setFilter}
      />

      {history.isPending && <p className="muted">Loading…</p>}
      {history.isSuccess && transactions.length === 0 && (
        <p className="muted">No operations yet.</p>
      )}
      {transactions.length > 0 && (
        <TransactionTable transactions={transactions} currency={currency} />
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

'use client';

import { useBalance } from '@/hooks/player-queries';
import { formatMoney } from '@/lib/money';
import { ErrorMessage } from './error-message';
import { OperationForm } from './operation-form';
import { TransactionHistory } from './transaction-history';

export function Wallet({ playerId }: { playerId: string }) {
  const { data, error } = useBalance(playerId);

  if (!data) {
    return error ? <ErrorMessage error={error} /> : <p>Loading…</p>;
  }

  return (
    <>
      <section className="card">
        <h2>Balance</h2>
        <p className="balance">{formatMoney(data.balance, data.currency)}</p>
        <ErrorMessage error={error} />
      </section>
      <OperationForm playerId={playerId} currency={data.currency} />
      <TransactionHistory playerId={playerId} currency={data.currency} />
    </>
  );
}

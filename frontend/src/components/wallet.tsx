'use client';

import { useEffect } from 'react';
import { useBalance } from '@/hooks/player-queries';
import { useBalanceUpdates } from '@/hooks/use-balance-updates';
import { formatMoney } from '@/lib/money';
import { rememberPlayer } from '@/lib/recent-players';
import { ErrorMessage } from './error-message';
import { OperationForm } from './operation-form';
import { TransactionHistory } from './transaction-history';
import styles from './wallet.module.css';

export function Wallet({ playerId }: { playerId: string }) {
  const { data, error } = useBalance(playerId);
  const isExistingPlayer = data !== undefined;
  useBalanceUpdates(playerId, { enabled: isExistingPlayer });

  useEffect(() => {
    if (isExistingPlayer) {
      rememberPlayer(playerId);
    }
  }, [isExistingPlayer, playerId]);

  if (!data) {
    return error ? <ErrorMessage error={error} /> : <p>Loading…</p>;
  }

  return (
    <div className={styles.layout}>
      <div className={styles.sidebar}>
        <section className={styles.balance}>
          <h2>Balance</h2>
          <p className={styles.amount}>
            {formatMoney(data.balance, data.currency)}
          </p>
          <p className={styles.playerId}>{playerId}</p>
        </section>
        <ErrorMessage error={error} />
        <OperationForm playerId={playerId} currency={data.currency} />
      </div>
      <TransactionHistory playerId={playerId} currency={data.currency} />
    </div>
  );
}

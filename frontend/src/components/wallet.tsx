'use client';

import { useEffect } from 'react';
import { useBalances } from '@/hooks/player-queries';
import { useBalanceUpdates } from '@/hooks/use-balance-updates';
import { formatMoney } from '@/lib/money';
import { rememberPlayer } from '@/lib/recent-players';
import { ErrorMessage } from './error-message';
import { OperationForm } from './operation-form';
import { TransactionHistory } from './transaction-history';
import styles from './wallet.module.css';

export function Wallet({ playerId }: { playerId: string }) {
  const { data: balances, error } = useBalances(playerId);
  const isExistingPlayer = balances !== undefined;
  useBalanceUpdates(playerId, { enabled: isExistingPlayer });

  useEffect(() => {
    if (isExistingPlayer) {
      rememberPlayer(playerId);
    }
  }, [isExistingPlayer, playerId]);

  if (!balances) {
    return error ? <ErrorMessage error={error} /> : <p>Loading…</p>;
  }

  return (
    <div className={styles.layout}>
      <div className={styles.sidebar}>
        <section className={styles.balance}>
          <h2>{balances.length > 1 ? 'Balances' : 'Balance'}</h2>
          {balances.map(({ currency, balance }) => (
            <p key={currency} className={styles.amount}>
              {formatMoney(balance, currency)}
            </p>
          ))}
          <p className={styles.playerId}>{playerId}</p>
        </section>
        <ErrorMessage error={error} />
        <OperationForm
          playerId={playerId}
          initialCurrency={balances[0].currency}
        />
      </div>
      <TransactionHistory
        playerId={playerId}
        hasSeveralCurrencies={balances.length > 1}
      />
    </div>
  );
}

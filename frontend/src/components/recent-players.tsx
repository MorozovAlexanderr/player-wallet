'use client';

import Link from 'next/link';
import { useRecentPlayers } from '@/hooks/use-recent-players';
import { formatMoney } from '@/lib/money';
import styles from './recent-players.module.css';

export function RecentPlayers() {
  const players = useRecentPlayers();

  if (players.length === 0) {
    return null;
  }

  return (
    <section className="card">
      <h2>Recent players</h2>
      <ul className={styles.list}>
        {players.map(({ id, data }) => (
          <li key={id}>
            <Link href={`/players/${id}`} className={styles.player}>
              <span className={styles.id}>{id}</span>
              {data && (
                <span className={styles.balance}>
                  {data
                    .map(({ balance, currency }) =>
                      formatMoney(balance, currency),
                    )
                    .join(' · ')}
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

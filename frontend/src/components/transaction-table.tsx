import { TRANSACTION_TYPE_LABELS } from '@/lib/labels';
import { formatMoney } from '@/lib/money';
import type { Currency, Transaction } from '@/lib/types';
import styles from './transaction-table.module.css';

interface TransactionTableProps {
  transactions: Transaction[];
  currency: Currency;
}

export function TransactionTable({
  transactions,
  currency,
}: TransactionTableProps) {
  return (
    <table className={styles.table}>
      <thead>
        <tr>
          <th>Operation</th>
          <th className={styles.money}>Amount</th>
          <th className={styles.money}>Balance after</th>
        </tr>
      </thead>
      <tbody>
        {transactions.map(
          ({ id, type, betId, amount, balanceAfter, createdAt }) => (
            <tr key={id}>
              <td>
                <span className={styles.operation}>
                  {TRANSACTION_TYPE_LABELS[type]} #{id}
                </span>
                {betId && (
                  <span className={styles.detail}>For bet #{betId}</span>
                )}
                <time className={styles.detail} dateTime={createdAt}>
                  {formatDate(createdAt)}
                </time>
              </td>
              <td className={amount > 0 ? styles.income : styles.money}>
                {formatMoney(amount, currency, { signDisplay: 'always' })}
              </td>
              <td className={styles.balance}>
                {formatMoney(balanceAfter, currency)}
              </td>
            </tr>
          ),
        )}
      </tbody>
    </table>
  );
}

function formatDate(isoDate: string): string {
  return new Date(isoDate).toLocaleString('en-US', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
}

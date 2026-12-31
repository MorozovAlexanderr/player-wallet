import Link from 'next/link';
import { Wallet } from '@/components/wallet';
import styles from './page.module.css';

interface PlayerPageProps {
  params: Promise<{ id: string }>;
}

export default async function PlayerPage({ params }: PlayerPageProps) {
  const { id } = await params;

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <h1>Player wallet</h1>
        <Link href="/">Switch player</Link>
      </header>
      <Wallet playerId={id} />
    </main>
  );
}

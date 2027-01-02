import { CreatePlayerForm } from '@/components/create-player-form';
import { OpenPlayerForm } from '@/components/open-player-form';
import { RecentPlayers } from '@/components/recent-players';
import styles from './page.module.css';

export default function HomePage() {
  return (
    <main className={styles.page}>
      <h1>Player wallet</h1>
      <CreatePlayerForm />
      <OpenPlayerForm />
      <RecentPlayers />
    </main>
  );
}

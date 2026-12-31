import { CreatePlayerForm } from '@/components/create-player-form';
import { OpenPlayerForm } from '@/components/open-player-form';

export default function HomePage() {
  return (
    <>
      <h1>Player wallet</h1>
      <CreatePlayerForm />
      <OpenPlayerForm />
    </>
  );
}

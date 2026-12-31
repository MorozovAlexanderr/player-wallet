import Link from 'next/link';
import { Wallet } from '@/components/wallet';

interface PlayerPageProps {
  params: Promise<{ id: string }>;
}

export default async function PlayerPage({ params }: PlayerPageProps) {
  const { id } = await params;

  return (
    <>
      <Link href="/">← Choose another player</Link>
      <h1>Player wallet</h1>
      <p className="muted">{id}</p>
      <Wallet playerId={id} />
    </>
  );
}

'use client';

import { useRouter } from 'next/navigation';
import { type FormEvent, useState } from 'react';

export function OpenPlayerForm() {
  const router = useRouter();
  const [playerId, setPlayerId] = useState('');

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    router.push(`/players/${encodeURIComponent(playerId.trim())}`);
  }

  return (
    <form className="card" onSubmit={handleSubmit}>
      <h2>Existing player</h2>
      <label>
        Player ID
        <input
          value={playerId}
          onChange={(event) => setPlayerId(event.target.value)}
          required
        />
      </label>
      <button className="secondary">Open wallet</button>
    </form>
  );
}

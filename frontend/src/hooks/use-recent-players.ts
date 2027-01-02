import { useQueries } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';
import { ApiError } from '@/lib/api';
import { parseRecentPlayers, readRecentPlayers } from '@/lib/recent-players';
import { balancesQuery } from './player-queries';

export function useRecentPlayers() {
  const stored = useSyncExternalStore(
    subscribeToOtherTabs,
    readRecentPlayers,
    () => '',
  );
  const playerIds = parseRecentPlayers(stored);
  const balances = useQueries({ queries: playerIds.map(balancesQuery) });

  return playerIds
    .map((id, index) => ({ id, ...balances[index] }))
    .filter(({ error }) => !(error instanceof ApiError));
}

function subscribeToOtherTabs(onChange: () => void) {
  window.addEventListener('storage', onChange);
  return () => window.removeEventListener('storage', onChange);
}

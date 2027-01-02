const STORAGE_KEY = 'recent-players';
const SEPARATOR = ',';
const MAX_RECENT_PLAYERS = 5;

export function readRecentPlayers(): string {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

export function parseRecentPlayers(stored: string): string[] {
  return stored.split(SEPARATOR).filter(Boolean);
}

export function rememberPlayer(playerId: string) {
  const otherPlayers = parseRecentPlayers(readRecentPlayers()).filter(
    (id) => id !== playerId,
  );
  const recentPlayers = [playerId, ...otherPlayers].slice(
    0,
    MAX_RECENT_PLAYERS,
  );
  try {
    localStorage.setItem(STORAGE_KEY, recentPlayers.join(SEPARATOR));
  } catch {
    return;
  }
}

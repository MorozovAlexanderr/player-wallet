import type { BalanceUpdate } from './types';

const RECONNECT_DELAY_MS = 2_000;

interface BalanceSocketHandlers {
  onConnect: () => void;
  onUpdate: (update: BalanceUpdate) => void;
}

export function openBalanceSocket(
  playerId: string,
  { onConnect, onUpdate }: BalanceSocketHandlers,
): () => void {
  let socket: WebSocket;
  let reconnection: ReturnType<typeof setTimeout>;

  function connect() {
    socket = new WebSocket(
      `/api/balance-updates?playerId=${encodeURIComponent(playerId)}`,
    );
    socket.onopen = onConnect;
    socket.onmessage = ({ data }) => onUpdate(JSON.parse(data));
    socket.onclose = () => {
      reconnection = setTimeout(connect, RECONNECT_DELAY_MS);
    };
  }

  connect();

  return () => {
    clearTimeout(reconnection);
    socket.onclose = null;
    socket.close();
  };
}

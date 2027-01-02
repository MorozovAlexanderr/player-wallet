import type { IncomingMessage } from 'node:http';
import { type OnGatewayConnection, WebSocketGateway } from '@nestjs/websockets';
import type { WebSocket } from 'ws';
import { playerIdSchema } from '../players/players.schemas.js';
import { BalanceUpdatesService } from './balance-updates.service.js';

const POLICY_VIOLATION = 1008;

@WebSocketGateway({ path: '/balance-updates' })
export class BalanceUpdatesGateway implements OnGatewayConnection {
  constructor(private readonly balanceUpdatesService: BalanceUpdatesService) {}

  handleConnection(client: WebSocket, request: IncomingMessage) {
    const playerId = playerIdSchema.safeParse(readPlayerId(request));
    if (!playerId.success) {
      client.close(POLICY_VIOLATION, 'Invalid player id');
      return;
    }

    const unsubscribe = this.balanceUpdatesService.subscribe(
      playerId.data,
      (update) => client.send(JSON.stringify(update)),
    );
    client.on('close', unsubscribe);
  }
}

function readPlayerId({ url = '' }: IncomingMessage): string | null {
  return new URL(url, 'ws://localhost').searchParams.get('playerId');
}

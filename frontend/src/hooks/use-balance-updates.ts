import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { openBalanceSocket } from '@/lib/balance-socket';
import {
  balanceQuery,
  playerQueryKey,
  transactionsQueryKey,
} from './player-queries';

export function useBalanceUpdates(
  playerId: string,
  { enabled }: { enabled: boolean },
) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const { queryKey } = balanceQuery(playerId);
    let lastTransactionId = 0;

    return openBalanceSocket(playerId, {
      onConnect: () =>
        queryClient.invalidateQueries({ queryKey: playerQueryKey(playerId) }),
      onUpdate: async ({ transactionId, balance, currency }) => {
        await queryClient.cancelQueries({ queryKey });
        if (transactionId > lastTransactionId) {
          lastTransactionId = transactionId;
          queryClient.setQueryData(queryKey, { balance, currency });
        }
        await queryClient.invalidateQueries({
          queryKey: transactionsQueryKey(playerId),
        });
      },
    });
  }, [enabled, playerId, queryClient]);
}

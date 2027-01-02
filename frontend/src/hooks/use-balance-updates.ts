import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { openBalanceSocket } from '@/lib/balance-socket';
import type { Balance, Currency } from '@/lib/types';
import {
  balancesQuery,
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

    const { queryKey } = balancesQuery(playerId);
    const lastTransactionIds = new Map<Currency, number>();

    return openBalanceSocket(playerId, {
      onConnect: () =>
        queryClient.invalidateQueries({ queryKey: playerQueryKey(playerId) }),
      onUpdate: async ({ transactionId, currency, balance }) => {
        await queryClient.cancelQueries({ queryKey });
        if (transactionId > (lastTransactionIds.get(currency) ?? 0)) {
          lastTransactionIds.set(currency, transactionId);
          queryClient.setQueryData(queryKey, (balances = []) =>
            replaceBalance(balances, { currency, balance }),
          );
        }
        await queryClient.invalidateQueries({
          queryKey: transactionsQueryKey(playerId),
        });
      },
    });
  }, [enabled, playerId, queryClient]);
}

function replaceBalance(balances: Balance[], updated: Balance): Balance[] {
  return [
    ...balances.filter(({ currency }) => currency !== updated.currency),
    updated,
  ].sort((left, right) => left.currency.localeCompare(right.currency));
}

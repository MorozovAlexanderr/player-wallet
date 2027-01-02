import {
  queryOptions,
  useInfiniteQuery,
  useQuery,
} from '@tanstack/react-query';
import { getBalances, getTransactions } from '@/lib/api';
import type { TransactionFilter } from '@/lib/types';

export function playerQueryKey(playerId: string) {
  return ['players', playerId];
}

export function transactionsQueryKey(playerId: string) {
  return [...playerQueryKey(playerId), 'transactions'];
}

export function balancesQuery(playerId: string) {
  return queryOptions({
    queryKey: [...playerQueryKey(playerId), 'balances'],
    queryFn: () => getBalances(playerId),
  });
}

export function useBalances(playerId: string) {
  return useQuery(balancesQuery(playerId));
}

export function useTransactions(playerId: string, filter: TransactionFilter) {
  return useInfiniteQuery({
    queryKey: [...transactionsQueryKey(playerId), filter],
    queryFn: ({ pageParam }) => getTransactions(playerId, filter, pageParam),
    initialPageParam: null as number | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
  });
}

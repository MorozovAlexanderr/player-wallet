import {
  queryOptions,
  useInfiniteQuery,
  useQuery,
} from '@tanstack/react-query';
import { getBalance, getTransactions } from '@/lib/api';
import type { TransactionType } from '@/lib/types';

export function playerQueryKey(playerId: string) {
  return ['players', playerId];
}

export function transactionsQueryKey(playerId: string) {
  return [...playerQueryKey(playerId), 'transactions'];
}

export function balanceQuery(playerId: string) {
  return queryOptions({
    queryKey: [...playerQueryKey(playerId), 'balance'],
    queryFn: () => getBalance(playerId),
  });
}

export function useBalance(playerId: string) {
  return useQuery(balanceQuery(playerId));
}

export function useTransactions(
  playerId: string,
  type: TransactionType | null,
) {
  return useInfiniteQuery({
    queryKey: [...transactionsQueryKey(playerId), type],
    queryFn: ({ pageParam }) => getTransactions(playerId, type, pageParam),
    initialPageParam: null as number | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
  });
}

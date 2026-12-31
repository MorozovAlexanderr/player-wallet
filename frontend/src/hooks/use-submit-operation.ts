import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import { ApiError, submitOperation } from '@/lib/api';
import type { Operation } from '@/lib/types';
import { playerQueryKey } from './player-queries';

interface Attempt {
  operation: Operation;
  idempotencyKey: string;
}

export function useSubmitOperation(playerId: string) {
  const queryClient = useQueryClient();
  const unresolvedAttempt = useRef<Attempt | null>(null);

  return useMutation({
    mutationFn: (operation: Operation) => {
      const attempt = resumeOrStartAttempt(
        unresolvedAttempt.current,
        operation,
      );
      unresolvedAttempt.current = attempt;
      return submitOperation(playerId, operation, attempt.idempotencyKey);
    },
    onSuccess: () => {
      unresolvedAttempt.current = null;
      return queryClient.invalidateQueries({
        queryKey: playerQueryKey(playerId),
      });
    },
    onError: (error) => {
      const isRejectedByServer = error instanceof ApiError;
      if (isRejectedByServer) {
        unresolvedAttempt.current = null;
      }
    },
  });
}

function resumeOrStartAttempt(
  unresolved: Attempt | null,
  operation: Operation,
): Attempt {
  if (unresolved && isSameOperation(unresolved.operation, operation)) {
    return unresolved;
  }
  return { operation, idempotencyKey: crypto.randomUUID() };
}

function isSameOperation(left: Operation, right: Operation): boolean {
  return JSON.stringify(left) === JSON.stringify(right);
}

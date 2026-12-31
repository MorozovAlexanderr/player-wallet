import { ApiError } from './api';

const NETWORK_ERROR_MESSAGE =
  'Cannot reach the server. Please try again: a retry will not duplicate the operation.';

const UNKNOWN_ERROR_MESSAGE = 'Something went wrong. Please reload the page.';

const MESSAGES_BY_CODE: Record<string, string> = {
  INSUFFICIENT_FUNDS: 'Insufficient funds.',
  BET_NOT_FOUND: 'The player has no bet with this number.',
  BET_ALREADY_SETTLED: 'This bet has already been won or rolled back.',
  IDEMPOTENCY_CONFLICT:
    'Conflict: this operation key was already used with different data.',
  PLAYER_NOT_FOUND: 'Player not found.',
  VALIDATION_FAILED:
    'Check the player ID, bet number and amount. The amount must be between 0.01 and 1,000,000.',
};

export function describeError(error: Error): string {
  if (error instanceof ApiError) {
    return MESSAGES_BY_CODE[error.code] ?? UNKNOWN_ERROR_MESSAGE;
  }
  return NETWORK_ERROR_MESSAGE;
}

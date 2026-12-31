import { ApiError } from './api';

const NETWORK_ERROR_MESSAGE =
  'Нет связи с сервером. Попробуйте ещё раз — повтор не создаст дубль операции.';

const UNKNOWN_ERROR_MESSAGE = 'Что-то пошло не так. Обновите страницу.';

const MESSAGES_BY_CODE: Record<string, string> = {
  INSUFFICIENT_FUNDS: 'Недостаточно средств на балансе.',
  BET_NOT_FOUND: 'У игрока нет ставки с таким номером.',
  BET_ALREADY_SETTLED: 'Эта ставка уже выиграла или была отменена.',
  IDEMPOTENCY_CONFLICT:
    'Конфликт: операция с этим ключом уже выполнена с другими данными.',
  PLAYER_NOT_FOUND: 'Игрок не найден.',
  VALIDATION_FAILED:
    'Проверьте ID игрока, номер ставки и сумму: она должна быть от 0,01 до 1 000 000.',
};

export function describeError(error: Error): string {
  if (error instanceof ApiError) {
    return MESSAGES_BY_CODE[error.code] ?? UNKNOWN_ERROR_MESSAGE;
  }
  return NETWORK_ERROR_MESSAGE;
}

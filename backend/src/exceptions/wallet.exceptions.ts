import {
  BadRequestException,
  ConflictException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';

export class ValidationFailedException extends BadRequestException {
  constructor(issues: unknown) {
    super({
      code: 'VALIDATION_FAILED',
      message: 'Request validation failed',
      issues,
    });
  }
}

export class InvalidIdempotencyKeyException extends BadRequestException {
  constructor() {
    super({
      code: 'INVALID_IDEMPOTENCY_KEY',
      message: 'Idempotency-Key header must contain 1 to 255 characters',
    });
  }
}

export class PlayerNotFoundException extends NotFoundException {
  constructor() {
    super({ code: 'PLAYER_NOT_FOUND', message: 'Player not found' });
  }
}

export class BetNotFoundException extends NotFoundException {
  constructor() {
    super({
      code: 'BET_NOT_FOUND',
      message: 'Player has no bet with this id',
    });
  }
}

export class BetAlreadySettledException extends ConflictException {
  constructor() {
    super({
      code: 'BET_ALREADY_SETTLED',
      message: 'Bet has already been won or rolled back',
    });
  }
}

export class IdempotencyConflictException extends ConflictException {
  constructor() {
    super({
      code: 'IDEMPOTENCY_CONFLICT',
      message: 'Idempotency key was already used with a different request',
    });
  }
}

export class InsufficientFundsException extends UnprocessableEntityException {
  constructor() {
    super({ code: 'INSUFFICIENT_FUNDS', message: 'Insufficient funds' });
  }
}

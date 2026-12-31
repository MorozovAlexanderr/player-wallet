import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import { InvalidIdempotencyKeyException } from '../errors/wallet.exceptions.js';
import { idempotencyKeySchema } from './transactions.schemas.js';

export const IdempotencyKey = createParamDecorator(
  (_data: unknown, context: ExecutionContext): string => {
    const request = context.switchToHttp().getRequest<Request>();
    const result = idempotencyKeySchema.safeParse(
      request.headers['idempotency-key'],
    );
    if (!result.success) {
      throw new InvalidIdempotencyKeyException();
    }
    return result.data;
  },
);

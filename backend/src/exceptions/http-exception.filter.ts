import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import type { Response } from 'express';

@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost) {
    const status = exception.getStatus();
    host
      .switchToHttp()
      .getResponse<Response>()
      .status(status)
      .json({
        code: HttpStatus[status],
        message: exception.message,
        ...pickWalletError(exception.getResponse()),
      });
  }
}

function pickWalletError(body: string | object): object {
  return typeof body === 'object' && 'code' in body ? body : {};
}

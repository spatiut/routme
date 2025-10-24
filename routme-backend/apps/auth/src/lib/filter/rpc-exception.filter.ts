import {
  Catch,
  ArgumentsHost,
  ExceptionFilter,
  HttpException,
  Logger,
} from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { throwError } from 'rxjs';

@Catch()
export class RpcExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(RpcExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    let statusCode = 500;
    let message = '';
    let errorName = 'InternalServerError';
    let stack: string | undefined = undefined;

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      errorName = exception.name;
      const response = exception.getResponse();
      message = typeof response === 'string'
        ? response
        : (response as any)?.message || '';
      stack = exception.stack;
    } else if (exception instanceof RpcException) {
      const error = exception.getError();
      if (typeof error === 'string') {
        message = error;
      } else if (typeof error === 'object') {
        message = (error as any)?.message || '';
        errorName = (error as any)?.error || errorName;
        statusCode = (error as any)?.statusCode || statusCode;
      }
      stack = exception instanceof Error ? exception.stack : undefined;
    } else if (exception instanceof Error) {
      message = exception.message;
      errorName = exception.name;
      stack = exception.stack;
    } else {
      message = '[🚨 HATA DETAYI ALINAMADI]';
    }

    const type = host.getType();
    const prefix = type === 'rpc' ? 'RPC-TCP' : 'RPC-HTTP';

    this.logger.error(
      `[${prefix}] ${statusCode} - ${message} [${errorName}]`,
      stack,
    );

    return throwError(() => new RpcException({ statusCode, message, error: errorName }));
  }
}

import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: HttpException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const req = ctx.getRequest<Request>();
    const res = ctx.getResponse<Response>();

    const status = exception.getStatus();
    const response = exception.getResponse();

    const path = req.url;
    const method = req.method;

    const message =
      typeof response === 'string'
        ? response
        : (response as any)?.message || 'Bilinmeyen bir hata';

    const isControlledError = [400, 401, 403, 404].includes(status);

    // ❗ Sadece 500+ veya beklenmeyen hatalar loglanır
    if (!isControlledError) {
      this.logger.error(`[HTTP] ❌ ${method} ${path} → ${status} - ${message}`);
    }

    res.status(status).json({
      statusCode: status,
      message,
      path,
    });
  }
}
import {
    InternalServerErrorException,
    NotFoundException,
    BadRequestException,
    UnauthorizedException,
    ForbiddenException,
  } from '@nestjs/common';
  import { firstValueFrom, Observable } from 'rxjs';
  
  export async function callSafe<T>(
    observable$: Observable<T>,
    context: string = 'Bilinmeyen işlem',
    defaultMessage: string = 'İşlem sırasında bir hata oluştu.'
  ): Promise<T> {
    try {
      return await firstValueFrom(observable$);
    } catch (err: any) {
      const logLabel = `[callSafe] ❌ ${context}`;
      const message = err?.message || err?.toString() || defaultMessage;
      const statusCode = err?.status || err?.statusCode;
  
      console.error(`${logLabel}:`, message);
  
      // 🔍 HTTP status'e göre exception at
      switch (statusCode) {
        case 400:
          throw new BadRequestException(message);
        case 401:
          throw new UnauthorizedException(message);
        case 403:
          throw new ForbiddenException(message);
        case 404:
          throw new NotFoundException(message);
        default:
          throw new InternalServerErrorException(defaultMessage);
      }
    }
  }
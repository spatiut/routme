import { Response } from 'express';
import { ConfigService } from '@nestjs/config';
import { parseSameSite } from './cookies';

export function setAccessCookieOnly(
  res: Response,
  accessToken: string,
  configService: ConfigService
) {
  const isProduction = configService.get('NODE_ENV') === 'production';
  const sameSite = parseSameSite(configService.get('COOKIE_SAMESITE')) ?? 'strict';

  res.cookie('admin_access_token', accessToken, {
    httpOnly: true,
    secure: isProduction,
    sameSite,
    path: '/', // isteğe bağlı '/admin' de olabilir
    maxAge: Number(configService.get('ACCESS_TOKEN_EXPIRES_MS')) || 30 * 60 * 1000,
  });
}
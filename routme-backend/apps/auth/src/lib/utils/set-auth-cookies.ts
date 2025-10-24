import { Response } from 'express';
import { ConfigService } from '@nestjs/config';
import { parseSameSite } from './cookies';

type Tokens = {
  access_token: string;
  refresh_token: string;
  refresh_token_id: number;
};

// ✅ Auth kullanıcıları için cookie'leri ayarlar
export function setAuthCookies(
  res: Response,
  tokens: Tokens,
  configService: ConfigService
) {
  const isProduction = configService.get('NODE_ENV') === 'production';

  res.cookie('access_token', tokens.access_token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: parseSameSite(configService.get('COOKIE_SAMESITE')) ?? 'strict',
    path: '/',
    maxAge: Number(configService.get('ACCESS_TOKEN_EXPIRES_MS')) || 15 * 60 * 1000, // 15 dk
  });

  res.cookie('refresh_token', tokens.refresh_token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: parseSameSite(configService.get('COOKIE_SAMESITE')) ?? 'strict',
    path: '/',
    maxAge: Number(configService.get('REFRESH_TOKEN_EXPIRES_MS')) || 7 * 24 * 60 * 60 * 1000, // 7 gün
  });

  res.cookie('refresh_token_id', tokens.refresh_token_id, {
    httpOnly: true,
    secure: isProduction,
    sameSite: parseSameSite(configService.get('COOKIE_SAMESITE')) ?? 'strict',
    path: '/',
    maxAge: Number(configService.get('REFRESH_TOKEN_EXPIRES_MS')) || 7 * 24 * 60 * 60 * 1000,
  });
}

// ❌ Auth kullanıcıları için cookie'leri temizler
export function clearAuthCookies(res: Response) {
  res.clearCookie('access_token', { path: '/' });
  res.clearCookie('refresh_token', { path: '/' });
  res.clearCookie('refresh_token_id', { path: '/' });
}

// ✅ Admin kullanıcıları için sadece access_token içeren cookie ayarlar
export function setAdminAccessCookie(
  res: Response,
  token: string,
  configService: ConfigService
) {
  const isProduction = configService.get('NODE_ENV') === 'production';

  res.cookie('admin_access_token', token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: parseSameSite(configService.get('COOKIE_SAMESITE')) ?? 'strict',
    path: '/',
    maxAge: 30 * 60 * 1000, // 30 dakika
  });
}

// ❌ Admin için access_token temizler
export function clearAdminAccessCookie(res: Response) {
  res.clearCookie('admin_access_token', { path: '/' });
}
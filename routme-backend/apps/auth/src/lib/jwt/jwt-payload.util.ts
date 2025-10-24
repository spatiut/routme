import { ConfigService } from '@nestjs/config';
import { User } from '../../app/entities/user.entity';
import { JwtPayload } from './jwt-payload.type';
import * as jwt from 'jsonwebtoken';

export function buildJwtPayload(user: User): JwtPayload {
  return {
    sub: user.id,
    email: user.email,
    role: user.role,
    isVerified: user.isVerified,
    isHost: user.isHost,
    isRenter: user.isRenter,
  };
}

export function createAccessToken(
  user: User,
  configService: ConfigService,
  expiresIn?: string
): string {
  const jwtSecret = configService.get<string>('JWT_SECRET');
  if (!jwtSecret) {
    throw new Error('JWT_SECRET is not defined');
  }

  return jwt.sign(buildJwtPayload(user), jwtSecret, {
    expiresIn: expiresIn || configService.get('JWT_EXPIRES_IN') || '15m',
  });
}
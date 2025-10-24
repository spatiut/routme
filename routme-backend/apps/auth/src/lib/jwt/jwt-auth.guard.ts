import { Injectable, UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  override handleRequest(err: any, user: any, info: any) {
    if (err) {
      throw err;
    }

    if (!user || !user.sub) {
      throw new UnauthorizedException('Giriş yapmadınız.');
    }

    if (!('role' in user)) {
      console.warn('🚨 Uyarı: user.role JWT içinde taşınmıyor.');
    }

    const role = user?.role;

    if ((role === 'user' || !role) && !user.isVerified) {
      throw new UnauthorizedException('E-posta doğrulaması gerekli.');
    }

    return user;
  }
}
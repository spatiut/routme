import {
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  override handleRequest(err: any, user: any, info: any) {
    if (err || !user?.sub) {
      throw err || new UnauthorizedException('Token geçersiz.');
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
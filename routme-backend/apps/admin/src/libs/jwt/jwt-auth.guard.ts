import {
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  override handleRequest(err: any, user: any, info: any) {
    if (err || !user?.sub || !user?.role) {
      throw err || new UnauthorizedException('Token geçersiz.');
    }

    // Yalnızca admin ve superadmin kabul edilir
    const allowedRoles = ['admin', 'superadmin'];
    if (!allowedRoles.includes(user.role)) {
      throw new UnauthorizedException('Yetersiz yetki.');
    }

    return user;
  }
}
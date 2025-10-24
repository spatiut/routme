import { Injectable, UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { LoggerService } from '../../libs/logger/logger.service';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private readonly logger: LoggerService) {
    super();
  }

  override handleRequest(err: any, user: any) {
    this.logger.log(`💥 handleRequest user: ${JSON.stringify(user)}`);
    if (err || !user?.sub) {
      throw err || new UnauthorizedException('Token geçersiz.');
    }

    if (!user.isVerified) {
      throw new UnauthorizedException('E-posta doğrulaması gerekli.');
    }

    return user;
  }
}
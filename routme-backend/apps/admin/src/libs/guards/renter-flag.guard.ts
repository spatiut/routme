import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IS_RENTER_KEY } from '../../libs/decorators/is-renter.decorator';

@Injectable()
export class RenterFlagGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requireRenter = this.reflector.getAllAndOverride<boolean>(IS_RENTER_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requireRenter) return true;

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    return user?.isRenter === true;
  }
}
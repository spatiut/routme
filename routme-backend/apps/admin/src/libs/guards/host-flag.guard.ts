import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IS_HOST_KEY } from '../../libs/decorators/is-host.decorator';

@Injectable()
export class HostFlagGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requireHost = this.reflector.getAllAndOverride<boolean>(IS_HOST_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requireHost) return true;

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    return user?.isHost === true;
  }
}
import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Permission } from './permissions.enum';
import { ROLE_PERMISSIONS } from './permissions.enum';
import { Role } from '../enum/role.enum';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredPermissions = this.reflector.getAllAndOverride<Permission[]>(
      'permissions',
      [context.getHandler(), context.getClass()],
    );

    const requiredRole = this.reflector.getAllAndOverride<string>(
      'role',
      [context.getHandler(), context.getClass()],
    );

    if (!requiredPermissions && !requiredRole) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException('User not authenticated');
    }

    // Check role requirement first
    if (requiredRole) {
      if (user.role !== requiredRole) {
        throw new ForbiddenException(`Role ${requiredRole} required`);
      }
    }

    // Check permissions
    if (requiredPermissions && requiredPermissions.length > 0) {
      const userPermissions = this.getUserPermissions(user.role);
      const hasPermission = requiredPermissions.every(permission =>
        userPermissions.includes(permission)
      );

      if (!hasPermission) {
        throw new ForbiddenException(
          `Insufficient permissions. Required: ${requiredPermissions.join(', ')}`
        );
      }
    }

    return true;
  }

  private getUserPermissions(role: Role): Permission[] {
    return ROLE_PERMISSIONS[role] || [];
  }
}

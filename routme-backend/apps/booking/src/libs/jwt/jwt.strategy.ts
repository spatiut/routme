import { Injectable } from "@nestjs/common";
import { JwtPayload } from "./jwt-payload.type";
import { PassportStrategy } from "@nestjs/passport";
import { ExtractJwt, Strategy } from "passport-jwt";
import { ConfigService } from "@nestjs/config";
import { AuthenticatedRequest } from "../../libs/types/authenticated-request";
import { LoggerService } from "../../libs/logger/logger.service";
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(configService: ConfigService, private readonly logger: LoggerService) {
    const secret = configService.get<string>('JWT_SECRET');
    if (!secret) throw new Error('JWT_SECRET not set');

    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (req: AuthenticatedRequest) =>
          req?.cookies?.access_token || req?.cookies?.admin_access_token || null,
      ]),
      ignoreExpiration: false,
      secretOrKey: secret,
    });
  }

  async validate(payload: JwtPayload) {
    this.logger.log(`✅ JWT payload: ${JSON.stringify(payload)}`);
    return {
      sub: payload.sub,
      email: payload.email,
      role: payload.role,
      isVerified: payload.isVerified,
      isHost: payload.isHost,
      isRenter: payload.isRenter,
    };
  }
}

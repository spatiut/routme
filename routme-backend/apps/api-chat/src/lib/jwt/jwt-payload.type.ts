import { Role } from "../enum/role.enum";

export type JwtPayload = {
    sub: number;
    email: string;
    role: Role;
    isVerified: boolean;
    isHost: boolean;
    isRenter: boolean;
  };
import { Role } from "../../libs/enum/role.enum";

export type JwtPayload = {
    sub: number;
    email: string;
    role: Role;
    isVerified: boolean;
    isHost: boolean;
    isRenter: boolean;
  };
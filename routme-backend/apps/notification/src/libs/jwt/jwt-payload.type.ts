export type JwtPayload = {
    sub: number;
    email: string;
    role: string;
    isVerified: boolean;
    isHost: boolean;
    isRenter: boolean;
  };
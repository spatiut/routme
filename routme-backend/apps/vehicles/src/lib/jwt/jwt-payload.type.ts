export type JwtPayload = {
    sub: number;
    email: string;
    role: 'user' | 'host' | 'admin' | 'superadmin';
    isVerified: boolean;
    isHost: boolean;
    isRenter: boolean;
  };
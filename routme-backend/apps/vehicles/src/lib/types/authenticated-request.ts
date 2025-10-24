import { Request } from 'express';

export interface AuthenticatedRequest extends Request {
  user: {
    sub: number; // ✅ userId artık sub
    email: string;
    isVerified: boolean;
    isHost: boolean;
    isRenter: boolean;
    isIdentityVerified: boolean;
  };
}
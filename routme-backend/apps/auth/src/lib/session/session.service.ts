import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import { UserSession } from './session.entity';

@Injectable()
export class SessionService {
  constructor(
    @InjectRepository(UserSession)
    private readonly sessionRepo: Repository<UserSession>,
    private readonly configService: ConfigService,
  ) {}

  async createSession(
    userId: number,
    accessToken: string,
    refreshToken: string,
    deviceInfo: any,
    ipAddress: string,
    userAgent: string,
  ): Promise<UserSession> {
    const accessTokenHash = this.hashToken(accessToken);
    const refreshTokenHash = this.hashToken(refreshToken);

    // Check if user already has an active session with this device
    const existingSession = await this.sessionRepo.findOne({
      where: {
        userId,
        deviceInfo: JSON.stringify(deviceInfo),
        isActive: true,
      },
    });

    if (existingSession) {
      // Update existing session
      existingSession.tokenHash = accessTokenHash;
      existingSession.refreshTokenHash = refreshTokenHash;
      existingSession.lastActivity = new Date();
      existingSession.ipAddress = ipAddress;
      existingSession.userAgent = userAgent;
      return this.sessionRepo.save(existingSession);
    }

    // Create new session
    const session = this.sessionRepo.create({
      userId,
      tokenHash: accessTokenHash,
      refreshTokenHash,
      deviceInfo: JSON.stringify(deviceInfo),
      ipAddress,
      userAgent,
      lastActivity: new Date(),
      expiresAt: new Date(Date.now() + this.getSessionExpiryMs()),
    });

    return this.sessionRepo.save(session);
  }

  async validateSession(accessToken: string, userId: number): Promise<boolean> {
    const tokenHash = this.hashToken(accessToken);
    
    const session = await this.sessionRepo.findOne({
      where: {
        userId,
        tokenHash,
        isActive: true,
      },
    });

    if (!session) {
      return false;
    }

    // Check if session is expired
    if (session.expiresAt && session.expiresAt < new Date()) {
      await this.revokeSession(session.id, 'expired');
      return false;
    }

    // Update last activity
    session.lastActivity = new Date();
    await this.sessionRepo.save(session);

    return true;
  }

  async refreshSession(
    refreshToken: string,
    newAccessToken: string,
    userId: number,
  ): Promise<UserSession> {
    const refreshTokenHash = this.hashToken(refreshToken);
    const newAccessTokenHash = this.hashToken(newAccessToken);

    const session = await this.sessionRepo.findOne({
      where: {
        userId,
        refreshTokenHash,
        isActive: true,
      },
    });

    if (!session) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    // Update session with new access token
    session.tokenHash = newAccessTokenHash;
    session.lastActivity = new Date();
    session.expiresAt = new Date(Date.now() + this.getSessionExpiryMs());

    return this.sessionRepo.save(session);
  }

  async revokeSession(sessionId: number, reason: string = 'logout'): Promise<void> {
    const session = await this.sessionRepo.findOne({ where: { id: sessionId } });
    if (session) {
      session.isActive = false;
      session.revokedAt = new Date();
      session.revokedReason = reason;
      await this.sessionRepo.save(session);
    }
  }

  async revokeAllUserSessions(userId: number, reason: string = 'security'): Promise<void> {
    await this.sessionRepo.update(
      { userId, isActive: true },
      {
        isActive: false,
        revokedAt: new Date(),
        revokedReason: reason,
      },
    );
  }

  async revokeSessionByToken(accessToken: string, reason: string = 'logout'): Promise<void> {
    const tokenHash = this.hashToken(accessToken);
    const session = await this.sessionRepo.findOne({
      where: { tokenHash, isActive: true },
    });

    if (session) {
      await this.revokeSession(session.id, reason);
    }
  }

  async getUserSessions(userId: number): Promise<UserSession[]> {
    return this.sessionRepo.find({
      where: { userId, isActive: true },
      order: { lastActivity: 'DESC' },
    });
  }

  async getActiveSessionCount(userId: number): Promise<number> {
    return this.sessionRepo.count({
      where: { userId, isActive: true },
    });
  }

  async cleanupExpiredSessions(): Promise<number> {
    const result = await this.sessionRepo.update(
      {
        expiresAt: LessThan(new Date()),
        isActive: true,
      },
      {
        isActive: false,
        revokedAt: new Date(),
        revokedReason: 'expired',
      },
    );

    return result.affected || 0;
  }

  async getSessionAnalytics(userId: number): Promise<{
    totalSessions: number;
    activeSessions: number;
    lastLogin: Date | null;
    suspiciousActivity: boolean;
  }> {
    const sessions = await this.sessionRepo.find({
      where: { userId },
      order: { lastActivity: 'DESC' },
    });

    const activeSessions = sessions.filter(s => s.isActive);
    const lastLogin = activeSessions.length > 0 ? activeSessions[0].lastActivity : null;

    // Check for suspicious activity (multiple active sessions from different locations)
    const uniqueLocations = new Set(
      activeSessions
        .map(s => s.location)
        .filter(l => l)
    );

    const suspiciousActivity = uniqueLocations.size > 3; // More than 3 different locations

    return {
      totalSessions: sessions.length,
      activeSessions: activeSessions.length,
      lastLogin,
      suspiciousActivity,
    };
  }

  private hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  private getSessionExpiryMs(): number {
    return parseInt(this.configService.get('SESSION_EXPIRY_MS') || '86400000'); // 24 hours default
  }

  async updateSessionActivity(sessionId: number): Promise<void> {
    await this.sessionRepo.update(
      { id: sessionId },
      { lastActivity: new Date() }
    );
  }

  async getSessionById(sessionId: number): Promise<UserSession | null> {
    return this.sessionRepo.findOne({ where: { id: sessionId } });
  }

  async isSessionActive(sessionId: number): Promise<boolean> {
    const session = await this.sessionRepo.findOne({ where: { id: sessionId } });
    return session?.isActive || false;
  }
}

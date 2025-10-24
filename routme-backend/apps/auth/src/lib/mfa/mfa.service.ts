import { Injectable, BadRequestException, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import * as speakeasy from 'speakeasy';
import { MfaSettings } from './mfa.entity';
import { User } from '../../app/entities/user.entity';

@Injectable()
export class MfaService {
  constructor(
    @InjectRepository(MfaSettings)
    private readonly mfaRepo: Repository<MfaSettings>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  async setupMfa(userId: number, method: 'totp' | 'sms' | 'email' = 'totp'): Promise<{
    secret: string;
    qrCode: string;
    backupCodes: string[];
  }> {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) {
      throw new BadRequestException('User not found');
    }

    // Generate TOTP secret
    const secret = speakeasy.generateSecret({
      name: `RoutMe (${user.email})`,
      issuer: 'RoutMe',
      length: 32,
    });

    // Generate backup codes
    const backupCodes = this.generateBackupCodes();

    // Create or update MFA settings
    let mfaSettings = await this.mfaRepo.findOne({ where: { userId } });
    if (!mfaSettings) {
      mfaSettings = this.mfaRepo.create({
        userId,
        method,
        secret: secret.base32,
        backupCodes: JSON.stringify(backupCodes),
        isEnabled: false,
        isVerified: false,
      });
    } else {
      mfaSettings.secret = secret.base32;
      mfaSettings.backupCodes = JSON.stringify(backupCodes);
      mfaSettings.method = method;
      mfaSettings.isEnabled = false;
      mfaSettings.isVerified = false;
    }

    await this.mfaRepo.save(mfaSettings);

    // Generate QR code for TOTP apps
    const qrCode = speakeasy.otpauthURL({
      secret: secret.base32,
      label: user.email,
      issuer: 'RoutMe',
      algorithm: 'sha1',
      digits: 6,
      period: 30,
    });

    return {
      secret: secret.base32,
      qrCode,
      backupCodes,
    };
  }

  async verifyMfa(userId: number, token: string): Promise<boolean> {
    const mfaSettings = await this.mfaRepo.findOne({ where: { userId } });
    if (!mfaSettings || !mfaSettings.isEnabled) {
      throw new BadRequestException('MFA not enabled');
    }

    // Check if it's a backup code
    if (this.isBackupCode(token, mfaSettings.backupCodes)) {
      await this.useBackupCode(userId, token);
      return true;
    }

    // Verify TOTP token
    const isValid = speakeasy.totp.verify({
      secret: mfaSettings.secret,
      encoding: 'base32',
      token,
      window: 2, // Allow 2 time steps (1 minute) for clock skew
    });

    if (isValid) {
      mfaSettings.lastUsedAt = new Date();
      await this.mfaRepo.save(mfaSettings);
    }

    return isValid;
  }

  async enableMfa(userId: number, token: string): Promise<boolean> {
    const mfaSettings = await this.mfaRepo.findOne({ where: { userId } });
    if (!mfaSettings) {
      throw new BadRequestException('MFA not set up');
    }

    const isValid = await this.verifyMfa(userId, token);
    if (isValid) {
      mfaSettings.isEnabled = true;
      mfaSettings.isVerified = true;
      await this.mfaRepo.save(mfaSettings);
      return true;
    }

    return false;
  }

  async disableMfa(userId: number, token: string): Promise<boolean> {
    const mfaSettings = await this.mfaRepo.findOne({ where: { userId } });
    if (!mfaSettings || !mfaSettings.isEnabled) {
      throw new BadRequestException('MFA not enabled');
    }

    const isValid = await this.verifyMfa(userId, token);
    if (isValid) {
      mfaSettings.isEnabled = false;
      mfaSettings.isVerified = false;
      await this.mfaRepo.save(mfaSettings);
      return true;
    }

    return false;
  }

  async isMfaRequired(userId: number): Promise<boolean> {
    const mfaSettings = await this.mfaRepo.findOne({ where: { userId } });
    return mfaSettings?.isEnabled || false;
  }

  async getMfaStatus(userId: number): Promise<{
    isEnabled: boolean;
    method: string;
    isVerified: boolean;
  }> {
    const mfaSettings = await this.mfaRepo.findOne({ where: { userId } });
    if (!mfaSettings) {
      return { isEnabled: false, method: 'none', isVerified: false };
    }

    return {
      isEnabled: mfaSettings.isEnabled,
      method: mfaSettings.method,
      isVerified: mfaSettings.isVerified,
    };
  }

  private generateBackupCodes(): string[] {
    const codes: string[] = [];
    for (let i = 0; i < 10; i++) {
      codes.push(crypto.randomBytes(4).toString('hex').toUpperCase());
    }
    return codes;
  }

  private isBackupCode(token: string, backupCodesJson: string): boolean {
    try {
      const backupCodes = JSON.parse(backupCodesJson);
      return backupCodes.includes(token);
    } catch {
      return false;
    }
  }

  private async useBackupCode(userId: number, code: string): Promise<void> {
    const mfaSettings = await this.mfaRepo.findOne({ where: { userId } });
    if (!mfaSettings) return;

    try {
      const backupCodes = JSON.parse(mfaSettings.backupCodes);
      const updatedCodes = backupCodes.filter((c: string) => c !== code);
      mfaSettings.backupCodes = JSON.stringify(updatedCodes);
      await this.mfaRepo.save(mfaSettings);
    } catch {
      // Ignore parsing errors
    }
  }

  async generateNewBackupCodes(userId: number, token: string): Promise<string[]> {
    const mfaSettings = await this.mfaRepo.findOne({ where: { userId } });
    if (!mfaSettings || !mfaSettings.isEnabled) {
      throw new BadRequestException('MFA not enabled');
    }

    const isValid = await this.verifyMfa(userId, token);
    if (!isValid) {
      throw new UnauthorizedException('Invalid MFA token');
    }

    const newBackupCodes = this.generateBackupCodes();
    mfaSettings.backupCodes = JSON.stringify(newBackupCodes);
    await this.mfaRepo.save(mfaSettings);

    return newBackupCodes;
  }
}

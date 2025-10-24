import { BadRequestException, Injectable, InternalServerErrorException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../entities/user.entity';
import { RefreshToken } from '../entities/refresh-token.entity';
import * as bcrypt from 'bcrypt';
import { ConfigService } from '@nestjs/config';
import { v4 as uuidv4 } from 'uuid';
import { Request as ExpressRequest, Response } from 'express';
import { PasswordResetLogService } from '../logging/password-reset-log.service';
import { RegisterDto } from '../../lib/dto/register.dto';
import { ResetPasswordDto } from '../../lib/dto/password/reset-password.dto';
import { ChangePasswordDto } from '../../lib/dto/password/change-password.dto';
import { ResendVerificationEmailDto } from '../../lib/dto/resent-verification-email.dto';
import { createAccessToken } from '../../lib/jwt/jwt-payload.util';
import { PolicyService } from '../policy/policy.service';
import { firstValueFrom } from 'rxjs';
import { FavoriteVehicle } from '../entities/favorite-vehicle.entity';
import { ClientProxy } from '@nestjs/microservices';
import { Inject } from '@nestjs/common';
import { MailTemplate } from '../../lib/dto/send-mail.dto';
import { successResponse } from '../../lib/helpers/response.helpers';
import { setAuthCookies, clearAuthCookies } from '../../lib/utils/set-auth-cookies';
import { LoginDto } from '../../lib/dto/login.dto';
import { AuditLogService } from '../logging/audit-log.service';
import { callSafe } from '../../lib/helpers/call-safe';
import { LoggerService } from '../../lib/logger/logger.service';
import { MfaService } from '../../lib/mfa/mfa.service';
import { SessionService } from '../../lib/session/session.service';
import { OAuthService } from '../../lib/oauth/oauth.service';
import { EncryptedRepositoryService } from '../../lib/encryption/encrypted-repository.service';
@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(RefreshToken)
    private readonly refreshTokenRepo: Repository<RefreshToken>,
    private readonly configService: ConfigService,
    private readonly passwordResetLogService: PasswordResetLogService,
    private readonly policyService: PolicyService,
    @Inject('VEHICLE_SERVICE') private readonly vehicleClient: ClientProxy,
    @InjectRepository(FavoriteVehicle) private readonly favoriteRepo: Repository<FavoriteVehicle>,
    @Inject('MAIL_SERVICE') private readonly mailClient: ClientProxy,
    private readonly auditLogService: AuditLogService,
    private readonly logger: LoggerService,
    private readonly mfaService: MfaService,
    private readonly sessionService: SessionService,
    private readonly oauthService: OAuthService,
    private readonly encryptedRepositoryService: EncryptedRepositoryService,
  ) {}

  async register(dto: RegisterDto) {
    const { email, password, firstName, lastName } = dto;
  
    const existingUser = await this.userRepo.findOne({ where: { email } });
  
    if (existingUser) {
      if (!existingUser.isVerified) {
        throw new UnauthorizedException('Zaten doğrulama bekliyorsunuz. E-postanızı kontrol edin.');
      } else {
        throw new UnauthorizedException('Bu e-posta adresi zaten kullanılıyor.');
      }
    }
  
    if (!dto.isPolicyAccepted) {
      throw new UnauthorizedException('Politika kabul edilmedi.');
    }
  
    const hashed = await bcrypt.hash(password, 10);
    const verifyToken = uuidv4();
    const expiresInMs = Number(this.configService.get('VERIFY_TOKEN_EXPIRES_MS') || 10800000);
    const verifyTokenExpires = new Date(Date.now() + expiresInMs);
  
        const user = this.userRepo.create({
      email,
      password: hashed,
      firstName,
      lastName,
      isVerified: false,
      verifyToken,
      verifyTokenExpires,
      isIdentityVerified: false,
      isLicenceVerified: false,
    });

    await this.encryptedRepositoryService.saveWithEncryption(this.userRepo, user, User);
    this.logger.log(`Kullanıcı kaydedildi - ID: ${user.id}`);
  
    const verificationUrl = `http://localhost:3000/auth/verify-email?token=${verifyToken}`;
    try {
      await firstValueFrom(
        this.mailClient.send('mail:send', {
          to: user.email,
          template: MailTemplate.VERIFICATION_LINK,
          payload: {
            name: user.firstName,
            link: verificationUrl,
          },
        })
      );
    } catch (err) {
      console.error('❌ Doğrulama e-postası gönderilemedi:', (err as Error).message || err);
      throw new InternalServerErrorException('E-posta gönderimi başarısız.');
    }
  
    // Return only user and message
    return {
      user,
      message: 'Kayıt başarılı. Lütfen e-posta adresinizi doğrulayın.',
    };
  }

  async login(req: ExpressRequest, res: Response, dto: LoginDto) {
    const user = await this.validateUser(dto.email, dto.password);
  
    const ipAddress = req.ip || req.connection?.remoteAddress || '';
    const userAgent = req.headers['user-agent'] || '';
  
    const tokens = await this.generateToken(
      user,
      ipAddress,
      userAgent,
      true
    );
  
    setAuthCookies(
      res,
      {
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token,
        refresh_token_id: tokens.refresh_token_id,
      },
      this.configService
    );
  
    await this.auditLogService.createLog({
      userId: user.id,
      action: 'LOGIN',
      ipAddress,
      userAgent,
    });
  
    const isMobile = req.headers['x-client-type'] === 'mobile';
  
    if (isMobile) {
      return successResponse('Giriş başarılı.', {
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token,
        refresh_token_id: tokens.refresh_token_id,
        user: tokens.user,
      });
    } else {
      return successResponse('Giriş başarılı.', {
        user: tokens.user,
      });
    }
  }

  async generateToken(user: User, ipAddress?: string, userAgent?: string, includePolicyAccepted?: boolean) {
  
    const accessToken = createAccessToken(user, this.configService);
  
    const refreshExpiresInMs = Number(this.configService.get('REFRESH_TOKEN_EXPIRES_MS'));
  
    const refreshTokenString = uuidv4();
    const hashedRefreshToken = await bcrypt.hash(refreshTokenString, 10);
  
    const refreshToken = this.refreshTokenRepo.create({
      token: hashedRefreshToken,
      user,
      expiresAt: new Date(Date.now() + refreshExpiresInMs),
      ipAddress: ipAddress || '',
      userAgent: userAgent || '',
    });
  
    const savedRefreshToken = await this.refreshTokenRepo.save(refreshToken);
  
    const userPayload: any = {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      middleName: user.middleName,
      lastName: user.lastName,
      role: user.role,
      isVerified: user.isVerified,
      isHost: user.isHost,
      isRenter: user.isRenter,
    };
  
    if (includePolicyAccepted) {
      const policyCheck = await this.policyService.hasUserAgreedLatestPolicy(user.id.toString());
      this.logger.log(`Policy check result: ${policyCheck}`);
      userPayload.isPolicyAccepted = policyCheck;
    }

    this.logger.log(`[GENERATE TOKEN RESULT]: ${JSON.stringify(userPayload)}`);
  
    return {
      access_token: accessToken,
      refresh_token: refreshTokenString,
      refresh_token_id: savedRefreshToken.id,
      user: userPayload, // ✅ burası artık dinamik
    };
  }

  async revokeRefreshToken(tokenId: number) {
    if (!tokenId) {
      throw new UnauthorizedException('Geçersiz refresh token ID.');
    }
    await this.refreshTokenRepo.delete({ id: tokenId });
  }

  async refreshTokens(req: ExpressRequest, res: Response) {
    const token = req.cookies?.['refresh_token'];
    const tokenId = req.cookies?.['refresh_token_id'];
  
    if (!token || !tokenId) {
      throw new UnauthorizedException('Refresh token veya ID eksik.');
    }
  
    const ipAddress =
      (req.headers['x-forwarded-for'] as string)?.split(',')[0] ||
      req.socket?.remoteAddress ||
      req.ip ||
      '';
  
    const userAgent = req.headers['user-agent'] || '';
  
    const tokens = await this.refreshAccessToken(
      token,
      Number(tokenId),
      ipAddress,
      userAgent,
    );
  
    setAuthCookies(
      res,
      {
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token,
        refresh_token_id: tokens.refresh_token_id,
      },
      this.configService,
    );
  
    return successResponse('Yenileme tokeni başarıyla oluşturuldu.', {
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token,
      refresh_token_id: tokens.refresh_token_id,
      user: tokens.user,
    });
  }

  async logout(res: Response, refreshTokenId?: number) {
    if (refreshTokenId) {
      await this.revokeRefreshToken(refreshTokenId);
    }
  
    clearAuthCookies(res);
  
    return successResponse('Oturum kapatıldı');
  }

    // AuthService içinde refreshAccessToken fonksiyonunun güncellenmiş hâli:
    async refreshAccessToken(refreshTokenString: string, refreshTokenId: number, ipAddress?: string, userAgent?: string) {
      if (!refreshTokenId) {
        throw new UnauthorizedException('Refresh token ID eksik.');
      }
  
      // Veritabanından token ID ile eşleşen refresh token kaydını bul
      const tokenEntity = await this.refreshTokenRepo.findOne({
        where: { id: refreshTokenId },
        relations: ['user'],
      });
      if (!tokenEntity) {
        throw new UnauthorizedException('Refresh token bulunamadı.');
      }
  
      // Gelen token değeri ile veritabanındaki hash eşleşiyor mu?
      const isMatch = await bcrypt.compare(refreshTokenString, tokenEntity.token);
      if (!isMatch) {
        throw new UnauthorizedException('Refresh token doğrulaması başarısız.');
      }
  
      // Refresh token süresi dolmuş mu?
      if (tokenEntity.expiresAt < new Date()) {
        throw new UnauthorizedException('Refresh token süresi dolmuş.');
      }
  
      // IP adresi ve User-Agent eşleşmesi kontrolü
      if (tokenEntity.ipAddress !== (ipAddress || '') || tokenEntity.userAgent !== (userAgent || '')) {
        throw new UnauthorizedException('Cihaz veya tarayıcı bilgisi uyuşmuyor.');
      }
  
      const user = tokenEntity.user;
      // Orijinal refresh token süresini sakla (yenisi için kullanılacak)
      const originalExpiresAt = tokenEntity.expiresAt;
  
      // Eski refresh token kaydını sil (artık kullanılamaz hale getir)
      await this.refreshTokenRepo.delete({ id: refreshTokenId });
  
      // Yeni bir refresh token oluştur (aynı sona erme tarihini kullanarak)
      const newRefreshTokenString = uuidv4();
      const newHashedToken = await bcrypt.hash(newRefreshTokenString, 10);
      const newTokenEntity = this.refreshTokenRepo.create({
        token: newHashedToken,
        user,
        expiresAt: originalExpiresAt,         // süreyi uzatmadan, eski süresiyle
        ipAddress: ipAddress || '',
        userAgent: userAgent || '',
      });
      const savedToken = await this.refreshTokenRepo.save(newTokenEntity);
  
      // Yeni access token (JWT) oluştur
      const accessToken = createAccessToken(user, this.configService);
  
      // Yeni tokenleri (access ve refresh) geri döndür (controller bunları HttpOnly cookie olarak ayarlayacak)
      return {
        access_token: accessToken,
        refresh_token: newRefreshTokenString,
        refresh_token_id: savedToken.id,
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          middleName: user.middleName, 
          role: user.role,
          isVerified: user.isVerified,
          isHost: user.isHost,  
          isRenter: user.isRenter,    
        }
      };
    }

  async validateUser(email: string, plainPassword: string): Promise<User> {
    this.logger.log(`Giriş işlemi başladı - Email: ${email}`);

    const user = await this.userRepo.findOneBy({ email });
    this.logger.log(`Kullanıcı bulundu - ID: ${user?.id}`);

    if (!user) {
      throw new UnauthorizedException('Email veya şifre hatalı.');
    }
  
    const isPasswordValid = await bcrypt.compare(plainPassword, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Email veya şifre hatalı.');
    }
  
    if (!user.isVerified) {
      throw new UnauthorizedException('E-postanızı doğrulamalısınız.');
    }
  
    return user;
  }
  
  async verifyEmail(token: string) {
    if (!token) {
      throw new BadRequestException('Doğrulama tokenı gerekli.');
    }
  
    const user = await this.verifyEmailToken(token); // mevcut verifyEmailToken fonksiyonunu çağırıyor
  
    return successResponse('E-posta doğrulandı!', {
      user: { id: user.id, email: user.email },
    });
  }

  async verifyEmailToken(token: string): Promise<User> {
    const user = await this.userRepo.findOne({ where: { verifyToken: token } });
  
    if (!user) {
      throw new UnauthorizedException('Token geçersiz veya bulunamadı.');
    }
  
    if (!user.verifyTokenExpires || user.verifyTokenExpires < new Date()) {
      throw new UnauthorizedException('Token süresi dolmuş.');
    }
  
    user.isVerified = true;
    user.verifyToken = null;
    user.verifyTokenExpires = null;
  
    await this.userRepo.save(user);
  
    return user;
  }

  async resendVerificationEmail(dto: ResendVerificationEmailDto) {
    const user = await this.userRepo.findOne({ where: { email: dto.email } });
  
    if (!user) {
      throw new UnauthorizedException('Kullanıcı bulunamadı.');
    }
  
    if (user.isVerified) {
      throw new UnauthorizedException('Bu e-posta zaten doğrulanmış.');
    }
  
    const verifyToken = uuidv4();
    const verifyTokenExpires = new Date(Date.now() + 3 * 60 * 60 * 1000); // 3 saat
  
    user.verifyToken = verifyToken;
    user.verifyTokenExpires = verifyTokenExpires;
  
    await this.userRepo.save(user);
  
    const verificationUrl = `https://routme.com/auth/verify-email?token=${verifyToken}`;
  
    try {
      await firstValueFrom(
        this.mailClient.send('mail:send', {
          to: user.email,
          template: MailTemplate.VERIFICATION_LINK,
          payload: {
            name: user.firstName,
            link: verificationUrl,
          },
        }),
      );
    } catch (err) {
      console.error('❌ Doğrulama maili gönderilemedi:', (err as Error).message || err);
      throw new InternalServerErrorException('Doğrulama maili gönderilemedi.');
    }
  
    return { message: 'Yeni doğrulama e-postası gönderildi.' };
  }

  async sendResetPasswordLink(email: string) {
    const user = await this.userRepo.findOne({ where: { email } });
  
    if (!user) {
      throw new BadRequestException('Böyle bir kullanıcı bulunamadı.');
    }
  
    if (!user.isVerified) {
      throw new BadRequestException('Önce e-posta doğrulaması yapmalısınız.');
    }
  
    const token = uuidv4();
    const expiresInMs = Number(this.configService.get('RESET_TOKEN_EXPIRES_MS') || 3600000);
    const expires = new Date(Date.now() + expiresInMs);
  
    user.resetPasswordToken = token;
    user.resetPasswordExpires = expires;
  
    await this.userRepo.save(user);
  
    const resetUrl = `https://routme.com/reset-password?token=${token}`;
  
    try {
      await firstValueFrom(
        this.mailClient.send('mail:send', {
          to: user.email,
          template: MailTemplate.PASSWORD_RESET_LINK,
          payload: {
            name: user.firstName,
            link: resetUrl,
          },
        }),
      );
    } catch (err) {
      console.error('❌ Şifre sıfırlama maili gönderilemedi:', (err as Error).message || err);
      throw new InternalServerErrorException('Şifre sıfırlama maili gönderilemedi.');
    }
  
    return { message: 'Şifre sıfırlama bağlantısı e-posta adresinize gönderildi.' };
  }

  async resetPassword(dto: ResetPasswordDto, req: ExpressRequest) {
    const { token, newPassword } = dto;
  
    if (!newPassword || newPassword.trim() === '') {
      throw new BadRequestException('Yeni şifre boş olamaz.');
    }
  
    const user = await this.userRepo.findOne({ where: { resetPasswordToken: token } });
  
    if (!user) {
      throw new BadRequestException('Geçersiz veya süresi dolmuş şifre sıfırlama bağlantısı.');
    }
  
    if (!user.resetPasswordExpires || user.resetPasswordExpires < new Date()) {
      throw new BadRequestException('Şifre sıfırlama bağlantısının süresi dolmuş.');
    }
  
    user.password = await bcrypt.hash(newPassword, 10);
    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;
  
    await this.userRepo.save(user);
    await this.passwordResetLogService.create(
      user.id,
      req.ip || '',
      req.headers['user-agent'] || '',
    );
  
    return { message: 'Şifreniz başarıyla güncellendi.' };
  }

  async changePassword(userId: number, dto: ChangePasswordDto) {
    const user = await this.userRepo.findOne({ where: { id: userId } });
  
    if (!user) {
      throw new NotFoundException('Kullanıcı bulunamadı.');
    }
  
    const isMatch = await bcrypt.compare(dto.oldPassword, user.password);
    if (!isMatch) {
      throw new UnauthorizedException('Mevcut şifreniz hatalı.');
    }
  
    user.password = await bcrypt.hash(dto.newPassword, 10);
    await this.userRepo.save(user);
  
    await this.refreshTokenRepo.delete({ user: { id: user.id } });
  
    // ✅ Şifre değişikliği sonrası mail gönderimi
    try {
      await firstValueFrom(
        this.mailClient.send('mail:send', {
          to: user.email,
          template: MailTemplate.ACCOUNT_UPDATED,
          payload: {
            name: user.firstName,
          },
        }),
      );
    } catch (err) {
      console.error('❌ Hesap güncelleme (mail) gönderilemedi:', (err as Error).message || err);
      throw new InternalServerErrorException('Hesap güncelleme (mail) gönderilemedi.');
    }
  }

  async findById(userId: number) {
    return this.userRepo.findOne({ where: { id: userId } });
  }

  async updateEmail(userId: number, email: string) {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('Kullanıcı bulunamadı.');
  
    user.email = email;
    await this.userRepo.save(user);
  
    try {
      await firstValueFrom(
        this.mailClient.send('mail:send', {
          to: email, // dikkat: burada user değil, doğrudan parametre olan `email`
          template: MailTemplate.ACCOUNT_UPDATED,
          payload: {
            name: user.firstName,
          },
        }),
      );
    } catch (err) {
      console.error('❌ Mail adresi güncelleme maili gönderilemedi:', (err as Error).message || err);
      throw new InternalServerErrorException('Mail adresi güncelleme maili gönderilemedi.');
    }
  
    return { message: 'E-posta adresi başarıyla güncellendi.' };
  }
  
  async updatePhone(userId: number, phone: string) {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('Kullanıcı bulunamadı.');
  
    user.phoneNumber = phone;
    await this.userRepo.save(user);
  
    try {
      await firstValueFrom(
        this.mailClient.send('mail:send', {
          to: user.email,
          template: MailTemplate.ACCOUNT_UPDATED,
          payload: {
            name: user.firstName,
          },
        }),
      );
    } catch (err) {
      console.error('❌ Telefon güncelleme maili gönderilemedi:', (err as Error).message || err);
      throw new InternalServerErrorException('Telefon güncelleme maili gönderilemedi.');
    }
  
    return { message: 'Telefon numarası başarıyla güncellendi.' };
  }

  async getUserFavorites(userId: number) {
    const favorites = await this.favoriteRepo.find({
      where: { user: { id: userId } },
    });
  
    const vehicleIds = favorites.map((fav) => fav.vehicleId);
    if (vehicleIds.length === 0) return [];
  
    const vehicleBriefs = await callSafe(
      this.vehicleClient.send('vehicle:get-brief-list', { ids: vehicleIds }),
      'vehicle:get-brief-list',
      'Araç bilgileri alınırken bir hata oluştu.'
    );
  
    return vehicleBriefs;
  }

  async addFavoriteVehicle(userId: number, vehicleId: number) {
    const exists = await this.favoriteRepo.findOne({
      where: { user: { id: userId }, vehicleId },
    });
  
    if (exists) {
      return { message: 'Araç zaten favorilerde.' };
    }
  
    const favorite = this.favoriteRepo.create({
      user: { id: userId },
      vehicleId,
    });
  
    await this.favoriteRepo.save(favorite);
    return { message: 'Araç favorilere eklendi.' };
  }
  
  async removeFavoriteVehicle(userId: number, vehicleId: number) {
    await this.favoriteRepo.delete({
      user: { id: userId },
      vehicleId,
    });
  
    return { message: 'Araç favorilerden çıkarıldı.' };
  }

  // Enhanced Security Methods

  async setupMfa(userId: number, method: 'totp' | 'sms' | 'email' = 'totp') {
    return this.mfaService.setupMfa(userId, method);
  }

  async verifyMfa(userId: number, token: string): Promise<boolean> {
    return this.mfaService.verifyMfa(userId, token);
  }

  async enableMfa(userId: number, token: string): Promise<boolean> {
    const result = await this.mfaService.enableMfa(userId, token);
    if (result) {
      // Update user entity
      await this.userRepo.update(userId, { isMfaEnabled: true });
    }
    return result;
  }

  async disableMfa(userId: number, token: string): Promise<boolean> {
    const result = await this.mfaService.disableMfa(userId, token);
    if (result) {
      // Update user entity
      await this.userRepo.update(userId, { isMfaEnabled: false });
    }
    return result;
  }

  async getMfaStatus(userId: number) {
    return this.mfaService.getMfaStatus(userId);
  }

  async generateNewBackupCodes(userId: number, token: string) {
    return this.mfaService.generateNewBackupCodes(userId, token);
  }

  // Session Management Methods

  async getUserSessions(userId: number) {
    return this.sessionService.getUserSessions(userId);
  }

  async revokeSession(sessionId: number, reason: string = 'logout') {
    return this.sessionService.revokeSession(sessionId, reason);
  }

  async revokeAllUserSessions(userId: number, reason: string = 'security') {
    return this.sessionService.revokeAllUserSessions(userId, reason);
  }

  async getSessionAnalytics(userId: number) {
    return this.sessionService.getSessionAnalytics(userId);
  }

  // OAuth Methods

  async getOAuthUrl(provider: string) {
    const state = await this.oauthService.generateOAuthState();
    return this.oauthService.getOAuthUrl(provider, state);
  }

  async handleOAuthCallback(provider: string, code: string, state: string) {
    return this.oauthService.handleOAuthCallback(provider, code, state);
  }

  async linkOAuthAccount(userId: number, provider: string, code: string, state: string) {
    return this.oauthService.linkOAuthAccount(userId, provider, code, state);
  }

  async unlinkOAuthAccount(userId: number, provider: string) {
    return this.oauthService.unlinkOAuthAccount(userId, provider);
  }

  // Enhanced Token Management

  async rotateRefreshToken(oldRefreshToken: string, userId: number): Promise<{
    access_token: string;
    refresh_token: string;
    refresh_token_id: number;
  }> {
    // Find the old refresh token
    const oldToken = await this.refreshTokenRepo.findOne({
      where: { token: oldRefreshToken, isActive: true },
    });

    if (!oldToken) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    // Check if token has been rotated too many times
    if (oldToken.rotationCount >= 5) {
      // Revoke all user sessions for security
      await this.sessionService.revokeAllUserSessions(userId, 'max_rotation_reached');
      throw new UnauthorizedException('Token rotation limit exceeded. Please login again.');
    }

    // Mark old token as rotated
    oldToken.isRotated = true;
    oldToken.rotatedAt = new Date();
    await this.refreshTokenRepo.save(oldToken);

    // Generate new tokens
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    const tokens = await this.generateToken(user, undefined, undefined, false);
    
    // Create new refresh token with rotation tracking
    const newRefreshToken = this.refreshTokenRepo.create({
      token: await bcrypt.hash(tokens.refresh_token, 10),
      user,
      expiresAt: new Date(Date.now() + Number(this.configService.get('REFRESH_TOKEN_EXPIRES_MS'))),
      parentTokenId: oldToken.id,
      rotationCount: oldToken.rotationCount + 1,
      isActive: true,
    });

    const savedRefreshToken = await this.refreshTokenRepo.save(newRefreshToken);

    return {
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token,
      refresh_token_id: savedRefreshToken.id,
    };
  }

  // Security Enhancement Methods

  async checkAccountSecurity(userId: number): Promise<{
    hasMfa: boolean;
    hasStrongPassword: boolean;
    lastPasswordChange: Date | null;
    suspiciousActivity: boolean;
    recommendations: string[];
  }> {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const mfaStatus = await this.mfaService.getMfaStatus(userId);
    const sessionAnalytics = await this.sessionService.getSessionAnalytics(userId);
    
    const recommendations: string[] = [];
    
    if (!mfaStatus.isEnabled) {
      recommendations.push('Enable two-factor authentication for enhanced security');
    }
    
    if (user.requirePasswordChange) {
      recommendations.push('Change your password as it may have been compromised');
    }
    
    if (sessionAnalytics.suspiciousActivity) {
      recommendations.push('Review your active sessions for suspicious activity');
    }

    return {
      hasMfa: mfaStatus.isEnabled,
      hasStrongPassword: !user.requirePasswordChange,
      lastPasswordChange: user.lastLoginAt || null, // This should be updated to actual password change date
      suspiciousActivity: sessionAnalytics.suspiciousActivity,
      recommendations,
    };
  }

  async lockAccount(userId: number, reason: string = 'security'): Promise<void> {
    const lockDuration = 30 * 60 * 1000; // 30 minutes
    const lockUntil = new Date(Date.now() + lockDuration);
    
    await this.userRepo.update(userId, {
      accountLockedUntil: lockUntil,
      failedLoginAttempts: 0, // Reset failed attempts
    } as any);

    // Revoke all active sessions
    await this.sessionService.revokeAllUserSessions(userId, 'account_locked');
    
    this.logger.warn(`Account locked for user ${userId} due to: ${reason}`);
  }

  async unlockAccount(userId: number): Promise<void> {
    await this.userRepo.update(userId, {
      accountLockedUntil: null,
      failedLoginAttempts: 0,
    } as any);
    
    this.logger.log(`Account unlocked for user ${userId}`);
  }
}
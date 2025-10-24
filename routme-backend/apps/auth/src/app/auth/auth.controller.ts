import {
  Controller,
  Post,
  Body,
  UnauthorizedException,
  UseGuards,
  Get,
  Request,
  Query,
  Res,
  Req,
  HttpCode,
  Patch,
  NotFoundException,
  Param,
  Delete,
} from '@nestjs/common';
import type { Response, Request as ExpressRequest } from 'express';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from '../../lib/jwt/jwt-auth.guard';
import { ConfigService } from '@nestjs/config';
import { Throttle } from '@nestjs/throttler';
import type { AuthenticatedRequest } from '../../lib/types/authenticated-request';
import { RegisterDto } from '../../lib/dto/register.dto';
import { ChangePasswordDto } from '../../lib/dto/password/change-password.dto';
import { ResetPasswordDto } from '../../lib/dto/password/reset-password.dto';
import { successResponse } from '../../lib/helpers/response.helpers';
import { LoginDto } from '../../lib/dto/login.dto';
import { Repository } from 'typeorm';
import { User } from '../entities/user.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { ResendVerificationEmailDto } from '../../lib/dto/resent-verification-email.dto';
import { setAuthCookies } from '../../lib/utils/set-auth-cookies';
import { ForgotPasswordDto } from '../../lib/dto/password/forgot-password.dto';
import { MessagePattern } from '@nestjs/microservices';
import { HostProfile } from '../entities/host.entity';
import { HostFlagGuard } from '../../lib/guards/host-flag.guard';
import { IsHost } from '../../lib/decorators/is-host.decorator';
import { RenterProfile } from '../entities/renter.entity';
import { RenterFlagGuard } from '../../lib/guards/renter-flag.guard';
import { IsRenter } from '../../lib/decorators/is-renter.decorator';
import { LoggerService } from '../../lib/logger/logger.service';
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService, 
    private readonly configService: ConfigService, 
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(HostProfile)
    private readonly hostProfileRepo: Repository<HostProfile>,
    @InjectRepository(RenterProfile)
    private readonly renterProfileRepo: Repository<RenterProfile>,
    private readonly logger: LoggerService,
  ) {}

  @Post('register')
  async register(
    @Body() dto: RegisterDto,
    @Req() req: ExpressRequest,
    @Res({ passthrough: true }) res: Response
  ) {
    // 1. Register the user (get the user object)
    const { user, message } = await this.authService.register(dto);
  
    // 2. Detect if client is mobile
    const isMobile = req.headers['x-client-type'] === 'mobile';
  
    if (isMobile) {
      // 3. Generate tokens for mobile
      const ipAddress = req.ip || req.connection?.remoteAddress || '';
      const userAgent = req.headers['user-agent'] || '';
      const tokens = await this.authService.generateToken(
        user,
        ipAddress,
        userAgent,
        true // or your policy param
      );
  
      setAuthCookies(res, {
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token,
        refresh_token_id: tokens.refresh_token_id,
      }, this.configService);
  
      return successResponse('Kayıt başarılı.', {
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token,
        refresh_token_id: tokens.refresh_token_id,
        user: tokens.user,
      });
    } else {
      // Web: do not return tokens
      return successResponse('Kayıt başarılı. Lütfen e-posta adresinizi doğrulayın.', {
        message,
      });
    }
  }

  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post('login')
  @HttpCode(200)
  async login(
    @Res({ passthrough: true }) res: Response,
    @Req() req: ExpressRequest,
    @Body() dto: LoginDto
  ) {
    return this.authService.login(req, res, dto);
  }

  @Post('refresh')
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @HttpCode(200)
  async refresh(@Req() req: ExpressRequest, @Res({ passthrough: true }) res: Response) {
    return this.authService.refreshTokens(req, res);
  }

  @UseGuards(JwtAuthGuard)
  @Post('logout')
  @HttpCode(200)
  async logout(@Req() req: ExpressRequest, @Res({ passthrough: true }) res: Response) {
    const refreshTokenId = req.cookies?.['refresh_token_id'];
    return this.authService.logout(res, refreshTokenId ? Number(refreshTokenId) : undefined);
  }

  @Post('resend-verification')
  async resendVerification(@Body() dto: ResendVerificationEmailDto) {
    const result = await this.authService.resendVerificationEmail(dto);
    return successResponse('Doğrulama e-postası tekrar gönderildi.', result);
  }

  @Post('forgot-password')
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    const result = await this.authService.sendResetPasswordLink(dto.email);
    return successResponse('Şifre sıfırlama linki gönderildi.', result);
  }

  @Post('reset-password')
  async resetPassword(@Body() dto: ResetPasswordDto, @Req() req: ExpressRequest) {
    const result = await this.authService.resetPassword(dto, req);
    return successResponse('Şifre sıfırlama işlemi başarılı.', result);
  }

  @Get('verify-email')
  async verifyEmail(@Query('token') token: string) {
    return this.authService.verifyEmail(token);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  async getProfile(@Request() req: AuthenticatedRequest) {
    const { sub: id, email, role, isVerified } = req.user;

    this.logger.log('🔥 me endpoint çalıştı');
  
    const user = await this.userRepository.findOne({
      where: { id },
      relations: ['renterProfile', 'hostProfile'],
      select: {
        id: true,
        firstName: true,
        middleName: true,
        lastName: true,
        isRenter: true,
        isHost: true,
        isIdentityVerified: true,
        isLicenceVerified: true,
        phoneNumber: true,
        country: true,
        city: true,
        renterProfile: {
          licenseStatus: true,
          profilePhotoUrl: true,
        },
        hostProfile: {
          identityStatus: true,
          profilePhotoUrl: true,
          hostName: true,
        },
      },
    });
  
    if (!user) {
      throw new UnauthorizedException('Kullanıcı bulunamadı.');
    }

    const responsePayload = {
      id,     
      email,     
      role,    
      isVerified,
      isHost: user.isHost,
      isRenter: user.isRenter,
      isIdentityVerified: user.isIdentityVerified,
      isLicenceVerified: user.isLicenceVerified,
      firstName: user.firstName,
      middleName: user.middleName,
      lastName: user.lastName,
      phoneNumber: user.phoneNumber,
      country: user.country,
      city: user.city,
      renterProfile: user.renterProfile ?? null,
      hostProfile: user.hostProfile ?? null,
      hostName: user.hostProfile?.hostName ?? null,
    };
  
    return successResponse('Profil bilgileri başarıyla getirildi.', {
      user: responsePayload,
    });
  }

  @UseGuards(JwtAuthGuard)
  @Post('change-password')
  async changePassword(
    @Body() dto: ChangePasswordDto,
    @Req() req: AuthenticatedRequest,
  ) {
    const result = await this.authService.changePassword(req.user.sub, dto);
    return successResponse('Şifre güncellendi.', result);
  }

  @MessagePattern({ cmd: 'auth:is-renter' })
  async isRenter(userId: number) {
    const user = await this.authService.findById(userId);
    return !!user?.isRenter;
  }

  @UseGuards(JwtAuthGuard)
  @Patch('/update-email')
  async updateEmail(@Req() req: AuthenticatedRequest, @Body() body: { email: string }) {
    return this.authService.updateEmail(req.user.sub, body.email);
  }

  @UseGuards(JwtAuthGuard)
  @Patch('/update-phone')
  async updatePhone(@Req() req: AuthenticatedRequest, @Body() body: { phone: string }) {
    return this.authService.updatePhone(req.user.sub, body.phone);
  }

  @UseGuards(JwtAuthGuard, HostFlagGuard)
  @IsHost()
  @Get('/host-profile/me')
  async getHostProfile(@Req() req: AuthenticatedRequest) {
    const userId = req.user.sub;

    const hostProfile = await this.hostProfileRepo.findOne({
      where: { id: userId },
      select: [
        'hostName',
        'profilePhotoUrl',
        'totalEarnings',
        'totalTrips',
        'identityStatus',
        'identityRejectReason',
        'isBankInfoFilled',
        'averageRating',
        'reviewCount',
      ],
    });

    if (!hostProfile) {
      throw new NotFoundException('Host profili bulunamadı.');
    }

    return successResponse('Profil başarıyla getirildi', hostProfile);
  }

  @UseGuards(JwtAuthGuard, RenterFlagGuard)
  @IsRenter()
  @Get('/renter-profile/me')
  async getRenterProfile(@Req() req: AuthenticatedRequest) {
    const userId = req.user.sub;

    const renterProfile = await this.renterProfileRepo.findOne({
      where: { id: userId },
      select: [
        'licenseStatus',
        'profilePhotoUrl',
        'licenseRejectReason',
      ],
    });

    if (!renterProfile) {
      throw new NotFoundException('Renter profili bulunamadı.');
    }

    return successResponse('Profil başarıyla getirildi', renterProfile);
  }

  @UseGuards(JwtAuthGuard)
  @Get('favorites')
  async getFavorites(@Req() req: AuthenticatedRequest) {
    return this.authService.getUserFavorites(req.user.sub);
  }

  @UseGuards(JwtAuthGuard)
  @Post('favorites/:vehicleId')
  async addFavorite(@Req() req: AuthenticatedRequest, @Param('vehicleId') vehicleId: string) {
    return this.authService.addFavoriteVehicle(req.user.sub, parseInt(vehicleId));
  }

  @UseGuards(JwtAuthGuard)
  @Delete('favorites/:vehicleId')
  async removeFavorite(@Req() req: AuthenticatedRequest, @Param('vehicleId') vehicleId: string) {
    return this.authService.removeFavoriteVehicle(req.user.sub, parseInt(vehicleId));
  }
}
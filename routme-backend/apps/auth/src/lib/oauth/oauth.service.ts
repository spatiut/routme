import { Injectable, BadRequestException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../../app/entities/user.entity';
import { MfaSettings } from '../mfa/mfa.entity';
import { Role } from '../enum/role.enum';
import * as crypto from 'crypto';

export interface OAuthProfile {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  picture?: string;
  provider: string;
}

export interface OAuthTokenResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type: string;
}

@Injectable()
export class OAuthService {
  constructor(
    private readonly configService: ConfigService,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(MfaSettings)
    private readonly mfaRepo: Repository<MfaSettings>,
  ) {}

  async handleOAuthCallback(
    provider: string,
    code: string,
    state: string,
  ): Promise<{ user: User; isNewUser: boolean }> {
    // Verify state parameter to prevent CSRF attacks
    if (!this.verifyOAuthState(state)) {
      throw new BadRequestException('Invalid OAuth state');
    }

    let profile: OAuthProfile;

    switch (provider) {
      case 'google':
        profile = await this.getGoogleProfile(code);
        break;
      case 'facebook':
        profile = await this.getFacebookProfile(code);
        break;
      case 'apple':
        profile = await this.getAppleProfile(code);
        break;
      default:
        throw new BadRequestException(`Unsupported OAuth provider: ${provider}`);
    }

    // Find or create user
    let user = await this.userRepo.findOne({
      where: { email: profile.email },
    });

    let isNewUser = false;

    if (!user) {
      // Create new user
      user = this.userRepo.create({
        email: profile.email,
        firstName: profile.firstName || '',
        lastName: profile.lastName || '',
        isVerified: true, // OAuth users are pre-verified
        password: this.generateRandomPassword(), // Generate random password for OAuth users
        role: Role.USER,
        isOAuthUser: true,
        oAuthProvider: provider,
        oAuthId: profile.id,
      });

      user = await this.userRepo.save(user);
      isNewUser = true;

      // Create MFA settings for the new user
      await this.mfaRepo.save(
        this.mfaRepo.create({
          userId: user.id,
          isEnabled: false,
          method: 'totp',
        })
      );
    } else {
      // Update existing user's OAuth info
      if (!user.isOAuthUser) {
        user.isOAuthUser = true;
        user.oAuthProvider = provider;
        user.oAuthId = profile.id;
        await this.userRepo.save(user);
      }
    }

    return { user, isNewUser };
  }

  async linkOAuthAccount(
    userId: number,
    provider: string,
    code: string,
    state: string,
  ): Promise<void> {
    if (!this.verifyOAuthState(state)) {
      throw new BadRequestException('Invalid OAuth state');
    }

    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) {
      throw new BadRequestException('User not found');
    }

    let profile: OAuthProfile;

    switch (provider) {
      case 'google':
        profile = await this.getGoogleProfile(code);
        break;
      case 'facebook':
        profile = await this.getFacebookProfile(code);
        break;
      case 'apple':
        profile = await this.getAppleProfile(code);
        break;
      default:
        throw new BadRequestException(`Unsupported OAuth provider: ${provider}`);
    }

    // Check if this OAuth account is already linked to another user
    const existingUser = await this.userRepo.findOne({
      where: { oAuthId: profile.id, oAuthProvider: provider },
    });

    if (existingUser && existingUser.id !== userId) {
      throw new BadRequestException('This OAuth account is already linked to another user');
    }

    // Link OAuth account
    user.isOAuthUser = true;
    user.oAuthProvider = provider;
    user.oAuthId = profile.id;

    await this.userRepo.save(user);
  }

  async unlinkOAuthAccount(userId: number, provider: string): Promise<void> {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) {
      throw new BadRequestException('User not found');
    }

    if (user.oAuthProvider === provider) {
      user.isOAuthUser = false;
      user.oAuthProvider = undefined;
      user.oAuthId = undefined;
      await this.userRepo.save(user);
    }
  }

  async generateOAuthState(): Promise<string> {
    const state = crypto.randomBytes(32).toString('hex');
    // In production, you'd store this in Redis with expiration
    return state;
  }

  private verifyOAuthState(state: string): boolean {
    // In production, verify against stored state in Redis
    // For now, just check if it's a valid hex string
    return /^[a-f0-9]{64}$/.test(state);
  }

  private async getGoogleProfile(code: string): Promise<OAuthProfile> {
    // Exchange code for access token
    const tokenResponse = await this.exchangeGoogleCode(code);
    
    // Get user profile from Google
    const profileResponse = await fetch(
      `https://www.googleapis.com/oauth2/v2/userinfo?access_token=${tokenResponse.access_token}`
    );

    if (!profileResponse.ok) {
      throw new UnauthorizedException('Failed to get Google profile');
    }

    const profile = await profileResponse.json() as any;

    return {
      id: profile.id,
      email: profile.email,
      firstName: profile.given_name,
      lastName: profile.family_name,
      picture: profile.picture,
      provider: 'google',
    };
  }

  private async getFacebookProfile(code: string): Promise<OAuthProfile> {
    // Exchange code for access token
    const tokenResponse = await this.exchangeFacebookCode(code);
    
    // Get user profile from Facebook
    const profileResponse = await fetch(
      `https://graph.facebook.com/me?fields=id,email,first_name,last_name,picture&access_token=${tokenResponse.access_token}`
    );

    if (!profileResponse.ok) {
      throw new UnauthorizedException('Failed to get Facebook profile');
    }

    const profile = await profileResponse.json() as any;

    return {
      id: profile.id,
      email: profile.email,
      firstName: profile.first_name,
      lastName: profile.last_name,
      picture: profile.picture?.data?.url,
      provider: 'facebook',
    };
  }

  private async getAppleProfile(code: string): Promise<OAuthProfile> {
    // Apple OAuth implementation would go here
    // This is more complex due to Apple's JWT-based approach
    throw new BadRequestException('Apple OAuth not yet implemented');
  }

  private async exchangeGoogleCode(code: string): Promise<OAuthTokenResponse> {
    const clientId = this.configService.get('GOOGLE_CLIENT_ID');
    const clientSecret = this.configService.get('GOOGLE_CLIENT_SECRET');
    const redirectUri = this.configService.get('GOOGLE_REDIRECT_URI');

    const response = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    });

    if (!response.ok) {
      throw new UnauthorizedException('Failed to exchange Google code');
    }

    return (await response.json()) as OAuthTokenResponse;
  }

  private async exchangeFacebookCode(code: string): Promise<OAuthTokenResponse> {
    const clientId = this.configService.get('FACEBOOK_CLIENT_ID');
    const clientSecret = this.configService.get('FACEBOOK_CLIENT_SECRET');
    const redirectUri = this.configService.get('FACEBOOK_REDIRECT_URI');

    const response = await fetch('https://graph.facebook.com/v12.0/oauth/access_token', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
      }),
    });

    if (!response.ok) {
      throw new UnauthorizedException('Failed to exchange Facebook code');
    }

    return (await response.json()) as OAuthTokenResponse;
  }

  private generateRandomPassword(): string {
    return crypto.randomBytes(32).toString('hex');
  }

  getOAuthUrl(provider: string, state: string): string {
    switch (provider) {
      case 'google':
        const googleClientId = this.configService.get('GOOGLE_CLIENT_ID');
        const googleRedirectUri = this.configService.get('GOOGLE_REDIRECT_URI');
        return `https://accounts.google.com/o/oauth2/v2/auth?` +
          `client_id=${googleClientId}&` +
          `redirect_uri=${encodeURIComponent(googleRedirectUri)}&` +
          `scope=openid%20email%20profile&` +
          `response_type=code&` +
          `state=${state}`;
      
      case 'facebook':
        const facebookClientId = this.configService.get('FACEBOOK_CLIENT_ID');
        const facebookRedirectUri = this.configService.get('FACEBOOK_REDIRECT_URI');
        return `https://www.facebook.com/v12.0/dialog/oauth?` +
          `client_id=${facebookClientId}&` +
          `redirect_uri=${encodeURIComponent(facebookRedirectUri)}&` +
          `scope=email,public_profile&` +
          `response_type=code&` +
          `state=${state}`;
      
      default:
        throw new BadRequestException(`Unsupported OAuth provider: ${provider}`);
    }
  }
}

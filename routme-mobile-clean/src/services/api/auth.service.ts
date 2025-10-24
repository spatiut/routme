import AsyncStorage from '@react-native-async-storage/async-storage';
import { ApiClient } from './client';
import {
  LoginRequest,
  RegisterRequest,
  AuthResponse,
  User,
  RefreshTokenRequest,
  ApiResponse,
  ChangePasswordRequest,
  ResetPasswordRequest,
  ApiAuthResponse,
  Vehicle,
  FavoriteVehicle,
} from './types';
import { logger } from '../logger';

export class AuthService {
  private static instance: AuthService;
  private readonly client: ApiClient;
  private readonly USER_KEY = '@routme/user';
  private readonly TOKEN_KEY = '@routme/token';
  private readonly REFRESH_TOKEN_KEY = '@routme/refresh_token';
  private readonly REFRESH_TOKEN_ID_KEY = '@routme/refresh_token_id';
  private constructor(client: ApiClient) {
    this.client = client;
  }

  public static getInstance(client: ApiClient): AuthService {
    if (!AuthService.instance) {
      AuthService.instance = new AuthService(client);
    }
    return AuthService.instance;
  }

  public async login(email: string, password: string): Promise<AuthResponse> {
    try {
      logger.info('Attempting user login', { email });
      const response = await this.client.post<ApiResponse<ApiAuthResponse>>('/auth/login', {
        email,
        password,
      });

      if (!response.data?.access_token) {
        logger.error('Login failed: Invalid response format', new Error('Invalid response format'), {
          responseData: response.data
        });
        throw new Error('Giriş işlemi başarısız oldu. Lütfen bilgilerinizi kontrol edin.');
      }

      const authData = response.data;
      const authResponse: AuthResponse = {
        token: authData.access_token,
        refreshToken: authData.refresh_token,
        refreshTokenId: Number(authData.refresh_token_id),
        user: authData.user
      };

      await this.setAuthData(authResponse);
      await this.setUserData(authData.user);
      
      logger.info('User login successful', {
        userId: authData.user.id,
        userEmail: authData.user.email
      });
      return authResponse;
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      logger.error('Login failed with error', err, {
        errorType: err.name,
        errorMessage: err.message,
        errorStack: err.stack
      });
      throw new Error('Giriş yapılamadı. Lütfen e-posta ve şifrenizi kontrol edin.');
    }
  }

  public async register(userData: RegisterRequest): Promise<AuthResponse> {
    try {
      logger.info('Attempting user registration', {
        email: userData.email,
        name: userData.firstName + ' ' + userData.lastName
      });
      const response = await this.client.post<ApiResponse<ApiAuthResponse>>('/auth/register', userData);

      if (!response.data?.access_token) {
        logger.error('Registration failed: Invalid response format', new Error('Invalid response format'), {
          responseData: response.data
        });
        throw new Error('Kayıt işlemi başarısız oldu. Lütfen bilgilerinizi kontrol edin.');
      }

      const authData = response.data;
      const authResponse: AuthResponse = {
        token: authData.access_token,
        refreshToken: authData.refresh_token,
        refreshTokenId: Number(authData.refresh_token_id),
        user: authData.user
      };
      await this.setAuthData(authResponse);
      await this.setUserData(authData.user);
      logger.info('User registration successful', {
        userId: authData.user.id,
        userEmail: authData.user.email
      });
      return authResponse;
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      logger.error('Registration failed with error', err, {
        errorType: err.name,
        errorMessage: err.message,
        errorStack: err.stack
      });
      throw new Error('Kayıt işlemi başarısız oldu. Lütfen bilgilerinizi kontrol edin ve tekrar deneyin.');
    }
  }

  public async logout(): Promise<void> {
    try {
      logger.info('Attempting user logout');
      await this.client.post('/auth/logout');
      logger.info('User logged out successfully');
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      logger.error('Logout failed with error', err, {
        errorType: err.name,
        errorMessage: err.message,
        errorStack: err.stack
      });
      // Don't throw error on logout failure, just log it
      logger.warn('Continuing with local logout despite server error');
    } finally {
      await this.clearAuthData();
    }
  }

  public async getCurrentUser(): Promise<User | null> {
    const token = await AsyncStorage.getItem(this.TOKEN_KEY);
    if (!token) {
      logger.info('No token found, skipping /auth/me and refresh');
      return null;
    }
  
    try {
      logger.info('Fetching current user data');
      const response = await this.client.get<ApiResponse<{ user: User }>>('/auth/me');
      const userData = response.data.user;
      await this.setUserData(userData);
      logger.info('Current user data fetched successfully', {
        userId: userData.id,
        userEmail: userData.email
      });
      return userData;
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      logger.error('Failed to fetch current user', err, {
        errorType: err.name,
        errorMessage: err.message,
        errorStack: err.stack
      });
      throw new Error('Kullanıcı bilgileri alınamadı. Lütfen tekrar giriş yapın.');
    }
  }

  public async updateProfile(userData: Partial<User>): Promise<User> {
    try {
      logger.info('Attempting to update user profile', {
        userId: userData.id,
        updateFields: Object.keys(userData)
      });
      const response = await this.client.put<ApiResponse<User>>('/auth/profile', userData);

      if (!response.data) {
        logger.error('Profile update failed: Invalid response format', new Error('Invalid response format'), {
          responseData: response.data
        });
        throw new Error('Profil güncelleme işlemi başarısız oldu. Lütfen bilgilerinizi kontrol edin.');
      }

      logger.info('User profile updated successfully', {
        userId: response.data.id,
        updatedFields: Object.keys(userData)
      });
      await this.setUserData(response.data);
      return response.data;
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      logger.error('Profile update failed with error', err, {
        errorType: err.name,
        errorMessage: err.message,
        errorStack: err.stack
      });
      throw new Error('Profil güncellenemedi. Lütfen bilgilerinizi kontrol edin ve tekrar deneyin.');
    }
  }

  public async changePassword(data: ChangePasswordRequest): Promise<void> {
    try {
      await this.client.post('/auth/change-password', data);
      logger.success('Password changed successfully');
    } catch (e) {
      logger.warn('changePassword failed', e instanceof Error ? e : new Error(String(e)));
      throw e;
    }
  }

  public async forgotPassword(email: string): Promise<void> {
    try {
      await this.client.post('/auth/forgot-password', { email });
      logger.info('Password reset email sent', { email });
    } catch (e) {
      logger.warn('forgotPassword failed', e instanceof Error ? e : new Error(String(e)));
      throw e;
    }
  }

  public async resetPassword(data: ResetPasswordRequest): Promise<void> {
    try {
      await this.client.post('/auth/reset-password', data);
      logger.success('Password reset successful');
    } catch (e) {
      logger.warn('resetPassword failed', e instanceof Error ? e : new Error(String(e)));
      throw e;
    }
  }

  public async verifyEmail(token: string): Promise<void> {
    try {
      await this.client.post('/auth/verify-email', { token });
      logger.success('Email verified successfully');
    } catch (e) {
      logger.warn('verifyEmail failed', e instanceof Error ? e : new Error(String(e)));
      throw e;
    }
  }

  public async resendVerification(email: string): Promise<void> {
    try {
      await this.client.post('/auth/resend-verification', { email });
      logger.info('Verification email resent', { email });
    } catch (e) {
      logger.warn('resendVerification failed', e instanceof Error ? e : new Error(String(e)));
      throw e;
    }
  }

  public async isAuthenticated(): Promise<boolean> {
    const token = await AsyncStorage.getItem(this.TOKEN_KEY);
    return !!token;
  }

  public async getUser(userId: string): Promise<User | null> {
    try {
      const response = await this.client.get<ApiResponse<User>>(`/users/${userId}`);
      if (!response.data) {
        throw new Error('Geçersiz kullanıcı yanıtı');
      }
      logger.info('User retrieved', { userId });
      return response.data;
    } catch (e) {
      logger.warn('getUser error', e instanceof Error ? e : new Error(String(e)));
      return null;
    }
  }

  public async registerWithPhone(phoneNumber: string): Promise<void> {
    try {
      logger.info('Attempting phone registration', {
        phone: phoneNumber
      });
      await this.client.post<ApiResponse<void>>('/auth/register/phone', { phone: phoneNumber });
      logger.info('Phone registration successful', {
        phone: phoneNumber
      });
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      logger.error('Phone registration failed with error', err, {
        errorType: err.name,
        errorMessage: err.message,
        errorStack: err.stack
      });
      throw new Error('Phone registration failed. Please check your phone number and try again.');
    }
  }

  public async verifyPhoneCode(code: string): Promise<AuthResponse> {
    try {
      logger.info('Attempting phone verification', {
        code
      });
      const response = await this.client.post<ApiResponse<ApiAuthResponse>>('/auth/verify/phone', { code });

      if (!response.data?.access_token) {
        logger.error('Phone verification failed: Invalid response format', new Error('Invalid response format'), {
          responseData: response.data
        });
        throw new Error('Phone verification failed. Please check your code and try again.');
      }

      const authData = response.data;
      const authResponse: AuthResponse = {
        token: authData.access_token,
        refreshToken: authData.refresh_token,
        refreshTokenId: Number(authData.refresh_token_id),
        user: authData.user
      };
      await this.setAuthData(authResponse);
      await this.setUserData(authData.user);
      logger.info('Phone verification successful', {
        userId: authData.user.id,
        userPhone: authData.user.phoneNumber
      });
      return authResponse;
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      logger.error('Phone verification failed with error', err, {
        errorType: err.name,
        errorMessage: err.message,
        errorStack: err.stack
      });
      throw new Error('Phone verification failed. Please check your code and try again.');
    }
  }

  public async getHostProfile(): Promise<{
    hostName: string;
    profilePhotoUrl?: string;
    totalEarnings: number;
    totalTrips: number;
    identityStatus: 'pending' | 'approved' | 'rejected';
    identityRejectReason?: string;
    isBankInfoFilled: boolean;
    averageRating: number;
    reviewCount: number;
  }> {
    const response = await this.client.get<ApiResponse<{
      hostName: string;
      profilePhotoUrl?: string;
      totalEarnings: number;
      totalTrips: number;
      identityStatus: 'pending' | 'approved' | 'rejected';
      identityRejectReason?: string;
      isBankInfoFilled: boolean;
      averageRating: number;
      reviewCount: number;
    }>>('auth/host-profile/me');
    return response.data;
  }

  public async getFavorites(): Promise<FavoriteVehicle[]> {
    try {
      const response = await this.client.get<ApiResponse<FavoriteVehicle[]>>('/auth/favorites');
      console.log('Auth service response:', response);
      
      // Handle case where response is directly an array
      if (Array.isArray(response)) {
        return response;
      }
      
      // Handle case where response has data property
      if (response?.data && Array.isArray(response.data)) {
        return response.data;
      }
      
      console.error('Invalid response format:', response);
      return [];
    } catch (error) {
      logger.error('Failed to fetch favorites', error instanceof Error ? error : new Error(String(error)));
      throw error;
    }
  }

  public async addFavorite(vehicleId: number): Promise<void> {
    try {
      await this.client.post<ApiResponse<void>>(`/auth/favorites/${vehicleId}`);
    } catch (error) {
      logger.error('Failed to add favorite', error instanceof Error ? error : new Error(String(error)));
      throw error;
    }
  }

  public async removeFavorite(vehicleId: number): Promise<void> {
    try {
      await this.client.delete<ApiResponse<void>>(`/auth/favorites/${vehicleId}`);
    } catch (error) {
      logger.error('Failed to remove favorite', error instanceof Error ? error : new Error(String(error)));
      throw error;
    }
  }

  private async setUserData(user: User): Promise<void> {
    if (!user) {
      throw new Error('Geçersiz kullanıcı verisi');
    }
    await AsyncStorage.setItem(this.USER_KEY, JSON.stringify(user));
  }

  private async clearAuthData(): Promise<void> {
    await AsyncStorage.multiRemove([this.USER_KEY, this.TOKEN_KEY, this.REFRESH_TOKEN_KEY]);
  }

  private async setAuthData(authData: AuthResponse): Promise<void> {
    if (!authData.token || !authData.refreshToken) {
      throw new Error('Geçersiz kimlik doğrulama verisi');
    }
  
    const items: [string, string][] = [
      [this.TOKEN_KEY, authData.token],
      [this.REFRESH_TOKEN_KEY, authData.refreshToken],
    ];
  
    if (authData.refreshTokenId) {
      items.push([this.REFRESH_TOKEN_ID_KEY, authData.refreshTokenId.toString()]);
    }
  
    await AsyncStorage.multiSet(items);
  }
}
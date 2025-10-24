// src/services/client.ts

import axios, {
    AxiosInstance,
    AxiosRequestConfig,
    AxiosError,
    AxiosResponse,
  } from 'axios';
  import AsyncStorage from '@react-native-async-storage/async-storage';
  import NetInfo from '@react-native-community/netinfo';
  import { env } from '../../config/env';
  import { ApiClientConfig, ApiResponse } from './types';
  import { logger } from '../logger';
  
  export class ApiClient {
    private axiosInstance: AxiosInstance;
    private refreshTokenPromise: Promise<string> | null = null;
    private isRefreshing = false;
    private refreshSubscribers: ((token: string) => void)[] = [];
  
    private readonly TOKEN_KEY = '@routme/token';
    private readonly REFRESH_TOKEN_KEY = '@routme/refresh_token';
    private readonly REFRESH_TOKEN_ID_KEY = '@routme/refresh_token_id';
  
    constructor(config: ApiClientConfig) {
      this.axiosInstance = axios.create({
        baseURL: config.baseURL,
        timeout: config.timeout || 10000,
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          'X-Client-Type': 'mobile',
          ...config.headers,
        },
      });
  
      this.setupInterceptors();
    }
  
    private async checkNetworkConnection(): Promise<void> {
      const netInfo = await NetInfo.fetch();
      if (!netInfo.isConnected) {
        logger.error('Network connection check failed', new Error('No network connection'), {
          connectionType: netInfo.type,
          isConnected: netInfo.isConnected,
          isInternetReachable: netInfo.isInternetReachable
        });
        throw new Error('İnternet bağlantısı bulunamadı. Lütfen bağlantınızı kontrol edin.');
      }
      logger.info('Network connection available', { 
        type: netInfo.type,
        isInternetReachable: netInfo.isInternetReachable,
        details: netInfo.details
      });
    }
  
    private async getAuthToken(): Promise<string | null> {
      return AsyncStorage.getItem(this.TOKEN_KEY);
    }
  
    private async clearTokens(): Promise<void> {
      await Promise.all([
        AsyncStorage.removeItem(this.TOKEN_KEY),
        AsyncStorage.removeItem(this.REFRESH_TOKEN_KEY),
        AsyncStorage.removeItem(this.REFRESH_TOKEN_ID_KEY),
      ]);
    }
  
    private async getRefreshToken(): Promise<string | null> {
      return AsyncStorage.getItem(this.REFRESH_TOKEN_KEY);
    }
  
    private async getRefreshTokenId(): Promise<string | null> {
      return AsyncStorage.getItem(this.REFRESH_TOKEN_ID_KEY);
    }
  
    private async refreshAuthToken(): Promise<string> {
      if (this.isRefreshing) {
        logger.info('Token refresh already in progress, waiting for completion');
        return this.refreshTokenPromise!;
      }
  
      this.isRefreshing = true;
      this.refreshTokenPromise = (async () => {
        try {
          const refreshToken = await this.getRefreshToken();
          const refreshTokenId = await this.getRefreshTokenId();
  
          if (!refreshToken || !refreshTokenId) {
            logger.warn('Token refresh failed: Missing refresh token or refresh token ID', {
              hasRefreshToken: !!refreshToken,
              hasRefreshTokenId: !!refreshTokenId
            });
            throw new Error('Oturum bilgileri bulunamadı. Lütfen tekrar giriş yapın.');
          }
  
          logger.info('Attempting to refresh authentication token', {
            refreshTokenId: refreshTokenId
          });
  
          // Create a temporary axios instance for auth service (port 4000)
          const authAxios = axios.create({
            baseURL: env.API_URL, // This points to port 4000 (auth service)
            timeout: 10000,
            headers: {
              Accept: 'application/json',
              'Content-Type': 'application/json',
              'X-Client-Type': 'mobile',
              'X-Environment': env.ENV,
              'X-App-Version': env.VERSION,
            },
          });
  
          // Send tokens in headers instead of body
          const res = await authAxios.post<ApiResponse<{
            access_token: string;
            refresh_token: string;
            refresh_token_id: number;
            user: any;
          }>>('/auth/refresh', {}, {
            headers: {
              'Authorization': `Bearer ${refreshToken}`,
              'x-refresh-token-id': refreshTokenId
            }
          });
  
          if (!res.data?.data?.access_token) {
            logger.error('Token refresh failed: Invalid response format', new Error('Invalid response format'), {
              responseData: this.sanitizeData(res.data)
            });
            throw new Error('Token yenileme işlemi başarısız oldu. Lütfen tekrar giriş yapın.');
          }
  
          // Store new tokens with proper error handling
          try {
            await Promise.all([
              AsyncStorage.setItem(this.TOKEN_KEY, res.data.data.access_token),
              AsyncStorage.setItem(this.REFRESH_TOKEN_KEY, res.data.data.refresh_token),
              AsyncStorage.setItem(this.REFRESH_TOKEN_ID_KEY, res.data.data.refresh_token_id.toString())
            ]);
            
            logger.info('Token refresh successful', {
              newRefreshTokenId: res.data.data.refresh_token_id,
              tokenExpiry: '15 minutes'
            });
          } catch (storageError) {
            logger.error('Failed to store refreshed tokens', storageError instanceof Error ? storageError : new Error(String(storageError)));
            throw new Error('Token yenileme işlemi başarısız oldu. Lütfen tekrar giriş yapın.');
          }
          
          return res.data.data.access_token;
        } catch (err) {
          const error = err instanceof Error ? err : new Error(String(err));
          logger.error('Token refresh failed with error', error, {
            errorType: error.name,
            errorMessage: error.message,
            errorStack: error.stack
          });
          
          // Only clear tokens if it's a real authentication error
          if (error.message.includes('401') || error.message.includes('Oturum')) {
            await this.clearTokens();
          }
          
          throw new Error('Oturum süresi doldu. Lütfen tekrar giriş yapın.');
        } finally {
          this.isRefreshing = false;
          this.refreshTokenPromise = null;
        }
      })();
  
      return this.refreshTokenPromise;
    }
  
    private setupInterceptors() {
      this.axiosInstance.interceptors.request.use(
        async (config) => {
          await this.checkNetworkConnection();
  
          const token = await this.getAuthToken();
          if (token) {
            config.headers.Authorization = `Bearer ${token}`;
          } else {
            // If no token and not an auth endpoint, log warning
            if (!config.url?.includes('/auth/')) {
              logger.warn('No auth token found for protected endpoint', {
                url: config.url,
                method: config.method
              });
            }
          }
  
          config.headers['X-Environment'] = env.ENV;
          config.headers['X-App-Version'] = env.VERSION;
          
          logger.info('API Request', {
            method: config.method?.toUpperCase(),
            url: config.url,
            baseURL: config.baseURL,
            headers: this.sanitizeHeaders(config.headers),
            data: this.sanitizeData(config.data)
          });
          
          return config;
        },
        (error) => {
          logger.error('API Request Error', error);
          return Promise.reject(error);
        }
      );
  
      this.axiosInstance.interceptors.response.use(
        (response: AxiosResponse) => {
          // Log the full response data with expanded objects
          const responseData = this.sanitizeData(response.data);
          logger.info('API Response', {
            status: response.status,
            url: response.config.url,
            data: responseData,
            // Log user data separately if it exists
            user: responseData?.data?.user || responseData?.user
          });
  
          // Store tokens if they are in the response - with proper await
          const storeTokens = async () => {
            try {
              if (response.data?.data?.access_token) {
                await AsyncStorage.setItem(this.TOKEN_KEY, response.data.data.access_token);
              }
              if (response.data?.data?.refresh_token) {
                await AsyncStorage.setItem(this.REFRESH_TOKEN_KEY, response.data.data.refresh_token);
              }
              if (response.data?.data?.refresh_token_id) {
                await AsyncStorage.setItem(this.REFRESH_TOKEN_ID_KEY, response.data.data.refresh_token_id.toString());
              }
            } catch (error) {
              logger.error('Failed to store tokens from response', error instanceof Error ? error : new Error(String(error)));
            }
          };
          
          // Execute token storage without blocking response
          storeTokens();
  
          return response;
        },
        async (error: AxiosError) => {
          const isAuthError = error.response?.status === 401;
          const isRetry = (error.config as any)?.__isRetry;
          const isAuthEndpoint = error.config?.url?.includes('/auth/');
          const isMeEndpoint = error.config?.url?.includes('/auth/me');
  
          // Log error with expanded data
          const errorData = this.sanitizeData(error.response?.data);
          logger.error('API Response Error', error instanceof Error ? error : new Error(String(error)), {
            status: error.response?.status,
            url: error.config?.url,
            data: errorData,
            message: error.message,
            code: error.code,
            // Log user data separately if it exists in error response
            user: errorData?.data?.user || errorData?.user
          });
  
          // Handle /auth/me endpoint specifically
          if (isMeEndpoint && isAuthError && !isRetry) {
            try {
              const newToken = await this.refreshAuthToken();
              // Retry the /auth/me request with new token
              const retryConfig = {
                ...error.config,
                headers: {
                  ...error.config?.headers,
                  Authorization: `Bearer ${newToken}`
                }
              };
              return this.axiosInstance(retryConfig);
            } catch (refreshError) {
              logger.error('Token refresh failed for /auth/me', refreshError instanceof Error ? refreshError : new Error(String(refreshError)));
              await this.clearTokens();
              throw new Error('Giriş yapmadınız.');
            }
          }
  
          // Handle other endpoints
          if (isAuthError && !isRetry && !isAuthEndpoint) {
            try {
              const newToken = await this.refreshAuthToken();
              if (error.config) {
                (error.config as any).__isRetry = true;
                error.config.headers.Authorization = `Bearer ${newToken}`;
                return this.axiosInstance(error.config);
              }
            } catch (refreshError) {
              logger.error('Token refresh failed', refreshError instanceof Error ? refreshError : new Error(String(refreshError)));
              await this.clearTokens();
              throw new Error('Giriş yapmadınız.');
            }
          }
  
          if (!error.response) {
            throw new Error('Ağ hatası. Lütfen bağlantınızı kontrol edin.');
          }
  
          const message = this.getErrorMessage(error);
          throw new Error(message);
        }
      );
    }
  
    private getErrorMessage(error: AxiosError): string {
      if (error.response?.data) {
        const data = error.response.data as any;
        if (typeof data === 'object') {
          if (data.message) {
            return `${data.message} (${error.response.status})`;
          }
          if (data.data?.message) {
            return `${data.data.message} (${error.response.status})`;
          }
        }
      }
      return this.mapStatusToMessage(error.response?.status || 500);
    }
  
    private sanitizeHeaders(headers: any): any {
      if (!headers) return {};
      const sanitized = { ...headers };
      if (sanitized.Authorization) {
        sanitized.Authorization = 'Bearer [REDACTED]';
      }
      return sanitized;
    }
  
    private sanitizeData(data: any): any {
      if (!data) return undefined;
      const sensitiveFields = ['password', 'token', 'refreshToken', 'secret', 'key'];
      
      const sanitize = (obj: any): any => {
        if (!obj || typeof obj !== 'object') return obj;
        
        // Handle arrays
        if (Array.isArray(obj)) {
          return obj.map(item => sanitize(item));
        }
        
        const result = { ...obj };
        Object.keys(result).forEach(key => {
          if (sensitiveFields.includes(key)) {
            result[key] = '[REDACTED]';
          } else if (typeof result[key] === 'object') {
            result[key] = sanitize(result[key]);
          }
        });
        return result;
      };
      
      return sanitize(data);
    }
  
    private mapStatusToMessage(status: number): string {
      switch (status) {
        case 400:
          return 'Geçersiz istek. Lütfen gönderdiğiniz verileri kontrol edin.';
        case 401:
          return 'Oturum süresi doldu veya geçersiz. Lütfen tekrar giriş yapın.';
        case 403:
          return 'Bu işlem için yetkiniz bulunmuyor.';
        case 404:
          return 'İstenen içerik bulunamadı. Lütfen URL\'i kontrol edin.';
        case 500:
          return 'Sunucu hatası oluştu. Lütfen daha sonra tekrar deneyin.';
        default:
          return `Beklenmeyen bir hata oluştu (${status}). Lütfen daha sonra tekrar deneyin.`;
      }
    }
  
    public async get<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
      const res = await this.axiosInstance.get<T>(url, config);
      return res.data;
    }
  
    public async post<T>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
      const res = await this.axiosInstance.post<T>(url, data, config);
      return res.data;
    }
  
    public async put<T>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
      const res = await this.axiosInstance.put<T>(url, data, config);
      return res.data;
    }
  
    public async patch<T>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
      const res = await this.axiosInstance.patch<T>(url, data, config);
      return res.data;
    }
  
    public async delete<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
      const res = await this.axiosInstance.delete<T>(url, config);
      return res.data;
    }
  }
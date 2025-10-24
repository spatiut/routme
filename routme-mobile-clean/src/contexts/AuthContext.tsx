import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState, AppStateStatus } from 'react-native';
import { useRouter } from 'expo-router';
import { authService } from '@lib/serviceInstances';
import { User, LoginRequest, RegisterRequest, AuthResponse } from '@services/api/types';
import { logger } from '@services/logger';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  error: string | null;
  login: (credentials: LoginRequest) => Promise<void>;
  register: (data: RegisterRequest) => Promise<AuthResponse>;
  registerWithEmail: (email: string, password: string) => Promise<void>;
  registerWithPhone: (phoneNumber: string) => Promise<void>;
  verifyPhoneCode: (code: string) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (userData: Partial<User>) => Promise<void>;
  forgotPassword: (email: string) => Promise<void>;
  resetPassword: (token: string, newPassword: string) => Promise<void>;
  verifyEmail: (token: string) => Promise<void>;
  resendVerification: (email: string) => Promise<void>;
  clearError: () => void;
  getCurrentUser: () => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  getUser: (id: string) => Promise<User>;
  resendVerificationEmail: (email: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const initAuth = async () => {
      try {
        // 1. Kullanıcıyı local storage'dan yükle
        const rawUser = await AsyncStorage.getItem('@routme/user');
        const token = await AsyncStorage.getItem('@routme/token');
        const refreshToken = await AsyncStorage.getItem('@routme/refresh_token');
        const refreshTokenId = await AsyncStorage.getItem('@routme/refresh_token_id');
        
        logger.info('Auth initialization - stored data', {
          hasUser: !!rawUser,
          hasToken: !!token,
          hasRefreshToken: !!refreshToken,
          hasRefreshTokenId: !!refreshTokenId
        });
        
        if (rawUser) {
          const parsed = JSON.parse(rawUser);
          setUser(parsed);
          setIsAuthenticated(true);
          logger.info('User hydrated from storage', { userId: parsed?.id });
        }

        // 2. auth/me isteği atarak doğrulama yap
        const latestUser = await authService.getCurrentUser();
        if (latestUser) {
          setUser(latestUser);
          setIsAuthenticated(true);
          logger.info('User verified via auth/me', { userId: latestUser.id });
        }
      } catch (err) {
        setUser(null);
        setIsAuthenticated(false);
        logger.warn('Initial auth check failed', {
          message: err instanceof Error ? err.message : String(err),
        });
      } finally {
        setIsLoading(false);
      }
    };

    initAuth();
  }, []);

  const handleError = useCallback((err: any) => {
    const message = err instanceof Error ? err.message : String(err);
    logger.error('Auth error occurred', err);
    setError(message);
  }, []);

  const login = useCallback(async (credentials: LoginRequest) => {
    try {
      setIsLoading(true);
      setError(null);
      const res = await authService.login(credentials.email, credentials.password);
      
      try {
        // Fetch complete user data after login
        const completeUserData = await authService.getCurrentUser();
        setUser(completeUserData || res.user);
        setIsAuthenticated(true);
      } catch (fetchError: unknown) {
        logger.error('Failed to fetch user data after login', fetchError instanceof Error ? fetchError : new Error(String(fetchError)));
        // If we have the initial user data from login, use that
        if (res.user) {
          setUser(res.user);
          setIsAuthenticated(true);
        } else {
          throw fetchError;
        }
      }
    } catch (err) {
      handleError(err);
      setIsAuthenticated(false);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [handleError]);

  const register = useCallback(async (data: RegisterRequest) => {
    try {
      setIsLoading(true);
      setError(null);
      const res = await authService.register(data);
      
      try {
        // Don't try to fetch user data if email is not verified
        if (res.user && !res.user.isVerified) {
          setUser(res.user);
          setIsAuthenticated(false);
          return res;
        }
        // Only fetch complete user data if email is verified
        const completeUserData = await authService.getCurrentUser();
        setUser(completeUserData || res.user);
        setIsAuthenticated(true);
        return res;
      } catch (fetchError: unknown) {
        logger.error('Failed to fetch user data after registration', fetchError instanceof Error ? fetchError : new Error(String(fetchError)));
        // If we have the initial user data from registration, use that
        if (res.user) {
          setUser(res.user);
          setIsAuthenticated(false);
          return res;
        }
        throw fetchError;
      }
    } catch (err) {
      handleError(err);
      setIsAuthenticated(false);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [handleError]);

  const registerWithEmail = useCallback(async (email: string, password: string) => {
    try {
      setIsLoading(true);
      setError(null);
      const res = await authService.register({ email, password, firstName: '', lastName: '', isPolicyAccepted: false });
      // Fetch complete user data after registration
      const completeUserData = await authService.getCurrentUser();
      setUser(completeUserData || res.user);
      setIsAuthenticated(true);
    } catch (err) {
      handleError(err);
      setIsAuthenticated(false);
    } finally {
      setIsLoading(false);
    }
  }, [handleError]);

  const registerWithPhone = useCallback(async (phoneNumber: string) => {
    try {
      setIsLoading(true);
      setError(null);
      await authService.registerWithPhone(phoneNumber);
    } catch (err) {
      handleError(err);
    } finally {
      setIsLoading(false);
    }
  }, [handleError]);

  const verifyPhoneCode = useCallback(async (code: string) => {
    try {
      setIsLoading(true);
      setError(null);
      const res = await authService.verifyPhoneCode(code);
      
      try {
        if (res.user) {
          // Fetch complete user data after phone verification
          const completeUserData = await authService.getCurrentUser();
          setUser(completeUserData || res.user);
          setIsAuthenticated(true);
        }
      } catch (fetchError: unknown) {
        logger.error('Failed to fetch user data after phone verification', fetchError instanceof Error ? fetchError : new Error(String(fetchError)));
        // If we have the initial user data from verification, use that
        if (res.user) {
          setUser(res.user);
          setIsAuthenticated(true);
        } else {
          throw fetchError;
        }
      }
    } catch (err) {
      handleError(err);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [handleError]);

  const logout = useCallback(async () => {
    try {
      setIsLoading(true);
      await authService.logout();
    } catch (err) {
      logger.warn('Logout failed silently', { error: err instanceof Error ? err.message : String(err) });
    } finally {
      setUser(null);
      setIsAuthenticated(false);
      // Only clear auth-related data, not all AsyncStorage
      await AsyncStorage.multiRemove([
        '@routme/user',
        '@routme/token',
        '@routme/refresh_token',
        '@routme/refresh_token_id'
      ]);
      setIsLoading(false);
      router.replace('/profile' as any); // Navigate to profile after logout
    }
  }, [router]);

  const updateProfile = useCallback(async (userData: Partial<User>) => {
    try {
      setIsLoading(true);
      const updated = await authService.updateProfile(userData);
      setUser(updated);
    } catch (err) {
      handleError(err);
    } finally {
      setIsLoading(false);
    }
  }, [handleError]);

  const forgotPassword = useCallback(async (email: string) => {
    try {
      setIsLoading(true);
      await authService.forgotPassword(email);
    } catch (err) {
      handleError(err);
    } finally {
      setIsLoading(false);
    }
  }, [handleError]);

  const resetPassword = useCallback(async (token: string, newPassword: string) => {
    try {
      setIsLoading(true);
      await authService.resetPassword({ token, newPassword });
    } catch (err) {
      handleError(err);
    } finally {
      setIsLoading(false);
    }
  }, [handleError]);

  const verifyEmail = useCallback(async (token: string) => {
    try {
      setIsLoading(true);
      await authService.verifyEmail(token);
      setUser(prev => prev ? { ...prev, isEmailVerified: true } : prev);
    } catch (err) {
      handleError(err);
    } finally {
      setIsLoading(false);
    }
  }, [handleError]);

  const resendVerification = useCallback(async (email: string) => {
    try {
      setIsLoading(true);
      await authService.resendVerification(email);
    } catch (err) {
      handleError(err);
    } finally {
      setIsLoading(false);
    }
  }, [handleError]);

  const getCurrentUser = useCallback(async () => {
    try {
      const userData = await authService.getCurrentUser();
      if (userData) {
        setUser(userData);
        setIsAuthenticated(true);
        logger.info('User data refreshed', { userId: userData.id });
      } else {
        // Only clear user data if we're sure there's no valid token
        const hasToken = await authService.isAuthenticated();
        if (!hasToken) {
          setUser(null);
          setIsAuthenticated(false);
          logger.info('No valid token found, clearing user data');
        } else {
          logger.info('Token exists but user data fetch failed, keeping current state');
        }
      }
    } catch (err: unknown) {
      logger.error('Failed to refresh user data', err instanceof Error ? err : new Error(String(err)));
      
      // Don't immediately clear user data on error
      // Check if it's a 401 error specifically
      if (err instanceof Error && err.message.includes('401')) {
        logger.info('401 error received, clearing user data');
        setUser(null);
        setIsAuthenticated(false);
      } else {
        logger.info('Non-401 error, keeping current user state');
        // Keep current user state for network errors, etc.
      }
      
      throw err;
    }
  }, []);

  const changePassword = useCallback(async (currentPassword: string, newPassword: string) => {
    try {
      await authService.changePassword({ currentPassword, newPassword });
    } catch (err) {
      handleError(err);
      throw err;
    }
  }, [handleError]);

  const getUser = useCallback(async (id: string): Promise<User> => {
    const user = await authService.getUser(id);
    if (!user) throw new Error('User not found');
    return user;
  }, []);

  const clearError = () => setError(null);

  const resendVerificationEmail = async (email: string) => {
    try {
      await authService.resendVerification(email);
    } catch (error) {
      throw error;
    }
  };

  // Monitor app state changes
  useEffect(() => {
    const handleAppStateChange = async (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active' && isAuthenticated) {
        logger.info('App became active, validating tokens');
        try {
          // Validate tokens when app becomes active
          await getCurrentUser();
        } catch (error) {
          logger.warn('Token validation failed on app activation', {
            error: error instanceof Error ? error.message : String(error)
          });
          // Don't immediately logout, let the user continue
        }
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => subscription?.remove();
  }, [isAuthenticated, getCurrentUser]);

  const value: AuthContextType = useMemo(() => ({
    user,
    isLoading,
    isAuthenticated,
    error,
    login,
    register,
    registerWithEmail,
    registerWithPhone,
    verifyPhoneCode,
    logout,
    updateProfile,
    forgotPassword,
    resetPassword,
    verifyEmail,
    resendVerification,
    clearError,
    getCurrentUser,
    changePassword,
    getUser,
    resendVerificationEmail,
  }), [
    user,
    isLoading,
    isAuthenticated,
    error,
    login,
    register,
    registerWithEmail,
    registerWithPhone,
    verifyPhoneCode,
    logout,
    updateProfile,
    forgotPassword,
    resetPassword,
    verifyEmail,
    resendVerification,
    getCurrentUser,
    changePassword,
    getUser,
    resendVerificationEmail,
  ]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};

export const useProtectedRoute = (requiredRole?: User['role']) => {
  const { user, isAuthenticated, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      console.warn('Kullanıcı giriş yapmamış');
    }
    if (requiredRole && user?.role !== requiredRole) {
      console.warn('Kullanıcı gerekli role sahip değil');
    }
  }, [user, isAuthenticated, isLoading, requiredRole]);

  return { user, isAuthenticated, isLoading };
};
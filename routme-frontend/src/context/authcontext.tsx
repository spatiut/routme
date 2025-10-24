'use client';

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';

type Role = 'user' | 'admin' | 'superadmin';

type User = {
  id: number;
  email: string;
  role: Role;
  isVerified: boolean;
  firstName: string;
  middleName?: string;
  lastName: string;
  isRenter: boolean;
  isHost: boolean;
  phoneNumber: string;
  isIdentityVerified: boolean;
  isLicenceVerified: boolean;
  renterProfile?: {
    licenseStatus: 'PENDING' | 'APPROVED' | 'REJECTED';
    profilePhotoUrl?: string;
  };
  hostProfile?: {
    identityStatus: 'PENDING' | 'APPROVED' | 'REJECTED';
    profilePhotoUrl?: string;
  };
};

type AuthContextType = {
  user: User | null;
  loading: boolean;
  setUser: (user: User | null) => void;
  logout: () => void;
};

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  setUser: () => {},
  logout: () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const fetchUser = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/auth/me');
      console.log('fetchUser response:', res.data.data);
      setUser(res.data.data.user);
    } catch (err) {
      console.warn('fetchUser error:', err);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  const logout = useCallback(async () => {
    try {
      if (user?.role === 'admin' || user?.role === 'superadmin') {
        await api.post('/admin/logout');
      } else {
        await api.post('/auth/logout');
      }
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      localStorage.removeItem('isLoggedIn');
      setUser(null);
      router.push('/profile');
    }
  }, [router, user]);

  return (
    <AuthContext.Provider value={{ user, loading, setUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
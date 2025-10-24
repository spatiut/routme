'use client';

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
} from 'react';
import { useRouter } from 'next/navigation';
import adminApi from '@/lib/adminapi';

export type AdminUser = {
  id: number;
  email: string;
  role: 'admin' | 'superadmin';
};

type AdminAuthContextType = {
  admin: AdminUser | null;
  loading: boolean;
  setAdmin: (user: AdminUser | null) => void;
  logout: () => void;
};

const AdminAuthContext = createContext<AdminAuthContextType>({
  admin: null,
  loading: false,
  setAdmin: () => {},
  logout: () => {},
});

export function AdminAuthProvider({ children }: { children: React.ReactNode }) {
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const fetchAdmin = async () => {
      try {
        const res = await adminApi.get('/admin/me', {
            withCredentials: true,
          });
        setAdmin(res.data.data.user);
      } catch (err) {
        setAdmin(null);
        console.warn('Admin me endpoint hatası:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAdmin();
  }, []);

  const logout = useCallback(async () => {
    try {
      await adminApi.post('/admin/logout');
    } catch (err) {
      console.error('Admin logout error:', err);
    } finally {
      localStorage.removeItem('isAdminLoggedIn');
      setAdmin(null);
      router.push('/admin/login');
    }
  }, [router]);

  return (
    <AdminAuthContext.Provider value={{ admin, loading, setAdmin, logout }}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  return useContext(AdminAuthContext);
}
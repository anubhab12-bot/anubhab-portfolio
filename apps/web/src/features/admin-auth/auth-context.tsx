import type { AdminUserSessionDto } from '@portfolio/shared-types';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { ApiClientError, apiRequest, setCsrfToken } from '../../shared/api/http-client';

interface AuthContextValue {
  owner: AdminUserSessionDto | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [owner, setOwner] = useState<AdminUserSessionDto | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshSession = useCallback(async () => {
    try {
      const res = await apiRequest<{ data: AdminUserSessionDto }>('/admin/auth/session');
      setCsrfToken(res.data.csrfToken);
      setOwner(res.data);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        setCsrfToken(null);
        setOwner(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await apiRequest<{ data: AdminUserSessionDto }>('/admin/auth/login', {
      method: 'POST',
      body: { email, password },
    });
    setCsrfToken(res.data.csrfToken);
    setOwner(res.data);
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiRequest('/admin/auth/logout', { method: 'POST' });
    } finally {
      setCsrfToken(null);
      setOwner(null);
    }
  }, []);

  const value = useMemo(
    () => ({ owner, loading, login, logout, refreshSession }),
    [owner, loading, login, logout, refreshSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAdminAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAdminAuth must be used inside AdminAuthProvider');
  return ctx;
}

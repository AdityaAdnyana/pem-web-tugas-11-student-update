import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  api,
  refreshSession,
  setAccessToken,
  setAuthListener,
  type AuthResponse,
  type AuthUser,
} from '../lib/api';

interface AuthContextValue {
  user: AuthUser | null;
  accessToken: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setAuthListener((data) => {
      setToken(data?.accessToken ?? null);
      setUser(data?.user ?? null);
    });

    let cancelled = false;
    refreshSession()
      .then((data) => {
        if (!cancelled) {
          setToken(data.accessToken);
          setUser(data.user);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAccessToken(null);
          setToken(null);
          setUser(null);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  async function login(email: string, password: string) {
    const { data } = await api.post<AuthResponse>('/auth/login', { email, password });
    setAccessToken(data.accessToken);
    setToken(data.accessToken);
    setUser(data.user);
  }

  async function register(email: string, password: string) {
    await api.post('/auth/register', { email, password });
  }

  async function logout() {
    try {
      await api.post('/auth/logout');
    } finally {
      setAccessToken(null);
      setToken(null);
      setUser(null);
    }
  }

  return (
    <AuthContext.Provider value={{ user, accessToken: token, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth harus digunakan di dalam AuthProvider');
  return ctx;
}
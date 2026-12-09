import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';

export interface AuthUser {
  id: string;
  email: string;
  role: 'user' | 'admin';
}

export interface AuthResponse {
  accessToken: string;
  user: AuthUser;
}

interface RetryConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

let accessToken: string | null = null;
let refreshPromise: Promise<AuthResponse> | null = null;
let onAuthChange: ((data: AuthResponse | null) => void) | null = null;

export const setAccessToken = (token: string | null) => {
  accessToken = token;
};

export const setAuthListener = (cb: (data: AuthResponse | null) => void) => {
  onAuthChange = cb;
};

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:3001',
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  return config;
});

export function refreshSession(): Promise<AuthResponse> {
  if (!refreshPromise) {
    refreshPromise = api
      .post<AuthResponse>('/auth/refresh')
      .then((res) => {
        accessToken = res.data.accessToken;
        onAuthChange?.(res.data);
        return res.data;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const req = error.config as RetryConfig | undefined;
    const url = req?.url ?? '';
    const skip = ['/auth/refresh', '/auth/login', '/auth/register', '/auth/logout'].some(
      (path) => url.includes(path),
    );

    if (error.response?.status === 401 && req && !req._retry && !skip) {
      req._retry = true;
      try {
        const data = await refreshSession();
        req.headers.Authorization = `Bearer ${data.accessToken}`;
        return api(req);
      } catch (err) {
        accessToken = null;
        onAuthChange?.(null);
        return Promise.reject(err);
      }
    }
    const msg = (error.response?.data as { message?: string | string[] } | undefined)?.message;
    if (msg) error.message = Array.isArray(msg) ? msg.join(', ') : msg;
    return Promise.reject(error);
  },
);
import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '@/store/auth';
import { newIdempotencyKey } from '@/utils/idempotency';
import { config } from '@/config';
import { mockAdapter } from './mock/adapter';

export const api = axios.create({
  baseURL: config.apiUrl,
  timeout: 20_000,
  headers: { 'Content-Type': 'application/json' },
  ...(config.mockMode ? { adapter: mockAdapter } : {}),
});

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  // Attach idempotency key for unsafe methods if not already set
  const method = (config.method ?? 'get').toLowerCase();
  if ((method === 'post' || method === 'put' || method === 'patch') && config.headers) {
    if (!config.headers['Idempotency-Key']) {
      config.headers['Idempotency-Key'] = newIdempotencyKey();
    }
  }
  return config;
});

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;
  refreshPromise = (async () => {
    const refresh = useAuthStore.getState().refreshToken;
    if (!refresh) return null;
    try {
      const res = await axios.post<{ access: string; refresh?: string }>(
        `${config.apiUrl}/auth/refresh/`,
        { refresh },
        { timeout: 15_000, ...(config.mockMode ? { adapter: mockAdapter } : {}) },
      );
      useAuthStore.getState().setAccessToken(res.data.access);
      return res.data.access;
    } catch (err) {
      // Only force logout when the server explicitly rejects the refresh token
      // (refresh expired / revoked). Transient failures — no network, timeout,
      // 5xx — must NOT wipe the session, otherwise users get kicked back to
      // the login form on every flaky connection.
      const status = (err as AxiosError)?.response?.status;
      if (status === 401 || status === 403) {
        await useAuthStore.getState().logout();
      }
      return null;
    } finally {
      refreshPromise = null;
    }
  })();
  return refreshPromise;
}

api.interceptors.response.use(
  (r) => r,
  async (error: AxiosError) => {
    const original = error.config as
      | (InternalAxiosRequestConfig & { _retried?: boolean })
      | undefined;
    if (
      error.response?.status === 401 &&
      original &&
      !original._retried &&
      !original.url?.includes('/auth/refresh/') &&
      !original.url?.includes('/auth/login/')
    ) {
      original._retried = true;
      const newToken = await refreshAccessToken();
      if (newToken) {
        original.headers = original.headers ?? ({} as any);
        (original.headers as Record<string, string>).Authorization = `Bearer ${newToken}`;
        return api.request(original);
      }
    }
    return Promise.reject(error);
  },
);

export function getApiUrl(): string {
  return config.apiUrl;
}

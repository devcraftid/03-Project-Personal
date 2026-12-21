import { Capacitor } from '@capacitor/core';
import type {
  ActivityLogEntity,
  BackupBundle,
  SyncPullResponse,
  SyncPushResponse,
  UserProfile,
} from '@mylife/shared';

const ENV_API_BASE = (import.meta.env.VITE_API_URL || '').trim().replace(/\/$/, '');
const PROD_API_BASE = 'https://03-project-personal.vercel.app/api';

export function getApiBaseUrl(): string {
  if (Capacitor.isNativePlatform()) {
    if (ENV_API_BASE && !ENV_API_BASE.startsWith('/') && !ENV_API_BASE.includes('localhost')) {
      return ENV_API_BASE;
    }
    return PROD_API_BASE;
  }
  if (ENV_API_BASE && !ENV_API_BASE.includes('localhost')) {
    return ENV_API_BASE;
  }
  return '/api';
}

const ACCESS_KEY = 'mylife_access_token';
const REFRESH_KEY = 'mylife_refresh_token';
const USER_KEY = 'mylife_cached_user';

export class ApiError extends Error {
  status: number;
  details?: unknown;
  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export function getStoredTokens() {
  return {
    accessToken: localStorage.getItem(ACCESS_KEY),
    refreshToken: localStorage.getItem(REFRESH_KEY),
  };
}

export function setStoredAuth(accessToken: string, refreshToken: string, user: UserProfile) {
  localStorage.setItem(ACCESS_KEY, accessToken);
  localStorage.setItem(REFRESH_KEY, refreshToken);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function setStoredUser(user: UserProfile) {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function getStoredUser(): UserProfile | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as UserProfile) : null;
  } catch {
    return null;
  }
}

export function clearStoredAuth() {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
  localStorage.removeItem(USER_KEY);
}

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;
  refreshPromise = (async () => {
    const { refreshToken } = getStoredTokens();
    const baseUrl = getApiBaseUrl();
    if (!refreshToken || !baseUrl) return null;
    try {
      const res = await fetch(`${baseUrl}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });
      if (!res.ok) {
        clearStoredAuth();
        return null;
      }
      const data = await res.json();
      setStoredAuth(data.accessToken, data.refreshToken, data.user);
      return data.accessToken as string;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();
  return refreshPromise;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  retryOn401 = true,
): Promise<T> {
  const { accessToken } = getStoredTokens();
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }

  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    throw new ApiError(
      0,
      'URL API produksi belum dikonfigurasi pada build APK ini. Deploy backend terlebih dahulu lalu build APK dengan VITE_API_URL=https://domain-anda/api.',
    );
  }

  let res: Response;
  try {
    res = await fetch(`${baseUrl}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new ApiError(
      0,
      'Tidak dapat terhubung ke server backend. Pastikan server API sedang berjalan dan perangkat berada di jaringan yang terhubung.',
    );
  }

  if (res.status === 401 && retryOn401) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      return apiRequest<T>(path, options, false);
    }
  }

  const contentType = res.headers.get('content-type') || '';
  if (!res.ok) {
    let errBody: { message?: string; details?: unknown } = {};
    if (contentType.includes('application/json')) {
      try {
        errBody = await res.json();
      } catch {
        // ignore
      }
    }
    throw new ApiError(res.status, errBody.message || `Permintaan gagal (${res.status})`, errBody.details);
  }

  if (!contentType.includes('application/json')) {
    throw new ApiError(
      502,
      'Respons server bukan JSON. Pastikan URL API backend mengarah ke server MyLife API.',
    );
  }

  return (await res.json()) as T;
}

export const authApi = {
  register: (payload: { name: string; email: string; password: string; timezone?: string; currency?: string }) =>
    apiRequest<{ user: UserProfile; accessToken: string; refreshToken: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  login: (payload: { email: string; password: string }) =>
    apiRequest<{ user: UserProfile; accessToken: string; refreshToken: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  logout: (refreshToken?: string | null) =>
    apiRequest<{ success: boolean }>('/auth/logout', {
      method: 'POST',
      body: JSON.stringify({ refreshToken }),
    }),
  me: () => apiRequest<{ user: UserProfile }>('/auth/me'),
  updateProfile: (payload: Partial<UserProfile>) =>
    apiRequest<{ user: UserProfile }>('/auth/me', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  changePassword: (payload: { currentPassword: string; newPassword: string }) =>
    apiRequest<{ success: boolean; accessToken: string; refreshToken: string }>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};

export const syncApi = {
  push: (mutations: unknown[]) =>
    apiRequest<SyncPushResponse>('/sync/push', {
      method: 'POST',
      body: JSON.stringify({ mutations }),
    }),
  pull: (since?: string) =>
    apiRequest<SyncPullResponse>(`/sync/pull${since ? `?since=${encodeURIComponent(since)}` : ''}`),
};

export const activityApi = {
  list: (limit = 150) => apiRequest<{ items: ActivityLogEntity[] }>(`/activity?limit=${limit}`),
};

export const backupApi = {
  exportJson: () => apiRequest<BackupBundle>('/backup/export'),
  restoreJson: (payload: { version: 1; exportedAt: string; data: Record<string, unknown[]> }) =>
    apiRequest<{ success: boolean; restoredCount: number }>('/backup/restore', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};

export interface SqlTableSchema {
  tableName: string;
  entityKey: string;
  rowCount: number;
  columns: Array<{
    name: string;
    dataType: string;
    notNull: boolean;
  }>;
}

export interface SqlExecuteResult {
  columns: string[];
  rows: Record<string, unknown>[];
  totalRows: number;
  truncated: boolean;
  durationMs: number;
}

export const sqlApi = {
  schema: () => apiRequest<{ tables: SqlTableSchema[] }>('/sql/schema'),
  execute: (query: string) =>
    apiRequest<SqlExecuteResult>('/sql/execute', {
      method: 'POST',
      body: JSON.stringify({ query }),
    }),
};

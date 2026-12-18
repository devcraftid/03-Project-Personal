import type {
  ActivityLogEntity,
  BackupBundle,
  SyncPullResponse,
  SyncPushResponse,
  UserProfile,
} from '@mylife/shared';

const DEFAULT_API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');
const API_URL_OVERRIDE_KEY = 'mylife_api_url_override';

export function getApiBaseUrl(): string {
  if (typeof localStorage !== 'undefined') {
    const saved = localStorage.getItem(API_URL_OVERRIDE_KEY);
    if (saved && saved.trim()) {
      return saved.trim().replace(/\/$/, '');
    }
  }
  return DEFAULT_API_BASE;
}

export function setApiBaseUrl(url: string) {
  if (typeof localStorage === 'undefined') return;
  const trimmed = url.trim().replace(/\/$/, '');
  if (!trimmed) {
    localStorage.removeItem(API_URL_OVERRIDE_KEY);
  } else {
    localStorage.setItem(API_URL_OVERRIDE_KEY, trimmed);
  }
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
    if (!refreshToken) return null;
    try {
      const res = await fetch(`${getApiBaseUrl()}/auth/refresh`, {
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

  const res = await fetch(`${getApiBaseUrl()}${path}`, {
    ...options,
    headers,
  });

  if (res.status === 401 && retryOn401) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      return apiRequest<T>(path, options, false);
    }
  }

  if (!res.ok) {
    let errBody: { message?: string; details?: unknown } = {};
    try {
      errBody = await res.json();
    } catch {
      // ignore
    }
    throw new ApiError(res.status, errBody.message || `Request failed (${res.status})`, errBody.details);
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

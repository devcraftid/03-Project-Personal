import type { UserProfile } from '@mylife/shared';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  ApiError,
  authApi,
  clearStoredAuth,
  getStoredTokens,
  getStoredUser,
  setStoredAuth,
  setStoredUser,
} from '@/lib/api';
import { runSync } from '@/sync/syncEngine';
import { syncSoundSettingsFromProfile } from '@/lib/notifications';
import { useTheme } from './ThemeContext';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: { name: string; email: string; password: string; timezone?: string; currency?: string }) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (patch: Partial<UserProfile>) => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(() => getStoredUser());
  const [loading, setLoading] = useState(true);
  const { setTheme } = useTheme();

  const refreshUser = useCallback(async () => {
    const { accessToken } = getStoredTokens();
    if (!accessToken) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      if (navigator.onLine) {
        const res = await authApi.me();
        setUser(res.user);
        setStoredUser(res.user);
        syncSoundSettingsFromProfile(res.user.settings);
        if (res.user.theme && !localStorage.getItem('mylife_theme')) {
          setTheme(res.user.theme);
        }
      } else {
        const cached = getStoredUser();
        setUser(cached);
        syncSoundSettingsFromProfile(cached?.settings);
      }
    } catch (err) {
      const cached = getStoredUser();
      const isUnauthorized = err instanceof ApiError && err.status === 401;
      if (!isUnauthorized && cached) {
        setUser(cached);
      } else {
        clearStoredAuth();
        setUser(null);
      }
    } finally {
      setLoading(false);
    }
  }, [setTheme]);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const login = async (email: string, password: string) => {
    const res = await authApi.login({ email, password });
    setStoredAuth(res.accessToken, res.refreshToken, res.user);
    setUser(res.user);
    syncSoundSettingsFromProfile(res.user.settings);
    if (res.user.theme) setTheme(res.user.theme);
    await runSync(res.user.id);
  };

  const register = async (payload: {
    name: string;
    email: string;
    password: string;
    timezone?: string;
    currency?: string;
  }) => {
    const res = await authApi.register(payload);
    setStoredAuth(res.accessToken, res.refreshToken, res.user);
    setUser(res.user);
    if (res.user.theme) setTheme(res.user.theme);
    await runSync(res.user.id);
  };

  const logout = async () => {
    const { refreshToken } = getStoredTokens();
    try {
      if (navigator.onLine) {
        await authApi.logout(refreshToken);
      }
    } catch {
      // ignore network error on logout
    } finally {
      clearStoredAuth();
      setUser(null);
    }
  };

  const updateProfile = async (patch: Partial<UserProfile>) => {
    if (patch.theme) setTheme(patch.theme);
    if (!navigator.onLine && user) {
      const updated = { ...user, ...patch, updatedAt: new Date().toISOString() };
      setUser(updated);
      setStoredUser(updated);
      return;
    }
    const res = await authApi.updateProfile(patch);
    setUser(res.user);
    setStoredUser(res.user);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateProfile, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

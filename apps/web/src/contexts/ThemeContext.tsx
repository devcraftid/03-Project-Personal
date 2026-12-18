import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { ThemeMode } from '@mylife/shared';

interface ThemeContextValue {
  theme: ThemeMode;
  resolvedTheme: 'light' | 'dark';
  setTheme: (theme: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);
const THEME_KEY = 'mylife_theme';

declare global {
  interface Window {
    AndroidSystemUI?: {
      setSystemBars: (isDark: boolean, bgHex: string) => void;
      getSafeTopDp?: () => number;
    };
  }
}

export function syncNativeSystemBars(isDark: boolean, bgHex?: string) {
  const color = bgHex || (isDark ? '#0b1120' : '#f8fafc');
  try {
    if (typeof document !== 'undefined') {
      const topDp = window.AndroidSystemUI?.getSafeTopDp?.();
      if (typeof topDp === 'number' && topDp > 0) {
        document.documentElement.style.setProperty('--safe-top', `${topDp}px`);
      }
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) {
        meta.setAttribute('content', color);
      }
    }
    window.AndroidSystemUI?.setSystemBars(isDark, color);
  } catch {
    // ignore outside native Android shell
  }
}

function applyDomTheme(resolved: 'light' | 'dark') {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.toggle('dark', resolved === 'dark');
  root.style.colorScheme = resolved;
  syncNativeSystemBars(resolved === 'dark', resolved === 'dark' ? '#0b1120' : '#f8fafc');
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem(THEME_KEY) as ThemeMode | null;
    return saved || 'system';
  });

  const [systemDark, setSystemDark] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(prefers-color-scheme: dark)').matches : false,
  );

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const resolvedTheme: 'light' | 'dark' =
    theme === 'system' ? (systemDark ? 'dark' : 'light') : theme;

  useEffect(() => {
    applyDomTheme(resolvedTheme);
  }, [resolvedTheme]);

  const setTheme = useCallback((next: ThemeMode) => {
    setThemeState(next);
    localStorage.setItem(THEME_KEY, next);
    const isSystemDark =
      typeof window !== 'undefined' ? window.matchMedia('(prefers-color-scheme: dark)').matches : false;
    const nextResolved: 'light' | 'dark' = next === 'system' ? (isSystemDark ? 'dark' : 'light') : next;
    applyDomTheme(nextResolved);
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, resolvedTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}

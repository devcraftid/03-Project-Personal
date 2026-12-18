import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

const SOUND_PREF_KEY = 'mylife_notification_sound';

let audioCtx: AudioContext | null = null;
let audioUnlocked = false;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  return audioCtx;
}

export function initNotificationAudioUnlock() {
  if (typeof window === 'undefined' || audioUnlocked) return;

  const unlock = () => {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    audioUnlocked = true;
    window.removeEventListener('pointerdown', unlock);
    window.removeEventListener('keydown', unlock);
  };

  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('keydown', unlock, { passive: true });
}

export function isSoundEnabled(): boolean {
  if (typeof localStorage === 'undefined') return true;
  const raw = localStorage.getItem(SOUND_PREF_KEY);
  return raw === null ? true : raw === 'true';
}

export function setSoundEnabled(enabled: boolean) {
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(SOUND_PREF_KEY, String(enabled));
  }
}

export async function playNotificationSound(): Promise<void> {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }

    const now = ctx.currentTime;
    const notes = [
      { freq: 880, start: 0, dur: 0.14 },
      { freq: 1174.66, start: 0.13, dur: 0.16 },
      { freq: 1318.51, start: 0.27, dur: 0.28 },
    ];

    for (const note of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(note.freq, now + note.start);

      gain.gain.setValueAtTime(0.0001, now + note.start);
      gain.gain.exponentialRampToValueAtTime(0.24, now + note.start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + note.start + note.dur);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + note.start);
      osc.stop(now + note.start + note.dur + 0.02);
    }
  } catch {
    // ignore audio restrictions if browser has not received a gesture yet
  }
}

export function vibrateDevice(pattern: number | number[] = [220, 100, 220]) {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch {
      // ignore unsupported vibration errors
    }
  }
}

export async function requestMobileNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  // Unlock Web Audio right inside the user tap gesture
  const ctx = getAudioContext();
  if (ctx && ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }

  if (Capacitor.isNativePlatform()) {
    try {
      const perm = await LocalNotifications.requestPermissions();
      return perm.display === 'granted' ? 'granted' : 'denied';
    } catch {
      return 'denied';
    }
  }

  if (typeof Notification === 'undefined') return 'unsupported';
  return Notification.requestPermission();
}

export async function showMobileNotification(params: {
  title: string;
  body: string;
  tag?: string;
  url?: string;
  playSound?: boolean;
}): Promise<{ shown: boolean; method: 'native' | 'sw' | 'window' | 'none' }> {
  if (params.playSound !== false) {
    await playNotificationSound();
  }
  vibrateDevice();

  // Native Android / iOS Capacitor Local Notification
  if (Capacitor.isNativePlatform()) {
    try {
      const status = await LocalNotifications.checkPermissions();
      if (status.display !== 'granted') {
        const req = await LocalNotifications.requestPermissions();
        if (req.display !== 'granted') {
          return { shown: false, method: 'none' };
        }
      }
      await LocalNotifications.schedule({
        notifications: [
          {
            id: Math.floor(Date.now() % 2147483000),
            title: params.title,
            body: params.body,
            schedule: { at: new Date(Date.now() + 200) },
            smallIcon: 'ic_launcher',
            extra: { url: params.url || '/reminders' },
          },
        ],
      });
      return { shown: true, method: 'native' };
    } catch {
      return { shown: false, method: 'none' };
    }
  }

  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') {
    return { shown: false, method: 'none' };
  }

  const options: NotificationOptions & { vibrate?: number[]; renotify?: boolean } = {
    body: params.body,
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    tag: params.tag || `mylife-${Date.now()}`,
    renotify: true,
    requireInteraction: true,
    silent: false,
    vibrate: [220, 100, 220],
    data: { url: params.url || '/reminders' },
  };

  // Android Chrome / PWA requires ServiceWorkerRegistration.showNotification()
  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    try {
      const reg = (await navigator.serviceWorker.getRegistration()) || (await navigator.serviceWorker.ready);
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(params.title, options);
        return { shown: true, method: 'sw' };
      }
    } catch {
      // fall through to window Notification fallback
    }
  }

  try {
    new Notification(params.title, options);
    return { shown: true, method: 'window' };
  } catch {
    return { shown: false, method: 'none' };
  }
}

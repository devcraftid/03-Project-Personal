import { HubItem } from '../types';
import { createDefaultHubs } from '../data/defaultHubs';

const LEGACY_V1_KEYS = [
  'numbag_hubs_v1',
  'numbag_baggings_v1',
  'numbag_scans_v1',
  'numbag_active_hub_v1',
  'numbag_active_bagging_v1',
  'numbag_sound_v1',
  'numbag_allow_dup_v1',
];

function userKey(userId: string, suffix: string): string {
  return `numbag_${userId}_${suffix}`;
}

export function clearLegacyV1Data(): void {
  try {
    for (const k of LEGACY_V1_KEYS) {
      localStorage.removeItem(k);
    }
  } catch {
    // Ignore storage errors
  }
}

export function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function safeSetItem(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota / privacy-mode errors
  }
}

export function loadHubs(userId: string): HubItem[] {
  try {
    const raw = localStorage.getItem(userKey(userId, 'hubs_v2'));
    if (!raw) return createDefaultHubs(userId);
    const parsed = JSON.parse(raw) as HubItem[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : createDefaultHubs(userId);
  } catch {
    return createDefaultHubs(userId);
  }
}

export function saveHubs(userId: string, hubs: HubItem[]): void {
  safeSetItem(userKey(userId, 'hubs_v2'), JSON.stringify(hubs));
}

export function loadActiveHubCode(userId: string): string {
  return localStorage.getItem(userKey(userId, 'active_hub_v2')) || 'BDO';
}

export function saveActiveHubCode(userId: string, code: string): void {
  safeSetItem(userKey(userId, 'active_hub_v2'), code);
}

export function loadBatchLabel(userId: string): string {
  return localStorage.getItem(userKey(userId, 'batch_v2')) || '';
}

export function saveBatchLabel(userId: string, label: string): void {
  safeSetItem(userKey(userId, 'batch_v2'), label);
}

export function loadSoundEnabled(userId: string): boolean {
  const raw = localStorage.getItem(userKey(userId, 'sound_v2'));
  return raw === null ? true : raw === 'true';
}

export function saveSoundEnabled(userId: string, enabled: boolean): void {
  safeSetItem(userKey(userId, 'sound_v2'), String(enabled));
}

export function loadAllowDuplicate(userId: string): boolean {
  const raw = localStorage.getItem(userKey(userId, 'allow_dup_v2'));
  return raw === null ? false : raw === 'true';
}

export function saveAllowDuplicate(userId: string, allow: boolean): void {
  safeSetItem(userKey(userId, 'allow_dup_v2'), String(allow));
}

export function loadStrictHubMatch(userId: string): boolean {
  const raw = localStorage.getItem(userKey(userId, 'strict_hub_v2'));
  return raw === null ? false : raw === 'true';
}

export function saveStrictHubMatch(userId: string, strict: boolean): void {
  safeSetItem(userKey(userId, 'strict_hub_v2'), String(strict));
}

export function loadIncomingBatchLabel(userId: string): string {
  return localStorage.getItem(userKey(userId, 'incoming_batch_v1')) || '';
}

export function saveIncomingBatchLabel(userId: string, label: string): void {
  safeSetItem(userKey(userId, 'incoming_batch_v1'), label);
}

export function loadIncomingAllowDuplicate(userId: string): boolean {
  const raw = localStorage.getItem(userKey(userId, 'incoming_allow_dup_v1'));
  return raw === null ? false : raw === 'true';
}

export function saveIncomingAllowDuplicate(userId: string, allow: boolean): void {
  safeSetItem(userKey(userId, 'incoming_allow_dup_v1'), String(allow));
}

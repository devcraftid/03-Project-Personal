import { HubItem, OutboundBagItem } from '../types';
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

const KEYS = {
  hubs: 'numbag_outbound_hubs_v2',
  items: 'numbag_outbound_items_v2',
  activeHubCode: 'numbag_outbound_active_hub_v2',
  batchLabel: 'numbag_outbound_batch_v2',
  soundEnabled: 'numbag_outbound_sound_v2',
  allowDuplicate: 'numbag_outbound_allow_dup_v2',
  strictHubMatch: 'numbag_outbound_strict_hub_v2',
};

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

export function loadHubs(): HubItem[] {
  try {
    const raw = localStorage.getItem(KEYS.hubs);
    if (!raw) return createDefaultHubs();
    const parsed = JSON.parse(raw) as HubItem[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : createDefaultHubs();
  } catch {
    return createDefaultHubs();
  }
}

export function saveHubs(hubs: HubItem[]): void {
  localStorage.setItem(KEYS.hubs, JSON.stringify(hubs));
}

export function loadOutboundItems(): OutboundBagItem[] {
  try {
    const raw = localStorage.getItem(KEYS.items);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as OutboundBagItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveOutboundItems(items: OutboundBagItem[]): void {
  localStorage.setItem(KEYS.items, JSON.stringify(items));
}

export function loadActiveHubCode(): string {
  return localStorage.getItem(KEYS.activeHubCode) || 'BDO';
}

export function saveActiveHubCode(code: string): void {
  localStorage.setItem(KEYS.activeHubCode, code);
}

export function loadBatchLabel(): string {
  return localStorage.getItem(KEYS.batchLabel) || '';
}

export function saveBatchLabel(label: string): void {
  localStorage.setItem(KEYS.batchLabel, label);
}

export function loadSoundEnabled(): boolean {
  const raw = localStorage.getItem(KEYS.soundEnabled);
  return raw === null ? true : raw === 'true';
}

export function saveSoundEnabled(enabled: boolean): void {
  localStorage.setItem(KEYS.soundEnabled, String(enabled));
}

export function loadAllowDuplicate(): boolean {
  const raw = localStorage.getItem(KEYS.allowDuplicate);
  return raw === null ? false : raw === 'true';
}

export function saveAllowDuplicate(allow: boolean): void {
  localStorage.setItem(KEYS.allowDuplicate, String(allow));
}

export function loadStrictHubMatch(): boolean {
  const raw = localStorage.getItem(KEYS.strictHubMatch);
  return raw === null ? false : raw === 'true';
}

export function saveStrictHubMatch(strict: boolean): void {
  localStorage.setItem(KEYS.strictHubMatch, String(strict));
}

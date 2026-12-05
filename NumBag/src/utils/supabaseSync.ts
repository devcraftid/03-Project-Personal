import { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from '../lib/supabaseClient';
import { HubItem, HubMatchStatus, IncomingItem, OutboundBagItem } from '../types';

export type SyncStatus = 'connecting' | 'realtime' | 'schema_missing' | 'offline';

export const TABLES = {
  hubs: 'numbag_hubs',
  outbound: 'numbag_outbound_items',
  incoming: 'numbag_incoming_items',
} as const;

interface HubRow {
  id: string;
  user_id: string;
  code: string;
  label: string;
  sort_order: number;
  pinned: boolean;
  created_at: string;
}

interface OutboundRow {
  id: string;
  user_id: string;
  bag_number: string;
  hub_code: string;
  detected_hub_code: string | null;
  match_status: HubMatchStatus;
  batch_label: string;
  sort_order: number;
  note: string;
  scanned_at: string;
  source: 'camera' | 'manual';
}

interface IncomingRow {
  id: string;
  user_id: string;
  code: string;
  batch_label: string;
  sort_order: number;
  note: string;
  scanned_at: string;
  source: 'camera' | 'manual';
}

function toHubItem(row: HubRow): HubItem {
  return {
    id: row.id,
    code: row.code,
    label: row.label,
    sortOrder: row.sort_order,
    pinned: Boolean(row.pinned),
    createdAt: row.created_at,
  };
}

function toHubRow(userId: string, item: HubItem): HubRow {
  return {
    id: item.id,
    user_id: userId,
    code: item.code,
    label: item.label,
    sort_order: item.sortOrder,
    pinned: item.pinned,
    created_at: item.createdAt,
  };
}

function toOutboundItem(row: OutboundRow): OutboundBagItem {
  return {
    id: row.id,
    bagNumber: row.bag_number,
    hubCode: row.hub_code,
    detectedHubCode: row.detected_hub_code ?? null,
    matchStatus: row.match_status === 'mismatch' ? 'mismatch' : 'match',
    batchLabel: row.batch_label ?? '',
    sortOrder: row.sort_order,
    note: row.note ?? '',
    scannedAt: row.scanned_at,
    source: row.source === 'manual' ? 'manual' : 'camera',
  };
}

function toOutboundRow(userId: string, item: OutboundBagItem): OutboundRow {
  return {
    id: item.id,
    user_id: userId,
    bag_number: item.bagNumber,
    hub_code: item.hubCode,
    detected_hub_code: item.detectedHubCode,
    match_status: item.matchStatus,
    batch_label: item.batchLabel,
    sort_order: item.sortOrder,
    note: item.note,
    scanned_at: item.scannedAt,
    source: item.source,
  };
}

function toIncomingItem(row: IncomingRow): IncomingItem {
  return {
    id: row.id,
    code: row.code,
    batchLabel: row.batch_label ?? '',
    sortOrder: row.sort_order,
    note: row.note ?? '',
    scannedAt: row.scanned_at,
    source: row.source === 'manual' ? 'manual' : 'camera',
  };
}

function toIncomingRow(userId: string, item: IncomingItem): IncomingRow {
  return {
    id: item.id,
    user_id: userId,
    code: item.code,
    batch_label: item.batchLabel,
    sort_order: item.sortOrder,
    note: item.note,
    scanned_at: item.scannedAt,
    source: item.source,
  };
}

export function isSchemaMissingError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { code?: string; message?: string };
  return (
    e.code === 'PGRST205' ||
    e.code === 'PGRST204' ||
    e.code === '42P01' ||
    e.code === '42703' ||
    Boolean(
      e.message &&
        /Could not find the table|Could not find the 'user_id' column|does not exist/i.test(
          e.message
        )
    )
  );
}

async function fetchPaged<Row>(
  userId: string,
  table: string,
  orderColumn: string,
  ascending: boolean
): Promise<Row[]> {
  const PAGE_SIZE = 1000;
  const all: Row[] = [];
  let from = 0;

  while (true) {
    const { data, error } = await supabase
      .from(table)
      .select('*')
      .eq('user_id', userId)
      .order(orderColumn, { ascending })
      .range(from, from + PAGE_SIZE - 1);

    if (error) throw error;
    const rows = (data ?? []) as Row[];
    all.push(...rows);
    if (rows.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }

  return all;
}

export async function fetchAllFromSupabase(userId: string): Promise<{
  hubs: HubItem[];
  outbound: OutboundBagItem[];
  incoming: IncomingItem[];
}> {
  const [hubRows, outboundRows, incomingRows] = await Promise.all([
    fetchPaged<HubRow>(userId, TABLES.hubs, 'sort_order', true),
    fetchPaged<OutboundRow>(userId, TABLES.outbound, 'scanned_at', false),
    fetchPaged<IncomingRow>(userId, TABLES.incoming, 'scanned_at', false),
  ]);

  return {
    hubs: hubRows.map(toHubItem),
    outbound: outboundRows.map(toOutboundItem),
    incoming: incomingRows.map(toIncomingItem),
  };
}

async function chunkedUpsert<Row extends object>(table: string, rows: Row[]): Promise<void> {
  if (rows.length === 0) return;
  const CHUNK = 500;
  for (let i = 0; i < rows.length; i += CHUNK) {
    const slice = rows.slice(i, i + CHUNK) as unknown as Record<string, unknown>[];
    const { error } = await supabase.from(table).upsert(slice, { onConflict: 'id' });
    if (error) throw error;
  }
}

async function chunkedDelete(
  userId: string,
  table: string,
  ids: string[]
): Promise<void> {
  if (ids.length === 0) return;
  const CHUNK = 200;
  for (let i = 0; i < ids.length; i += CHUNK) {
    const slice = ids.slice(i, i + CHUNK);
    const { error } = await supabase
      .from(table)
      .delete()
      .eq('user_id', userId)
      .in('id', slice);
    if (error) throw error;
  }
}

export async function syncUpsertHubs(userId: string, hubs: HubItem[]): Promise<void> {
  try {
    await chunkedUpsert(
      TABLES.hubs,
      hubs.map((h) => toHubRow(userId, h))
    );
  } catch {
    // Handled gracefully offline / missing schema
  }
}

export async function syncDeleteHubs(userId: string, ids: string[]): Promise<void> {
  try {
    await chunkedDelete(userId, TABLES.hubs, ids);
  } catch {
    // Ignore transient sync errors
  }
}

export async function syncReplaceHubs(userId: string, hubs: HubItem[]): Promise<void> {
  try {
    await supabase.from(TABLES.hubs).delete().eq('user_id', userId);
    await chunkedUpsert(
      TABLES.hubs,
      hubs.map((h) => toHubRow(userId, h))
    );
  } catch {
    // Ignore transient sync errors
  }
}

export async function syncUpsertOutbound(
  userId: string,
  items: OutboundBagItem[]
): Promise<void> {
  try {
    await chunkedUpsert(
      TABLES.outbound,
      items.map((i) => toOutboundRow(userId, i))
    );
  } catch {
    // Ignore transient sync errors
  }
}

export async function syncDeleteOutbound(userId: string, ids: string[]): Promise<void> {
  try {
    await chunkedDelete(userId, TABLES.outbound, ids);
  } catch {
    // Ignore transient sync errors
  }
}

export async function syncClearOutbound(
  userId: string,
  hubCode?: string
): Promise<void> {
  try {
    if (hubCode && hubCode !== 'ALL') {
      await supabase
        .from(TABLES.outbound)
        .delete()
        .eq('user_id', userId)
        .eq('hub_code', hubCode);
    } else {
      await supabase.from(TABLES.outbound).delete().eq('user_id', userId);
    }
  } catch {
    // Ignore transient sync errors
  }
}

export async function syncUpsertIncoming(
  userId: string,
  items: IncomingItem[]
): Promise<void> {
  try {
    await chunkedUpsert(
      TABLES.incoming,
      items.map((i) => toIncomingRow(userId, i))
    );
  } catch {
    // Ignore transient sync errors
  }
}

export async function syncDeleteIncoming(userId: string, ids: string[]): Promise<void> {
  try {
    await chunkedDelete(userId, TABLES.incoming, ids);
  } catch {
    // Ignore transient sync errors
  }
}

export async function syncClearIncoming(userId: string): Promise<void> {
  try {
    await supabase.from(TABLES.incoming).delete().eq('user_id', userId);
  } catch {
    // Ignore transient sync errors
  }
}

export interface RealtimeCallbacks {
  onHubEvent: (type: 'INSERT' | 'UPDATE' | 'DELETE', item: HubItem | null, oldId?: string) => void;
  onOutboundEvent: (
    type: 'INSERT' | 'UPDATE' | 'DELETE',
    item: OutboundBagItem | null,
    oldId?: string
  ) => void;
  onIncomingEvent: (
    type: 'INSERT' | 'UPDATE' | 'DELETE',
    item: IncomingItem | null,
    oldId?: string
  ) => void;
  onConnectionChange: (connected: boolean) => void;
}

export function subscribeNumBagRealtime(
  userId: string,
  callbacks: RealtimeCallbacks
): () => void {
  const userFilter = `user_id=eq.${userId}`;
  const channel: RealtimeChannel = supabase
    .channel(`numbag-realtime-${userId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: TABLES.hubs, filter: userFilter },
      (payload) => {
        if (payload.eventType === 'DELETE') {
          const oldRow = payload.old as Partial<HubRow>;
          if (oldRow?.id) callbacks.onHubEvent('DELETE', null, oldRow.id);
        } else if (payload.new) {
          callbacks.onHubEvent(
            payload.eventType,
            toHubItem(payload.new as HubRow)
          );
        }
      }
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: TABLES.outbound, filter: userFilter },
      (payload) => {
        if (payload.eventType === 'DELETE') {
          const oldRow = payload.old as Partial<OutboundRow>;
          if (oldRow?.id) callbacks.onOutboundEvent('DELETE', null, oldRow.id);
        } else if (payload.new) {
          callbacks.onOutboundEvent(
            payload.eventType,
            toOutboundItem(payload.new as OutboundRow)
          );
        }
      }
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: TABLES.incoming, filter: userFilter },
      (payload) => {
        if (payload.eventType === 'DELETE') {
          const oldRow = payload.old as Partial<IncomingRow>;
          if (oldRow?.id) callbacks.onIncomingEvent('DELETE', null, oldRow.id);
        } else if (payload.new) {
          callbacks.onIncomingEvent(
            payload.eventType,
            toIncomingItem(payload.new as IncomingRow)
          );
        }
      }
    )
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        callbacks.onConnectionChange(true);
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
        callbacks.onConnectionChange(false);
      }
    });

  return () => {
    void supabase.removeChannel(channel);
  };
}

export function subscribeAdminMonitoringRealtime(onChange: () => void): () => void {
  let timer: ReturnType<typeof setTimeout> | null = null;
  const trigger = () => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      onChange();
    }, 350);
  };

  const channel: RealtimeChannel = supabase
    .channel('numbag-admin-monitoring')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: TABLES.outbound },
      trigger
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: TABLES.incoming },
      trigger
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: TABLES.hubs },
      trigger
    )
    .subscribe();

  return () => {
    if (timer) clearTimeout(timer);
    void supabase.removeChannel(channel);
  };
}

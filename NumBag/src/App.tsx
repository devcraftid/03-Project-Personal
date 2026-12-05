import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowRightLeft,
  CheckCircle2,
  ClipboardList,
  Eraser,
  FileSpreadsheet,
  Loader2,
  LogOut,
  MapPin,
  PackageCheck,
  QrCode,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  AppTab,
  AppUser,
  HubItem,
  HubMatchStatus,
  IncomingItem,
  OutboundBagItem,
} from './types';
import { createDefaultHubs } from './data/defaultHubs';
import { logoutCurrentUser, restoreCurrentUser } from './utils/auth';
import {
  clearLegacyV1Data,
  generateId,
  loadActiveHubCode,
  loadAllowDuplicate,
  loadBatchLabel,
  loadHubs,
  loadIncomingAllowDuplicate,
  loadIncomingBatchLabel,
  loadSoundEnabled,
  loadStrictHubMatch,
  saveActiveHubCode,
  saveAllowDuplicate,
  saveBatchLabel,
  saveHubs,
  saveIncomingAllowDuplicate,
  saveIncomingBatchLabel,
  saveSoundEnabled,
  saveStrictHubMatch,
} from './utils/storage';
import {
  dbClearAllIncomingItems,
  dbClearAllItems,
  dbDeleteIncomingItems,
  dbDeleteItems,
  dbPutIncomingItems,
  dbPutItems,
  dbReplaceAllIncomingItems,
  dbReplaceAllItems,
  loadAllIncomingItemsFromDb,
  loadAllItemsFromDb,
} from './utils/db';
import {
  fetchAllFromSupabase,
  isSchemaMissingError,
  subscribeNumBagRealtime,
  syncClearIncoming,
  syncClearOutbound,
  syncDeleteHubs,
  syncDeleteIncoming,
  syncDeleteOutbound,
  syncReplaceHubs,
  syncUpsertHubs,
  syncUpsertIncoming,
  syncUpsertOutbound,
  SyncStatus,
} from './utils/supabaseSync';
import { evaluateBagHubMatch } from './utils/hubMatcher';
import { playDuplicateWarningTone, playScanSuccessTone } from './utils/sound';
import { exportIncomingToExcel, exportToExcel } from './utils/excelExport';
import { shareIncomingToWhatsApp, shareSortirToWhatsApp } from './utils/whatsappShare';
import { AuthScreen } from './components/AuthScreen';
import { AdminTab } from './components/AdminTab';
import { HubPickerModal } from './components/HubPickerModal';
import { OutboundHeaderBar } from './components/OutboundHeaderBar';
import { QrScannerPanel, ScanFeedback } from './components/QrScannerPanel';
import { IncomingTab } from './components/IncomingTab';
import { SortirCrudTab } from './components/SortirCrudTab';
import { HubCrudTab } from './components/HubCrudTab';
import { ExcelExportModal } from './components/ExcelExportModal';
import { SupabaseSetupModal } from './components/SupabaseSetupModal';

export default function App() {
  const [authLoading, setAuthLoading] = useState(true);
  const [user, setUser] = useState<AppUser | null>(null);

  useEffect(() => {
    clearLegacyV1Data();

    let mounted = true;
    void restoreCurrentUser()
      .then((validUser) => {
        if (!mounted) return;
        setUser(validUser);
        setAuthLoading(false);
      })
      .catch(() => {
        if (!mounted) return;
        setUser(null);
        setAuthLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const handleLogout = async () => {
    if (user) {
      await logoutCurrentUser(user.role);
    }
    setUser(null);
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F6F8FB] flex flex-col items-center justify-center gap-3 text-slate-500">
        <Loader2 className="w-7 h-7 animate-spin text-sky-600" />
        <p className="text-xs font-semibold">Memeriksa sesi login...</p>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen onAuthenticated={(u) => setUser(u)} />;
  }

  return <NumBagWorkspace key={user.id} user={user} onLogout={handleLogout} />;
}

interface NumBagWorkspaceProps {
  user: AppUser;
  onLogout: () => Promise<void>;
}

const NumBagWorkspace: React.FC<NumBagWorkspaceProps> = ({ user, onLogout }) => {
  const userId = user.id;
  const userDisplay = user.display_name?.trim() || user.username;

  const [activeTab, setActiveTab] = useState<AppTab>('scan');
  const [hubs, setHubs] = useState<HubItem[]>(() => loadHubs(userId));
  const [items, setItems] = useState<OutboundBagItem[]>([]);
  const [incomingItems, setIncomingItems] = useState<IncomingItem[]>([]);
  const [isHydrating, setIsHydrating] = useState(true);

  const [activeHubCode, setActiveHubCode] = useState<string>(() =>
    loadActiveHubCode(userId)
  );
  const [batchLabel, setBatchLabel] = useState<string>(() => loadBatchLabel(userId));
  const [incomingBatchLabel, setIncomingBatchLabel] = useState<string>(() =>
    loadIncomingBatchLabel(userId)
  );
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() =>
    loadSoundEnabled(userId)
  );
  const [allowDuplicate, setAllowDuplicate] = useState<boolean>(() =>
    loadAllowDuplicate(userId)
  );
  const [incomingAllowDuplicate, setIncomingAllowDuplicate] = useState<boolean>(() =>
    loadIncomingAllowDuplicate(userId)
  );
  const [strictHubMatch, setStrictHubMatch] = useState<boolean>(() =>
    loadStrictHubMatch(userId)
  );

  const [sortirFilterHub, setSortirFilterHub] = useState<string>('ALL');
  const [hubPickerOpen, setHubPickerOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [supabaseModalOpen, setSupabaseModalOpen] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('connecting');
  const [toast, setToast] = useState<string | null>(null);

  // Latest state refs for async cloud sync
  const hubsRef = useRef(hubs);
  hubsRef.current = hubs;
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const incomingItemsRef = useRef(incomingItems);
  incomingItemsRef.current = incomingItems;
  const realtimeUnsubRef = useRef<(() => void) | null>(null);

  // O(1) lookup structures for 200k+ item scalability
  const bagHubMapRef = useRef<Map<string, string>>(new Map());
  const maxSortOrderRef = useRef<number>(0);
  const incomingCodeSetRef = useRef<Set<string>>(new Set());
  const incomingMaxOrderRef = useRef<number>(0);

  const rebuildItemIndexes = (list: OutboundBagItem[]) => {
    const map = new Map<string, string>();
    let maxOrder = 0;
    for (let i = list.length - 1; i >= 0; i -= 1) {
      const item = list[i];
      map.set(item.bagNumber.toUpperCase(), item.hubCode);
      if (item.sortOrder > maxOrder) maxOrder = item.sortOrder;
    }
    bagHubMapRef.current = map;
    maxSortOrderRef.current = maxOrder;
  };

  const rebuildIncomingIndexes = (list: IncomingItem[]) => {
    const set = new Set<string>();
    let maxOrder = 0;
    for (const item of list) {
      set.add(item.code.toUpperCase());
      if (item.sortOrder > maxOrder) maxOrder = item.sortOrder;
    }
    incomingCodeSetRef.current = set;
    incomingMaxOrderRef.current = maxOrder;
  };

  const showToast = (msg: string) => setToast(msg);

  const startRealtimeSubscription = () => {
    if (realtimeUnsubRef.current) {
      realtimeUnsubRef.current();
      realtimeUnsubRef.current = null;
    }

    realtimeUnsubRef.current = subscribeNumBagRealtime(userId, {
      onConnectionChange: (connected) => {
        setSyncStatus((prev) => {
          if (prev === 'schema_missing') return prev;
          return connected ? 'realtime' : 'offline';
        });
      },
      onHubEvent: (type, hubItem, oldId) => {
        if (type === 'DELETE' && oldId) {
          setHubs((prev) => prev.filter((h) => h.id !== oldId));
          return;
        }
        if (!hubItem) return;
        setHubs((prev) => {
          const exists = prev.some((h) => h.id === hubItem.id);
          if (exists) return prev.map((h) => (h.id === hubItem.id ? hubItem : h));
          return [...prev, hubItem];
        });
      },
      onOutboundEvent: (type, outItem, oldId) => {
        if (type === 'DELETE' && oldId) {
          setItems((prev) => {
            if (!prev.some((i) => i.id === oldId)) return prev;
            const next = prev.filter((i) => i.id !== oldId);
            rebuildItemIndexes(next);
            return next;
          });
          void dbDeleteItems(userId, [oldId]);
          return;
        }
        if (!outItem) return;
        setItems((prev) => {
          const idx = prev.findIndex((i) => i.id === outItem.id);
          if (idx >= 0) {
            const cur = prev[idx];
            if (
              cur.bagNumber === outItem.bagNumber &&
              cur.hubCode === outItem.hubCode &&
              cur.matchStatus === outItem.matchStatus &&
              cur.sortOrder === outItem.sortOrder &&
              cur.batchLabel === outItem.batchLabel &&
              cur.note === outItem.note
            ) {
              return prev;
            }
            const next = [...prev];
            next[idx] = outItem;
            rebuildItemIndexes(next);
            return next;
          }
          bagHubMapRef.current.set(outItem.bagNumber.toUpperCase(), outItem.hubCode);
          if (outItem.sortOrder > maxSortOrderRef.current) {
            maxSortOrderRef.current = outItem.sortOrder;
          }
          return [outItem, ...prev];
        });
        void dbPutItems(userId, [outItem]);
      },
      onIncomingEvent: (type, inItem, oldId) => {
        if (type === 'DELETE' && oldId) {
          setIncomingItems((prev) => {
            if (!prev.some((i) => i.id === oldId)) return prev;
            const next = prev.filter((i) => i.id !== oldId);
            rebuildIncomingIndexes(next);
            return next;
          });
          void dbDeleteIncomingItems(userId, [oldId]);
          return;
        }
        if (!inItem) return;
        setIncomingItems((prev) => {
          const idx = prev.findIndex((i) => i.id === inItem.id);
          if (idx >= 0) {
            const cur = prev[idx];
            if (
              cur.code === inItem.code &&
              cur.sortOrder === inItem.sortOrder &&
              cur.batchLabel === inItem.batchLabel &&
              cur.note === inItem.note
            ) {
              return prev;
            }
            const next = [...prev];
            next[idx] = inItem;
            rebuildIncomingIndexes(next);
            return next;
          }
          incomingCodeSetRef.current.add(inItem.code.toUpperCase());
          if (inItem.sortOrder > incomingMaxOrderRef.current) {
            incomingMaxOrderRef.current = inItem.sortOrder;
          }
          return [inItem, ...prev];
        });
        void dbPutIncomingItems(userId, [inItem]);
      },
    });
  };

  const connectAndSyncSupabase = async () => {
    setSyncStatus('connecting');
    const seedOutboundKey = `numbag_${userId}_cloud_seeded_outbound`;
    const seedIncomingKey = `numbag_${userId}_cloud_seeded_incoming`;

    try {
      const remote = await fetchAllFromSupabase(userId);

      // Sync Hubs for this user
      if (remote.hubs.length > 0) {
        setHubs(remote.hubs);
      } else if (hubsRef.current.length > 0) {
        void syncUpsertHubs(userId, hubsRef.current);
      }

      // Sync Outbound for this user
      if (remote.outbound.length > 0) {
        try {
          localStorage.setItem(seedOutboundKey, '1');
        } catch {
          // Ignore storage error
        }
        const remoteIds = new Set(remote.outbound.map((i) => i.id));
        const localOnly = itemsRef.current.filter((i) => !remoteIds.has(i.id));
        const merged = [...localOnly, ...remote.outbound];
        merged.sort((a, b) => {
          if (a.scannedAt === b.scannedAt) return b.sortOrder - a.sortOrder;
          return a.scannedAt > b.scannedAt ? -1 : 1;
        });
        rebuildItemIndexes(merged);
        setItems(merged);
        void dbReplaceAllItems(userId, merged);
        if (localOnly.length > 0) void syncUpsertOutbound(userId, localOnly);
      } else if (itemsRef.current.length > 0) {
        const alreadySeeded = localStorage.getItem(seedOutboundKey) === '1';
        if (!alreadySeeded) {
          void syncUpsertOutbound(userId, itemsRef.current);
          try {
            localStorage.setItem(seedOutboundKey, '1');
          } catch {
            // Ignore storage error
          }
        }
      }

      // Sync Incoming for this user
      if (remote.incoming.length > 0) {
        try {
          localStorage.setItem(seedIncomingKey, '1');
        } catch {
          // Ignore storage error
        }
        const remoteIds = new Set(remote.incoming.map((i) => i.id));
        const localOnly = incomingItemsRef.current.filter((i) => !remoteIds.has(i.id));
        const merged = [...localOnly, ...remote.incoming];
        merged.sort((a, b) => {
          if (a.scannedAt === b.scannedAt) return b.sortOrder - a.sortOrder;
          return a.scannedAt > b.scannedAt ? -1 : 1;
        });
        rebuildIncomingIndexes(merged);
        setIncomingItems(merged);
        void dbReplaceAllIncomingItems(userId, merged);
        if (localOnly.length > 0) void syncUpsertIncoming(userId, localOnly);
      } else if (incomingItemsRef.current.length > 0) {
        const alreadySeeded = localStorage.getItem(seedIncomingKey) === '1';
        if (!alreadySeeded) {
          void syncUpsertIncoming(userId, incomingItemsRef.current);
          try {
            localStorage.setItem(seedIncomingKey, '1');
          } catch {
            // Ignore storage error
          }
        }
      }

      setSyncStatus('realtime');
      startRealtimeSubscription();
    } catch (err) {
      if (isSchemaMissingError(err)) {
        setSyncStatus('schema_missing');
      } else {
        setSyncStatus('offline');
      }
    }
  };

  useEffect(() => {
    let cancelled = false;
    void Promise.all([
      loadAllItemsFromDb(userId),
      loadAllIncomingItemsFromDb(userId),
    ]).then(([loadedOutbound, loadedIncoming]) => {
      if (cancelled) return;
      setItems((prev) => {
        if (prev.length === 0) {
          rebuildItemIndexes(loadedOutbound);
          return loadedOutbound;
        }
        const loadedIds = new Set(loadedOutbound.map((i) => i.id));
        const pending = prev.filter((i) => !loadedIds.has(i.id));
        const merged = [...pending, ...loadedOutbound];
        rebuildItemIndexes(merged);
        return merged;
      });
      setIncomingItems((prev) => {
        if (prev.length === 0) {
          rebuildIncomingIndexes(loadedIncoming);
          return loadedIncoming;
        }
        const loadedIds = new Set(loadedIncoming.map((i) => i.id));
        const pending = prev.filter((i) => !loadedIds.has(i.id));
        const merged = [...pending, ...loadedIncoming];
        rebuildIncomingIndexes(merged);
        return merged;
      });
      setIsHydrating(false);
      void connectAndSyncSupabase();
    });
    return () => {
      cancelled = true;
      if (realtimeUnsubRef.current) {
        realtimeUnsubRef.current();
        realtimeUnsubRef.current = null;
      }
    };
  }, [userId]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => saveHubs(userId, hubs), [userId, hubs]);
  useEffect(() => saveActiveHubCode(userId, activeHubCode), [userId, activeHubCode]);
  useEffect(() => saveBatchLabel(userId, batchLabel), [userId, batchLabel]);
  useEffect(
    () => saveIncomingBatchLabel(userId, incomingBatchLabel),
    [userId, incomingBatchLabel]
  );
  useEffect(() => saveSoundEnabled(userId, soundEnabled), [userId, soundEnabled]);
  useEffect(() => saveAllowDuplicate(userId, allowDuplicate), [userId, allowDuplicate]);
  useEffect(
    () => saveIncomingAllowDuplicate(userId, incomingAllowDuplicate),
    [userId, incomingAllowDuplicate]
  );
  useEffect(() => saveStrictHubMatch(userId, strictHubMatch), [userId, strictHubMatch]);

  const activeHub = useMemo(
    () => hubs.find((h) => h.code === activeHubCode) ?? hubs[0],
    [hubs, activeHubCode]
  );

  const activeHubSummary = useMemo(() => {
    let total = 0;
    let match = 0;
    let mismatch = 0;
    const recent: OutboundBagItem[] = [];
    for (const item of items) {
      if (item.hubCode !== activeHubCode) continue;
      total += 1;
      if (item.matchStatus === 'match') match += 1;
      else mismatch += 1;
      if (recent.length < 80) recent.push(item);
    }
    return { total, match, mismatch, recent };
  }, [items, activeHubCode]);

  const hubTotalCount = activeHubSummary.total;
  const hubMatchCount = activeHubSummary.match;
  const hubMismatchCount = activeHubSummary.mismatch;
  const recentHubItems = activeHubSummary.recent;

  const duplicateBagSet = useMemo(() => {
    const seen = new Set<string>();
    const dups = new Set<string>();
    for (const item of items) {
      const k = item.bagNumber.toUpperCase();
      if (seen.has(k)) dups.add(k);
      else seen.add(k);
    }
    return dups;
  }, [items]);

  const duplicateIncomingSet = useMemo(() => {
    const seen = new Set<string>();
    const dups = new Set<string>();
    for (const item of incomingItems) {
      const k = item.code.toUpperCase();
      if (seen.has(k)) dups.add(k);
      else seen.add(k);
    }
    return dups;
  }, [incomingItems]);

  const handleSelectHub = (hubCode: string) => {
    setActiveHubCode(hubCode);
    showToast(`Hub aktif: ${hubCode}`);
  };

  const handleScanSubmit = (
    rawCode: string,
    source: 'camera' | 'manual',
    note = ''
  ): ScanFeedback & { ok: boolean } => {
    const bagNumber = rawCode.trim();
    if (!bagNumber) {
      return { ok: false, type: 'error', text: 'Nomor bagging kosong.' };
    }

    if (!allowDuplicate) {
      const existingHub = bagHubMapRef.current.get(bagNumber.toUpperCase());
      if (existingHub) {
        playDuplicateWarningTone(soundEnabled);
        return {
          ok: false,
          type: 'error',
          text: `Duplikat! Sudah ada di Hub ${existingHub}: ${bagNumber}`,
        };
      }
    }

    const matchRes = evaluateBagHubMatch(bagNumber, activeHubCode, hubs);

    if (matchRes.matchStatus === 'mismatch' && strictHubMatch) {
      playDuplicateWarningTone(soundEnabled);
      return {
        ok: false,
        type: 'error',
        text: `Ditolak: "${bagNumber}" terdeteksi Hub ${matchRes.detectedHubCode}, bukan ${activeHubCode}.`,
      };
    }

    const nextOrder = maxSortOrderRef.current + 1;
    maxSortOrderRef.current = nextOrder;

    const newItem: OutboundBagItem = {
      id: generateId('bag'),
      bagNumber,
      hubCode: activeHubCode,
      detectedHubCode: matchRes.detectedHubCode,
      matchStatus: matchRes.matchStatus,
      batchLabel: batchLabel.trim(),
      sortOrder: nextOrder,
      note,
      scannedAt: new Date().toISOString(),
      source,
    };

    bagHubMapRef.current.set(bagNumber.toUpperCase(), activeHubCode);
    setItems((prev) => [newItem, ...prev]);
    void dbPutItems(userId, [newItem]);
    void syncUpsertOutbound(userId, [newItem]);

    if (matchRes.matchStatus === 'mismatch') {
      playDuplicateWarningTone(soundEnabled);
      return {
        ok: true,
        type: 'warning',
        text: `Salah Hub! "${bagNumber}" terdeteksi Hub ${matchRes.detectedHubCode}.`,
        mismatchItemId: newItem.id,
        detectedHubCode: matchRes.detectedHubCode,
      };
    }

    playScanSuccessTone(soundEnabled);
    return {
      ok: true,
      type: 'success',
      text: `Masuk ke ${activeHubCode}: ${bagNumber}`,
    };
  };

  const handleBatchSubmit = (
    bagNumbers: string[],
    note = ''
  ): {
    added: number;
    mismatchCount: number;
    skippedDuplicates: number;
    rejectedMismatch: number;
  } => {
    const pendingSet = new Set<string>();
    let maxOrder = maxSortOrderRef.current;

    const toAdd: OutboundBagItem[] = [];
    let mismatchCount = 0;
    let skippedDuplicates = 0;
    let rejectedMismatch = 0;

    for (const raw of bagNumbers) {
      const code = raw.trim();
      if (!code) continue;
      const upper = code.toUpperCase();
      if (
        !allowDuplicate &&
        (bagHubMapRef.current.has(upper) || pendingSet.has(upper))
      ) {
        skippedDuplicates += 1;
        continue;
      }

      const matchRes = evaluateBagHubMatch(code, activeHubCode, hubs);
      if (matchRes.matchStatus === 'mismatch' && strictHubMatch) {
        rejectedMismatch += 1;
        continue;
      }
      if (matchRes.matchStatus === 'mismatch') mismatchCount += 1;

      maxOrder += 1;
      pendingSet.add(upper);
      toAdd.push({
        id: generateId('bag'),
        bagNumber: code,
        hubCode: activeHubCode,
        detectedHubCode: matchRes.detectedHubCode,
        matchStatus: matchRes.matchStatus,
        batchLabel: batchLabel.trim(),
        sortOrder: maxOrder,
        note,
        scannedAt: new Date().toISOString(),
        source: 'manual',
      });
    }

    if (toAdd.length > 0) {
      maxSortOrderRef.current = maxOrder;
      for (const added of toAdd) {
        bagHubMapRef.current.set(added.bagNumber.toUpperCase(), activeHubCode);
      }
      setItems((prev) => [...toAdd.reverse(), ...prev]);
      void dbPutItems(userId, toAdd);
      void syncUpsertOutbound(userId, toAdd);
      if (mismatchCount > 0) playDuplicateWarningTone(soundEnabled);
      else playScanSuccessTone(soundEnabled);
    } else {
      playDuplicateWarningTone(soundEnabled);
    }

    return {
      added: toAdd.length,
      mismatchCount,
      skippedDuplicates,
      rejectedMismatch,
    };
  };

  const handleMoveItemToHub = (itemId: string, targetHubCode: string) => {
    setItems((prev) => {
      let updatedItem: OutboundBagItem | null = null;
      const next = prev.map((item) => {
        if (item.id !== itemId) return item;
        const recheck = evaluateBagHubMatch(item.bagNumber, targetHubCode, hubs);
        updatedItem = {
          ...item,
          hubCode: targetHubCode,
          detectedHubCode: recheck.detectedHubCode,
          matchStatus: recheck.matchStatus,
        };
        bagHubMapRef.current.set(item.bagNumber.toUpperCase(), targetHubCode);
        return updatedItem;
      });
      if (updatedItem) {
        void dbPutItems(userId, [updatedItem]);
        void syncUpsertOutbound(userId, [updatedItem]);
      }
      return next;
    });
    showToast(`Dipindahkan ke Hub ${targetHubCode}.`);
  };

  const handleAddManualFromCrud = (data: {
    bagNumber: string;
    hubCode: string;
    batchLabel: string;
    note: string;
  }): { ok: boolean; message: string } => {
    const upper = data.bagNumber.toUpperCase();
    if (!allowDuplicate && bagHubMapRef.current.has(upper)) {
      return { ok: false, message: `Nomor bagging "${data.bagNumber}" sudah ada.` };
    }
    const matchRes = evaluateBagHubMatch(data.bagNumber, data.hubCode, hubs);
    const nextOrder = maxSortOrderRef.current + 1;
    maxSortOrderRef.current = nextOrder;
    const newItem: OutboundBagItem = {
      id: generateId('bag'),
      bagNumber: data.bagNumber,
      hubCode: data.hubCode,
      detectedHubCode: matchRes.detectedHubCode,
      matchStatus: matchRes.matchStatus,
      batchLabel: data.batchLabel,
      sortOrder: nextOrder,
      note: data.note,
      scannedAt: new Date().toISOString(),
      source: 'manual',
    };
    bagHubMapRef.current.set(upper, data.hubCode);
    setItems((prev) => [newItem, ...prev]);
    void dbPutItems(userId, [newItem]);
    void syncUpsertOutbound(userId, [newItem]);
    showToast(`Bagging ditambahkan ke ${data.hubCode}.`);
    return { ok: true, message: 'OK' };
  };

  const handleUpdateItem = (
    id: string,
    updates: {
      bagNumber: string;
      hubCode: string;
      matchStatus: HubMatchStatus;
      batchLabel: string;
      note: string;
      sortOrder: number;
    }
  ) => {
    setItems((prev) => {
      let updatedItem: OutboundBagItem | null = null;
      const next = prev.map((item) => {
        if (item.id !== id) return item;
        updatedItem = {
          ...item,
          bagNumber: updates.bagNumber,
          hubCode: updates.hubCode,
          matchStatus: updates.matchStatus,
          batchLabel: updates.batchLabel,
          note: updates.note,
          sortOrder: updates.sortOrder,
        };
        return updatedItem;
      });
      rebuildItemIndexes(next);
      if (updatedItem) {
        void dbPutItems(userId, [updatedItem]);
        void syncUpsertOutbound(userId, [updatedItem]);
      }
      return next;
    });
    showToast('Data diperbarui.');
  };

  const handleDeleteItems = (ids: string[]) => {
    const idSet = new Set(ids);
    setItems((prev) => {
      const next = prev.filter((item) => !idSet.has(item.id));
      rebuildItemIndexes(next);
      return next;
    });
    void dbDeleteItems(userId, ids);
    void syncDeleteOutbound(userId, ids);
    showToast(`${ids.length} data dihapus.`);
  };

  const handleClearAllOrHub = (hubCode: string) => {
    const msg =
      hubCode === 'ALL'
        ? `Kosongkan semua ${items.length.toLocaleString('id-ID')} data bagging?`
        : `Kosongkan semua data bagging Hub ${hubCode}?`;
    if (!window.confirm(msg)) return;

    if (hubCode === 'ALL') {
      setItems([]);
      bagHubMapRef.current.clear();
      maxSortOrderRef.current = 0;
      void dbClearAllItems(userId);
      void syncClearOutbound(userId, 'ALL');
      showToast('Semua data dikosongkan.');
    } else {
      setItems((prev) => {
        const removedIds: string[] = [];
        const kept: OutboundBagItem[] = [];
        for (const item of prev) {
          if (item.hubCode === hubCode) removedIds.push(item.id);
          else kept.push(item);
        }
        rebuildItemIndexes(kept);
        if (removedIds.length > 0) void dbDeleteItems(userId, removedIds);
        return kept;
      });
      void syncClearOutbound(userId, hubCode);
      showToast(`Data Hub ${hubCode} dikosongkan.`);
    }
  };

  const handleMoveItemOrder = (
    id: string,
    direction: 'up' | 'down',
    scopedIds: string[]
  ) => {
    const idx = scopedIds.indexOf(id);
    if (idx < 0) return;
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= scopedIds.length) return;

    const targetId = scopedIds[swapIdx];
    setItems((prev) => {
      const a = prev.find((x) => x.id === id);
      const b = prev.find((x) => x.id === targetId);
      if (!a || !b) return prev;
      const orderA = a.sortOrder;
      const orderB = b.sortOrder;
      const changed: OutboundBagItem[] = [];
      const next = prev.map((item) => {
        if (item.id === id) {
          const updated = {
            ...item,
            sortOrder: orderB === orderA ? orderA + (direction === 'up' ? -1 : 1) : orderB,
          };
          changed.push(updated);
          return updated;
        }
        if (item.id === targetId) {
          const updated = { ...item, sortOrder: orderA };
          changed.push(updated);
          return updated;
        }
        return item;
      });
      if (changed.length > 0) {
        void dbPutItems(userId, changed);
        void syncUpsertOutbound(userId, changed);
      }
      return next;
    });
  };

  const handleApplyClickOrder = (orderedIds: string[]) => {
    const rank = new Map<string, number>();
    orderedIds.forEach((id, index) => rank.set(id, index + 1));
    setItems((prev) => {
      const changed: OutboundBagItem[] = [];
      const next = prev.map((item) => {
        if (!rank.has(item.id)) return item;
        const updated = { ...item, sortOrder: rank.get(item.id)! };
        changed.push(updated);
        return updated;
      });
      if (changed.length > 0) {
        void dbPutItems(userId, changed);
        void syncUpsertOutbound(userId, changed);
      }
      return next;
    });
    showToast('Urutan disimpan.');
  };

  const handleAddHub = (
    code: string,
    label: string,
    pinned: boolean
  ): { ok: boolean; message: string } => {
    if (hubs.some((h) => h.code.toUpperCase() === code.toUpperCase())) {
      return { ok: false, message: `Hub ${code} sudah ada.` };
    }
    const maxOrder = hubs.length > 0 ? Math.max(...hubs.map((h) => h.sortOrder)) : 0;
    const newHub: HubItem = {
      id: generateId('hub'),
      code,
      label,
      sortOrder: maxOrder + 1,
      pinned,
      createdAt: new Date().toISOString(),
    };
    setHubs((prev) => [...prev, newHub]);
    void syncUpsertHubs(userId, [newHub]);
    showToast(`Hub ${code} ditambahkan.`);
    return { ok: true, message: 'OK' };
  };

  const handleUpdateHub = (
    id: string,
    updates: { code: string; label: string; pinned: boolean }
  ): { ok: boolean; message: string } => {
    const existing = hubs.find((h) => h.id === id);
    if (!existing) return { ok: false, message: 'Hub tidak ditemukan.' };
    if (
      hubs.some(
        (h) => h.id !== id && h.code.toUpperCase() === updates.code.toUpperCase()
      )
    ) {
      return { ok: false, message: `Kode Hub ${updates.code} sudah dipakai.` };
    }

    const oldCode = existing.code;
    const updatedHub: HubItem = {
      ...existing,
      code: updates.code,
      label: updates.label,
      pinned: updates.pinned,
    };
    setHubs((prev) => prev.map((h) => (h.id === id ? updatedHub : h)));
    void syncUpsertHubs(userId, [updatedHub]);
    if (oldCode !== updates.code) {
      setItems((prev) => {
        const changed: OutboundBagItem[] = [];
        const next = prev.map((s) => {
          if (s.hubCode !== oldCode) return s;
          const updated = { ...s, hubCode: updates.code };
          changed.push(updated);
          return updated;
        });
        rebuildItemIndexes(next);
        if (changed.length > 0) {
          void dbPutItems(userId, changed);
          void syncUpsertOutbound(userId, changed);
        }
        return next;
      });
      if (activeHubCode === oldCode) setActiveHubCode(updates.code);
    }
    showToast(`Hub ${updates.code} diperbarui.`);
    return { ok: true, message: 'OK' };
  };

  const handleDeleteHub = (id: string) => {
    if (hubs.length <= 1) {
      showToast('Minimal harus ada 1 Hub.');
      return;
    }
    const target = hubs.find((h) => h.id === id);
    if (!target) return;
    const relatedCount = items.filter((s) => s.hubCode === target.code).length;
    if (
      relatedCount > 0 &&
      !window.confirm(
        `Hub ${target.code} memiliki ${relatedCount} data bagging. Tetap hapus hub ini?`
      )
    ) {
      return;
    }
    setHubs((prev) => prev.filter((h) => h.id !== id));
    void syncDeleteHubs(userId, [id]);
    if (activeHubCode === target.code) {
      const nextHub = hubs.find((h) => h.id !== id);
      if (nextHub) setActiveHubCode(nextHub.code);
    }
    showToast(`Hub ${target.code} dihapus.`);
  };

  const handleTogglePinHub = (id: string) => {
    const target = hubs.find((h) => h.id === id);
    if (!target) return;
    const updated = { ...target, pinned: !target.pinned };
    setHubs((prev) => prev.map((h) => (h.id === id ? updated : h)));
    void syncUpsertHubs(userId, [updated]);
  };

  const handleMoveHubOrder = (id: string, direction: 'up' | 'down') => {
    const ordered = [...hubs].sort((a, b) => a.sortOrder - b.sortOrder);
    const idx = ordered.findIndex((h) => h.id === id);
    if (idx < 0) return;
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= ordered.length) return;
    [ordered[idx], ordered[swapIdx]] = [ordered[swapIdx], ordered[idx]];
    const next = ordered.map((h, i) => ({ ...h, sortOrder: i + 1 }));
    setHubs(next);
    void syncUpsertHubs(userId, next);
  };

  const handleApplyHubClickOrder = (orderedIds: string[]) => {
    const rank = new Map<string, number>();
    orderedIds.forEach((id, i) => rank.set(id, i + 1));
    const next = hubs.map((h) => (rank.has(h.id) ? { ...h, sortOrder: rank.get(h.id)! } : h));
    setHubs(next);
    void syncUpsertHubs(userId, next);
    showToast('Urutan Hub disimpan.');
  };

  const handleSortHubsBy = (mode: 'az' | 'za' | 'most-bags') => {
    const counts = new Map<string, number>();
    for (const s of items) counts.set(s.hubCode, (counts.get(s.hubCode) ?? 0) + 1);

    const sorted = [...hubs].sort((a, b) => {
      if (mode === 'az') return a.code.localeCompare(b.code);
      if (mode === 'za') return b.code.localeCompare(a.code);
      return (counts.get(b.code) ?? 0) - (counts.get(a.code) ?? 0);
    });
    const next = sorted.map((h, i) => ({ ...h, sortOrder: i + 1 }));
    setHubs(next);
    void syncUpsertHubs(userId, next);
    showToast('Daftar Hub diurutkan.');
  };

  const handleResetDefaultHubs = () => {
    if (!window.confirm('Kembalikan 53 Hub bawaan?')) return;
    const defaults = createDefaultHubs(userId);
    setHubs(defaults);
    void syncReplaceHubs(userId, defaults);
    showToast('53 Hub bawaan dikembalikan.');
  };

  const handleExportActiveHub = () => {
    const hubItems = items
      .filter((s) => s.hubCode === activeHubCode)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    const res = exportToExcel({
      mode: 'single-hub',
      items: hubItems,
      allItems: items,
      hubs,
      selectedHubCode: activeHubCode,
    });
    showToast(`Excel Hub ${activeHubCode} diunduh (${res.rowCount} bag).`);
  };

  const handleExportFiltered = (filteredItems: OutboundBagItem[], hubCode: string) => {
    const res = exportToExcel({
      mode: hubCode !== 'ALL' ? 'single-hub' : 'filtered',
      items: filteredItems,
      allItems: items,
      hubs,
      selectedHubCode: hubCode,
    });
    showToast(`Excel diunduh (${res.rowCount} bag).`);
  };

  const handleSendWhatsApp = (targetItems: OutboundBagItem[], hubCode: string) => {
    const res = shareSortirToWhatsApp({
      items: targetItems,
      hubs,
      filterHub: hubCode,
    });
    showToast(res.message);
  };

  const handleExportMultiHub = () => {
    exportToExcel({
      mode: 'multi-hub',
      items,
      allItems: items,
      hubs,
    });
    showToast('Excel multi-sheet diunduh.');
  };

  const handleExportSingleHub = (hubCode: string) => {
    const hubItems = items
      .filter((s) => s.hubCode === hubCode)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    exportToExcel({
      mode: 'single-hub',
      items: hubItems,
      allItems: items,
      hubs,
      selectedHubCode: hubCode,
    });
    showToast(`Excel Hub ${hubCode} diunduh.`);
  };

  // --- Incoming Handlers (Tanpa Hub) ---
  const handleIncomingScanSubmit = (
    rawCode: string,
    source: 'camera' | 'manual',
    note = ''
  ): ScanFeedback & { ok: boolean } => {
    const code = rawCode.trim();
    if (!code) {
      return { ok: false, type: 'error', text: 'Nomor barcode kosong.' };
    }

    const upper = code.toUpperCase();
    if (!incomingAllowDuplicate && incomingCodeSetRef.current.has(upper)) {
      playDuplicateWarningTone(soundEnabled);
      return {
        ok: false,
        type: 'error',
        text: `Duplikat! ${code} sudah discan di Incoming.`,
      };
    }

    const nextOrder = incomingMaxOrderRef.current + 1;
    incomingMaxOrderRef.current = nextOrder;

    const newItem: IncomingItem = {
      id: generateId('in'),
      code,
      batchLabel: incomingBatchLabel.trim(),
      sortOrder: nextOrder,
      note,
      scannedAt: new Date().toISOString(),
      source,
    };

    incomingCodeSetRef.current.add(upper);
    setIncomingItems((prev) => [newItem, ...prev]);
    void dbPutIncomingItems(userId, [newItem]);
    void syncUpsertIncoming(userId, [newItem]);
    playScanSuccessTone(soundEnabled);

    return {
      ok: true,
      type: 'success',
      text: `Masuk Incoming: ${code}`,
    };
  };

  const handleIncomingBatchSubmit = (
    codes: string[],
    note = ''
  ): {
    added: number;
    mismatchCount: number;
    skippedDuplicates: number;
    rejectedMismatch: number;
  } => {
    const pendingSet = new Set<string>();
    let maxOrder = incomingMaxOrderRef.current;
    const toAdd: IncomingItem[] = [];
    let skippedDuplicates = 0;

    for (const raw of codes) {
      const code = raw.trim();
      if (!code) continue;
      const upper = code.toUpperCase();
      if (
        !incomingAllowDuplicate &&
        (incomingCodeSetRef.current.has(upper) || pendingSet.has(upper))
      ) {
        skippedDuplicates += 1;
        continue;
      }

      maxOrder += 1;
      pendingSet.add(upper);
      toAdd.push({
        id: generateId('in'),
        code,
        batchLabel: incomingBatchLabel.trim(),
        sortOrder: maxOrder,
        note,
        scannedAt: new Date().toISOString(),
        source: 'manual',
      });
    }

    if (toAdd.length > 0) {
      incomingMaxOrderRef.current = maxOrder;
      for (const added of toAdd) {
        incomingCodeSetRef.current.add(added.code.toUpperCase());
      }
      setIncomingItems((prev) => [...toAdd.reverse(), ...prev]);
      void dbPutIncomingItems(userId, toAdd);
      void syncUpsertIncoming(userId, toAdd);
      playScanSuccessTone(soundEnabled);
    } else {
      playDuplicateWarningTone(soundEnabled);
    }

    return {
      added: toAdd.length,
      mismatchCount: 0,
      skippedDuplicates,
      rejectedMismatch: 0,
    };
  };

  const handleUpdateIncomingItem = (
    id: string,
    updates: { code: string; batchLabel: string; note: string; sortOrder: number }
  ) => {
    setIncomingItems((prev) => {
      let updatedItem: IncomingItem | null = null;
      const next = prev.map((item) => {
        if (item.id !== id) return item;
        updatedItem = {
          ...item,
          code: updates.code,
          batchLabel: updates.batchLabel,
          note: updates.note,
          sortOrder: updates.sortOrder,
        };
        return updatedItem;
      });
      rebuildIncomingIndexes(next);
      if (updatedItem) {
        void dbPutIncomingItems(userId, [updatedItem]);
        void syncUpsertIncoming(userId, [updatedItem]);
      }
      return next;
    });
    showToast('Data incoming diperbarui.');
  };

  const handleDeleteIncomingItems = (ids: string[]) => {
    const idSet = new Set(ids);
    setIncomingItems((prev) => {
      const next = prev.filter((item) => !idSet.has(item.id));
      rebuildIncomingIndexes(next);
      return next;
    });
    void dbDeleteIncomingItems(userId, ids);
    void syncDeleteIncoming(userId, ids);
    showToast(`${ids.length} data incoming dihapus.`);
  };

  const handleClearIncoming = () => {
    if (
      !window.confirm(
        `Kosongkan semua ${incomingItems.length.toLocaleString('id-ID')} data incoming?`
      )
    ) {
      return;
    }
    setIncomingItems([]);
    incomingCodeSetRef.current.clear();
    incomingMaxOrderRef.current = 0;
    void dbClearAllIncomingItems(userId);
    void syncClearIncoming(userId);
    showToast('Semua data incoming dikosongkan.');
  };

  const handleExportIncomingExcel = (targetItems: IncomingItem[]) => {
    const res = exportIncomingToExcel(targetItems);
    showToast(`Excel Incoming diunduh (${res.rowCount.toLocaleString('id-ID')} item).`);
  };

  const handleSendIncomingWhatsApp = (targetItems: IncomingItem[]) => {
    const res = shareIncomingToWhatsApp(targetItems);
    showToast(res.message);
  };

  const navItems: { id: AppTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'scan', label: 'Scan', icon: <QrCode className="w-4 h-4" /> },
    {
      id: 'incoming',
      label: 'Incoming',
      icon: <PackageCheck className="w-4 h-4" />,
      badge: incomingItems.length,
    },
    {
      id: 'sortir',
      label: 'Sortir Hub',
      icon: <ClipboardList className="w-4 h-4" />,
      badge: items.length,
    },
    {
      id: 'hubs',
      label: 'Daftar Hub',
      icon: <MapPin className="w-4 h-4" />,
      badge: hubs.length,
    },
    ...(user.role === 'admin'
      ? [{ id: 'admin' as AppTab, label: 'Admin', icon: <ShieldCheck className="w-4 h-4" /> }]
      : []),
  ];

  return (
    <div className="min-h-screen bg-[#F6F8FB] text-slate-900 pb-24 sm:pb-10">
      {/* Clean Minimal Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/70">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0">
              <QrCode className="w-4 h-4" />
            </div>
            <span className="text-base font-extrabold tracking-tight text-slate-900 hidden xs:inline sm:inline">
              NumBag
            </span>
            <button
              type="button"
              onClick={() => setSupabaseModalOpen(true)}
              className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-[10px] font-bold border transition shrink-0 ${
                syncStatus === 'realtime'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                  : syncStatus === 'schema_missing'
                    ? 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                    : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200/70'
              }`}
              title="Status koneksi Supabase Realtime"
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  syncStatus === 'realtime'
                    ? 'bg-emerald-500 animate-pulse'
                    : syncStatus === 'schema_missing'
                      ? 'bg-amber-500'
                      : syncStatus === 'connecting'
                        ? 'bg-sky-500 animate-pulse'
                        : 'bg-slate-400'
                }`}
              />
              {syncStatus === 'realtime'
                ? 'Realtime'
                : syncStatus === 'schema_missing'
                  ? 'Setup DB'
                  : syncStatus === 'connecting'
                    ? 'Sync...'
                    : 'Lokal'}
            </button>
          </div>

          <nav className="hidden md:flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
            {navItems.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  activeTab === tab.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
                {tab.badge !== undefined && tab.badge > 0 && (
                  <span className="text-[11px] font-bold text-slate-400">
                    {tab.badge}
                  </span>
                )}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-1.5 shrink-0">
            <span
              className="hidden sm:inline-block max-w-[120px] truncate px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-semibold"
              title={`${user.username} (${user.role})`}
            >
              {userDisplay}
            </span>

            <button
              type="button"
              onClick={() => {
                if (activeTab === 'incoming') {
                  handleExportIncomingExcel(incomingItems);
                } else {
                  setExportModalOpen(true);
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm transition active:scale-[0.98]"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span className="hidden sm:inline">Unduh Excel</span>
              <span className="sm:hidden">Excel</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (window.confirm(`Keluar dari akun ${user.username}?`)) {
                  void onLogout();
                }
              }}
              className="p-2 rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition"
              title={`Keluar (${user.username})`}
              aria-label="Keluar"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main
        className={`mx-auto px-4 pt-4 space-y-4 ${
          activeTab === 'scan' ? 'max-w-2xl' : 'max-w-5xl'
        }`}
      >
        {activeTab === 'scan' && (
          <div className="space-y-4">
            <OutboundHeaderBar
              activeHub={activeHub}
              hubTotalCount={hubTotalCount}
              hubMatchCount={hubMatchCount}
              hubMismatchCount={hubMismatchCount}
              batchLabel={batchLabel}
              onChangeBatchLabel={setBatchLabel}
              onOpenHubPicker={() => setHubPickerOpen(true)}
              onDownloadHubExcel={handleExportActiveHub}
            />

            <QrScannerPanel
              activeHubCode={activeHubCode}
              soundEnabled={soundEnabled}
              onToggleSound={() => setSoundEnabled((v) => !v)}
              allowDuplicate={allowDuplicate}
              onToggleAllowDuplicate={() => setAllowDuplicate((v) => !v)}
              strictHubMatch={strictHubMatch}
              onToggleStrictHubMatch={() => setStrictHubMatch((v) => !v)}
              onScanSubmit={handleScanSubmit}
              onBatchSubmit={handleBatchSubmit}
              onMoveItemToHub={handleMoveItemToHub}
            />

            {/* Clean Recent List */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-700">
                  Hasil Scan — {activeHubCode} ({hubTotalCount.toLocaleString('id-ID')})
                </span>
                <div className="flex items-center gap-2">
                  {hubTotalCount > 0 && (
                    <button
                      type="button"
                      onClick={() => handleClearAllOrHub(activeHubCode)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                      title={`Kosongkan Hub ${activeHubCode}`}
                    >
                      <Eraser className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setSortirFilterHub(activeHubCode);
                      setActiveTab('sortir');
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-sky-600 hover:text-sky-700"
                  >
                    Sortir
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {isHydrating ? (
                <div className="py-8 px-4 text-center text-xs text-slate-400">
                  Memuat data dari penyimpanan lokal...
                </div>
              ) : recentHubItems.length === 0 ? (
                <div className="py-8 px-4 text-center text-xs text-slate-400">
                  Belum ada nomor bagging di Hub {activeHubCode}.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                  {recentHubItems.map((item, idx) => {
                    const isMismatch = item.matchStatus === 'mismatch';
                    const isDuplicate = duplicateBagSet.has(item.bagNumber.toUpperCase());
                    const isRed = isMismatch || isDuplicate;
                    return (
                      <div
                        key={item.id}
                        className={`px-4 py-2.5 flex items-center justify-between gap-2 ${
                          isRed ? 'bg-rose-50/70' : ''
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="text-[11px] font-semibold text-slate-400 w-7 shrink-0 tabular-nums">
                            {hubTotalCount - idx}.
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <p
                                className={`font-mono text-xs sm:text-sm font-bold truncate ${
                                  isDuplicate ? 'text-rose-700' : 'text-slate-900'
                                }`}
                              >
                                {item.bagNumber}
                              </p>
                              {isDuplicate && (
                                <span className="shrink-0 px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 text-[10px] font-bold">
                                  Duplikat
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2 text-[11px]">
                              {isMismatch ? (
                                <span className="inline-flex items-center gap-1 text-rose-600 font-semibold">
                                  <AlertTriangle className="w-3 h-3" />
                                  Salah ({item.detectedHubCode})
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-emerald-600 font-medium">
                                  <CheckCircle2 className="w-3 h-3" />
                                  Sesuai
                                </span>
                              )}
                              <span className="text-slate-400">
                                {new Date(item.scannedAt).toLocaleTimeString('id-ID', {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {isMismatch && item.detectedHubCode && (
                            <button
                              type="button"
                              onClick={() => handleMoveItemToHub(item.id, item.detectedHubCode!)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-sky-50 text-sky-700 text-[11px] font-semibold"
                            >
                              <ArrowRightLeft className="w-3 h-3" />
                              {item.detectedHubCode}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteItems([item.id])}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                  {hubTotalCount > recentHubItems.length && (
                    <button
                      type="button"
                      onClick={() => {
                        setSortirFilterHub(activeHubCode);
                        setActiveTab('sortir');
                      }}
                      className="w-full py-2.5 px-4 text-center text-[11px] font-semibold text-sky-700 bg-sky-50/60 hover:bg-sky-50 transition"
                    >
                      Menampilkan {recentHubItems.length} terbaru dari {hubTotalCount.toLocaleString('id-ID')} data — lihat semua di Sortir Hub →
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'incoming' && (
          <IncomingTab
            items={incomingItems}
            duplicateCodeSet={duplicateIncomingSet}
            isHydrating={isHydrating}
            batchLabel={incomingBatchLabel}
            onChangeBatchLabel={setIncomingBatchLabel}
            soundEnabled={soundEnabled}
            onToggleSound={() => setSoundEnabled((v) => !v)}
            allowDuplicate={incomingAllowDuplicate}
            onToggleAllowDuplicate={() => setIncomingAllowDuplicate((v) => !v)}
            onScanSubmit={handleIncomingScanSubmit}
            onBatchSubmit={handleIncomingBatchSubmit}
            onUpdateItem={handleUpdateIncomingItem}
            onDeleteItems={handleDeleteIncomingItems}
            onClearAll={handleClearIncoming}
            onExportExcel={handleExportIncomingExcel}
            onSendWhatsApp={handleSendIncomingWhatsApp}
          />
        )}

        {activeTab === 'sortir' && (
          <SortirCrudTab
            hubs={hubs}
            items={items}
            duplicateBagSet={duplicateBagSet}
            filterHub={sortirFilterHub}
            onChangeFilterHub={setSortirFilterHub}
            onAddManualItem={handleAddManualFromCrud}
            onUpdateItem={handleUpdateItem}
            onMoveItemToHub={handleMoveItemToHub}
            onDeleteItems={handleDeleteItems}
            onClearAllOrHub={handleClearAllOrHub}
            onMoveItemOrder={handleMoveItemOrder}
            onApplyClickOrder={handleApplyClickOrder}
            onExportFiltered={handleExportFiltered}
            onSendWhatsApp={handleSendWhatsApp}
          />
        )}

        {activeTab === 'hubs' && (
          <HubCrudTab
            hubs={hubs}
            items={items}
            onAddHub={handleAddHub}
            onUpdateHub={handleUpdateHub}
            onDeleteHub={handleDeleteHub}
            onTogglePinHub={handleTogglePinHub}
            onMoveHubOrder={handleMoveHubOrder}
            onApplyHubClickOrder={handleApplyHubClickOrder}
            onSortHubsBy={handleSortHubsBy}
            onResetDefaultHubs={handleResetDefaultHubs}
            onViewHubSortir={(code) => {
              setSortirFilterHub(code);
              setActiveTab('sortir');
            }}
          />
        )}

        {activeTab === 'admin' && user.role === 'admin' && (
          <AdminTab onNotify={showToast} />
        )}
      </main>

      {/* Clean Mobile Bottom Bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200/80 px-1.5 py-1.5 flex items-center justify-around">
        {navItems.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 px-1 py-1.5 rounded-xl transition ${
                isActive ? 'text-sky-600' : 'text-slate-400'
              }`}
            >
              {tab.icon}
              <span className="text-[10px] font-semibold truncate max-w-full">
                {tab.label}
              </span>
              {tab.badge !== undefined && tab.badge > 0 && (
                <span className="absolute top-0.5 right-1.5 px-1 rounded-full bg-sky-600 text-white text-[9px] font-bold leading-tight">
                  {tab.badge > 999 ? `${Math.floor(tab.badge / 1000)}rb+` : tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <HubPickerModal
        isOpen={hubPickerOpen}
        onClose={() => setHubPickerOpen(false)}
        hubs={hubs}
        items={items}
        selectedHubCode={activeHubCode}
        onSelectHub={handleSelectHub}
      />

      <ExcelExportModal
        isOpen={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        hubs={hubs}
        items={items}
        activeHubCode={activeHubCode}
        onExportMultiHub={handleExportMultiHub}
        onExportSingleHub={handleExportSingleHub}
      />

      <SupabaseSetupModal
        isOpen={supabaseModalOpen}
        onClose={() => setSupabaseModalOpen(false)}
        syncStatus={syncStatus}
        onRetrySync={connectAndSyncSupabase}
      />

      {toast && (
        <div className="fixed bottom-20 sm:bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-slate-900 text-white text-xs font-medium shadow-lg flex items-center gap-2 max-w-[90vw]">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span className="truncate">{toast}</span>
        </div>
      )}
    </div>
  );
};

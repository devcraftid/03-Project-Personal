import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowRightLeft,
  CheckCircle2,
  ClipboardList,
  Eraser,
  FileSpreadsheet,
  MapPin,
  PackageCheck,
  QrCode,
  Trash2,
} from 'lucide-react';
import { AppTab, HubItem, HubMatchStatus, IncomingItem, OutboundBagItem } from './types';
import { createDefaultHubs } from './data/defaultHubs';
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
  loadAllIncomingItemsFromDb,
  loadAllItemsFromDb,
} from './utils/db';
import { evaluateBagHubMatch } from './utils/hubMatcher';
import { playDuplicateWarningTone, playScanSuccessTone } from './utils/sound';
import { exportIncomingToExcel, exportToExcel } from './utils/excelExport';
import { shareIncomingToWhatsApp, shareSortirToWhatsApp } from './utils/whatsappShare';
import { HubPickerModal } from './components/HubPickerModal';
import { OutboundHeaderBar } from './components/OutboundHeaderBar';
import { QrScannerPanel, ScanFeedback } from './components/QrScannerPanel';
import { IncomingTab } from './components/IncomingTab';
import { SortirCrudTab } from './components/SortirCrudTab';
import { HubCrudTab } from './components/HubCrudTab';
import { ExcelExportModal } from './components/ExcelExportModal';

export default function App() {
  useState(() => {
    clearLegacyV1Data();
    return true;
  });

  const [activeTab, setActiveTab] = useState<AppTab>('scan');
  const [hubs, setHubs] = useState<HubItem[]>(() => loadHubs());
  const [items, setItems] = useState<OutboundBagItem[]>([]);
  const [incomingItems, setIncomingItems] = useState<IncomingItem[]>([]);
  const [isHydrating, setIsHydrating] = useState(true);

  const [activeHubCode, setActiveHubCode] = useState<string>(() => loadActiveHubCode());
  const [batchLabel, setBatchLabel] = useState<string>(() => loadBatchLabel());
  const [incomingBatchLabel, setIncomingBatchLabel] = useState<string>(() =>
    loadIncomingBatchLabel()
  );
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => loadSoundEnabled());
  const [allowDuplicate, setAllowDuplicate] = useState<boolean>(() => loadAllowDuplicate());
  const [incomingAllowDuplicate, setIncomingAllowDuplicate] = useState<boolean>(() =>
    loadIncomingAllowDuplicate()
  );
  const [strictHubMatch, setStrictHubMatch] = useState<boolean>(() => loadStrictHubMatch());

  const [sortirFilterHub, setSortirFilterHub] = useState<string>('ALL');
  const [hubPickerOpen, setHubPickerOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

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

  useEffect(() => {
    let cancelled = false;
    void Promise.all([loadAllItemsFromDb(), loadAllIncomingItemsFromDb()]).then(
      ([loadedOutbound, loadedIncoming]) => {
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
      }
    );
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => saveHubs(hubs), [hubs]);
  useEffect(() => saveActiveHubCode(activeHubCode), [activeHubCode]);
  useEffect(() => saveBatchLabel(batchLabel), [batchLabel]);
  useEffect(() => saveIncomingBatchLabel(incomingBatchLabel), [incomingBatchLabel]);
  useEffect(() => saveSoundEnabled(soundEnabled), [soundEnabled]);
  useEffect(() => saveAllowDuplicate(allowDuplicate), [allowDuplicate]);
  useEffect(() => saveIncomingAllowDuplicate(incomingAllowDuplicate), [incomingAllowDuplicate]);
  useEffect(() => saveStrictHubMatch(strictHubMatch), [strictHubMatch]);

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
    void dbPutItems([newItem]);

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
      void dbPutItems(toAdd);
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
      if (updatedItem) void dbPutItems([updatedItem]);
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
    void dbPutItems([newItem]);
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
      if (updatedItem) void dbPutItems([updatedItem]);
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
    void dbDeleteItems(ids);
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
      void dbClearAllItems();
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
        if (removedIds.length > 0) void dbDeleteItems(removedIds);
        return kept;
      });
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
      if (changed.length > 0) void dbPutItems(changed);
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
      if (changed.length > 0) void dbPutItems(changed);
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
    setHubs((prev) => [
      ...prev,
      {
        id: generateId('hub'),
        code,
        label,
        sortOrder: maxOrder + 1,
        pinned,
        createdAt: new Date().toISOString(),
      },
    ]);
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
    setHubs((prev) =>
      prev.map((h) =>
        h.id === id
          ? { ...h, code: updates.code, label: updates.label, pinned: updates.pinned }
          : h
      )
    );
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
        if (changed.length > 0) void dbPutItems(changed);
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
    if (activeHubCode === target.code) {
      const nextHub = hubs.find((h) => h.id !== id);
      if (nextHub) setActiveHubCode(nextHub.code);
    }
    showToast(`Hub ${target.code} dihapus.`);
  };

  const handleTogglePinHub = (id: string) => {
    setHubs((prev) =>
      prev.map((h) => (h.id === id ? { ...h, pinned: !h.pinned } : h))
    );
  };

  const handleMoveHubOrder = (id: string, direction: 'up' | 'down') => {
    const ordered = [...hubs].sort((a, b) => a.sortOrder - b.sortOrder);
    const idx = ordered.findIndex((h) => h.id === id);
    if (idx < 0) return;
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= ordered.length) return;
    [ordered[idx], ordered[swapIdx]] = [ordered[swapIdx], ordered[idx]];
    setHubs(ordered.map((h, i) => ({ ...h, sortOrder: i + 1 })));
  };

  const handleApplyHubClickOrder = (orderedIds: string[]) => {
    const rank = new Map<string, number>();
    orderedIds.forEach((id, i) => rank.set(id, i + 1));
    setHubs((prev) =>
      prev.map((h) => (rank.has(h.id) ? { ...h, sortOrder: rank.get(h.id)! } : h))
    );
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
    setHubs(sorted.map((h, i) => ({ ...h, sortOrder: i + 1 })));
    showToast('Daftar Hub diurutkan.');
  };

  const handleResetDefaultHubs = () => {
    if (!window.confirm('Kembalikan 53 Hub bawaan?')) return;
    setHubs(createDefaultHubs());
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
    void dbPutIncomingItems([newItem]);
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
      void dbPutIncomingItems(toAdd);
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
      if (updatedItem) void dbPutIncomingItems([updatedItem]);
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
    void dbDeleteIncomingItems(ids);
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
    void dbClearAllIncomingItems();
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
  ];

  return (
    <div className="min-h-screen bg-[#F6F8FB] text-slate-900 pb-24 sm:pb-10">
      {/* Clean Minimal Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/70">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0">
              <QrCode className="w-4 h-4" />
            </div>
            <span className="text-base font-extrabold tracking-tight text-slate-900">
              NumBag
            </span>
          </div>

          <nav className="hidden sm:flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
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
            <span>Unduh Excel</span>
          </button>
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
      </main>

      {/* Clean Mobile Bottom Bar */}
      <nav className="sm:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200/80 px-2 py-1.5 flex items-center justify-around">
        {navItems.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex flex-col items-center justify-center gap-0.5 px-3 py-1.5 rounded-xl transition ${
                isActive ? 'text-sky-600' : 'text-slate-400'
              }`}
            >
              {tab.icon}
              <span className="text-[11px] font-semibold">{tab.label}</span>
              {tab.badge !== undefined && tab.badge > 0 && (
                <span className="absolute top-1 right-1 px-1.5 rounded-full bg-sky-600 text-white text-[9px] font-bold leading-tight">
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

      {toast && (
        <div className="fixed bottom-20 sm:bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-slate-900 text-white text-xs font-medium shadow-lg flex items-center gap-2 max-w-[90vw]">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span className="truncate">{toast}</span>
        </div>
      )}
    </div>
  );
}

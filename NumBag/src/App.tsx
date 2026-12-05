import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowRightLeft,
  CheckCircle2,
  ClipboardList,
  Eraser,
  FileSpreadsheet,
  MapPin,
  QrCode,
  Trash2,
} from 'lucide-react';
import { AppTab, HubItem, HubMatchStatus, OutboundBagItem } from './types';
import { createDefaultHubs } from './data/defaultHubs';
import {
  clearLegacyV1Data,
  generateId,
  loadActiveHubCode,
  loadAllowDuplicate,
  loadBatchLabel,
  loadHubs,
  loadOutboundItems,
  loadSoundEnabled,
  loadStrictHubMatch,
  saveActiveHubCode,
  saveAllowDuplicate,
  saveBatchLabel,
  saveHubs,
  saveOutboundItems,
  saveSoundEnabled,
  saveStrictHubMatch,
} from './utils/storage';
import { evaluateBagHubMatch } from './utils/hubMatcher';
import { playDuplicateWarningTone, playScanSuccessTone } from './utils/sound';
import { exportToExcel } from './utils/excelExport';
import { shareSortirToWhatsApp } from './utils/whatsappShare';
import { HubPickerModal } from './components/HubPickerModal';
import { OutboundHeaderBar } from './components/OutboundHeaderBar';
import { QrScannerPanel, ScanFeedback } from './components/QrScannerPanel';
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
  const [items, setItems] = useState<OutboundBagItem[]>(() => loadOutboundItems());

  const [activeHubCode, setActiveHubCode] = useState<string>(() => loadActiveHubCode());
  const [batchLabel, setBatchLabel] = useState<string>(() => loadBatchLabel());
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => loadSoundEnabled());
  const [allowDuplicate, setAllowDuplicate] = useState<boolean>(() => loadAllowDuplicate());
  const [strictHubMatch, setStrictHubMatch] = useState<boolean>(() => loadStrictHubMatch());

  const [sortirFilterHub, setSortirFilterHub] = useState<string>('ALL');
  const [hubPickerOpen, setHubPickerOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => setToast(msg);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => saveHubs(hubs), [hubs]);
  useEffect(() => saveOutboundItems(items), [items]);
  useEffect(() => saveActiveHubCode(activeHubCode), [activeHubCode]);
  useEffect(() => saveBatchLabel(batchLabel), [batchLabel]);
  useEffect(() => saveSoundEnabled(soundEnabled), [soundEnabled]);
  useEffect(() => saveAllowDuplicate(allowDuplicate), [allowDuplicate]);
  useEffect(() => saveStrictHubMatch(strictHubMatch), [strictHubMatch]);

  const activeHub = useMemo(
    () => hubs.find((h) => h.code === activeHubCode) ?? hubs[0],
    [hubs, activeHubCode]
  );

  const activeHubItems = useMemo(
    () =>
      items
        .filter((s) => s.hubCode === activeHubCode)
        .sort((a, b) => new Date(b.scannedAt).getTime() - new Date(a.scannedAt).getTime()),
    [items, activeHubCode]
  );

  const hubMatchCount = useMemo(
    () => activeHubItems.filter((i) => i.matchStatus === 'match').length,
    [activeHubItems]
  );
  const hubMismatchCount = useMemo(
    () => activeHubItems.filter((i) => i.matchStatus === 'mismatch').length,
    [activeHubItems]
  );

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
      const dup = items.find((s) => s.bagNumber.toUpperCase() === bagNumber.toUpperCase());
      if (dup) {
        playDuplicateWarningTone(soundEnabled);
        return {
          ok: false,
          type: 'warning',
          text: `Sudah ada di Hub ${dup.hubCode}: ${bagNumber}`,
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

    const nextOrder =
      items.length > 0 ? Math.max(...items.map((s) => s.sortOrder)) + 1 : 1;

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

    setItems((prev) => [newItem, ...prev]);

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
    const existingSet = new Set(items.map((s) => s.bagNumber.toUpperCase()));
    let maxOrder = items.length > 0 ? Math.max(...items.map((s) => s.sortOrder)) : 0;

    const toAdd: OutboundBagItem[] = [];
    let mismatchCount = 0;
    let skippedDuplicates = 0;
    let rejectedMismatch = 0;

    for (const raw of bagNumbers) {
      const code = raw.trim();
      if (!code) continue;
      if (
        !allowDuplicate &&
        (existingSet.has(code.toUpperCase()) ||
          toAdd.some((x) => x.bagNumber.toUpperCase() === code.toUpperCase()))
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
      setItems((prev) => [...toAdd.reverse(), ...prev]);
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
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== itemId) return item;
        const recheck = evaluateBagHubMatch(item.bagNumber, targetHubCode, hubs);
        return {
          ...item,
          hubCode: targetHubCode,
          detectedHubCode: recheck.detectedHubCode,
          matchStatus: recheck.matchStatus,
        };
      })
    );
    showToast(`Dipindahkan ke Hub ${targetHubCode}.`);
  };

  const handleAddManualFromCrud = (data: {
    bagNumber: string;
    hubCode: string;
    batchLabel: string;
    note: string;
  }): { ok: boolean; message: string } => {
    if (
      !allowDuplicate &&
      items.some((i) => i.bagNumber.toUpperCase() === data.bagNumber.toUpperCase())
    ) {
      return { ok: false, message: `Nomor bagging "${data.bagNumber}" sudah ada.` };
    }
    const matchRes = evaluateBagHubMatch(data.bagNumber, data.hubCode, hubs);
    const maxOrder = items.length > 0 ? Math.max(...items.map((s) => s.sortOrder)) : 0;
    const newItem: OutboundBagItem = {
      id: generateId('bag'),
      bagNumber: data.bagNumber,
      hubCode: data.hubCode,
      detectedHubCode: matchRes.detectedHubCode,
      matchStatus: matchRes.matchStatus,
      batchLabel: data.batchLabel,
      sortOrder: maxOrder + 1,
      note: data.note,
      scannedAt: new Date().toISOString(),
      source: 'manual',
    };
    setItems((prev) => [newItem, ...prev]);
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
    setItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              bagNumber: updates.bagNumber,
              hubCode: updates.hubCode,
              matchStatus: updates.matchStatus,
              batchLabel: updates.batchLabel,
              note: updates.note,
              sortOrder: updates.sortOrder,
            }
          : item
      )
    );
    showToast('Data diperbarui.');
  };

  const handleDeleteItems = (ids: string[]) => {
    const idSet = new Set(ids);
    setItems((prev) => prev.filter((item) => !idSet.has(item.id)));
    showToast(`${ids.length} data dihapus.`);
  };

  const handleClearAllOrHub = (hubCode: string) => {
    const msg =
      hubCode === 'ALL'
        ? `Kosongkan semua ${items.length} data bagging?`
        : `Kosongkan semua data bagging Hub ${hubCode}?`;
    if (!window.confirm(msg)) return;

    if (hubCode === 'ALL') {
      setItems([]);
      showToast('Semua data dikosongkan.');
    } else {
      setItems((prev) => prev.filter((i) => i.hubCode !== hubCode));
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
      return prev.map((item) => {
        if (item.id === id)
          return {
            ...item,
            sortOrder: orderB === orderA ? orderA + (direction === 'up' ? -1 : 1) : orderB,
          };
        if (item.id === targetId) return { ...item, sortOrder: orderA };
        return item;
      });
    });
  };

  const handleApplyClickOrder = (orderedIds: string[]) => {
    const rank = new Map<string, number>();
    orderedIds.forEach((id, index) => rank.set(id, index + 1));
    setItems((prev) =>
      prev.map((item) =>
        rank.has(item.id) ? { ...item, sortOrder: rank.get(item.id)! } : item
      )
    );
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
      setItems((prev) =>
        prev.map((s) => (s.hubCode === oldCode ? { ...s, hubCode: updates.code } : s))
      );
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

  const navItems: { id: AppTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'scan', label: 'Scan', icon: <QrCode className="w-4 h-4" /> },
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
            onClick={() => setExportModalOpen(true)}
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
              hubTotalCount={activeHubItems.length}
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
                  Hasil Scan — {activeHubCode} ({activeHubItems.length})
                </span>
                <div className="flex items-center gap-2">
                  {activeHubItems.length > 0 && (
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

              {activeHubItems.length === 0 ? (
                <div className="py-8 px-4 text-center text-xs text-slate-400">
                  Belum ada nomor bagging di Hub {activeHubCode}.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                  {activeHubItems.map((item, idx) => {
                    const isMismatch = item.matchStatus === 'mismatch';
                    return (
                      <div
                        key={item.id}
                        className={`px-4 py-2.5 flex items-center justify-between gap-2 ${
                          isMismatch ? 'bg-rose-50/40' : ''
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="text-[11px] font-semibold text-slate-400 w-5 shrink-0">
                            {activeHubItems.length - idx}.
                          </span>
                          <div className="min-w-0">
                            <p className="font-mono text-xs sm:text-sm font-bold text-slate-900 truncate">
                              {item.bagNumber}
                            </p>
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
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'sortir' && (
          <SortirCrudTab
            hubs={hubs}
            items={items}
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
      <nav className="sm:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200/80 px-3 py-1.5 flex items-center justify-around">
        {navItems.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex flex-col items-center justify-center gap-0.5 px-5 py-1.5 rounded-xl transition ${
                isActive ? 'text-sky-600' : 'text-slate-400'
              }`}
            >
              {tab.icon}
              <span className="text-[11px] font-semibold">{tab.label}</span>
              {tab.badge !== undefined && tab.badge > 0 && (
                <span className="absolute top-1 right-2.5 px-1.5 rounded-full bg-sky-600 text-white text-[9px] font-bold leading-tight">
                  {tab.badge}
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

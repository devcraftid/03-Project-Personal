import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowRightLeft,
  ArrowUp,
  ArrowUpDown,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Edit2,
  Eraser,
  FileSpreadsheet,
  LayoutList,
  ListOrdered,
  Plus,
  Search,
  Table2,
  Trash2,
  X,
} from 'lucide-react';
import {
  HubItem,
  HubMatchStatus,
  OutboundBagItem,
  SortDirection,
  SortField,
} from '../types';
import { WhatsAppIcon } from './WhatsAppIcon';

interface SortirCrudTabProps {
  hubs: HubItem[];
  items: OutboundBagItem[];
  duplicateBagSet: Set<string>;
  filterHub: string;
  onChangeFilterHub: (hubCode: string) => void;
  onAddManualItem: (data: {
    bagNumber: string;
    hubCode: string;
    batchLabel: string;
    note: string;
  }) => { ok: boolean; message: string };
  onUpdateItem: (
    id: string,
    updates: {
      bagNumber: string;
      hubCode: string;
      matchStatus: HubMatchStatus;
      batchLabel: string;
      note: string;
      sortOrder: number;
    }
  ) => void;
  onMoveItemToHub: (itemId: string, targetHubCode: string) => void;
  onDeleteItems: (ids: string[]) => void;
  onClearAllOrHub: (hubCode: string) => void;
  onMoveItemOrder: (id: string, direction: 'up' | 'down', scopedIds: string[]) => void;
  onApplyClickOrder: (orderedIds: string[]) => void;
  onExportFiltered: (filteredItems: OutboundBagItem[], hubCode: string) => void;
  onSendWhatsApp: (targetItems: OutboundBagItem[], hubCode: string) => void;
}

export const SortirCrudTab: React.FC<SortirCrudTabProps> = ({
  hubs,
  items,
  duplicateBagSet,
  filterHub,
  onChangeFilterHub,
  onAddManualItem,
  onUpdateItem,
  onMoveItemToHub,
  onDeleteItems,
  onClearAllOrHub,
  onMoveItemOrder,
  onApplyClickOrder,
  onExportFiltered,
  onSendWhatsApp,
}) => {
  const [filterMatch, setFilterMatch] = useState<'ALL' | HubMatchStatus>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [sortField, setSortField] = useState<SortField>('sortOrder');
  const [sortDir, setSortDir] = useState<SortDirection>('asc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(100);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(searchQuery), 140);
    return () => clearTimeout(t);
  }, [searchQuery]);

  const [clickOrderMode, setClickOrderMode] = useState(false);
  const [clickedSequence, setClickedSequence] = useState<string[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const [viewMode, setViewMode] = useState<'table' | 'list'>(() => {
    return (localStorage.getItem('numbag_sortir_view') as 'table' | 'list') || 'table';
  });
  const [tableStyle, setTableStyle] = useState<'zebra' | 'grid' | 'minimal'>(() => {
    return (
      (localStorage.getItem('numbag_table_style') as 'zebra' | 'grid' | 'minimal') ||
      'zebra'
    );
  });
  const [tableDensity, setTableDensity] = useState<'normal' | 'compact'>(() => {
    return (localStorage.getItem('numbag_table_density') as 'normal' | 'compact') || 'normal';
  });

  useEffect(() => {
    localStorage.setItem('numbag_sortir_view', viewMode);
  }, [viewMode]);
  useEffect(() => {
    localStorage.setItem('numbag_table_style', tableStyle);
  }, [tableStyle]);
  useEffect(() => {
    localStorage.setItem('numbag_table_density', tableDensity);
  }, [tableDensity]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<OutboundBagItem | null>(null);
  const [formBagNumber, setFormBagNumber] = useState('');
  const [formHub, setFormHub] = useState('BDO');
  const [formStatus, setFormStatus] = useState<HubMatchStatus>('match');
  const [formBatch, setFormBatch] = useState('');
  const [formNote, setFormNote] = useState('');
  const [formOrder, setFormOrder] = useState(1);
  const [formError, setFormError] = useState<string | null>(null);

  const hubCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of items) {
      map.set(s.hubCode, (map.get(s.hubCode) ?? 0) + 1);
    }
    return map;
  }, [items]);

  const maxSortOrder = useMemo(() => {
    let max = 0;
    for (const s of items) {
      if (s.sortOrder > max) max = s.sortOrder;
    }
    return max;
  }, [items]);

  const filteredAndSorted = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    const list = items.filter((item) => {
      if (filterHub !== 'ALL' && item.hubCode !== filterHub) return false;
      if (filterMatch !== 'ALL' && item.matchStatus !== filterMatch) return false;
      if (q) {
        const match =
          item.bagNumber.toLowerCase().includes(q) ||
          item.hubCode.toLowerCase().includes(q) ||
          item.batchLabel.toLowerCase().includes(q) ||
          item.note.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      let cmp = 0;
      switch (sortField) {
        case 'sortOrder':
          cmp = a.sortOrder - b.sortOrder;
          break;
        case 'bagNumber':
          cmp = a.bagNumber.localeCompare(b.bagNumber);
          break;
        case 'hubCode':
          cmp = a.hubCode.localeCompare(b.hubCode);
          break;
        case 'matchStatus':
          cmp = a.matchStatus.localeCompare(b.matchStatus);
          break;
        case 'scannedAt':
          cmp = a.scannedAt < b.scannedAt ? -1 : a.scannedAt > b.scannedAt ? 1 : 0;
          break;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [items, filterHub, filterMatch, debouncedQuery, sortField, sortDir]);

  useEffect(() => {
    setPage(1);
  }, [filterHub, filterMatch, debouncedQuery, sortField, sortDir, pageSize]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageStart = (safePage - 1) * pageSize;
  const pageItems = useMemo(
    () => filteredAndSorted.slice(pageStart, pageStart + pageSize),
    [filteredAndSorted, pageStart, pageSize]
  );

  const handleSortClick = (field: SortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir(field === 'scannedAt' ? 'desc' : 'asc');
    }
  };

  const openAddModal = () => {
    const defaultHub = filterHub !== 'ALL' ? filterHub : hubs[0]?.code ?? 'BDO';
    setEditingItem(null);
    setFormBagNumber('');
    setFormHub(defaultHub);
    setFormStatus('match');
    setFormBatch('');
    setFormNote('');
    setFormOrder(maxSortOrder + 1);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (item: OutboundBagItem) => {
    setEditingItem(item);
    setFormBagNumber(item.bagNumber);
    setFormHub(item.hubCode);
    setFormStatus(item.matchStatus);
    setFormBatch(item.batchLabel);
    setFormNote(item.note);
    setFormOrder(item.sortOrder);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSaveModal = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanBag = formBagNumber.trim();
    if (!cleanBag) {
      setFormError('Nomor Bagging wajib diisi.');
      return;
    }

    if (editingItem) {
      onUpdateItem(editingItem.id, {
        bagNumber: cleanBag,
        hubCode: formHub,
        matchStatus: formStatus,
        batchLabel: formBatch.trim(),
        note: formNote.trim(),
        sortOrder: Number(formOrder) || editingItem.sortOrder,
      });
      setModalOpen(false);
    } else {
      const res = onAddManualItem({
        bagNumber: cleanBag,
        hubCode: formHub,
        batchLabel: formBatch.trim(),
        note: formNote.trim(),
      });
      if (!res.ok) {
        setFormError(res.message);
        return;
      }
      setModalOpen(false);
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAllVisible = () => {
    const visibleIds = pageItems.map((i) => i.id);
    const allSelected =
      visibleIds.length > 0 && visibleIds.every((id) => selectedIds.has(id));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allSelected) {
        for (const id of visibleIds) next.delete(id);
      } else {
        for (const id of visibleIds) next.add(id);
      }
      return next;
    });
  };

  const handleBulkDelete = () => {
    if (selectedIds.size === 0) return;
    onDeleteItems(Array.from(selectedIds));
    setSelectedIds(new Set());
  };

  const toggleClickSequenceItem = (id: string) => {
    setClickedSequence((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSaveClickOrder = () => {
    if (clickedSequence.length > 0) {
      const remaining = filteredAndSorted
        .map((i) => i.id)
        .filter((id) => !clickedSequence.includes(id));
      onApplyClickOrder([...clickedSequence, ...remaining]);
      setSortField('sortOrder');
      setSortDir('asc');
    }
    setClickedSequence([]);
    setClickOrderMode(false);
  };

  const scopedIds = useMemo(() => filteredAndSorted.map((i) => i.id), [filteredAndSorted]);

  const matchTotal = useMemo(() => {
    let count = 0;
    for (const item of filteredAndSorted) {
      if (item.matchStatus === 'match') count += 1;
    }
    return count;
  }, [filteredAndSorted]);
  const mismatchTotal = filteredAndSorted.length - matchTotal;

  const duplicateTotal = useMemo(() => {
    if (duplicateBagSet.size === 0) return 0;
    let count = 0;
    for (const item of filteredAndSorted) {
      if (duplicateBagSet.has(item.bagNumber.toUpperCase())) count += 1;
    }
    return count;
  }, [filteredAndSorted, duplicateBagSet]);

  const renderSortIndicator = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="w-3 h-3 text-slate-400 opacity-70" />;
    }
    return sortDir === 'asc' ? (
      <ArrowUp className="w-3 h-3 text-sky-600" />
    ) : (
      <ArrowDown className="w-3 h-3 text-sky-600" />
    );
  };

  const cellPad = tableDensity === 'compact' ? 'py-2 px-2.5' : 'py-3 px-3.5';
  const cellBorder =
    tableStyle === 'grid' ? 'border-r border-slate-200/80 last:border-r-0' : '';
  const headBorder =
    tableStyle === 'grid' ? 'border-r border-sky-200/70 last:border-r-0' : '';

  return (
    <div className="space-y-4">
      {/* Clean Filter & Actions Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">Sortir Bagging Per Hub</h2>
            <p className="text-xs text-slate-400">
              {filteredAndSorted.length.toLocaleString('id-ID')} data ditampilkan
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-sm transition"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah
            </button>
            <button
              type="button"
              onClick={() => onExportFiltered(filteredAndSorted, filterHub)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm transition"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Excel
            </button>
            <button
              type="button"
              onClick={() => {
                const targetItems =
                  selectedIds.size > 0
                    ? filteredAndSorted.filter((item) => selectedIds.has(item.id))
                    : filteredAndSorted;
                onSendWhatsApp(targetItems, filterHub);
              }}
              className="inline-flex items-center justify-center p-2 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white shadow-sm transition active:scale-[0.98]"
              title={
                selectedIds.size > 0
                  ? `Kirim ${selectedIds.size} data terpilih ke WhatsApp`
                  : 'Kirim ke WhatsApp'
              }
              aria-label="Kirim ke WhatsApp"
            >
              <WhatsAppIcon className="w-4 h-4" />
            </button>
            {items.length > 0 && (
              <button
                type="button"
                onClick={() => onClearAllOrHub(filterHub)}
                className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                title={filterHub === 'ALL' ? 'Kosongkan semua data' : `Kosongkan Hub ${filterHub}`}
              >
                <Eraser className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Clean 1-Row Filter Inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nomor bagging..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:bg-white"
            />
          </div>

          <select
            value={filterHub}
            onChange={(e) => onChangeFilterHub(e.target.value)}
            className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/80 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:bg-white"
          >
            <option value="ALL">Semua Hub ({items.length.toLocaleString('id-ID')})</option>
            {hubs.map((h) => {
              const cnt = hubCounts.get(h.code) ?? 0;
              return (
                <option key={h.id} value={h.code}>
                  {h.code} — {h.label} ({cnt.toLocaleString('id-ID')})
                </option>
              );
            })}
          </select>

          <select
            value={filterMatch}
            onChange={(e) => setFilterMatch(e.target.value as 'ALL' | HubMatchStatus)}
            className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/80 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:bg-white"
          >
            <option value="ALL">Semua Status</option>
            <option value="match">Sesuai Hub</option>
            <option value="mismatch">Salah Hub</option>
          </select>
        </div>

        {/* Clean Sort, Table Design & Click Urut Strip */}
        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto">
            <span className="text-[11px] text-slate-400 font-medium shrink-0">Urut:</span>
            {(
              [
                ['sortOrder', 'No Urut'],
                ['bagNumber', 'Bagging'],
                ['hubCode', 'Hub'],
                ['matchStatus', 'Status'],
                ['scannedAt', 'Waktu'],
              ] as [SortField, string][]
            ).map(([field, label]) => {
              const active = sortField === field;
              return (
                <button
                  key={field}
                  type="button"
                  onClick={() => handleSortClick(field)}
                  className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                    active
                      ? 'bg-sky-50 text-sky-700'
                      : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                  }`}
                >
                  {label}
                  {active && (sortDir === 'asc' ? '↑' : '↓')}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {/* View Mode Toggle: Tabel vs List */}
            <div className="inline-flex p-0.5 rounded-lg bg-slate-100 border border-slate-200/70">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold transition ${
                  viewMode === 'table'
                    ? 'bg-white text-sky-700 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Table2 className="w-3.5 h-3.5" />
                Tabel
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold transition ${
                  viewMode === 'list'
                    ? 'bg-white text-sky-700 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <LayoutList className="w-3.5 h-3.5" />
                List
              </button>
            </div>

            {viewMode === 'table' && (
              <>
                <select
                  value={tableStyle}
                  onChange={(e) =>
                    setTableStyle(e.target.value as 'zebra' | 'grid' | 'minimal')
                  }
                  className="px-2 py-1 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-semibold text-slate-600 focus:outline-none"
                  title="Pilih gaya desain tabel"
                >
                  <option value="zebra">Desain: Zebra</option>
                  <option value="grid">Desain: Grid Excel</option>
                  <option value="minimal">Desain: Minimalis</option>
                </select>
                <button
                  type="button"
                  onClick={() =>
                    setTableDensity((d) => (d === 'normal' ? 'compact' : 'normal'))
                  }
                  className="px-2 py-1 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-[11px] font-semibold text-slate-600"
                  title="Ubah kerapatan baris tabel"
                >
                  {tableDensity === 'compact' ? 'Padat' : 'Nyaman'}
                </button>
              </>
            )}

            {selectedIds.size > 0 && (
              <button
                type="button"
                onClick={handleBulkDelete}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-700 text-xs font-semibold"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Hapus ({selectedIds.size})
              </button>
            )}

            {clickOrderMode ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleSaveClickOrder}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                >
                  <Check className="w-3.5 h-3.5" />
                  Simpan ({clickedSequence.length})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setClickOrderMode(false);
                    setClickedSequence([]);
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-600 text-xs font-medium"
                >
                  Batal
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setClickOrderMode(true);
                  setClickedSequence([]);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200/70 text-slate-700 text-xs font-semibold transition"
              >
                <ListOrdered className="w-3.5 h-3.5 text-sky-600" />
                Click Urut
              </button>
            )}
          </div>
        </div>

        {clickOrderMode && (
          <p className="text-xs text-sky-700 bg-sky-50 px-3 py-2 rounded-xl">
            Ketuk baris bagging secara berurutan (1, 2, 3...) lalu tekan <strong>Simpan</strong>.
          </p>
        )}
      </div>

      {/* Empty State */}
      {filteredAndSorted.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center space-y-1">
          <p className="text-sm font-semibold text-slate-600">Belum ada data sortir</p>
          <p className="text-xs text-slate-400">
            Scan nomor bagging di tab Scan Outbound atau tekan Tambah.
          </p>
        </div>
      ) : viewMode === 'list' ? (
        /* Compact List View */
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
          <div className="divide-y divide-slate-100">
            {pageItems.map((item) => {
              const seqIdx = clickedSequence.indexOf(item.id);
              const isPicked = seqIdx >= 0;
              const isMismatch = item.matchStatus === 'mismatch';
              const isDuplicate = duplicateBagSet.has(item.bagNumber.toUpperCase());

              return (
                <div
                  key={item.id}
                  onClick={() => {
                    if (clickOrderMode) toggleClickSequenceItem(item.id);
                  }}
                  className={`p-3.5 space-y-1.5 transition ${
                    clickOrderMode ? 'cursor-pointer' : ''
                  } ${
                    isPicked
                      ? 'bg-sky-50/70'
                      : isDuplicate || isMismatch
                        ? 'bg-rose-50/70'
                        : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      {clickOrderMode ? (
                        <span
                          className={`w-5 h-5 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 ${
                            isPicked
                              ? 'bg-sky-600 text-white'
                              : 'bg-slate-100 text-slate-400'
                          }`}
                        >
                          {isPicked ? seqIdx + 1 : '•'}
                        </span>
                      ) : (
                        <input
                          type="checkbox"
                          checked={selectedIds.has(item.id)}
                          onChange={() => toggleSelect(item.id)}
                          className="w-4 h-4 rounded border-slate-300 text-sky-600 shrink-0"
                        />
                      )}
                      <span className="text-[11px] font-semibold text-slate-400">
                        #{item.sortOrder}
                      </span>
                      <span
                        className={`font-mono text-sm font-bold truncate ${
                          isDuplicate ? 'text-rose-700' : 'text-slate-900'
                        }`}
                      >
                        {item.bagNumber}
                      </span>
                      {isDuplicate && (
                        <span className="shrink-0 px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 text-[10px] font-bold">
                          Duplikat
                        </span>
                      )}
                    </div>

                    <span className="shrink-0 px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-bold">
                      {item.hubCode}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 pl-6">
                    <div className="flex items-center gap-2 text-[11px]">
                      {isMismatch ? (
                        <span className="inline-flex items-center gap-1 text-rose-600 font-semibold">
                          <AlertTriangle className="w-3 h-3" />
                          Salah Hub {item.detectedHubCode ? `(${item.detectedHubCode})` : ''}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-emerald-600 font-medium">
                          <CheckCircle2 className="w-3 h-3" />
                          Sesuai
                        </span>
                      )}

                      {isMismatch && item.detectedHubCode && (
                        <button
                          type="button"
                          onClick={() => onMoveItemToHub(item.id, item.detectedHubCode!)}
                          className="text-sky-600 font-semibold underline"
                        >
                          Pindah {item.detectedHubCode}
                        </button>
                      )}
                    </div>

                    {!clickOrderMode && (
                      <div className="flex items-center gap-0.5 text-slate-400">
                        <button
                          type="button"
                          onClick={() => onMoveItemOrder(item.id, 'up', scopedIds)}
                          className="p-1.5 rounded-lg hover:bg-slate-100 hover:text-slate-700"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onMoveItemOrder(item.id, 'down', scopedIds)}
                          className="p-1.5 rounded-lg hover:bg-slate-100 hover:text-slate-700"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          className="p-1.5 rounded-lg hover:bg-sky-50 hover:text-sky-600"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteItems([item.id])}
                          className="p-1.5 rounded-lg hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          {totalPages > 1 && (
            <div className="px-4 py-2.5 bg-slate-50/80 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
              <span>
                {(pageStart + 1).toLocaleString('id-ID')}–
                {Math.min(pageStart + pageSize, filteredAndSorted.length).toLocaleString('id-ID')} dari{' '}
                <strong className="text-slate-800">{filteredAndSorted.length.toLocaleString('id-ID')}</strong>
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage(1)}
                  className="p-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40"
                  title="Halaman pertama"
                >
                  <ChevronsLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="p-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40"
                  title="Sebelumnya"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span className="px-2 font-semibold tabular-nums">
                  {safePage} / {totalPages.toLocaleString('id-ID')}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="p-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40"
                  title="Berikutnya"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage(totalPages)}
                  className="p-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40"
                  title="Halaman terakhir"
                >
                  <ChevronsRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Designed Responsive Table (Mobile & Desktop) */
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-[0_2px_8px_rgba(15,23,42,0.04)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left border-collapse">
              <thead>
                <tr
                  className={`border-b ${
                    tableStyle === 'minimal'
                      ? 'bg-slate-50/70 border-slate-200 text-slate-500'
                      : 'bg-sky-50/85 border-sky-200/80 text-slate-700'
                  } text-[11px] font-bold uppercase tracking-wider select-none`}
                >
                  <th className={`${cellPad} w-10 text-center ${headBorder}`}>
                    <input
                      type="checkbox"
                      checked={
                        pageItems.length > 0 &&
                        pageItems.every((i) => selectedIds.has(i.id))
                      }
                      onChange={toggleSelectAllVisible}
                      className="w-4 h-4 rounded border-slate-300 text-sky-600"
                      title="Pilih semua baris di halaman ini"
                    />
                  </th>
                  <th
                    onClick={() => handleSortClick('sortOrder')}
                    className={`${cellPad} cursor-pointer hover:bg-sky-100/50 transition whitespace-nowrap ${headBorder}`}
                  >
                    <span className="inline-flex items-center gap-1">
                      Urut {renderSortIndicator('sortOrder')}
                    </span>
                  </th>
                  <th
                    onClick={() => handleSortClick('bagNumber')}
                    className={`${cellPad} cursor-pointer hover:bg-sky-100/50 transition whitespace-nowrap ${headBorder}`}
                  >
                    <span className="inline-flex items-center gap-1">
                      Nomor Bagging {renderSortIndicator('bagNumber')}
                    </span>
                  </th>
                  <th
                    onClick={() => handleSortClick('hubCode')}
                    className={`${cellPad} cursor-pointer hover:bg-sky-100/50 transition whitespace-nowrap ${headBorder}`}
                  >
                    <span className="inline-flex items-center gap-1">
                      Hub {renderSortIndicator('hubCode')}
                    </span>
                  </th>
                  <th
                    onClick={() => handleSortClick('matchStatus')}
                    className={`${cellPad} cursor-pointer hover:bg-sky-100/50 transition whitespace-nowrap ${headBorder}`}
                  >
                    <span className="inline-flex items-center gap-1">
                      Status {renderSortIndicator('matchStatus')}
                    </span>
                  </th>
                  <th className={`${cellPad} whitespace-nowrap ${headBorder}`}>
                    Keterangan
                  </th>
                  <th
                    onClick={() => handleSortClick('scannedAt')}
                    className={`${cellPad} cursor-pointer hover:bg-sky-100/50 transition whitespace-nowrap ${headBorder}`}
                  >
                    <span className="inline-flex items-center gap-1">
                      Waktu {renderSortIndicator('scannedAt')}
                    </span>
                  </th>
                  <th className={`${cellPad} text-right whitespace-nowrap`}>Aksi</th>
                </tr>
              </thead>

              <tbody
                className={`divide-y ${
                  tableStyle === 'grid' ? 'divide-slate-200/80' : 'divide-slate-100'
                } text-sm`}
              >
                {pageItems.map((item, rowIdx) => {
                  const seqIdx = clickedSequence.indexOf(item.id);
                  const isPicked = seqIdx >= 0;
                  const isMismatch = item.matchStatus === 'mismatch';
                  const isDuplicate = duplicateBagSet.has(item.bagNumber.toUpperCase());
                  const zebraBg =
                    tableStyle === 'zebra' && rowIdx % 2 === 1 ? 'bg-slate-50/70' : 'bg-white';

                  return (
                    <tr
                      key={item.id}
                      onClick={() => {
                        if (clickOrderMode) toggleClickSequenceItem(item.id);
                      }}
                      className={`transition ${clickOrderMode ? 'cursor-pointer' : ''} ${
                        isPicked
                          ? 'bg-sky-50/80'
                          : isDuplicate || isMismatch
                            ? 'bg-rose-50/70 hover:bg-rose-100/70'
                            : `${zebraBg} hover:bg-sky-50/45`
                      }`}
                    >
                      <td
                        className={`${cellPad} text-center ${cellBorder}`}
                        onClick={(e) => e.stopPropagation()}
                      >
                        {clickOrderMode ? (
                          <span
                            className={`w-6 h-6 mx-auto rounded-full text-xs font-bold flex items-center justify-center ${
                              isPicked
                                ? 'bg-sky-600 text-white'
                                : 'bg-slate-100 text-slate-400'
                            }`}
                          >
                            {isPicked ? seqIdx + 1 : '•'}
                          </span>
                        ) : (
                          <input
                            type="checkbox"
                            checked={selectedIds.has(item.id)}
                            onChange={() => toggleSelect(item.id)}
                            className="w-4 h-4 rounded border-slate-300 text-sky-600"
                          />
                        )}
                      </td>

                      <td
                        className={`${cellPad} tabular-nums text-xs font-bold text-slate-500 whitespace-nowrap ${cellBorder}`}
                      >
                        <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                          {item.sortOrder}
                        </span>
                      </td>

                      <td
                        className={`${cellPad} font-mono text-xs sm:text-sm font-bold whitespace-nowrap ${cellBorder} ${
                          isDuplicate ? 'text-rose-700' : 'text-slate-900'
                        }`}
                      >
                        <div className="inline-flex items-center gap-1.5">
                          <span>{item.bagNumber}</span>
                          {isDuplicate && (
                            <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 text-[10px] font-bold">
                              Duplikat
                            </span>
                          )}
                        </div>
                      </td>

                      <td className={`${cellPad} whitespace-nowrap ${cellBorder}`}>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-sky-50 text-sky-800 border border-sky-200/70 text-xs font-extrabold tracking-wide">
                          {item.hubCode}
                        </span>
                      </td>

                      <td
                        className={`${cellPad} whitespace-nowrap ${cellBorder}`}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center gap-2">
                          {isMismatch ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100/80 text-rose-700 text-[11px] font-bold">
                              <AlertTriangle className="w-3 h-3" />
                              Salah ({item.detectedHubCode ?? '?'})
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/70 text-[11px] font-bold">
                              <CheckCircle2 className="w-3 h-3" />
                              Sesuai
                            </span>
                          )}

                          {isMismatch && item.detectedHubCode && (
                            <button
                              type="button"
                              onClick={() => onMoveItemToHub(item.id, item.detectedHubCode!)}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-[11px] font-semibold"
                            >
                              <ArrowRightLeft className="w-3 h-3" />
                              {item.detectedHubCode}
                            </button>
                          )}
                        </div>
                      </td>

                      <td
                        className={`${cellPad} text-xs text-slate-600 max-w-[200px] truncate ${cellBorder}`}
                      >
                        {item.batchLabel && (
                          <span className="inline-block mr-1.5 px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold text-[10px]">
                            {item.batchLabel}
                          </span>
                        )}
                        {item.note || (item.batchLabel ? '' : <span className="text-slate-300">-</span>)}
                      </td>

                      <td
                        className={`${cellPad} tabular-nums text-xs text-slate-500 whitespace-nowrap ${cellBorder}`}
                      >
                        {new Date(item.scannedAt).toLocaleString('id-ID', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>

                      <td
                        className={`${cellPad} text-right whitespace-nowrap`}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-0.5 text-slate-400">
                          <button
                            type="button"
                            onClick={() => onMoveItemOrder(item.id, 'up', scopedIds)}
                            className="p-1.5 rounded-lg hover:bg-slate-100 hover:text-slate-700"
                            title="Naik"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onMoveItemOrder(item.id, 'down', scopedIds)}
                            className="p-1.5 rounded-lg hover:bg-slate-100 hover:text-slate-700"
                            title="Turun"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            className="p-1.5 rounded-lg hover:bg-sky-50 hover:text-sky-600"
                            title="Edit"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteItems([item.id])}
                            className="p-1.5 rounded-lg hover:bg-rose-50 hover:text-rose-600"
                            title="Hapus"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Clean Table Summary & Pagination Footer */}
          <div className="px-4 py-2.5 bg-slate-50/80 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <div className="flex flex-wrap items-center gap-3">
              <span>
                Total: <strong className="text-slate-800">{filteredAndSorted.length.toLocaleString('id-ID')}</strong> bagging
              </span>
              <span className="text-emerald-700 font-semibold">{matchTotal.toLocaleString('id-ID')} Sesuai</span>
              {mismatchTotal > 0 && (
                <span className="text-rose-600 font-semibold">{mismatchTotal.toLocaleString('id-ID')} Salah Hub</span>
              )}
              {duplicateTotal > 0 && (
                <span className="text-rose-700 font-bold">{duplicateTotal.toLocaleString('id-ID')} Duplikat</span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-slate-600">
              <select
                value={pageSize}
                onChange={(e) => setPageSize(Number(e.target.value))}
                className="px-2 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold"
                title="Jumlah baris per halaman"
              >
                <option value={50}>50 / hal</option>
                <option value={100}>100 / hal</option>
                <option value={250}>250 / hal</option>
                <option value={500}>500 / hal</option>
              </select>
              {totalPages > 1 && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage(1)}
                    className="p-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40"
                    title="Halaman pertama"
                  >
                    <ChevronsLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="p-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40"
                    title="Sebelumnya"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-2 font-semibold tabular-nums">
                    {safePage.toLocaleString('id-ID')} / {totalPages.toLocaleString('id-ID')}
                  </span>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="p-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40"
                    title="Berikutnya"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage(totalPages)}
                    className="p-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40"
                    title="Halaman terakhir"
                  >
                    <ChevronsRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/35 backdrop-blur-[2px] p-0 sm:p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl shadow-xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {editingItem ? 'Edit Bagging Outbound' : 'Tambah Nomor Bagging'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveModal} className="p-5 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Nomor Bagging
                </label>
                <input
                  type="text"
                  value={formBagNumber}
                  onChange={(e) => setFormBagNumber(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-400"
                  placeholder="Contoh: BAG-BDO-00123"
                  autoFocus
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Hub Tujuan
                  </label>
                  <select
                    value={formHub}
                    onChange={(e) => setFormHub(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold text-slate-800"
                  >
                    {hubs.map((h) => (
                      <option key={h.id} value={h.code}>
                        {h.code} — {h.label}
                      </option>
                    ))}
                  </select>
                </div>

                {editingItem ? (
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Status Hub
                    </label>
                    <select
                      value={formStatus}
                      onChange={(e) => setFormStatus(e.target.value as HubMatchStatus)}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold text-slate-800"
                    >
                      <option value="match">Sesuai Hub</option>
                      <option value="mismatch">Salah Hub</option>
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Kloter / Armada
                    </label>
                    <input
                      type="text"
                      value={formBatch}
                      onChange={(e) => setFormBatch(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-800"
                      placeholder="Opsional"
                    />
                  </div>
                )}
              </div>

              {editingItem && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Kloter / Armada
                    </label>
                    <input
                      type="text"
                      value={formBatch}
                      onChange={(e) => setFormBatch(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Nomor Urut
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={formOrder}
                      onChange={(e) => setFormOrder(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-800"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Catatan (Opsional)
                </label>
                <input
                  type="text"
                  value={formNote}
                  onChange={(e) => setFormNote(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-800"
                  placeholder="Keterangan bagging outbound"
                />
              </div>

              {formError && <p className="text-xs text-rose-600 font-medium">{formError}</p>}

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-sm font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold"
                >
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

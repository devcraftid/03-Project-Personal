import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Edit2,
  Eraser,
  FileSpreadsheet,
  LayoutList,
  PackageCheck,
  Search,
  Table2,
  Trash2,
  X,
} from 'lucide-react';
import { IncomingItem, SortDirection } from '../types';
import { QrScannerPanel, ScanFeedback } from './QrScannerPanel';
import { WhatsAppIcon } from './WhatsAppIcon';

type IncomingSortField = 'scannedAt' | 'sortOrder' | 'code';

interface IncomingTabProps {
  items: IncomingItem[];
  duplicateCodeSet: Set<string>;
  isHydrating: boolean;
  batchLabel: string;
  onChangeBatchLabel: (val: string) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  allowDuplicate: boolean;
  onToggleAllowDuplicate: () => void;
  onScanSubmit: (
    code: string,
    source: 'camera' | 'manual',
    note?: string
  ) => ScanFeedback & { ok: boolean };
  onBatchSubmit: (
    codes: string[],
    note?: string
  ) => { added: number; mismatchCount: number; skippedDuplicates: number; rejectedMismatch: number };
  onUpdateItem: (
    id: string,
    updates: { code: string; batchLabel: string; note: string; sortOrder: number }
  ) => void;
  onDeleteItems: (ids: string[]) => void;
  onClearAll: () => void;
  onExportExcel: (targetItems: IncomingItem[]) => void;
  onSendWhatsApp: (targetItems: IncomingItem[]) => void;
}

export const IncomingTab: React.FC<IncomingTabProps> = ({
  items,
  duplicateCodeSet,
  isHydrating,
  batchLabel,
  onChangeBatchLabel,
  soundEnabled,
  onToggleSound,
  allowDuplicate,
  onToggleAllowDuplicate,
  onScanSubmit,
  onBatchSubmit,
  onUpdateItem,
  onDeleteItems,
  onClearAll,
  onExportExcel,
  onSendWhatsApp,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [filterDup, setFilterDup] = useState<'ALL' | 'valid' | 'duplicate'>('ALL');
  const [sortField, setSortField] = useState<IncomingSortField>('scannedAt');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(100);

  const [viewMode, setViewMode] = useState<'table' | 'list'>(() => {
    return (localStorage.getItem('numbag_incoming_view') as 'table' | 'list') || 'table';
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
    try {
      localStorage.setItem('numbag_incoming_view', viewMode);
    } catch {
      // Ignore storage errors
    }
  }, [viewMode]);

  useEffect(() => {
    try {
      localStorage.setItem('numbag_table_style', tableStyle);
    } catch {
      // Ignore storage errors
    }
  }, [tableStyle]);

  useEffect(() => {
    try {
      localStorage.setItem('numbag_table_density', tableDensity);
    } catch {
      // Ignore storage errors
    }
  }, [tableDensity]);

  const [editingItem, setEditingItem] = useState<IncomingItem | null>(null);
  const [formCode, setFormCode] = useState('');
  const [formBatch, setFormBatch] = useState('');
  const [formOrder, setFormOrder] = useState(1);
  const [formNote, setFormNote] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(searchQuery), 140);
    return () => clearTimeout(t);
  }, [searchQuery]);

  const filteredAndSorted = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    const list = items.filter((item) => {
      const isDup = duplicateCodeSet.has(item.code.toUpperCase());
      if (filterDup === 'duplicate' && !isDup) return false;
      if (filterDup === 'valid' && isDup) return false;
      if (q) {
        const match =
          item.code.toLowerCase().includes(q) ||
          item.batchLabel.toLowerCase().includes(q) ||
          item.note.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      let cmp = 0;
      if (sortField === 'sortOrder') cmp = a.sortOrder - b.sortOrder;
      else if (sortField === 'code') cmp = a.code.localeCompare(b.code);
      else cmp = a.scannedAt < b.scannedAt ? -1 : a.scannedAt > b.scannedAt ? 1 : 0;
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [items, duplicateCodeSet, filterDup, debouncedQuery, sortField, sortDir]);

  const duplicateTotal = useMemo(() => {
    if (duplicateCodeSet.size === 0) return 0;
    let count = 0;
    for (const item of filteredAndSorted) {
      if (duplicateCodeSet.has(item.code.toUpperCase())) count += 1;
    }
    return count;
  }, [filteredAndSorted, duplicateCodeSet]);

  useEffect(() => {
    setPage(1);
  }, [debouncedQuery, filterDup, sortField, sortDir, pageSize]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageStart = (safePage - 1) * pageSize;
  const pageItems = useMemo(
    () => filteredAndSorted.slice(pageStart, pageStart + pageSize),
    [filteredAndSorted, pageStart, pageSize]
  );

  const handleSortClick = (field: IncomingSortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir(field === 'scannedAt' ? 'desc' : 'asc');
    }
  };

  const renderSortIndicator = (field: IncomingSortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="w-3 h-3 text-slate-400 opacity-70" />;
    }
    return sortDir === 'asc' ? (
      <ArrowUp className="w-3 h-3 text-sky-600" />
    ) : (
      <ArrowDown className="w-3 h-3 text-sky-600" />
    );
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectPage = () => {
    const pageIds = pageItems.map((i) => i.id);
    const allSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.has(id));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allSelected) {
        for (const id of pageIds) next.delete(id);
      } else {
        for (const id of pageIds) next.add(id);
      }
      return next;
    });
  };

  const handleBulkDelete = () => {
    if (selectedIds.size === 0) return;
    onDeleteItems(Array.from(selectedIds));
    setSelectedIds(new Set());
  };

  const getTargetItems = (): IncomingItem[] => {
    if (selectedIds.size > 0) {
      return filteredAndSorted.filter((item) => selectedIds.has(item.id));
    }
    return filteredAndSorted;
  };

  const openEditModal = (item: IncomingItem) => {
    setEditingItem(item);
    setFormCode(item.code);
    setFormBatch(item.batchLabel);
    setFormOrder(item.sortOrder);
    setFormNote(item.note);
    setFormError(null);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    const cleanCode = formCode.trim();
    if (!cleanCode) {
      setFormError('Nomor barcode wajib diisi.');
      return;
    }
    onUpdateItem(editingItem.id, {
      code: cleanCode,
      batchLabel: formBatch.trim(),
      note: formNote.trim(),
      sortOrder: Number(formOrder) || editingItem.sortOrder,
    });
    setEditingItem(null);
  };

  const cellPad = tableDensity === 'compact' ? 'py-2 px-2.5' : 'py-3 px-3.5';
  const cellBorder =
    tableStyle === 'grid' ? 'border-r border-slate-200/80 last:border-r-0' : '';
  const headBorder =
    tableStyle === 'grid' ? 'border-r border-sky-200/70 last:border-r-0' : '';

  return (
    <div className="space-y-4">
      {/* Clean Incoming Header Card (Tanpa Hub) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 border border-sky-100 flex items-center justify-center shrink-0">
              <PackageCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Scan Incoming ({items.length.toLocaleString('id-ID')})
              </h2>
              <p className="text-xs text-slate-400">
                Scan barcode / QR langsung tanpa pilih Hub
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onExportExcel(getTargetItems())}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm transition"
              title="Unduh Excel Incoming"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Excel
            </button>
            <button
              type="button"
              onClick={() => onSendWhatsApp(getTargetItems())}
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
                onClick={onClearAll}
                className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                title="Kosongkan semua data incoming"
              >
                <Eraser className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        <input
          type="text"
          value={batchLabel}
          onChange={(e) => onChangeBatchLabel(e.target.value)}
          placeholder="Kloter / Surat Jalan / Armada (opsional)..."
          className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-400 focus:bg-white transition"
        />
      </div>

      {/* Shared Fast Hybrid Camera / Manual Scanner */}
      <QrScannerPanel
        mode="incoming"
        soundEnabled={soundEnabled}
        onToggleSound={onToggleSound}
        allowDuplicate={allowDuplicate}
        onToggleAllowDuplicate={onToggleAllowDuplicate}
        onScanSubmit={onScanSubmit}
        onBatchSubmit={onBatchSubmit}
      />

      {/* Incoming Filter & Controls Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-slate-700">
            Data Incoming ({filteredAndSorted.length.toLocaleString('id-ID')})
          </span>

          <div className="flex flex-wrap items-center gap-1.5">
            {selectedIds.size > 0 && (
              <button
                type="button"
                onClick={handleBulkDelete}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 text-xs font-semibold"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Hapus ({selectedIds.size})
              </button>
            )}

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
                >
                  {tableDensity === 'compact' ? 'Padat' : 'Nyaman'}
                </button>
              </>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div className="relative sm:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nomor barcode / kloter / catatan..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:bg-white"
            />
          </div>

          <select
            value={filterDup}
            onChange={(e) => setFilterDup(e.target.value as 'ALL' | 'valid' | 'duplicate')}
            className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/80 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:bg-white"
          >
            <option value="ALL">Semua Status</option>
            <option value="valid">Valid</option>
            <option value="duplicate">Duplikat</option>
          </select>
        </div>
      </div>

      {/* Incoming Data Table or List */}
      {isHydrating ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 py-8 px-4 text-center text-xs text-slate-400">
          Memuat data incoming...
        </div>
      ) : pageItems.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 py-10 px-4 text-center space-y-1">
          <p className="text-sm font-semibold text-slate-600">
            {items.length === 0 ? 'Belum ada data scan incoming' : 'Data tidak ditemukan'}
          </p>
          <p className="text-xs text-slate-400">
            {items.length === 0
              ? 'Buka kamera atau ketik manual untuk mulai scan incoming.'
              : 'Coba ubah kata kunci pencarian atau filter status.'}
          </p>
        </div>
      ) : viewMode === 'list' ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
          <div className="divide-y divide-slate-100">
            {pageItems.map((item) => {
              const isDuplicate = duplicateCodeSet.has(item.code.toUpperCase());
              return (
                <div
                  key={item.id}
                  className={`px-4 py-2.5 flex items-center justify-between gap-2 transition ${
                    isDuplicate ? 'bg-rose-50/70' : 'hover:bg-slate-50/60'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <input
                      type="checkbox"
                      checked={selectedIds.has(item.id)}
                      onChange={() => toggleSelect(item.id)}
                      className="w-4 h-4 rounded border-slate-300 text-sky-600 shrink-0"
                    />
                    <span className="text-[11px] font-semibold text-slate-400 tabular-nums shrink-0">
                      #{item.sortOrder}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <p
                          className={`font-mono text-xs sm:text-sm font-bold truncate ${
                            isDuplicate ? 'text-rose-700' : 'text-slate-900'
                          }`}
                        >
                          {item.code}
                        </p>
                        {isDuplicate && (
                          <span className="shrink-0 px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 text-[10px] font-bold">
                            Duplikat
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
                        <span>
                          {new Date(item.scannedAt).toLocaleString('id-ID', {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                        {item.batchLabel && (
                          <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold text-[10px]">
                            {item.batchLabel}
                          </span>
                        )}
                        {item.note && <span className="truncate max-w-[180px]">{item.note}</span>}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-0.5 shrink-0 text-slate-400">
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      className="p-1.5 rounded-lg hover:bg-sky-50 hover:text-sky-600 transition"
                      title="Edit"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteItems([item.id]);
                        setSelectedIds((prev) => {
                          if (!prev.has(item.id)) return prev;
                          const next = new Set(prev);
                          next.delete(item.id);
                          return next;
                        });
                      }}
                      className="p-1.5 rounded-lg hover:bg-rose-50 hover:text-rose-600 transition"
                      title="Hapus"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* Clean Responsive Incoming Table */
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-[0_2px_8px_rgba(15,23,42,0.04)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left border-collapse">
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
                      onChange={toggleSelectPage}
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
                    onClick={() => handleSortClick('code')}
                    className={`${cellPad} cursor-pointer hover:bg-sky-100/50 transition whitespace-nowrap ${headBorder}`}
                  >
                    <span className="inline-flex items-center gap-1">
                      Nomor Barcode / QR {renderSortIndicator('code')}
                    </span>
                  </th>
                  <th className={`${cellPad} whitespace-nowrap ${headBorder}`}>Status</th>
                  <th className={`${cellPad} whitespace-nowrap ${headBorder}`}>Keterangan</th>
                  <th className={`${cellPad} whitespace-nowrap ${headBorder}`}>Metode</th>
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
                  const isDuplicate = duplicateCodeSet.has(item.code.toUpperCase());
                  const zebraBg =
                    tableStyle === 'zebra' && rowIdx % 2 === 1 ? 'bg-slate-50/70' : 'bg-white';

                  return (
                    <tr
                      key={item.id}
                      className={`transition ${
                        isDuplicate
                          ? 'bg-rose-50/75 hover:bg-rose-100/75'
                          : `${zebraBg} hover:bg-sky-50/45`
                      }`}
                    >
                      <td className={`${cellPad} text-center ${cellBorder}`}>
                        <input
                          type="checkbox"
                          checked={selectedIds.has(item.id)}
                          onChange={() => toggleSelect(item.id)}
                          className="w-4 h-4 rounded border-slate-300 text-sky-600"
                        />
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
                        {item.code}
                      </td>

                      <td className={`${cellPad} whitespace-nowrap ${cellBorder}`}>
                        {isDuplicate ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[11px] font-bold">
                            <AlertTriangle className="w-3 h-3" />
                            Duplikat
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/70 text-[11px] font-bold">
                            <CheckCircle2 className="w-3 h-3" />
                            Valid
                          </span>
                        )}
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
                        className={`${cellPad} text-xs text-slate-500 whitespace-nowrap ${cellBorder}`}
                      >
                        {item.source === 'camera' ? 'Kamera' : 'Manual'}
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

                      <td className={`${cellPad} text-right whitespace-nowrap`}>
                        <div className="inline-flex items-center gap-0.5 text-slate-400">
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
                            onClick={() => {
                              onDeleteItems([item.id]);
                              setSelectedIds((prev) => {
                                if (!prev.has(item.id)) return prev;
                                const next = new Set(prev);
                                next.delete(item.id);
                                return next;
                              });
                            }}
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

          {/* Summary & Pagination Footer */}
          <div className="px-4 py-2.5 bg-slate-50/80 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <div className="flex flex-wrap items-center gap-3">
              <span>
                Total: <strong className="text-slate-800">{filteredAndSorted.length.toLocaleString('id-ID')}</strong> item
              </span>
              {duplicateTotal > 0 && (
                <span className="text-rose-700 font-bold">
                  {duplicateTotal.toLocaleString('id-ID')} Duplikat
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-slate-600">
              <select
                value={pageSize}
                onChange={(e) => setPageSize(Number(e.target.value))}
                className="px-2 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold"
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

      {/* List View Pagination Bar */}
      {!isHydrating && viewMode === 'list' && pageItems.length > 0 && totalPages > 1 && (
        <div className="bg-white rounded-2xl border border-slate-200/80 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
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
            >
              <ChevronsLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40"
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
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage(totalPages)}
              className="p-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40"
            >
              <ChevronsRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editingItem && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/35 backdrop-blur-[2px] p-0 sm:p-4"
          onClick={() => setEditingItem(null)}
        >
          <div
            className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl shadow-xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Edit Data Incoming</h3>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="p-5 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Nomor Barcode / QR
                </label>
                <input
                  type="text"
                  value={formCode}
                  onChange={(e) => setFormCode(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-400"
                  autoFocus
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Kloter / Referensi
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

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Catatan (Opsional)
                </label>
                <input
                  type="text"
                  value={formNote}
                  onChange={(e) => setFormNote(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-800"
                />
              </div>

              {formError && <p className="text-xs text-rose-600 font-medium">{formError}</p>}

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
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

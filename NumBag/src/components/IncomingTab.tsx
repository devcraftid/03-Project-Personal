import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Edit2,
  Eraser,
  FileSpreadsheet,
  PackageCheck,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { IncomingItem, SortDirection } from '../types';
import { QrScannerPanel, ScanFeedback } from './QrScannerPanel';
import { WhatsAppIcon } from './WhatsAppIcon';

type IncomingSortField = 'scannedAt' | 'sortOrder' | 'code';

interface IncomingTabProps {
  items: IncomingItem[];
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
  const [sortField, setSortField] = useState<IncomingSortField>('scannedAt');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(100);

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
    const list = q
      ? items.filter(
          (item) =>
            item.code.toLowerCase().includes(q) ||
            item.batchLabel.toLowerCase().includes(q) ||
            item.note.toLowerCase().includes(q)
        )
      : items;

    return [...list].sort((a, b) => {
      let cmp = 0;
      if (sortField === 'sortOrder') cmp = a.sortOrder - b.sortOrder;
      else if (sortField === 'code') cmp = a.code.localeCompare(b.code);
      else cmp = a.scannedAt < b.scannedAt ? -1 : a.scannedAt > b.scannedAt ? 1 : 0;
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [items, debouncedQuery, sortField, sortDir]);

  useEffect(() => {
    setPage(1);
  }, [debouncedQuery, sortField, sortDir, pageSize]);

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

      {/* Incoming List Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
        <div className="p-4 border-b border-slate-100 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-700">
              Data Incoming ({filteredAndSorted.length.toLocaleString('id-ID')})
            </span>

            <div className="flex items-center gap-1.5">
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

              {(
                [
                  ['scannedAt', 'Waktu'],
                  ['sortOrder', 'No Urut'],
                  ['code', 'Kode'],
                ] as [IncomingSortField, string][]
              ).map(([field, label]) => {
                const active = sortField === field;
                return (
                  <button
                    key={field}
                    type="button"
                    onClick={() => handleSortClick(field)}
                    className={`px-2 py-1 rounded-lg text-[11px] font-semibold transition ${
                      active
                        ? 'bg-sky-50 text-sky-700'
                        : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                    }`}
                  >
                    {label}
                    {active && (sortDir === 'asc' ? ' ↑' : ' ↓')}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nomor barcode / kloter / catatan..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:bg-white"
            />
          </div>
        </div>

        {isHydrating ? (
          <div className="py-8 px-4 text-center text-xs text-slate-400">
            Memuat data incoming...
          </div>
        ) : pageItems.length === 0 ? (
          <div className="py-8 px-4 text-center text-xs text-slate-400">
            {items.length === 0
              ? 'Belum ada data scan incoming.'
              : 'Tidak ada data yang cocok dengan pencarian.'}
          </div>
        ) : (
          <>
            <div className="px-4 py-2 bg-slate-50/70 border-b border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
              <label className="inline-flex items-center gap-2 cursor-pointer font-semibold">
                <input
                  type="checkbox"
                  checked={
                    pageItems.length > 0 && pageItems.every((i) => selectedIds.has(i.id))
                  }
                  onChange={toggleSelectPage}
                  className="w-4 h-4 rounded border-slate-300 text-sky-600"
                />
                Pilih semua di halaman ini
              </label>
              <span>
                {(pageStart + 1).toLocaleString('id-ID')}–
                {Math.min(pageStart + pageSize, filteredAndSorted.length).toLocaleString('id-ID')} dari{' '}
                {filteredAndSorted.length.toLocaleString('id-ID')}
              </span>
            </div>

            <div className="divide-y divide-slate-100">
              {pageItems.map((item) => (
                <div
                  key={item.id}
                  className="px-4 py-2.5 flex items-center justify-between gap-2 hover:bg-slate-50/60 transition"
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
                      <p className="font-mono text-xs sm:text-sm font-bold text-slate-900 truncate">
                        {item.code}
                      </p>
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
              ))}
            </div>

            <div className="px-4 py-2.5 bg-slate-50/80 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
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
          </>
        )}
      </div>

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

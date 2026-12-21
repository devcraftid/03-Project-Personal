import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Check,
  Edit2,
  ListOrdered,
  Pin,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { HubItem, OutboundBagItem } from '../types';

interface HubCrudTabProps {
  hubs: HubItem[];
  items: OutboundBagItem[];
  onAddHub: (code: string, label: string, pinned: boolean) => { ok: boolean; message: string };
  onUpdateHub: (
    id: string,
    updates: { code: string; label: string; pinned: boolean }
  ) => { ok: boolean; message: string };
  onDeleteHub: (id: string) => void;
  onTogglePinHub: (id: string) => void;
  onMoveHubOrder: (id: string, direction: 'up' | 'down') => void;
  onApplyHubClickOrder: (orderedIds: string[]) => void;
  onSortHubsBy: (mode: 'az' | 'za' | 'most-bags') => void;
  onResetDefaultHubs: () => void;
  onViewHubSortir: (hubCode: string) => void;
}

export const HubCrudTab: React.FC<HubCrudTabProps> = ({
  hubs,
  items,
  onAddHub,
  onUpdateHub,
  onDeleteHub,
  onTogglePinHub,
  onMoveHubOrder,
  onApplyHubClickOrder,
  onSortHubsBy,
  onResetDefaultHubs,
  onViewHubSortir,
}) => {
  const [query, setQuery] = useState('');
  const [clickOrderMode, setClickOrderMode] = useState(false);
  const [clickedSeq, setClickedSeq] = useState<string[]>([]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingHub, setEditingHub] = useState<HubItem | null>(null);
  const [codeInput, setCodeInput] = useState('');
  const [labelInput, setLabelInput] = useState('');
  const [pinnedInput, setPinnedInput] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const statsByHub = useMemo(() => {
    const map = new Map<string, { total: number; mismatch: number }>();
    for (const s of items) {
      const cur = map.get(s.hubCode) ?? { total: 0, mismatch: 0 };
      cur.total += 1;
      if (s.matchStatus === 'mismatch') cur.mismatch += 1;
      map.set(s.hubCode, cur);
    }
    return map;
  }, [items]);

  const sortedHubs = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = [...hubs].sort((a, b) => a.sortOrder - b.sortOrder);
    if (!q) return list;
    return list.filter(
      (h) => h.code.toLowerCase().includes(q) || h.label.toLowerCase().includes(q)
    );
  }, [hubs, query]);

  const openAdd = () => {
    setEditingHub(null);
    setCodeInput('');
    setLabelInput('');
    setPinnedInput(true);
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (hub: HubItem) => {
    setEditingHub(hub);
    setCodeInput(hub.code);
    setLabelInput(hub.label);
    setPinnedInput(hub.pinned);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const code = codeInput.trim().toUpperCase();
    const label = labelInput.trim() || `Hub ${code}`;
    if (!code) {
      setFormError('Kode Hub wajib diisi.');
      return;
    }
    const res = editingHub
      ? onUpdateHub(editingHub.id, { code, label, pinned: pinnedInput })
      : onAddHub(code, label, pinnedInput);
    if (!res.ok) {
      setFormError(res.message);
      return;
    }
    setModalOpen(false);
  };

  const toggleClickSeq = (id: string) => {
    setClickedSeq((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const saveClickOrder = () => {
    if (clickedSeq.length > 0) {
      const rest = sortedHubs.map((h) => h.id).filter((id) => !clickedSeq.includes(id));
      onApplyHubClickOrder([...clickedSeq, ...rest]);
    }
    setClickedSeq([]);
    setClickOrderMode(false);
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Master Hub ({hubs.length})
            </h2>
            <p className="text-xs text-slate-400">
              Kelola daftar hub, pin prioritas, dan klik urut posisi
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={openAdd}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-sm transition"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Hub
            </button>
            <button
              type="button"
              onClick={onResetDefaultHubs}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition"
              title="Reset ke 53 Hub bawaan"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari kode atau nama hub..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:bg-white"
            />
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onSortHubsBy('az')}
              className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-600 text-xs font-semibold"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              A-Z
            </button>
            <button
              type="button"
              onClick={() => onSortHubsBy('most-bags')}
              className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-600 text-xs font-semibold"
            >
              Terbanyak
            </button>
            {clickOrderMode ? (
              <>
                <button
                  type="button"
                  onClick={saveClickOrder}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
                >
                  <Check className="w-3.5 h-3.5" />
                  Simpan ({clickedSeq.length})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setClickOrderMode(false);
                    setClickedSeq([]);
                  }}
                  className="px-2.5 py-2 rounded-xl bg-slate-100 text-slate-600 text-xs"
                >
                  Batal
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setClickOrderMode(true);
                  setClickedSeq([]);
                }}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200/70 text-slate-700 text-xs font-semibold"
              >
                <ListOrdered className="w-3.5 h-3.5 text-sky-600" />
                Click Urut
              </button>
            )}
          </div>
        </div>

        {clickOrderMode && (
          <p className="text-xs text-sky-700 bg-sky-50 px-3 py-2 rounded-xl">
            Ketuk baris hub secara berurutan lalu tekan <strong>Simpan</strong>.
          </p>
        )}
      </div>

      {/* Clean Grouped Hub List */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] divide-y divide-slate-100 overflow-hidden">
        {sortedHubs.map((hub) => {
          const stat = statsByHub.get(hub.code) ?? { total: 0, mismatch: 0 };
          const seqIdx = clickedSeq.indexOf(hub.id);
          const isPicked = seqIdx >= 0;

          return (
            <div
              key={hub.id}
              onClick={() => {
                if (clickOrderMode) toggleClickSeq(hub.id);
              }}
              className={`px-4 py-3 flex items-center justify-between gap-2 transition ${
                clickOrderMode ? 'cursor-pointer hover:bg-sky-50/40' : 'hover:bg-slate-50/60'
              } ${isPicked ? 'bg-sky-50/70' : ''}`}
            >
              <div className="flex items-center gap-3 min-w-0">
                {clickOrderMode ? (
                  <span
                    className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${
                      isPicked ? 'bg-sky-600 text-white' : 'bg-slate-100 text-slate-400'
                    }`}
                  >
                    {isPicked ? seqIdx + 1 : '•'}
                  </span>
                ) : (
                  <span className="w-7 text-xs font-semibold text-slate-400 shrink-0">
                    #{hub.sortOrder}
                  </span>
                )}

                <div className="flex items-center gap-2 min-w-0">
                  <span className="px-2 py-0.5 rounded-md bg-sky-50 text-sky-700 text-xs font-extrabold shrink-0">
                    {hub.code}
                  </span>
                  <span className="text-xs sm:text-sm font-medium text-slate-700 truncate">
                    {hub.label}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {stat.total > 0 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onViewHubSortir(hub.code);
                    }}
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                      stat.mismatch > 0
                        ? 'bg-rose-50 text-rose-700'
                        : 'bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    {stat.total} bag
                  </button>
                )}

                {!clickOrderMode && (
                  <div className="flex items-center gap-0.5 text-slate-400">
                    <button
                      type="button"
                      onClick={() => onTogglePinHub(hub.id)}
                      className={`p-1.5 rounded-lg transition ${
                        hub.pinned
                          ? 'text-amber-500 bg-amber-50'
                          : 'hover:bg-slate-100 hover:text-slate-600'
                      }`}
                      title="Pin favorit"
                    >
                      <Pin className={`w-3.5 h-3.5 ${hub.pinned ? 'fill-amber-400' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onMoveHubOrder(hub.id, 'up')}
                      className="p-1.5 rounded-lg hover:bg-slate-100 hover:text-slate-700 hidden sm:inline-flex"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onMoveHubOrder(hub.id, 'down')}
                      className="p-1.5 rounded-lg hover:bg-slate-100 hover:text-slate-700 hidden sm:inline-flex"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(hub)}
                      className="p-1.5 rounded-lg hover:bg-sky-50 hover:text-sky-600"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteHub(hub.id)}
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
                {editingHub ? `Edit Hub ${editingHub.code}` : 'Tambah Hub Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Kode Hub
                </label>
                <input
                  type="text"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                  placeholder="Contoh: BDO"
                  maxLength={10}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold uppercase text-slate-800"
                  autoFocus
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Nama Wilayah / Keterangan
                </label>
                <input
                  type="text"
                  value={labelInput}
                  onChange={(e) => setLabelInput(e.target.value)}
                  placeholder="Contoh: Bandung"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-800"
                />
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pinnedInput}
                  onChange={(e) => setPinnedInput(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-sky-600"
                />
                Pin hub ke bagian atas daftar pilihan
              </label>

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
                  Simpan Hub
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useMemo, useState } from 'react';
import { Check, MapPin, Pin, Search, X } from 'lucide-react';
import { HubItem, OutboundBagItem } from '../types';

interface HubPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  hubs: HubItem[];
  items: OutboundBagItem[];
  selectedHubCode: string;
  onSelectHub: (hubCode: string) => void;
  title?: string;
  subtitle?: string;
}

export const HubPickerModal: React.FC<HubPickerModalProps> = ({
  isOpen,
  onClose,
  hubs,
  items,
  selectedHubCode,
  onSelectHub,
  title = 'Pilih Hub Tujuan Outbound',
  subtitle = 'Ketuk kode hub atau cari cepat (contoh: BDO, JKT, SUB)',
}) => {
  const [query, setQuery] = useState('');

  const countByHub = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of items) {
      map.set(s.hubCode, (map.get(s.hubCode) ?? 0) + 1);
    }
    return map;
  }, [items]);

  const filteredHubs = useMemo(() => {
    const q = query.trim().toLowerCase();
    const sorted = [...hubs].sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return a.sortOrder - b.sortOrder;
    });
    if (!q) return sorted;
    return sorted.filter(
      (h) => h.code.toLowerCase().includes(q) || h.label.toLowerCase().includes(q)
    );
  }, [hubs, query]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/35 backdrop-blur-[2px] p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-xl bg-white rounded-t-3xl sm:rounded-2xl shadow-xl border border-sky-100 max-h-[88vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 pt-4 pb-3 border-b border-slate-100 flex items-start justify-between gap-3 bg-gradient-to-r from-sky-50/80 to-emerald-50/50">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-slate-800 flex items-center gap-2">
              <MapPin className="w-5 h-5 text-sky-600" />
              {title}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-white/80 transition"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 border-b border-slate-100 bg-white">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari kode hub (BDO, JKT, UPG, SOQ...)"
              className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-400/50 focus:border-sky-400 focus:bg-white transition"
              autoFocus
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        <div className="p-4 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {filteredHubs.length === 0 ? (
            <div className="col-span-full py-10 text-center text-sm text-slate-400">
              Hub tidak ditemukan untuk pencarian "{query}"
            </div>
          ) : (
            filteredHubs.map((hub) => {
              const isSelected = hub.code === selectedHubCode;
              const count = countByHub.get(hub.code) ?? 0;
              return (
                <button
                  key={hub.id}
                  type="button"
                  onClick={() => {
                    onSelectHub(hub.code);
                    setQuery('');
                    onClose();
                  }}
                  className={`group relative flex flex-col items-start p-3 rounded-xl border text-left transition active:scale-[0.98] ${
                    isSelected
                      ? 'bg-sky-50 border-sky-400 ring-2 ring-sky-200'
                      : 'bg-white border-slate-200 hover:border-sky-300 hover:bg-sky-50/40'
                  }`}
                >
                  <div className="w-full flex items-center justify-between gap-1">
                    <span
                      className={`text-sm font-bold tracking-wide ${
                        isSelected ? 'text-sky-700' : 'text-slate-800'
                      }`}
                    >
                      {hub.code}
                    </span>
                    <div className="flex items-center gap-1">
                      {hub.pinned && <Pin className="w-3 h-3 text-amber-500 fill-amber-400" />}
                      {isSelected && <Check className="w-4 h-4 text-sky-600" />}
                    </div>
                  </div>
                  <span className="text-[11px] text-slate-500 truncate w-full mt-0.5">
                    {hub.label}
                  </span>
                  {count > 0 && (
                    <span className="mt-1.5 inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {count} bag
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

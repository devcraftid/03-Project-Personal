import React, { useMemo, useState } from 'react';
import { Download, FileSpreadsheet, Layers, MapPin, X } from 'lucide-react';
import { HubItem, OutboundBagItem } from '../types';

interface ExcelExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  hubs: HubItem[];
  items: OutboundBagItem[];
  activeHubCode: string;
  onExportMultiHub: () => void;
  onExportSingleHub: (hubCode: string) => void;
}

export const ExcelExportModal: React.FC<ExcelExportModalProps> = ({
  isOpen,
  onClose,
  hubs,
  items,
  activeHubCode,
  onExportMultiHub,
  onExportSingleHub,
}) => {
  const [selectedHub, setSelectedHub] = useState(activeHubCode);

  const countByHub = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of items) {
      map.set(s.hubCode, (map.get(s.hubCode) ?? 0) + 1);
    }
    return map;
  }, [items]);

  if (!isOpen) return null;

  const hubCount = countByHub.get(selectedHub) ?? 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/35 backdrop-blur-[2px] p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl shadow-xl border border-emerald-100 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-100 bg-gradient-to-r from-emerald-50 to-sky-50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
            <h3 className="text-base font-bold text-slate-800">
              Unduh Excel Outbound (.xlsx)
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-2.5">
            <div className="flex items-start gap-2.5">
              <Layers className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-sm font-bold text-slate-800">
                  Unduh Semua Bagging (Multi-Sheet Per Hub)
                </h4>
                <p className="text-xs text-slate-600 mt-0.5">
                  Berisi Ringkasan Per Hub (Sesuai vs Salah Hub), Semua Bagging Outbound ({items.length} bag), serta sheet khusus per Hub.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                onExportMultiHub();
                onClose();
              }}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm transition"
            >
              <Download className="w-4 h-4" />
              Unduh Excel Lengkap (.xlsx)
            </button>
          </div>

          <div className="p-4 rounded-2xl bg-sky-50/70 border border-sky-200 space-y-2.5">
            <div className="flex items-start gap-2.5">
              <MapPin className="w-5 h-5 text-sky-600 shrink-0 mt-0.5" />
              <div className="flex-1">
                <h4 className="text-sm font-bold text-slate-800">
                  Unduh Excel Khusus 1 Hub
                </h4>
                <p className="text-xs text-slate-600 mt-0.5">
                  Pilih hub untuk mengunduh daftar nomor bagging outbound hub tersebut.
                </p>
              </div>
            </div>

            <div className="flex gap-2">
              <select
                value={selectedHub}
                onChange={(e) => setSelectedHub(e.target.value)}
                className="flex-1 px-3 py-2.5 rounded-xl bg-white border border-sky-200 text-xs sm:text-sm font-bold text-slate-800"
              >
                {hubs.map((h) => {
                  const cnt = countByHub.get(h.code) ?? 0;
                  return (
                    <option key={h.id} value={h.code}>
                      {h.code} — {h.label} ({cnt} bag)
                    </option>
                  );
                })}
              </select>
              <button
                type="button"
                onClick={() => {
                  onExportSingleHub(selectedHub);
                  onClose();
                }}
                className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs sm:text-sm font-semibold shadow-sm transition"
              >
                <Download className="w-4 h-4" />
                Unduh ({hubCount})
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

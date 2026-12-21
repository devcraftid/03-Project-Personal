import React from 'react';
import { ChevronRight, FileSpreadsheet, MapPin } from 'lucide-react';
import { HubItem } from '../types';

interface OutboundHeaderBarProps {
  activeHub: HubItem | undefined;
  hubTotalCount: number;
  hubMatchCount: number;
  hubMismatchCount: number;
  batchLabel: string;
  onChangeBatchLabel: (val: string) => void;
  onOpenHubPicker: () => void;
  onDownloadHubExcel: () => void;
}

export const OutboundHeaderBar: React.FC<OutboundHeaderBarProps> = ({
  activeHub,
  hubTotalCount,
  hubMatchCount,
  hubMismatchCount,
  batchLabel,
  onChangeBatchLabel,
  onOpenHubPicker,
  onDownloadHubExcel,
}) => {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-4 space-y-3">
      {/* Row 1: Hub Selector + Clean Count */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onOpenHubPicker}
          className="flex items-center gap-3 min-w-0 text-left group rounded-xl py-1 pr-2 -ml-1 pl-1 hover:bg-slate-50 transition"
        >
          <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0 border border-sky-100">
            <MapPin className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-slate-400">Hub Tujuan Outbound</p>
            <div className="flex items-center gap-1.5">
              <span className="text-lg font-extrabold text-slate-900 tracking-tight">
                {activeHub?.code ?? '-'}
              </span>
              <span className="text-xs text-slate-500 truncate">
                {activeHub?.label ?? ''}
              </span>
              <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-sky-600 transition shrink-0" />
            </div>
          </div>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          <div className="text-right">
            <p className="text-sm font-bold text-slate-900">{hubTotalCount} Bag</p>
            <p className="text-[11px] text-slate-400">
              {hubMatchCount} sesuai
              {hubMismatchCount > 0 && (
                <span className="text-rose-600 font-semibold"> · {hubMismatchCount} salah</span>
              )}
            </p>
          </div>
        </div>
      </div>

      {/* Row 2: Optional Kloter + Quick Hub Excel */}
      <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
        <input
          type="text"
          value={batchLabel}
          onChange={(e) => onChangeBatchLabel(e.target.value)}
          placeholder="Kloter / Armada (opsional)"
          className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-400 focus:bg-white transition"
        />
        <button
          type="button"
          onClick={onDownloadHubExcel}
          className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-50 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 border border-slate-200/80 hover:border-emerald-200 text-xs font-semibold transition"
          title={`Unduh Excel khusus Hub ${activeHub?.code}`}
        >
          <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
          <span className="hidden sm:inline">Excel {activeHub?.code}</span>
          <span className="sm:hidden">Excel</span>
        </button>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { Check, Copy, Database, ExternalLink, RefreshCw, X } from 'lucide-react';
import schemaSql from '../../supabase/schema.sql?raw';
import { SUPABASE_URL } from '../lib/supabaseClient';
import { SyncStatus } from '../utils/supabaseSync';

interface SupabaseSetupModalProps {
  isOpen: boolean;
  onClose: () => void;
  syncStatus: SyncStatus;
  onRetrySync: () => Promise<void>;
}

export const SupabaseSetupModal: React.FC<SupabaseSetupModalProps> = ({
  isOpen,
  onClose,
  syncStatus,
  onRetrySync,
}) => {
  const [copied, setCopied] = useState(false);
  const [retrying, setRetrying] = useState(false);

  if (!isOpen) return null;

  const projectRef = SUPABASE_URL.replace(/^https?:\/\//, '').split('.')[0] || '';
  const sqlEditorUrl = projectRef
    ? `https://supabase.com/dashboard/project/${projectRef}/sql/new`
    : 'https://supabase.com/dashboard';

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(schemaSql);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleRetry = async () => {
    setRetrying(true);
    try {
      await onRetrySync();
    } finally {
      setRetrying(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/35 backdrop-blur-[2px] p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-2xl shadow-xl border border-slate-200 max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Database className="w-5 h-5 text-emerald-600" />
            <h3 className="text-base font-bold text-slate-900">
              Supabase Realtime Database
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

        <div className="p-5 space-y-4 overflow-y-auto text-xs text-slate-600">
          <div
            className={`p-3 rounded-xl border font-medium flex items-center justify-between gap-2 ${
              syncStatus === 'realtime'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : syncStatus === 'schema_missing'
                  ? 'bg-amber-50 border-amber-200 text-amber-900'
                  : 'bg-slate-50 border-slate-200 text-slate-700'
            }`}
          >
            <span>
              {syncStatus === 'realtime' && 'Terhubung: Sinkronisasi Realtime antar perangkat aktif.'}
              {syncStatus === 'schema_missing' &&
                'Tabel Supabase belum dibuat. Jalankan SQL schema di bawah sekali saja.'}
              {syncStatus === 'connecting' && 'Sedang menyambungkan ke Supabase Realtime...'}
              {syncStatus === 'offline' && 'Mode offline / lokal (IndexedDB tetap menyimpan data).'}
            </span>
            <button
              type="button"
              disabled={retrying}
              onClick={handleRetry}
              className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${retrying ? 'animate-spin' : ''}`} />
              Sinkronkan
            </button>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-slate-800">
                Script SQL Tabel + RLS + Realtime
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopySql}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 font-semibold transition"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Disalin!' : 'Salin SQL'}
                </button>
                <a
                  href={sqlEditorUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold transition"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Buka SQL Editor
                </a>
              </div>
            </div>

            <pre className="p-3 rounded-xl bg-slate-900 text-slate-100 text-[11px] font-mono overflow-x-auto max-h-56 leading-relaxed">
              {schemaSql}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};

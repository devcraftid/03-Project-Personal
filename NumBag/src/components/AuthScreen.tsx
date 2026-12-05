import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Database,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  QrCode,
  ShieldCheck,
  User,
} from 'lucide-react';
import { AppUser } from '../types';
import {
  bootstrapFirstAdmin,
  checkHasAnyUser,
  loginWithUsername,
  registerWithToken,
} from '../utils/auth';
import { SupabaseSetupModal } from './SupabaseSetupModal';

interface AuthScreenProps {
  onAuthenticated: (user: AppUser) => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onAuthenticated }) => {
  const [mode, setMode] = useState<'login' | 'token' | 'bootstrap'>('login');
  const [checkingDb, setCheckingDb] = useState(true);
  const [schemaMissing, setSchemaMissing] = useState(false);
  const [setupModalOpen, setSetupModalOpen] = useState(false);

  const [tokenInput, setTokenInput] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      return (params.get('token') ?? '').trim().toUpperCase();
    } catch {
      return '';
    }
  });
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadBootstrapState = async () => {
    setCheckingDb(true);
    try {
      const res = await checkHasAnyUser();
      setSchemaMissing(res.schemaMissing);
      if (!res.schemaMissing && !res.hasUsers) {
        setMode('bootstrap');
      } else if (tokenInput) {
        setMode('token');
      }
    } catch {
      // Allow regular login attempt if transient check fails
    } finally {
      setCheckingDb(false);
    }
  };

  useEffect(() => {
    void loadBootstrapState();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanUser = username.trim().toLowerCase();
    if (cleanUser.length < 2) {
      setError('Username minimal 2 karakter (contoh: yanwar).');
      return;
    }
    if (!password) {
      setError('Password wajib diisi.');
      return;
    }

    setLoading(true);
    try {
      let loggedUser: AppUser;
      if (mode === 'bootstrap') {
        loggedUser = await bootstrapFirstAdmin({
          username: cleanUser,
          password,
          displayName: displayName.trim(),
        });
      } else if (mode === 'token') {
        if (!tokenInput.trim()) {
          setError('Masukkan token dari Admin.');
          setLoading(false);
          return;
        }
        loggedUser = await registerWithToken({
          token: tokenInput.trim(),
          username: cleanUser,
          password,
          displayName: displayName.trim(),
        });
        try {
          const url = new URL(window.location.href);
          if (url.searchParams.has('token')) {
            url.searchParams.delete('token');
            window.history.replaceState({}, '', url.toString());
          }
        } catch {
          // Ignore URL cleanup error
        }
      } else {
        loggedUser = await loginWithUsername({
          username: cleanUser,
          password,
        });
      }
      onAuthenticated(loggedUser);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal masuk.';
      if (/Could not find the function|does not exist/i.test(msg)) {
        setSchemaMissing(true);
        setError('Tabel/fungsi database belum diperbarui. Jalankan schema.sql terlebih dahulu.');
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F8FB] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md space-y-5">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-sky-600 text-white flex items-center justify-center shadow-sm">
            <QrCode className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            NumBag
          </h1>
          <p className="text-xs text-slate-500">
            Login Username &amp; Password · Data Terpisah Per Akun
          </p>
        </div>

        {schemaMissing && (
          <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center justify-between gap-2">
            <div className="flex items-start gap-2">
              <Database className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              <span>
                Database belum di-update dengan tabel user &amp; token terbaru.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSetupModalOpen(true)}
              className="shrink-0 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold"
            >
              Setup SQL
            </button>
          </div>
        )}

        {/* Auth Card */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.05)] overflow-hidden">
          {mode === 'bootstrap' ? (
            <div className="px-5 py-3.5 bg-sky-50/80 border-b border-sky-100 flex items-center gap-2 text-xs font-bold text-sky-900">
              <ShieldCheck className="w-4 h-4 text-sky-600 shrink-0" />
              Buat Akun Admin Pertama (Sekali Saja)
            </div>
          ) : (
            <div className="p-1.5 bg-slate-100/80 border-b border-slate-100 grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`py-2 rounded-xl text-xs font-bold transition ${
                  mode === 'login'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Masuk
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('token');
                  setError(null);
                }}
                className={`py-2 rounded-xl text-xs font-bold transition ${
                  mode === 'token'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Pakai Token
              </button>
            </div>
          )}

          {checkingDb ? (
            <div className="p-8 text-center space-y-2 text-xs text-slate-500">
              <Loader2 className="w-5 h-5 animate-spin mx-auto text-sky-600" />
              <p>Memeriksa koneksi database...</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              {mode === 'token' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Token dari Admin
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={tokenInput}
                      onChange={(e) => setTokenInput(e.target.value.toUpperCase())}
                      placeholder="Contoh: NBG-A1B2-C3D4"
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-mono uppercase text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-400 focus:bg-white"
                      required
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Username
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder={mode === 'bootstrap' ? 'Contoh: admin' : 'Contoh: yanwar'}
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-400 focus:bg-white"
                    required
                  />
                </div>
              </div>

              {(mode === 'token' || mode === 'bootstrap') && (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Nama Tampilan (Opsional)
                  </label>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Contoh: Yanwar (Shift Pagi)"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-400 focus:bg-white"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Contoh: bebas"
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-400 focus:bg-white"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-sm font-bold shadow-sm transition active:scale-[0.99] inline-flex items-center justify-center gap-2"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                {mode === 'bootstrap'
                  ? 'Buat Admin & Masuk'
                  : mode === 'token'
                    ? 'Aktifkan Akun & Masuk'
                    : 'Masuk'}
              </button>
            </form>
          )}

          <div className="px-5 py-3 bg-slate-50/80 border-t border-slate-100 flex items-center gap-2 text-[11px] text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              Setiap username memiliki workspace scan Outbound &amp; Incoming sendiri agar tidak bertabrakan.
            </span>
          </div>
        </div>
      </div>

      <SupabaseSetupModal
        isOpen={setupModalOpen}
        onClose={() => setSetupModalOpen(false)}
        syncStatus={schemaMissing ? 'schema_missing' : 'realtime'}
        onRetrySync={loadBootstrapState}
      />
    </div>
  );
};

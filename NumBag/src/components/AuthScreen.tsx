import React, { useState } from 'react';
import {
  AlertCircle,
  Database,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  QrCode,
  ShieldCheck,
  User,
} from 'lucide-react';
import { AppUser } from '../types';
import { loginAdminWithEmail, loginUserWithToken } from '../utils/auth';
import { SupabaseSetupModal } from './SupabaseSetupModal';

interface AuthScreenProps {
  onAuthenticated: (user: AppUser) => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onAuthenticated }) => {
  const initialParams = (() => {
    try {
      const p = new URLSearchParams(window.location.search);
      return {
        user: (p.get('user') ?? '').trim().toLowerCase(),
        token: (p.get('token') ?? '').trim(),
      };
    } catch {
      return { user: '', token: '' };
    }
  })();

  const [tab, setTab] = useState<'masuk' | 'token'>(
    initialParams.user || initialParams.token ? 'token' : 'masuk'
  );

  // Admin Login (Supabase Auth Email)
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');

  // User Login (User + Token)
  const [username, setUsername] = useState(initialParams.user);
  const [userToken, setUserToken] = useState(initialParams.token);

  const [showSecret, setShowSecret] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [schemaMissing, setSchemaMissing] = useState(false);
  const [setupModalOpen, setSetupModalOpen] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      let loggedUser: AppUser;
      if (tab === 'masuk') {
        if (!adminEmail.trim() || !adminPassword) {
          setError('Email dan password Admin wajib diisi.');
          setLoading(false);
          return;
        }
        loggedUser = await loginAdminWithEmail({
          email: adminEmail.trim(),
          password: adminPassword,
        });
      } else {
        if (!username.trim() || !userToken.trim()) {
          setError('User dan Token wajib diisi.');
          setLoading(false);
          return;
        }
        loggedUser = await loginUserWithToken({
          username: username.trim().toLowerCase(),
          token: userToken.trim(),
        });
        try {
          const url = new URL(window.location.href);
          if (url.searchParams.has('user') || url.searchParams.has('token')) {
            url.searchParams.delete('user');
            url.searchParams.delete('token');
            window.history.replaceState({}, '', url.toString());
          }
        } catch {
          // Ignore URL cleanup error
        }
      }
      onAuthenticated(loggedUser);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal masuk.';
      if (/Could not find the function|does not exist/i.test(msg)) {
        setSchemaMissing(true);
        setError('Fungsi database belum dipasang. Jalankan schema.sql di Supabase.');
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
            Scan Barcode Outbound &amp; Incoming · Data Terpisah Per User
          </p>
        </div>

        {schemaMissing && (
          <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center justify-between gap-2">
            <div className="flex items-start gap-2">
              <Database className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              <span>Jalankan schema.sql terbaru di Supabase SQL Editor.</span>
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

        {/* Auth Card: Hanya 2 Tab (Masuk / Pakai Token) */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.05)] overflow-hidden">
          <div className="p-1.5 bg-slate-100/80 border-b border-slate-100 grid grid-cols-2 gap-1">
            <button
              type="button"
              onClick={() => {
                setTab('masuk');
                setError(null);
              }}
              className={`py-2 rounded-xl text-xs font-bold transition ${
                tab === 'masuk'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Masuk
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('token');
                setError(null);
              }}
              className={`py-2 rounded-xl text-xs font-bold transition ${
                tab === 'token'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Pakai Token
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            {tab === 'masuk' ? (
              <>
                <div className="px-3 py-2 rounded-xl bg-sky-50/70 border border-sky-100 text-[11px] text-sky-800 font-medium">
                  Login <strong>Admin</strong> menggunakan email yang terdaftar di Supabase.
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Email Admin
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      autoComplete="email"
                      value={adminEmail}
                      onChange={(e) => setAdminEmail(e.target.value)}
                      placeholder="admin@email.com"
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-400 focus:bg-white"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showSecret ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      placeholder="Masukkan password admin"
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-400 focus:bg-white"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowSecret((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showSecret ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="px-3 py-2 rounded-xl bg-emerald-50/70 border border-emerald-100 text-[11px] text-emerald-800 font-medium">
                  Login <strong>User / Operator</strong> menggunakan User &amp; Token dari Admin.
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    User
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      autoComplete="username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Contoh: yanwar"
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-400 focus:bg-white"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Token
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showSecret ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={userToken}
                      onChange={(e) => setUserToken(e.target.value)}
                      placeholder="Token (password dari Admin)"
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-mono text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-400 focus:bg-white"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowSecret((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showSecret ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              </>
            )}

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
              {tab === 'masuk' ? 'Masuk Admin' : 'Masuk Pakai Token'}
            </button>
          </form>

          <div className="px-5 py-3 bg-slate-50/80 border-t border-slate-100 flex items-center gap-2 text-[11px] text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              Data scan Outbound &amp; Incoming terisolasi per user sehingga tidak bertabrakan.
            </span>
          </div>
        </div>
      </div>

      <SupabaseSetupModal
        isOpen={setupModalOpen}
        onClose={() => setSetupModalOpen(false)}
        syncStatus={schemaMissing ? 'schema_missing' : 'realtime'}
        onRetrySync={async () => {
          setSchemaMissing(false);
          setError(null);
        }}
      />
    </div>
  );
};

import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  KeyRound,
  Link2,
  Loader2,
  PackageCheck,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  UserX,
  X,
} from 'lucide-react';
import { AdminUserSummary } from '../types';
import {
  adminCreateUserToken,
  adminDeleteUser,
  adminGetOverview,
  adminGetUserItems,
  adminSetUserActive,
  adminUpdateUserToken,
  AdminOverviewData,
  AdminUserItemsData,
} from '../utils/auth';
import { subscribeAdminMonitoringRealtime } from '../utils/supabaseSync';

interface AdminTabProps {
  onNotify: (msg: string) => void;
}

export const AdminTab: React.FC<AdminTabProps> = ({ onNotify }) => {
  const [subTab, setSubTab] = useState<'monitoring' | 'tokens'>('monitoring');
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Create User + Token form
  const [newUsername, setNewUsername] = useState('');
  const [newToken, setNewToken] = useState('');
  const [newDisplayName, setNewDisplayName] = useState('');
  const [expiresHours, setExpiresHours] = useState(0);
  const [creating, setCreating] = useState(false);
  const [lastCreated, setLastCreated] = useState<{
    username: string;
    token: string;
  } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Drill-down modal for user's scans
  const [inspectUser, setInspectUser] = useState<AdminUserSummary | null>(null);
  const [inspectLoading, setInspectLoading] = useState(false);
  const [inspectData, setInspectData] = useState<AdminUserItemsData | null>(null);
  const [inspectMode, setInspectMode] = useState<'outbound' | 'incoming'>('outbound');

  // Edit token modal
  const [editTokenUser, setEditTokenUser] = useState<AdminUserSummary | null>(null);
  const [editTokenVal, setEditTokenVal] = useState('');

  const loadOverview = async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const data = await adminGetOverview();
      setOverview(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data admin.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadOverview();
    const unsub = subscribeAdminMonitoringRealtime(() => {
      void loadOverview(true);
    });
    return () => unsub();
  }, []);

  const stats = useMemo(() => {
    const users = overview?.users ?? [];
    let activeUsers = 0;
    let totalOutbound = 0;
    let totalMismatch = 0;
    let totalIncoming = 0;
    for (const u of users) {
      if (u.is_active) activeUsers += 1;
      totalOutbound += u.outbound_count;
      totalMismatch += u.outbound_mismatch_count;
      totalIncoming += u.incoming_count;
    }
    return {
      totalUsers: users.length,
      activeUsers,
      totalOutbound,
      totalMismatch,
      totalIncoming,
    };
  }, [overview]);

  const copyText = async (text: string, key: string, msg: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
      onNotify(msg);
    } catch {
      onNotify('Gagal menyalin ke clipboard.');
    }
  };

  const generateRandomToken = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let out = 'NBG-';
    for (let i = 0; i < 6; i += 1) {
      out += chars[Math.floor(Math.random() * chars.length)];
    }
    return out;
  };

  const handleCreateUserToken = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUser = newUsername.trim().toLowerCase();
    if (cleanUser.length < 2) {
      onNotify('Username minimal 2 karakter (contoh: yanwar).');
      return;
    }
    setCreating(true);
    try {
      const created = await adminCreateUserToken({
        username: cleanUser,
        token: newToken.trim(),
        displayName: newDisplayName.trim(),
        expiresHours,
      });
      setLastCreated({ username: created.username, token: created.login_token });
      setNewUsername('');
      setNewToken('');
      setNewDisplayName('');
      onNotify(`User "${created.username}" & Token berhasil dibuat.`);
      await loadOverview(true);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal membuat token user.');
    } finally {
      setCreating(false);
    }
  };

  const openInspectUser = async (u: AdminUserSummary) => {
    setInspectUser(u);
    setInspectLoading(true);
    setInspectData(null);
    setInspectMode('outbound');
    try {
      const res = await adminGetUserItems(u.id);
      setInspectData(res);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal memuat detail scan user.');
    } finally {
      setInspectLoading(false);
    }
  };

  const handleSaveEditedToken = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTokenUser) return;
    try {
      const updated = await adminUpdateUserToken(editTokenUser.id, editTokenVal.trim());
      onNotify(`Token "${editTokenUser.username}" diperbarui: ${updated}`);
      setEditTokenUser(null);
      setEditTokenVal('');
      await loadOverview(true);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal mengubah token.');
    }
  };

  const buildLoginLink = (uname: string, tok: string) =>
    `${window.location.origin}/?user=${encodeURIComponent(uname)}&token=${encodeURIComponent(tok)}`;

  return (
    <div className="space-y-4">
      {/* Header & Summary Cards */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 border border-sky-100 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Panel Admin — Monitoring &amp; Token User
              </h2>
              <p className="text-xs text-slate-400">
                Pantau scan semua user secara live dan buat User + Token login
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void loadOverview()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
              <span>User Operator</span>
              <Users className="w-3.5 h-3.5 text-sky-600" />
            </div>
            <p className="text-xl font-extrabold text-slate-900 mt-1 tabular-nums">
              {stats.totalUsers}
            </p>
            <p className="text-[11px] text-emerald-600 font-medium">
              {stats.activeUsers} aktif
            </p>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
              <span>Total Outbound</span>
              <QrCode className="w-3.5 h-3.5 text-sky-600" />
            </div>
            <p className="text-xl font-extrabold text-slate-900 mt-1 tabular-nums">
              {stats.totalOutbound.toLocaleString('id-ID')}
            </p>
            <p className="text-[11px] text-rose-600 font-medium">
              {stats.totalMismatch.toLocaleString('id-ID')} salah hub
            </p>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
              <span>Total Incoming</span>
              <PackageCheck className="w-3.5 h-3.5 text-emerald-600" />
            </div>
            <p className="text-xl font-extrabold text-slate-900 mt-1 tabular-nums">
              {stats.totalIncoming.toLocaleString('id-ID')}
            </p>
            <p className="text-[11px] text-slate-400">Semua operator</p>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
              <span>Status Feed</span>
              <Activity className="w-3.5 h-3.5 text-emerald-600" />
            </div>
            <p className="text-sm font-extrabold text-emerald-700 mt-2">
              Realtime Live
            </p>
            <p className="text-[11px] text-slate-400">Auto-update scan</p>
          </div>
        </div>

        {/* Sub-tabs */}
        <div className="inline-flex p-1 rounded-xl bg-slate-100">
          <button
            type="button"
            onClick={() => setSubTab('monitoring')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
              subTab === 'monitoring'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            Monitoring Live
          </button>
          <button
            type="button"
            onClick={() => setSubTab('tokens')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
              subTab === 'tokens'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5" />
            Buat Token User ({overview?.users.length ?? 0})
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
          {error}
        </div>
      )}

      {loading && !overview ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center text-xs text-slate-500 space-y-2">
          <Loader2 className="w-5 h-5 animate-spin mx-auto text-sky-600" />
          <p>Memuat data monitoring...</p>
        </div>
      ) : (
        <>
          {subTab === 'monitoring' && overview && (
            <div className="space-y-4">
              {/* Per-User Monitoring Table */}
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800">
                    Monitoring Scan Per User
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Realtime
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left border-collapse">
                    <thead>
                      <tr className="bg-sky-50/85 border-b border-sky-200/80 text-[11px] font-bold uppercase tracking-wider text-slate-700">
                        <th className="py-2.5 px-3.5">User</th>
                        <th className="py-2.5 px-3.5">Token (Password)</th>
                        <th className="py-2.5 px-3.5">Outbound</th>
                        <th className="py-2.5 px-3.5">Salah Hub</th>
                        <th className="py-2.5 px-3.5">Incoming</th>
                        <th className="py-2.5 px-3.5">Login Terakhir</th>
                        <th className="py-2.5 px-3.5 text-right">Detail</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {overview.users.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-8 text-center text-slate-400">
                            Belum ada user operator. Buka tab <strong>Buat Token User</strong> untuk menambah user.
                          </td>
                        </tr>
                      ) : (
                        overview.users.map((u) => (
                          <tr key={u.id} className="hover:bg-sky-50/40">
                            <td className="py-2.5 px-3.5">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`w-2 h-2 rounded-full ${
                                    u.is_active ? 'bg-emerald-500' : 'bg-rose-400'
                                  }`}
                                />
                                <div>
                                  <p className="font-mono font-bold text-slate-900">
                                    {u.username}
                                  </p>
                                  {u.display_name && u.display_name !== u.username && (
                                    <p className="text-[11px] text-slate-400">
                                      {u.display_name}
                                    </p>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="py-2.5 px-3.5 font-mono font-semibold text-slate-700">
                              {u.login_token || '-'}
                            </td>
                            <td className="py-2.5 px-3.5 font-bold tabular-nums text-slate-800">
                              {u.outbound_count.toLocaleString('id-ID')}
                            </td>
                            <td className="py-2.5 px-3.5 font-bold tabular-nums">
                              <span
                                className={
                                  u.outbound_mismatch_count > 0
                                    ? 'text-rose-600'
                                    : 'text-slate-400'
                                }
                              >
                                {u.outbound_mismatch_count.toLocaleString('id-ID')}
                              </span>
                            </td>
                            <td className="py-2.5 px-3.5 font-bold tabular-nums text-slate-800">
                              {u.incoming_count.toLocaleString('id-ID')}
                            </td>
                            <td className="py-2.5 px-3.5 text-slate-500 whitespace-nowrap">
                              {u.last_login_at
                                ? new Date(u.last_login_at).toLocaleString('id-ID', {
                                    day: '2-digit',
                                    month: 'short',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })
                                : '-'}
                            </td>
                            <td className="py-2.5 px-3.5 text-right">
                              <button
                                type="button"
                                onClick={() => void openInspectUser(u)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 font-semibold"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                Lihat
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Live Feeds: Outbound & Incoming */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-100 text-xs font-bold text-slate-800">
                    Scan Outbound Terbaru (Semua User)
                  </div>
                  <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
                    {overview.recent_outbound.length === 0 ? (
                      <p className="p-6 text-center text-xs text-slate-400">
                        Belum ada scan outbound.
                      </p>
                    ) : (
                      overview.recent_outbound.map((r) => (
                        <div
                          key={r.id}
                          className={`px-4 py-2.5 flex items-center justify-between gap-2 text-xs ${
                            r.match_status === 'mismatch' ? 'bg-rose-50/60' : ''
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="font-mono font-bold text-slate-900 truncate">
                              {r.bag_number}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              <span className="font-semibold text-sky-700">{r.username}</span>{' '}
                              · Hub <strong>{r.hub_code}</strong>
                              {r.match_status === 'mismatch' && (
                                <span className="text-rose-600 font-semibold">
                                  {' '}
                                  · Salah ({r.detected_hub_code})
                                </span>
                              )}
                            </p>
                          </div>
                          <span className="text-[11px] text-slate-400 shrink-0 tabular-nums">
                            {new Date(r.scanned_at).toLocaleTimeString('id-ID', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-100 text-xs font-bold text-slate-800">
                    Scan Incoming Terbaru (Semua User)
                  </div>
                  <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
                    {overview.recent_incoming.length === 0 ? (
                      <p className="p-6 text-center text-xs text-slate-400">
                        Belum ada scan incoming.
                      </p>
                    ) : (
                      overview.recent_incoming.map((r) => (
                        <div
                          key={r.id}
                          className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-mono font-bold text-slate-900 truncate">
                              {r.code}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              <span className="font-semibold text-emerald-700">
                                {r.username}
                              </span>
                              {r.batch_label ? ` · ${r.batch_label}` : ''}
                            </p>
                          </div>
                          <span className="text-[11px] text-slate-400 shrink-0 tabular-nums">
                            {new Date(r.scanned_at).toLocaleTimeString('id-ID', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {subTab === 'tokens' && overview && (
            <div className="space-y-4">
              <form
                onSubmit={handleCreateUserToken}
                className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-4 space-y-3"
              >
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <UserPlus className="w-4 h-4 text-sky-600" />
                  Buat Token Login User (Token = Password User)
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                  <input
                    type="text"
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    placeholder="User (contoh: yanwar)"
                    className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-800"
                    required
                  />
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={newToken}
                      onChange={(e) => setNewToken(e.target.value)}
                      placeholder="Token/PW (kosong = acak)"
                      className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-mono text-slate-800"
                    />
                    <button
                      type="button"
                      onClick={() => setNewToken(generateRandomToken())}
                      className="px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold shrink-0"
                      title="Acak token"
                    >
                      Acak
                    </button>
                  </div>
                  <input
                    type="text"
                    value={newDisplayName}
                    onChange={(e) => setNewDisplayName(e.target.value)}
                    placeholder="Nama tampilan (opsional)"
                    className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-800"
                  />
                  <select
                    value={expiresHours}
                    onChange={(e) => setExpiresHours(Number(e.target.value))}
                    className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-semibold text-slate-700"
                  >
                    <option value={0}>Masa berlaku: Selamanya</option>
                    <option value={24}>Masa berlaku: 24 Jam</option>
                    <option value={168}>Masa berlaku: 7 Hari</option>
                    <option value={720}>Masa berlaku: 30 Hari</option>
                  </select>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={creating}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-xs font-bold shadow-sm transition"
                  >
                    {creating ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <KeyRound className="w-3.5 h-3.5" />
                    )}
                    Buat User &amp; Token
                  </button>
                </div>

                {lastCreated && (
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="space-y-0.5">
                      <p className="text-emerald-900">
                        User: <strong className="font-mono">{lastCreated.username}</strong> · Token:{' '}
                        <strong className="font-mono">{lastCreated.token}</strong>
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          void copyText(
                            `User: ${lastCreated.username}\nToken: ${lastCreated.token}`,
                            'new-cred',
                            'User & Token disalin!'
                          )
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-emerald-200 text-emerald-800 font-semibold"
                      >
                        <Copy className="w-3 h-3" />
                        Salin Info
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void copyText(
                            buildLoginLink(lastCreated.username, lastCreated.token),
                            'new-lnk',
                            'Link login langsung disalin!'
                          )
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-semibold"
                      >
                        <Link2 className="w-3 h-3" />
                        Salin Link
                      </button>
                    </div>
                  </div>
                )}
              </form>

              {/* Users & Tokens Table */}
              <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[680px] text-left border-collapse">
                    <thead>
                      <tr className="bg-sky-50/85 border-b border-sky-200/80 text-[11px] font-bold uppercase tracking-wider text-slate-700">
                        <th className="py-2.5 px-3.5">User</th>
                        <th className="py-2.5 px-3.5">Token (Password)</th>
                        <th className="py-2.5 px-3.5">Status</th>
                        <th className="py-2.5 px-3.5">Scan (Out / In)</th>
                        <th className="py-2.5 px-3.5 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {overview.users.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-8 text-center text-slate-400">
                            Belum ada user. Buat user &amp; token lewat form di atas.
                          </td>
                        </tr>
                      ) : (
                        overview.users.map((u) => {
                          const expired =
                            u.expires_at && new Date(u.expires_at).getTime() < Date.now();
                          return (
                            <tr key={u.id} className="hover:bg-slate-50/70">
                              <td className="py-2.5 px-3.5">
                                <p className="font-mono font-bold text-slate-900">
                                  {u.username}
                                </p>
                                {u.display_name && u.display_name !== u.username && (
                                  <p className="text-[11px] text-slate-400">
                                    {u.display_name}
                                  </p>
                                )}
                              </td>
                              <td className="py-2.5 px-3.5 font-mono font-bold text-slate-800 whitespace-nowrap">
                                {u.login_token}
                              </td>
                              <td className="py-2.5 px-3.5">
                                {u.is_active && !expired ? (
                                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                                    Aktif
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 text-[10px] font-bold">
                                    {expired ? 'Expired' : 'Nonaktif'}
                                  </span>
                                )}
                              </td>
                              <td className="py-2.5 px-3.5 tabular-nums text-slate-600 font-semibold">
                                {u.outbound_count.toLocaleString('id-ID')} /{' '}
                                {u.incoming_count.toLocaleString('id-ID')}
                              </td>
                              <td className="py-2.5 px-3.5 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void copyText(
                                        u.login_token,
                                        `tok-${u.id}`,
                                        'Token disalin!'
                                      )
                                    }
                                    className="p-1.5 rounded-lg hover:bg-sky-50 text-slate-500 hover:text-sky-600"
                                    title="Salin token"
                                  >
                                    {copiedKey === `tok-${u.id}` ? (
                                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                                    ) : (
                                      <Copy className="w-3.5 h-3.5" />
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void copyText(
                                        buildLoginLink(u.username, u.login_token),
                                        `lnk-${u.id}`,
                                        'Link login user disalin!'
                                      )
                                    }
                                    className="p-1.5 rounded-lg hover:bg-emerald-50 text-slate-500 hover:text-emerald-600"
                                    title="Salin link login"
                                  >
                                    <Link2 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditTokenUser(u);
                                      setEditTokenVal(u.login_token);
                                    }}
                                    className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-[11px]"
                                  >
                                    Ganti Token
                                  </button>
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await adminSetUserActive(u.id, !u.is_active);
                                      await loadOverview(true);
                                    }}
                                    className={`p-1.5 rounded-lg ${
                                      u.is_active
                                        ? 'hover:bg-amber-50 text-amber-600'
                                        : 'hover:bg-emerald-50 text-emerald-600'
                                    }`}
                                    title={u.is_active ? 'Nonaktifkan user' : 'Aktifkan user'}
                                  >
                                    {u.is_active ? (
                                      <UserX className="w-3.5 h-3.5" />
                                    ) : (
                                      <UserCheck className="w-3.5 h-3.5" />
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      if (
                                        !window.confirm(
                                          `Hapus user "${u.username}" beserta semua data scannya?`
                                        )
                                      ) {
                                        return;
                                      }
                                      await adminDeleteUser(u.id);
                                      await loadOverview(true);
                                      onNotify(`User ${u.username} dihapus.`);
                                    }}
                                    className="p-1.5 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600"
                                    title="Hapus user"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Inspect User Scans Modal */}
      {inspectUser && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/35 backdrop-blur-[2px] p-0 sm:p-4"
          onClick={() => setInspectUser(null)}
        >
          <div
            className="w-full sm:max-w-2xl bg-white rounded-t-3xl sm:rounded-2xl shadow-xl border border-slate-200 max-h-[88vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Data Scan: <span className="font-mono text-sky-700">{inspectUser.username}</span>
                </h3>
                <p className="text-xs text-slate-400">
                  Outbound: {inspectUser.outbound_count} · Incoming: {inspectUser.incoming_count}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectUser(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-100 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setInspectMode('outbound')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  inspectMode === 'outbound'
                    ? 'bg-white text-sky-700 shadow-sm'
                    : 'text-slate-500'
                }`}
              >
                Outbound ({inspectData?.outbound.length ?? 0})
              </button>
              <button
                type="button"
                onClick={() => setInspectMode('incoming')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  inspectMode === 'incoming'
                    ? 'bg-white text-emerald-700 shadow-sm'
                    : 'text-slate-500'
                }`}
              >
                Incoming ({inspectData?.incoming.length ?? 0})
              </button>
            </div>

            <div className="overflow-y-auto flex-1 divide-y divide-slate-100">
              {inspectLoading ? (
                <div className="p-10 text-center text-xs text-slate-400">
                  <Loader2 className="w-5 h-5 animate-spin mx-auto text-sky-600 mb-2" />
                  Memuat data user...
                </div>
              ) : inspectMode === 'outbound' ? (
                !inspectData || inspectData.outbound.length === 0 ? (
                  <p className="p-10 text-center text-xs text-slate-400">
                    Belum ada data outbound.
                  </p>
                ) : (
                  inspectData.outbound.map((item) => (
                    <div
                      key={item.id}
                      className={`px-5 py-2.5 flex items-center justify-between gap-2 text-xs ${
                        item.match_status === 'mismatch' ? 'bg-rose-50/70' : ''
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-mono font-bold text-slate-900 truncate">
                          {item.bag_number}
                        </p>
                        <div className="flex items-center gap-2 text-[11px] text-slate-500">
                          <span className="font-bold text-sky-700">{item.hub_code}</span>
                          {item.match_status === 'mismatch' ? (
                            <span className="inline-flex items-center gap-1 text-rose-600 font-semibold">
                              <AlertTriangle className="w-3 h-3" />
                              Salah ({item.detected_hub_code})
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-emerald-600">
                              <CheckCircle2 className="w-3 h-3" />
                              Sesuai
                            </span>
                          )}
                          {item.batch_label && <span>· {item.batch_label}</span>}
                        </div>
                      </div>
                      <span className="text-[11px] text-slate-400 shrink-0 tabular-nums">
                        {new Date(item.scanned_at).toLocaleString('id-ID', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  ))
                )
              ) : !inspectData || inspectData.incoming.length === 0 ? (
                <p className="p-10 text-center text-xs text-slate-400">
                  Belum ada data incoming.
                </p>
              ) : (
                inspectData.incoming.map((item) => (
                  <div
                    key={item.id}
                    className="px-5 py-2.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-mono font-bold text-slate-900 truncate">
                        {item.code}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {item.batch_label || 'Tanpa kloter'}
                        {item.note ? ` · ${item.note}` : ''}
                      </p>
                    </div>
                    <span className="text-[11px] text-slate-400 shrink-0 tabular-nums">
                      {new Date(item.scanned_at).toLocaleString('id-ID', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Token Modal */}
      {editTokenUser && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/35 backdrop-blur-[2px] p-0 sm:p-4"
          onClick={() => setEditTokenUser(null)}
        >
          <div
            className="w-full sm:max-w-sm bg-white rounded-t-3xl sm:rounded-2xl shadow-xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                Ganti Token: <span className="font-mono">{editTokenUser.username}</span>
              </h3>
              <button
                type="button"
                onClick={() => setEditTokenUser(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveEditedToken} className="p-5 space-y-3">
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={editTokenVal}
                  onChange={(e) => setEditTokenVal(e.target.value)}
                  placeholder="Token baru (kosong = acak)"
                  className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-mono text-slate-900"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setEditTokenVal(generateRandomToken())}
                  className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
                >
                  Acak
                </button>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditTokenUser(null)}
                  className="flex-1 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold"
                >
                  Simpan Token
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

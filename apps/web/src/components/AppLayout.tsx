import {
  Activity,
  Archive,
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Calendar,
  CalendarClock,
  CheckSquare,
  ChevronDown,
  ClipboardCheck,
  ClipboardList,
  Clock,
  Cloud,
  CloudOff,
  Eye,
  EyeOff,
  FileCheck2,
  FileText,
  FolderKanban,
  FolderOpen,
  GraduationCap,
  HardDriveDownload,
  History,
  Landmark,
  LayoutDashboard,
  LayoutGrid,
  Library,
  LogOut,
  Moon,
  PiggyBank,
  Briefcase,
  RefreshCw,
  Search,
  Settings,
  StickyNote,
  Sun,
  Target,
  TrendingUp,
  Trophy,
  UserCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { GlobalSearchDialog } from '@/components/GlobalSearchDialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { useSync } from '@/contexts/SyncContext';
import { useTheme } from '@/contexts/ThemeContext';
import { cn } from '@/lib/utils';

const MENU_GROUPS = [
  {
    id: 'utama',
    label: 'Menu Utama',
    description: 'Aktivitas harian, tugas, jadwal & catatan',
    icon: LayoutDashboard,
    accentClass: 'text-sky-500 bg-sky-500/10',
    defaultOpen: true,
    items: [
      { to: '/', label: 'Dasbor', icon: LayoutDashboard },
      { to: '/tasks', label: 'Tugas', icon: CheckSquare },
      { to: '/calendar', label: 'Kalender & Jadwal', icon: Calendar },
      { to: '/notes', label: 'Catatan & Memo', icon: StickyNote },
      { to: '/reminders', label: 'Pengingat', icon: Bell },
    ],
  },
  {
    id: 'kampus',
    label: 'Menu Kampus',
    description: 'Akademik, MK, jadwal, nilai, KRS/KHS & folder dokumen',
    icon: GraduationCap,
    accentClass: 'text-indigo-500 bg-indigo-500/10',
    defaultOpen: true,
    items: [
      { to: '/academic', label: 'Dashboard Akademik', icon: GraduationCap },
      { to: '/academic/profile', label: 'Profil Mahasiswa', icon: UserCheck },
      { to: '/academic/courses', label: 'Mata Kuliah', icon: BookOpen },
      { to: '/academic/schedule', label: 'Jadwal & Kalender', icon: CalendarClock },
      { to: '/academic/assignments', label: 'Tugas Kuliah', icon: ClipboardCheck },
      { to: '/academic/exams', label: 'Ujian & Kuis', icon: FileCheck2 },
      { to: '/academic/grades', label: 'Nilai, IPK & IPS', icon: Award },
      { to: '/academic/krs-khs', label: 'KRS & KHS', icon: ClipboardList },
      { to: '/academic/advising', label: 'Bimbingan Akademik', icon: Users },
      { to: '/academic/folders', label: 'Folder/Dokumen', icon: FolderOpen },
      { to: '/academic/scholarships', label: 'Beasiswa & Prestasi', icon: Trophy },
      { to: '/academic/materials', label: 'Materi & Referensi', icon: Library },
      { to: '/academic/administration', label: 'Administrasi & Lulus', icon: FileText },
    ],
  },
  {
    id: 'keuangan',
    label: 'Menu Keuangan',
    description: 'Dashboard, kas, tabungan, utang, bisnis & laporan',
    icon: Wallet,
    accentClass: 'text-emerald-500 bg-emerald-500/10',
    defaultOpen: true,
    items: [
      { to: '/finance?tab=dashboard', label: 'Dashboard Keuangan', icon: TrendingUp },
      { to: '/finance?tab=transaksi', label: 'Pemasukan & Keluar', icon: Wallet },
      { to: '/finance?tab=tabungan', label: 'Tabungan & Aset', icon: PiggyBank },
      { to: '/finance?tab=utang', label: 'Utang & Pinjaman', icon: Landmark },
      { to: '/finance?tab=bisnis', label: 'Modal & Bisnis', icon: Briefcase },
      { to: '/finance?tab=laporan', label: 'Laporan Keuangan', icon: BarChart3 },
    ],
  },
  {
    id: 'kerja',
    label: 'Produktivitas & Kerja',
    description: 'Proyek, target kebiasaan, dokumen & tindak lanjut',
    icon: FolderKanban,
    accentClass: 'text-cyan-500 bg-cyan-500/10',
    defaultOpen: false,
    items: [
      { to: '/projects', label: 'Proyek', icon: FolderKanban },
      { to: '/goals', label: 'Target & Kebiasaan', icon: Target },
      { to: '/documents', label: 'Dokumen', icon: FileText },
      { to: '/waiting', label: 'Daftar Tunggu', icon: Clock },
      { to: '/follow-ups', label: 'Tindak Lanjut', icon: Activity },
    ],
  },
  {
    id: 'sistem',
    label: 'Sistem & Cadangan',
    description: 'Pencarian, laporan, arsip, backup & pengaturan',
    icon: Settings,
    accentClass: 'text-amber-500 bg-amber-500/10',
    defaultOpen: false,
    items: [
      { to: '/search', label: 'Pencarian Global', icon: Search },
      { to: '/reports', label: 'Laporan', icon: BarChart3 },
      { to: '/archive', label: 'Arsip', icon: Archive },
      { to: '/activity', label: 'Riwayat Aktivitas', icon: History },
      { to: '/backup', label: 'Ekspor & Cadangan', icon: HardDriveDownload },
      { to: '/settings', label: 'Pengaturan', icon: Settings },
    ],
  },
];

const BOTTOM_TABS = [
  { to: '/', label: 'Dasbor', icon: LayoutDashboard },
  { to: '/tasks', label: 'Tugas', icon: CheckSquare },
  { to: '/academic', label: 'Kampus', icon: GraduationCap },
  { to: '/finance', label: 'Keuangan', icon: Wallet },
];

const NAV_STORAGE_KEY = 'mylife_bottom_menu_groups';

function loadInitialGroupState(): Record<string, boolean> {
  const defaults = Object.fromEntries(MENU_GROUPS.map((g) => [g.id, g.defaultOpen]));
  try {
    const raw = localStorage.getItem(NAV_STORAGE_KEY);
    if (!raw) return defaults;
    return { ...defaults, ...JSON.parse(raw) };
  } catch {
    return defaults;
  }
}

export function AppLayout() {
  const { user, logout, updateProfile } = useAuth();
  const { isOnline, isSyncing, pendingCount, conflictCount, dueAlert, dismissAlert, triggerSync } = useSync();
  const { resolvedTheme, setTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(loadInitialGroupState);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
      if (e.key === 'Escape') {
        setMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const activeGroup = MENU_GROUPS.find((grp) =>
      grp.items.some((item) => (item.to === '/' || item.to === '/academic' ? location.pathname === item.to : location.pathname.startsWith(item.to))),
    );
    if (activeGroup) {
      setOpenGroups((prev) => {
        if (prev[activeGroup.id]) return prev;
        const next = { ...prev, [activeGroup.id]: true };
        try {
          localStorage.setItem(NAV_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    }
  }, [location.pathname]);

  const toggleGroup = (id: string) => {
    setOpenGroups((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        localStorage.setItem(NAV_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const allExpanded = MENU_GROUPS.every((g) => Boolean(openGroups[g.id]));
  const toggleAllGroups = () => {
    const nextVal = !allExpanded;
    const next = Object.fromEntries(MENU_GROUPS.map((g) => [g.id, nextVal]));
    setOpenGroups(next);
    try {
      localStorage.setItem(NAV_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground overflow-x-hidden">
      {/* Top Header (No Left Sidebar) */}
      <header className="sticky top-0 z-30 border-b bg-card/90 backdrop-blur pt-safe">
        <div className="max-w-7xl mx-auto flex min-h-14 items-center justify-between gap-2 px-3 sm:px-4 lg:px-6">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="flex items-center gap-2 shrink-0 rounded-xl pr-1 hover:opacity-85 transition-opacity"
            >
              <img
                src="/icon-192.png"
                alt="MyLife"
                className="h-8 w-8 rounded-full object-cover border border-border shadow-sm"
              />
              <span className="text-sm font-bold tracking-tight hidden sm:inline">MyLife</span>
            </button>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-2 rounded-xl border bg-background px-2.5 sm:px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground hover:border-ring transition-colors flex-1 sm:flex-initial sm:w-72 min-w-0 max-w-[220px] sm:max-w-none"
            >
              <Search className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate text-xs sm:text-sm">Cari cepat...</span>
              <kbd className="ml-auto hidden sm:inline-block rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium">
                Ctrl K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {conflictCount > 0 && (
              <Button
                variant="destructive"
                size="sm"
                onClick={() => navigate('/settings')}
                className="text-xs px-2"
              >
                {conflictCount} Konflik
              </Button>
            )}

            <button
              type="button"
              onClick={() => void triggerSync(true)}
              className="flex items-center gap-1.5 rounded-full border px-2 sm:px-2.5 py-1 text-xs font-medium hover:bg-accent transition-colors"
              title={isOnline ? 'Klik untuk sinkronisasi sekarang' : 'Mode offline: perubahan disimpan di antrean IndexedDB'}
            >
              {isOnline ? (
                <Cloud className="h-3.5 w-3.5 text-emerald-500" />
              ) : (
                <CloudOff className="h-3.5 w-3.5 text-amber-500" />
              )}
              <span className="hidden sm:inline">{isOnline ? 'Online' : 'Offline'}</span>
              {pendingCount > 0 && (
                <Badge variant="warning" className="px-1.5 py-0 text-[10px]">
                  {pendingCount}
                </Badge>
              )}
              <RefreshCw className={cn('h-3 w-3 text-muted-foreground', isSyncing && 'animate-spin')} />
            </button>

            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                const next = resolvedTheme === 'dark' ? 'light' : 'dark';
                setTheme(next);
                void updateProfile({ theme: next }).catch(() => {});
              }}
              aria-label="Ubah tema"
              title="Ubah tema"
            >
              {resolvedTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>

            <Button
              variant="ghost"
              size="icon"
              onClick={() => void logout()}
              aria-label="Keluar"
              title="Keluar"
              className="hidden sm:inline-flex"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      {dueAlert && (
        <div className="max-w-7xl w-full mx-auto px-3 sm:px-4 lg:px-6 mt-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm">
            <div className="flex items-center gap-2.5 min-w-0">
              <Bell className="h-4 w-4 text-amber-500 shrink-0" />
              <div className="min-w-0">
                <p className="font-semibold truncate">{dueAlert.title}</p>
                <p className="text-xs text-muted-foreground truncate">{dueAlert.message}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
              <Button size="sm" variant="outline" onClick={() => navigate('/reminders')}>
                Lihat
              </Button>
              <Button size="sm" variant="ghost" onClick={dismissAlert}>
                Tutup
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 p-3 sm:p-4 lg:p-6 pb-24 max-w-7xl w-full mx-auto min-w-0">
        <Outlet />
      </main>

      {/* Bottom Navigation Bar (All Devices) */}
      <nav
        aria-label="Navigasi utama bawah"
        className="fixed bottom-0 inset-x-0 z-40 border-t bg-card/95 backdrop-blur pb-safe"
      >
        <div className="max-w-3xl mx-auto grid grid-cols-5 h-16">
          {BOTTOM_TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <NavLink
                key={tab.to}
                to={tab.to}
                end={tab.to === '/' || tab.to === '/academic'}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors',
                    isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground',
                  )
                }
              >
                <Icon className="h-4 w-4" />
                <span className="truncate max-w-full px-1">{tab.label}</span>
              </NavLink>
            );
          })}
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className={cn(
              'flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors',
              menuOpen ? 'text-primary' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <LayoutGrid className="h-4 w-4" />
            <span>Semua</span>
          </button>
        </div>
      </nav>

      {/* Bottom Sheet Grouped Menu ("Semua") */}
      <div
        className={cn(
          'fixed inset-0 z-50 flex items-end justify-center transition-opacity duration-300 ease-out',
          menuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none',
        )}
        aria-hidden={!menuOpen}
      >
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm"
          onClick={() => setMenuOpen(false)}
        />
        <div
          className={cn(
            'relative z-10 w-full max-w-3xl max-h-[85dvh] flex flex-col rounded-t-3xl border-t sm:border bg-card shadow-2xl transition-transform duration-300 ease-out will-change-transform pb-safe',
            menuOpen ? 'translate-y-0' : 'translate-y-full',
          )}
        >
          {/* Sheet Handle & Header */}
          <div className="flex flex-col items-center pt-2.5 px-4 pb-3 border-b">
            <div className="h-1 w-10 rounded-full bg-muted-foreground/30 mb-3" />
            <div className="w-full flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-base font-bold">Semua Menu</h2>
                <p className="text-xs text-muted-foreground truncate">
                  Pilih kategori atau buka/sembunyikan kelompok menu
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={toggleAllGroups}
                  className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium hover:bg-accent transition-colors"
                >
                  {allExpanded ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  {allExpanded ? 'Tutup Semua' : 'Buka Semua'}
                </button>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg p-2 hover:bg-accent"
                  aria-label="Tutup semua menu"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Scrollable Grouped Menu Cards */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {MENU_GROUPS.map((group) => {
              const GroupIcon = group.icon;
              const isOpen = Boolean(openGroups[group.id]);
              return (
                <div key={group.id} className="rounded-2xl border bg-background/60 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.id)}
                    className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-accent/50 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={cn('h-9 w-9 rounded-xl flex items-center justify-center shrink-0', group.accentClass)}>
                        <GroupIcon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate">{group.label}</p>
                        <p className="text-[11px] text-muted-foreground truncate">{group.description}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant="secondary" className="text-[10px]">
                        {group.items.length}
                      </Badge>
                      <ChevronDown
                        className={cn(
                          'h-4 w-4 text-muted-foreground transition-transform duration-300 ease-out',
                          isOpen ? 'rotate-180' : 'rotate-0',
                        )}
                      />
                    </div>
                  </button>

                  <div
                    className={cn(
                      'grid transition-[grid-template-rows,opacity] duration-300 ease-out',
                      isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
                    )}
                  >
                    <div className="overflow-hidden">
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 px-3 pb-3 pt-1 border-t border-border/50">
                        {group.items.map((item) => {
                          const Icon = item.icon;
                          const itemActive = item.to.includes('?')
                            ? `${location.pathname}${location.search}` === item.to ||
                              (item.to === '/finance?tab=dashboard' && location.pathname === '/finance' && !location.search)
                            : item.to === '/' || item.to === '/academic'
                              ? location.pathname === item.to
                              : location.pathname.startsWith(item.to);
                          return (
                            <NavLink
                              key={item.to}
                              to={item.to}
                              onClick={() => setMenuOpen(false)}
                              className={cn(
                                'flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium transition-all duration-150 min-w-0',
                                itemActive
                                  ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                                  : 'bg-card hover:bg-accent text-foreground border-border/70',
                              )}
                            >
                              <Icon className="h-4 w-4 shrink-0" />
                              <span className="swipe-x">{item.label}</span>
                            </NavLink>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Account Footer inside Semua Menu */}
          <div className="border-t px-4 py-3 flex items-center justify-between gap-3 bg-card/80">
            <div className="min-w-0">
              <p className="text-xs font-semibold truncate">{user?.name}</p>
              <p className="text-[11px] text-muted-foreground truncate">{user?.email}</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setMenuOpen(false);
                void logout();
              }}
            >
              <LogOut className="h-3.5 w-3.5" /> Keluar
            </Button>
          </div>
        </div>
      </div>

      <GlobalSearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}

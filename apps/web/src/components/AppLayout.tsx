import {
  Activity,
  Archive,
  Award,
  BarChart3,
  Bell,
  BookMarked,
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
  GraduationCap,
  HardDriveDownload,
  History,
  LayoutDashboard,
  LayoutGrid,
  Library,
  LogOut,
  Menu,
  Moon,
  RefreshCw,
  Search,
  Settings,
  StickyNote,
  Sun,
  Target,
  Trophy,
  UserCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { GlobalSearchDialog } from '@/components/GlobalSearchDialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { useSync } from '@/contexts/SyncContext';
import { useTheme } from '@/contexts/ThemeContext';
import { cn } from '@/lib/utils';

const NAV_SECTIONS = [
  {
    id: 'utama',
    label: 'Utama',
    icon: LayoutDashboard,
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
    id: 'akademik_inti',
    label: 'Akademik & Kuliah',
    icon: GraduationCap,
    defaultOpen: false,
    items: [
      { to: '/academic', label: 'Dashboard Akademik', icon: GraduationCap },
      { to: '/academic/profile', label: 'Profil Mahasiswa', icon: UserCheck },
      { to: '/academic/courses', label: 'Mata Kuliah', icon: BookOpen },
      { to: '/academic/schedule', label: 'Jadwal & Kalender', icon: CalendarClock },
      { to: '/academic/assignments', label: 'Tugas & Pengumpulan', icon: ClipboardCheck },
      { to: '/academic/exams', label: 'Ujian & Kuis', icon: FileCheck2 },
    ],
  },
  {
    id: 'studi_riset',
    label: 'Nilai, Riset & Kampus',
    icon: BookMarked,
    defaultOpen: false,
    items: [
      { to: '/academic/grades', label: 'Nilai, IPK & IPS', icon: Award },
      { to: '/academic/krs-khs', label: 'KRS & KHS', icon: ClipboardList },
      { to: '/academic/advising', label: 'Bimbingan Akademik', icon: Users },
      { to: '/academic/thesis', label: 'Skripsi / Tugas Akhir', icon: BookMarked },
      { to: '/academic/scholarships', label: 'Beasiswa & Prestasi', icon: Trophy },
      { to: '/academic/materials', label: 'Materi & Referensi', icon: Library },
      { to: '/academic/administration', label: 'Administrasi & Lulus', icon: FileText },
    ],
  },
  {
    id: 'hidup_kerja',
    label: 'Hidup & Produktivitas',
    icon: FolderKanban,
    defaultOpen: false,
    items: [
      { to: '/projects', label: 'Proyek', icon: FolderKanban },
      { to: '/goals', label: 'Target & Kebiasaan', icon: Target },
      { to: '/finance', label: 'Keuangan Pribadi', icon: Wallet },
      { to: '/documents', label: 'Dokumen', icon: FileText },
      { to: '/waiting', label: 'Daftar Tunggu', icon: Clock },
      { to: '/follow-ups', label: 'Tindak Lanjut', icon: Activity },
    ],
  },
  {
    id: 'sistem',
    label: 'Sistem',
    icon: Settings,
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

const NAV_STORAGE_KEY = 'mylife_nav_groups';

function loadInitialGroupState(): Record<string, boolean> {
  const defaults = Object.fromEntries(NAV_SECTIONS.map((s) => [s.id, s.defaultOpen]));
  try {
    const raw = localStorage.getItem(NAV_STORAGE_KEY);
    if (!raw) return defaults;
    return { ...defaults, ...JSON.parse(raw) };
  } catch {
    return defaults;
  }
}

const MOBILE_TABS = [
  { to: '/', label: 'Dasbor', icon: LayoutDashboard },
  { to: '/tasks', label: 'Tugas', icon: CheckSquare },
  { to: '/calendar', label: 'Kalender', icon: Calendar },
  { to: '/notes', label: 'Catatan', icon: StickyNote },
];

export function AppLayout() {
  const { user, logout, updateProfile } = useAuth();
  const { isOnline, isSyncing, pendingCount, conflictCount, dueAlert, dismissAlert, triggerSync } = useSync();
  const { resolvedTheme, setTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(loadInitialGroupState);

  useEffect(() => {
    const activeSection = NAV_SECTIONS.find((sec) =>
      sec.items.some((item) => (item.to === '/' ? location.pathname === '/' : location.pathname === item.to)),
    );
    if (activeSection) {
      setOpenGroups((prev) => {
        if (prev[activeSection.id]) return prev;
        const next = { ...prev, [activeSection.id]: true };
        try {
          localStorage.setItem(NAV_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore storage error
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
        // ignore storage error
      }
      return next;
    });
  };

  const allExpanded = NAV_SECTIONS.every((s) => Boolean(openGroups[s.id]));
  const toggleAllGroups = () => {
    const nextVal = !allExpanded;
    const next = Object.fromEntries(NAV_SECTIONS.map((s) => [s.id, nextVal]));
    setOpenGroups(next);
    try {
      localStorage.setItem(NAV_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage error
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const SidebarContent = (
    <div className="flex h-full flex-col pt-safe">
      <div className="flex items-center justify-between px-4 py-4 border-b">
        <div className="flex items-center gap-2.5">
          <img
            src="/icon-192.png"
            alt="MyLife"
            className="h-8 w-8 rounded-full object-cover border border-border shadow-sm"
          />
          <div>
            <p className="text-sm font-bold leading-tight">MyLife</p>
            <p className="text-[11px] text-muted-foreground">Pengatur Pribadi</p>
          </div>
        </div>
        <button
          type="button"
          className="lg:hidden rounded-lg p-2 hover:bg-accent"
          onClick={() => setMobileOpen(false)}
          aria-label="Tutup navigasi"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-2">
        <div className="flex items-center justify-between px-2 pb-1">
          <span className="text-[11px] font-medium text-muted-foreground">Menu Navigasi</span>
          <button
            type="button"
            onClick={toggleAllGroups}
            className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
            title={allExpanded ? 'Sembunyikan semua kelompok' : 'Tampilkan semua kelompok'}
          >
            {allExpanded ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
            {allExpanded ? 'Tutup Semua' : 'Buka Semua'}
          </button>
        </div>

        {NAV_SECTIONS.map((section) => {
          const SectionIcon = section.icon;
          const isOpen = Boolean(openGroups[section.id]);
          const hasActiveItem = section.items.some((item) =>
            item.to === '/' ? location.pathname === '/' : location.pathname === item.to,
          );
          return (
            <div key={section.id} className="rounded-xl border border-transparent bg-muted/20">
              <button
                type="button"
                onClick={() => toggleGroup(section.id)}
                className={cn(
                  'w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition-colors',
                  hasActiveItem ? 'text-primary bg-primary/5' : 'text-foreground/85 hover:bg-accent',
                )}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <SectionIcon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{section.label}</span>
                </span>
                <span className="flex items-center gap-1.5 shrink-0">
                  <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                    {section.items.length}
                  </span>
                  <ChevronDown
                    className={cn(
                      'h-3.5 w-3.5 text-muted-foreground transition-transform duration-300 ease-out',
                      isOpen ? 'rotate-180' : 'rotate-0',
                    )}
                  />
                </span>
              </button>

              <div
                className={cn(
                  'grid transition-[grid-template-rows,opacity] duration-300 ease-out',
                  isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
                )}
              >
                <div className="overflow-hidden">
                  <div className="space-y-0.5 px-1.5 pt-1 pb-2">
                    {section.items.map((item) => {
                      const Icon = item.icon;
                      return (
                        <NavLink
                          key={item.to}
                          to={item.to}
                          end={item.to === '/' || item.to === '/academic'}
                          onClick={() => setMobileOpen(false)}
                          className={({ isActive }) =>
                            cn(
                              'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-all duration-150',
                              isActive
                                ? 'bg-primary text-primary-foreground shadow-sm'
                                : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                            )
                          }
                        >
                          <Icon className="h-4 w-4 shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </NavLink>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </nav>

      <div className="border-t p-3 pb-safe space-y-2">
        <div className="flex items-center justify-between px-2 py-1">
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold">{user?.name}</p>
            <p className="truncate text-[11px] text-muted-foreground">{user?.email}</p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => void logout()}
            title="Keluar"
            aria-label="Keluar"
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-background text-foreground overflow-x-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r bg-card">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer with smooth slide animation */}
      <div
        className={cn(
          'fixed inset-0 z-50 lg:hidden flex transition-opacity duration-300 ease-out',
          mobileOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none',
        )}
        aria-hidden={!mobileOpen}
      >
        <div
          className={cn(
            'fixed inset-0 bg-black/50 backdrop-blur-sm transition-opacity duration-300',
            mobileOpen ? 'opacity-100' : 'opacity-0',
          )}
          onClick={() => setMobileOpen(false)}
        />
        <aside
          className={cn(
            'relative z-10 w-72 max-w-[85vw] bg-card border-r h-full transition-transform duration-300 ease-out will-change-transform',
            mobileOpen ? 'translate-x-0' : '-translate-x-full',
          )}
        >
          {SidebarContent}
        </aside>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col lg:pl-64 min-w-0">
        <header className="sticky top-0 z-30 flex min-h-14 pt-safe items-center justify-between gap-2 border-b bg-card/90 backdrop-blur px-3 sm:px-4 lg:px-6">
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden shrink-0"
              onClick={() => setMobileOpen(true)}
              aria-label="Buka menu"
            >
              <Menu className="h-5 w-5" />
            </Button>
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-2 rounded-xl border bg-background px-2.5 sm:px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground hover:border-ring transition-colors flex-1 sm:flex-initial sm:w-72 min-w-0 max-w-[230px] sm:max-w-none"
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
                  {pendingCount} <span className="hidden sm:inline">antrean</span>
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
              aria-label="Ubah mode gelap"
              title="Ubah tema"
            >
              {resolvedTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
          </div>
        </header>

        {dueAlert && (
          <div className="mx-3 mt-3 sm:mx-4 sm:mt-4 lg:mx-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm">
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
        )}

        <main className="flex-1 p-3 sm:p-4 lg:p-6 pb-24 lg:pb-6 max-w-7xl w-full mx-auto min-w-0">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Navigasi cepat mobile"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t bg-card/95 backdrop-blur pb-safe"
      >
        <div className="grid grid-cols-5 h-16">
          {MOBILE_TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <NavLink
                key={tab.to}
                to={tab.to}
                end={tab.to === '/'}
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
            onClick={() => setMobileOpen(true)}
            className={cn(
              'flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors',
              mobileOpen ? 'text-primary' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <LayoutGrid className="h-4 w-4" />
            <span>Semua</span>
          </button>
        </div>
      </nav>

      <GlobalSearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}

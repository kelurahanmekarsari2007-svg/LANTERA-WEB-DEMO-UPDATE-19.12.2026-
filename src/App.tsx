import React, { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  Clock,
  FilePlus2,
  FileText,
  Home,
  Info,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  Moon,
  Phone,
  Settings,
  ShieldCheck,
  Sun,
  User,
  Users,
  X,
} from 'lucide-react';
import { AdminCitizensView } from './components/AdminCitizensView';
import { AdminDashboardView } from './components/AdminDashboardView';
import { AdminOfficialsView } from './components/AdminOfficialsView';
import { AdminSettingsView } from './components/AdminSettingsView';
import { ContactsView } from './components/ContactsView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginView } from './components/LoginView';
import { ProfileView } from './components/ProfileView';
import { StaffQueuePortal } from './components/StaffQueuePortal';
import { TeraChatModal } from './components/TeraChatModal';
import { NotificationItem, WargaPortal } from './components/WargaPortal';
import { WelcomeModal } from './components/WelcomeModal';
import { OFFICE_INFO, ROLE_LABELS } from './config/officialData';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { formatDateTimeId } from './lib/formatters';

interface NavTab {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

function AppShell() {
  const { firebaseUser, authReady, roleLoading, role, staffRole, userProfile, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [activeTab, setActiveTab] = useState<string>('beranda');
  const [teraOpen, setTeraOpen] = useState(false);
  const [welcomeOpen, setWelcomeOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [toast, setToast] = useState<NotificationItem | null>(null);

  const handleConfirmLogout = useCallback(async () => {
    setLoggingOut(true);
    try {
      await signOut();
      setLogoutConfirmOpen(false);
    } finally {
      setLoggingOut(false);
    }
  }, [signOut]);

  useEffect(() => {
    if (!firebaseUser || roleLoading) return;
    if (role === 'admin') setActiveTab('dashboard');
    else if (role === 'warga') setActiveTab('beranda');
    else setActiveTab('antrean');

    const welcomeKey = `lantera_welcome_${firebaseUser.uid}`;
    if (!sessionStorage.getItem(welcomeKey) && role === 'warga') {
      sessionStorage.setItem(welcomeKey, '1');
      setWelcomeOpen(true);
    }
  }, [firebaseUser, role, roleLoading]);

  const handlePushNotification = useCallback((item: NotificationItem) => {
    setNotifications((prev) => [item, ...prev].slice(0, 20));
    setToast(item);
    setTimeout(() => {
      setToast((curr) => (curr?.id === item.id ? null : curr));
    }, 6000);
  }, []);

  if (!authReady || (firebaseUser && roleLoading)) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F6F8FB] dark:bg-[#081224] text-[#102A54] dark:text-white gap-4 p-6">
        <img
          src="/src/assets/images/lantera_emblem_mark_1797656768260.jpg"
          alt="LANTERA MEKARSARI"
          referrerPolicy="no-referrer"
          className="w-16 h-16 rounded-2xl bg-white p-2 object-contain shadow-sm"
        />
        <div className="text-center space-y-1">
          <p className="font-display font-bold text-lg">{OFFICE_INFO.appName}</p>
          <p className="text-xs text-[#4B5B71] dark:text-[#9DB0CA]">Menyiapkan sesi layanan...</p>
        </div>
      </div>
    );
  }

  if (!firebaseUser) {
    return <LoginView />;
  }

  const navTabs: NavTab[] =
    role === 'warga'
      ? [
          { id: 'beranda', label: 'Beranda', icon: Home },
          { id: 'layanan', label: 'Layanan', icon: FilePlus2 },
          { id: 'riwayat', label: 'Riwayat', icon: Clock },
          { id: 'kontak', label: 'Kontak', icon: Phone },
          { id: 'profil', label: 'Profil', icon: User },
        ]
      : role === 'admin'
      ? [
          { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
          { id: 'permohonan', label: 'Permohonan', icon: FileText },
          { id: 'warga', label: 'Data Warga', icon: Users },
          { id: 'pejabat', label: 'RT / RW', icon: ShieldCheck },
          { id: 'pengaturan', label: 'Pengaturan', icon: Settings },
        ]
      : [
          { id: 'antrean', label: 'Antrean', icon: FileText },
          { id: 'kontak', label: 'Kontak', icon: Phone },
          { id: 'profil', label: 'Profil', icon: User },
        ];

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="min-h-screen flex bg-[#F6F8FB] dark:bg-[#081224] text-[#111B2B] dark:text-[#EDF2F9]">
      {/* Desktop Sidebar Rail */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col bg-white dark:bg-[#0E1C36] border-r border-[#CFD8E5] dark:border-[#23385B] sticky top-0 h-screen">
        <div className="px-5 py-5 border-b border-[#CFD8E5] dark:border-[#23385B] flex items-center gap-3">
          <img
            src="/src/assets/images/lantera_emblem_mark_1797656768260.jpg"
            alt="Logo Lantera"
            referrerPolicy="no-referrer"
            className="w-10 h-10 rounded-xl bg-[#F6F8FB] object-contain p-1 shrink-0"
          />
          <div className="min-w-0">
            <p className="font-display font-bold text-sm text-[#102A54] dark:text-white truncate">
              {OFFICE_INFO.appName}
            </p>
            <p className="text-[11px] text-[#4B5B71] dark:text-[#9DB0CA] truncate">
              {ROLE_LABELS[role]} {staffRole ? `· ${staffRole.kodeWilayah}` : ''}
            </p>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#102A54] text-white dark:bg-[#F4A800] dark:text-[#081936]'
                    : 'text-[#4B5B71] dark:text-[#9DB0CA] hover:bg-[#F0F4F9] dark:hover:bg-[#142544]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}

          {role === 'admin' && (
            <>
              <div className="my-2 border-t border-[#CFD8E5]/70 dark:border-[#23385B]" />
              <button
                onClick={() => setActiveTab('kontak')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                  activeTab === 'kontak'
                    ? 'bg-[#102A54] text-white'
                    : 'text-[#4B5B71] dark:text-[#9DB0CA] hover:bg-[#F0F4F9] dark:hover:bg-[#142544]'
                }`}
              >
                <Phone className="w-4 h-4 shrink-0" />
                <span>Kontak Darurat</span>
              </button>
              <button
                onClick={() => setActiveTab('profil')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                  activeTab === 'profil'
                    ? 'bg-[#102A54] text-white'
                    : 'text-[#4B5B71] dark:text-[#9DB0CA] hover:bg-[#F0F4F9] dark:hover:bg-[#142544]'
                }`}
              >
                <User className="w-4 h-4 shrink-0" />
                <span>Profil Akun</span>
              </button>
            </>
          )}
        </nav>

        <div className="p-3 border-t border-[#CFD8E5] dark:border-[#23385B] space-y-2">
          <button
            onClick={() => setTeraOpen(true)}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#C8F2E2] dark:bg-[#0B3529] text-[#0E7C5B] dark:text-[#56D6AE] text-xs font-bold hover:opacity-90"
          >
            <MessageCircle className="w-4 h-4 shrink-0" />
            <span>Tanya Tera (Live Chat)</span>
          </button>
          <button
            onClick={toggleTheme}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-[#CFD8E5] dark:border-[#23385B] text-xs font-semibold text-[#4B5B71] dark:text-[#9DB0CA] hover:bg-[#F0F4F9] dark:hover:bg-[#142544]"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-[#F4A800]" /> : <Moon className="w-4 h-4" />}
            <span>{theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}</span>
          </button>
          <button
            onClick={() => setLogoutConfirmOpen(true)}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-[#C0262D]/35 text-xs font-semibold text-[#C0262D] dark:text-[#FF7D82] hover:bg-[#FDE0E1] dark:hover:bg-[#3E1216] transition-colors"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Compact Top Bar */}
        <header className="sticky top-0 z-30 h-14 px-4 sm:px-6 bg-white/90 dark:bg-[#0E1C36]/90 backdrop-blur-md border-b border-[#CFD8E5] dark:border-[#23385B] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0 lg:hidden">
            <img
              src="/src/assets/images/lantera_emblem_mark_1797656768260.jpg"
              alt="Lantera"
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-lg bg-[#F6F8FB] object-contain p-0.5 shrink-0"
            />
            <span className="font-display font-bold text-sm text-[#102A54] dark:text-white truncate">
              {OFFICE_INFO.appName}
            </span>
          </div>

          <div className="hidden lg:flex items-center gap-2 text-xs text-[#4B5B71] dark:text-[#9DB0CA]">
            <span className="font-semibold text-[#111B2B] dark:text-[#EDF2F9]">
              {OFFICE_INFO.officeName}
            </span>
            <span>·</span>
            <span>{ROLE_LABELS[role]}</span>
            {staffRole && (
              <>
                <span>·</span>
                <span className="font-mono font-bold text-[#102A54] dark:text-[#F4A800]">
                  {staffRole.kodeWilayah}
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => setWelcomeOpen(true)}
              aria-label="Informasi layanan"
              className="w-9 h-9 rounded-lg flex items-center justify-center text-[#4B5B71] dark:text-[#9DB0CA] hover:bg-[#F0F4F9] dark:hover:bg-[#142544]"
            >
              <Info className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                setNotifOpen(true);
                setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
              }}
              aria-label="Notifikasi"
              className="relative w-9 h-9 rounded-lg flex items-center justify-center text-[#4B5B71] dark:text-[#9DB0CA] hover:bg-[#F0F4F9] dark:hover:bg-[#142544]"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#C0262D] text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>
            <button
              onClick={toggleTheme}
              aria-label="Ubah tema"
              className="lg:hidden w-9 h-9 rounded-lg flex items-center justify-center text-[#4B5B71] dark:text-[#9DB0CA] hover:bg-[#F0F4F9] dark:hover:bg-[#142544]"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-[#F4A800]" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              onClick={() => setTeraOpen(true)}
              className="lg:hidden inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-[#0E7C5B] text-white text-xs font-semibold whitespace-nowrap shrink-0"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Tera</span>
            </button>
            <button
              onClick={() => setLogoutConfirmOpen(true)}
              aria-label="Keluar dari akun"
              title="Keluar"
              className="w-9 h-9 rounded-lg flex items-center justify-center text-[#C0262D] dark:text-[#FF7D82] hover:bg-[#FDE0E1] dark:hover:bg-[#3E1216] transition-colors shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Realtime Toast Notification */}
        {toast && (
          <div className="fixed top-16 right-4 z-50 max-w-sm bg-[#102A54] text-white rounded-xl p-3.5 shadow-xl flex items-start gap-3">
            <Bell className="w-4 h-4 text-[#F4A800] shrink-0 mt-0.5" />
            <div className="min-w-0 flex-1 text-xs">
              <p className="font-bold">{toast.trackingCode}</p>
              <p className="text-white/85 mt-0.5">{toast.title}</p>
            </div>
            <button onClick={() => setToast(null)} className="text-white/70 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Viewport Container */}
        <main className="flex-1 w-full max-w-6xl mx-auto p-4 sm:p-6 lg:p-8 pb-24 lg:pb-10">
          {role === 'warga' && (activeTab === 'beranda' || activeTab === 'layanan' || activeTab === 'riwayat') && (
            <WargaPortal
              activeTab={activeTab}
              onChangeTab={(t) => setActiveTab(t)}
              onOpenTera={() => setTeraOpen(true)}
              onPushNotification={handlePushNotification}
            />
          )}

          {role === 'admin' && activeTab === 'dashboard' && (
            <AdminDashboardView onNavigate={(t) => setActiveTab(t)} />
          )}
          {role === 'admin' && activeTab === 'permohonan' && <StaffQueuePortal />}
          {role === 'admin' && activeTab === 'warga' && <AdminCitizensView />}
          {role === 'admin' && activeTab === 'pejabat' && <AdminOfficialsView />}
          {role === 'admin' && activeTab === 'pengaturan' && <AdminSettingsView />}

          {(role === 'rt' || role === 'rw' || role === 'front_office' || role === 'supervisor') &&
            activeTab === 'antrean' && <StaffQueuePortal />}

          {activeTab === 'kontak' && <ContactsView />}
          {activeTab === 'profil' && <ProfileView />}
        </main>
      </div>

      {/* Mobile Bottom Navigation (within 15% sticky cap) */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 pb-safe bg-white/95 dark:bg-[#0E1C36]/95 backdrop-blur-md border-t border-[#CFD8E5] dark:border-[#23385B] flex items-center justify-around px-1">
        {navTabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 flex flex-col items-center justify-center py-1 min-h-[48px] text-[10px] font-semibold transition-colors ${
                active
                  ? 'text-[#102A54] dark:text-[#F4A800]'
                  : 'text-[#4B5B71] dark:text-[#9DB0CA]'
              }`}
            >
              <Icon className="w-5 h-5 mb-0.5" />
              <span className="truncate max-w-full px-1">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Notification Drawer */}
      {notifOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#081936]/50 backdrop-blur-sm"
          onClick={() => setNotifOpen(false)}
        >
          <div
            className="w-full max-w-sm h-full bg-white dark:bg-[#0E1C36] border-l border-[#CFD8E5] dark:border-[#23385B] p-5 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#CFD8E5] dark:border-[#23385B] pb-3 mb-4">
              <h3 className="text-base font-bold text-[#102A54] dark:text-white">Notifikasi</h3>
              <button onClick={() => setNotifOpen(false)}><X className="w-5 h-5" /></button>
            </div>
            <div className="flex-1 overflow-y-auto space-y-2.5">
              {notifications.length === 0 ? (
                <p className="text-xs text-[#4B5B71] dark:text-[#9DB0CA]">
                  Belum ada pembaruan status terbaru pada sesi ini.
                </p>
              ) : (
                notifications.map((n) => (
                  <div key={n.id} className="p-3 rounded-xl bg-[#F0F4F9] dark:bg-[#142544] text-xs space-y-1">
                    <p className="font-mono font-bold text-[#102A54] dark:text-[#F4A800]">{n.trackingCode}</p>
                    <p className="font-medium">{n.title}</p>
                    <p className="text-[11px] text-[#4B5B71] dark:text-[#9DB0CA]">{formatDateTimeId(n.at)}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      <TeraChatModal open={teraOpen} onClose={() => setTeraOpen(false)} />
      <WelcomeModal
        open={welcomeOpen}
        onClose={() => setWelcomeOpen(false)}
        userName={userProfile?.displayName}
      />

      {/* Logout Confirmation Modal */}
      {logoutConfirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#081936]/55 backdrop-blur-sm p-4"
          onClick={() => !loggingOut && setLogoutConfirmOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#0E1C36] border border-[#CFD8E5] dark:border-[#23385B] p-5 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#FDE0E1] dark:bg-[#3E1216] text-[#C0262D] dark:text-[#FF7D82] flex items-center justify-center shrink-0">
                <LogOut className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-[#102A54] dark:text-white">
                  Keluar dari Akun?
                </h3>
                <p className="text-xs text-[#4B5B71] dark:text-[#9DB0CA] mt-1">
                  Anda sedang masuk sebagai{' '}
                  <span className="font-semibold text-[#102A54] dark:text-white break-all">
                    {firebaseUser.email}
                  </span>{' '}
                  ({ROLE_LABELS[role]}).
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={loggingOut}
                onClick={() => setLogoutConfirmOpen(false)}
                className="min-h-[40px] px-4 rounded-xl border border-[#CFD8E5] dark:border-[#23385B] text-xs font-semibold text-[#4B5B71] dark:text-[#9DB0CA] hover:bg-[#F0F4F9] dark:hover:bg-[#142544]"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={loggingOut}
                onClick={handleConfirmLogout}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-xl bg-[#C0262D] hover:bg-[#A31E24] disabled:opacity-60 text-white text-xs font-semibold whitespace-nowrap shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                {loggingOut ? 'Keluar...' : 'Ya, Keluar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <AppShell />
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

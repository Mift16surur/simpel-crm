'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  KanbanSquare,
  FileSpreadsheet,
  Users,
  LogOut,
  Menu,
  X,
  Info,
  ChevronRight,
  RefreshCw,
  Bell,
  BookOpen,
  User as UserIcon,
  KeyRound,
  MessageCircle,
  CheckCircle2,
  Moon,
  Sun,
  Settings,
  Save,
} from 'lucide-react';
import { User } from '@/types/crm';
import {
  apiClient,
  clearAuthSession,
  getStoredToken,
  getStoredUser,
  updateStoredUser,
} from '@/services/apiClient';
import { getInitials } from '@/utils/formatters';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

const NAV_GROUPS = [
  {
    section: 'UTAMA',
    items: [
      {
        href: '/',
        label: 'Dashboard',
        icon: LayoutDashboard,
      },
    ],
  },
  {
    section: 'MANAJEMEN LEAD',
    items: [
      {
        href: '/customers',
        label: 'Master Pelanggan',
        icon: Users,
      },
      {
        href: '/leads',
        label: 'Workspace Leads',
        icon: KanbanSquare,
      },
    ],
  },
  {
    section: 'LAPORAN & ANALITIK',
    items: [
      {
        href: '/reports',
        label: 'Laporan Harian',
        icon: FileSpreadsheet,
      },
    ],
  },
  {
    section: 'PENGATURAN',
    adminOnly: true,
    items: [
      {
        href: '/settings',
        label: 'Pengaturan & RBAC',
        icon: Settings,
      },
      {
        href: '/templates',
        label: 'Template Chat WA',
        icon: MessageCircle,
      },
    ],
  },
];

const AVATAR_COLORS = [
  '#2563EB',
  '#059669',
  '#7C3AED',
  '#D97706',
  '#DC2626',
  '#0891B2',
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Dropdown & Modals
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [followUpBadgeCount, setFollowUpBadgeCount] = useState(0);
  const [darkMode, setDarkMode] = useState(false);

  // Form Ubah Password
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwLoading, setPwLoading] = useState(false);
  const [pwError, setPwError] = useState('');
  const [pwSuccess, setPwSuccess] = useState('');

  // Form Edit Profil Sendiri
  const [profileName, setProfileName] = useState('');
  const [profilePhone, setProfilePhone] = useState('');
  const [profileAvatarColor, setProfileAvatarColor] = useState('#2563EB');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileSuccess, setProfileSuccess] = useState('');

  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const savedTheme = localStorage.getItem('simpel_crm_theme');
    const isDark = savedTheme === 'dark';
    setDarkMode(isDark);
    document.documentElement.classList.toggle('dark', isDark);
  }, []);

  const toggleDarkMode = () => {
    setDarkMode((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle('dark', next);
      localStorage.setItem('simpel_crm_theme', next ? 'dark' : 'light');
      return next;
    });
  };

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      router.replace('/login');
      return;
    }

    const cached = getStoredUser();
    if (cached) {
      setUser(cached);
      setReady(true);
    }

    apiClient
      .getMe()
      .then((res) => {
        setUser(res.user);
        setReady(true);
      })
      .catch(() => {
        clearAuthSession();
        router.replace('/login');
      });

    apiClient
      .getDashboardStats()
      .then((res) => {
        setFollowUpBadgeCount(res.summary.todayFollowUpCount || 0);
      })
      .catch(() => {});
  }, [router, pathname]);

  // Tutup dropdown saat klik di luar
  useEffect(() => {
    if (!profileMenuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setProfileMenuOpen(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setProfileMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [profileMenuOpen]);

  const handleConfirmLogout = () => {
    setLogoutModalOpen(false);
    setProfileMenuOpen(false);
    clearAuthSession();
    router.replace('/login');
  };

  const openProfileModal = () => {
    setProfileMenuOpen(false);
    setProfileName(user?.name || '');
    setProfilePhone(user?.phone || '');
    setProfileAvatarColor(user?.avatarColor || '#2563EB');
    setProfileError('');
    setProfileSuccess('');
    setProfileModalOpen(true);
  };

  const handleSaveMyProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError('');
    setProfileSuccess('');
    if (!profileName.trim()) {
      setProfileError('Nama lengkap wajib diisi.');
      return;
    }

    setProfileSaving(true);
    try {
      const res = await apiClient.updateMyProfile({
        name: profileName.trim(),
        phone: profilePhone.trim() || null,
        avatarColor: profileAvatarColor,
      });
      setUser(res.user);
      updateStoredUser(res.user);
      setProfileSuccess(res.message);
    } catch (err) {
      setProfileError(
        err instanceof Error ? err.message : 'Gagal memperbarui profil.'
      );
    } finally {
      setProfileSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError('');
    setPwSuccess('');

    if (newPassword.length < 6) {
      setPwError('Kata sandi baru minimal 6 karakter.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('Konfirmasi kata sandi baru tidak cocok.');
      return;
    }

    setPwLoading(true);
    try {
      const res = await apiClient.changePassword(currentPassword, newPassword);
      setPwSuccess(res.message);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPwError(
        err instanceof Error ? err.message : 'Gagal mengubah kata sandi.'
      );
    } finally {
      setPwLoading(false);
    }
  };

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC]">
        <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-5 py-3.5 shadow-sm">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#2563EB] border-t-transparent" />
          <span className="text-sm font-medium text-slate-600">
            Memuat SIMPEL CRM...
          </span>
        </div>
      </div>
    );
  }

  const roleLabel =
    user?.role === 'ADMIN' ? 'Administrator' : 'PIC Customer Service';
  const shortUsername = user?.email ? user.email.split('@')[0] : user?.name;
  const visibleNavGroups = NAV_GROUPS.filter(
    (g) => !('adminOnly' in g && g.adminOnly) || user?.role === 'ADMIN'
  );

  return (
    <div className="flex min-h-screen bg-[#F5F9FF]">
      {/* Sidebar Desktop: Floating Soft Ice Blue Card (klik logo untuk collapse/expand) */}
      <div className="hidden shrink-0 p-3 pr-0 lg:flex print:hidden">
        <aside
          className={`sticky top-3 flex h-[calc(100vh-1.5rem)] flex-col rounded-3xl border border-[#CFE0FF] bg-gradient-to-b from-[#EBF3FF] to-[#E3EEFF] shadow-[0_6px_24px_rgba(37,99,235,0.06)] transition-all duration-200 ${
            sidebarCollapsed ? 'w-[78px]' : 'w-[260px]'
          }`}
        >
          {/* Header Logo (klik untuk menutup/membuka sidebar) */}
          <div className="px-4 pt-5 pb-4">
            <button
              type="button"
              onClick={() => setSidebarCollapsed((prev) => !prev)}
              title={
                sidebarCollapsed
                  ? 'Klik untuk membuka sidebar'
                  : 'Klik untuk menutup sidebar'
              }
              className={`group flex w-full items-center rounded-2xl p-1 text-left transition-colors hover:bg-white/50 ${
                sidebarCollapsed ? 'justify-center' : 'gap-3'
              }`}
            >
              <div className="about-logo-surface flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#DCE8FF] bg-white p-1.5 shadow-sm transition-transform group-hover:scale-105">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/simpel-icon.png"
                  alt="Logo SIMPEL"
                  className="h-full w-full object-contain"
                />
              </div>
              {!sidebarCollapsed && (
                <div className="min-w-0">
                  <span className="block truncate text-[17px] font-extrabold tracking-tight text-slate-900">
                    SIMPEL
                  </span>
                </div>
              )}
            </button>
          </div>

          {/* Navigasi Menu dengan Kategori */}
          <nav className="flex-1 space-y-5 overflow-y-auto px-3.5 py-2">
            {visibleNavGroups.map((group) => (
              <div key={group.section}>
                {!sidebarCollapsed && (
                  <p className="mb-2 px-3 text-[11px] font-bold uppercase tracking-wider text-[#5B7BB2]">
                    {group.section}
                  </p>
                )}
                <div className="space-y-1.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active =
                      item.href === '/'
                        ? pathname === '/'
                        : pathname.startsWith(item.href);

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        title={sidebarCollapsed ? item.label : undefined}
                        className={`flex items-center transition-all ${
                          sidebarCollapsed
                            ? 'justify-center rounded-2xl p-3'
                            : 'justify-between rounded-full px-4 py-2.5'
                        } ${
                          active
                            ? 'border border-[#BBD4FF] bg-white font-semibold text-[#2563EB] shadow-[0_2px_10px_rgba(37,99,235,0.08)]'
                            : 'border border-transparent font-medium text-slate-800 hover:bg-white/60 hover:text-[#2563EB]'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Icon
                            className={`h-[18px] w-[18px] shrink-0 ${
                              active ? 'text-[#2563EB]' : 'text-[#5A7CC2]'
                            }`}
                          />
                          {!sidebarCollapsed && (
                            <span className="truncate text-sm">
                              {item.label}
                            </span>
                          )}
                        </div>
                        {!sidebarCollapsed && !active && (
                          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#88A4D6]" />
                        )}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          {/* Footer Pojok Kiri Bawah: Mini Logo + Hak Cipta + Ikon Info */}
          <div className="border-t border-[#D3E3FF] px-3.5 py-3.5">
            <button
              type="button"
              onClick={() => setAboutOpen(true)}
              title="Tentang Aplikasi"
              className={`flex w-full items-center rounded-2xl px-2 py-1.5 transition-colors hover:bg-white/60 ${
                sidebarCollapsed ? 'justify-center' : 'justify-between gap-2'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#D3E3FF] bg-white p-1 shadow-sm">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/synergy-dynamics-logo.png"
                    alt="Synergy Dynamics"
                    className="h-full w-full object-contain"
                  />
                </div>
                {!sidebarCollapsed && (
                  <span className="truncate text-xs font-medium text-[#4A6699]">
                    @2026 simpel-crm
                  </span>
                )}
              </div>
              {!sidebarCollapsed && (
                <Info className="h-4 w-4 shrink-0 text-[#2563EB]" />
              )}
            </button>
          </div>
        </aside>
      </div>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 m-3 flex w-64 flex-col rounded-3xl border border-[#CFE0FF] bg-gradient-to-b from-[#EBF3FF] to-[#E3EEFF] shadow-2xl">
            <div className="flex items-center justify-between px-4 pt-5 pb-4">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2.5"
              >
                <div className="about-logo-surface flex h-9 w-9 items-center justify-center overflow-hidden rounded-2xl border border-[#DCE8FF] bg-white p-1 shadow-sm">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/simpel-icon.png"
                    alt="Logo SIMPEL"
                    className="h-full w-full object-contain"
                  />
                </div>
                <span className="text-base font-extrabold text-slate-900">
                  SIMPEL
                </span>
              </button>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl p-1.5 text-[#4A6699] hover:bg-white/60"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-4 overflow-y-auto px-3.5 py-2">
              {visibleNavGroups.map((group) => (
                <div key={group.section}>
                  <p className="mb-2 px-3 text-[11px] font-bold uppercase tracking-wider text-[#5B7BB2]">
                    {group.section}
                  </p>
                  <div className="space-y-1">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const active =
                        item.href === '/'
                          ? pathname === '/'
                          : pathname.startsWith(item.href);
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setMobileMenuOpen(false)}
                          className={`flex items-center gap-3 rounded-full px-4 py-2.5 text-sm ${
                            active
                              ? 'border border-[#BBD4FF] bg-white font-semibold text-[#2563EB] shadow-sm'
                              : 'font-medium text-slate-800 hover:bg-white/60'
                          }`}
                        >
                          <Icon
                            className={`h-4 w-4 ${
                              active ? 'text-[#2563EB]' : 'text-[#5A7CC2]'
                            }`}
                          />
                          {item.label}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>
            <div className="border-t border-[#D3E3FF] px-3.5 py-3.5">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setAboutOpen(true);
                }}
                className="flex w-full items-center justify-between gap-2 rounded-2xl px-2 py-1.5 hover:bg-white/60"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#D3E3FF] bg-white p-1">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/synergy-dynamics-logo.png"
                      alt="Synergy Dynamics"
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <span className="truncate text-xs font-medium text-[#4A6699]">
                    @2026 simpel-crm
                  </span>
                </div>
                <Info className="h-4 w-4 shrink-0 text-[#2563EB]" />
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar: Floating Soft Ice Blue Card serasi dengan Sidebar */}
        <div className="sticky top-0 z-30 px-3 pt-3 sm:px-6 print:hidden">
          <header className="flex h-16 items-center justify-between gap-4 rounded-3xl border border-[#CFE0FF] bg-gradient-to-r from-[#EBF3FF] to-[#E3EEFF] px-4 shadow-[0_6px_24px_rgba(37,99,235,0.06)] backdrop-blur sm:px-5">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="flex h-9 w-9 items-center justify-center rounded-2xl border border-[#DCE8FF] bg-white text-[#2563EB] shadow-sm hover:bg-blue-50 lg:hidden"
                aria-label="Buka menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate text-base font-bold text-slate-900">
                  {pathname === '/'
                    ? 'Dashboard Ringkasan'
                    : pathname.startsWith('/customers')
                    ? 'Master Pelanggan'
                    : pathname.startsWith('/settings')
                    ? 'Pengaturan & RBAC'
                    : pathname.startsWith('/templates')
                    ? 'Master Template Chat WA'
                    : pathname.startsWith('/reports')
                    ? 'Laporan Harian CS & Penjualan'
                    : 'Workspace Pelanggan & Lead'}
                </h1>
                <p className="hidden truncate text-xs text-[#4A6699] sm:block">
                  {pathname === '/'
                    ? 'Pantau performa omzet dan antrean follow up hari ini'
                    : pathname.startsWith('/customers')
                    ? 'Database master pelanggan, statistik harian/mingguan/bulanan, jadwal follow up & histori catatan'
                    : pathname.startsWith('/settings')
                    ? 'Kelola akun pengguna, peran RBAC (Admin & PIC CS), dan matriks hak akses sistem'
                    : pathname.startsWith('/templates')
                    ? 'Atur nama brand/usaha dan variasi kata-kata sapaan WhatsApp secara dinamis'
                    : pathname.startsWith('/reports')
                    ? 'Rekap harian lead masuk, aktivitas follow up, closing, dan ekspor Excel'
                    : 'Kelola pipeline pelanggan dengan Kanban Board & Smart Table 14 Kolom'}
                </p>
              </div>
            </div>

            {/* Pojok Kanan Atas: Refresh, Notifikasi Follow Up, & Dropdown Profil */}
            <div className="flex items-center gap-2.5 shrink-0">
              {/* Tombol Refresh */}
              <button
                type="button"
                onClick={() => window.location.reload()}
                title="Muat ulang halaman"
                className="flex h-10 w-10 items-center justify-center rounded-2xl border border-[#DCE8FF] bg-white text-[#2563EB] shadow-sm transition-colors hover:bg-blue-50"
              >
                <RefreshCw className="h-4 w-4" />
              </button>

              {/* Tombol Notifikasi Follow Up Hari Ini */}
              <Link
                href="/"
                title={`${followUpBadgeCount} antrean wajib follow up hari ini`}
                className="relative flex h-10 w-10 items-center justify-center rounded-2xl border border-[#DCE8FF] bg-white text-[#2563EB] shadow-sm transition-colors hover:bg-blue-50"
              >
                <Bell className="h-4 w-4" />
                {followUpBadgeCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-orange-500 px-1 text-[10px] font-bold text-white shadow-md shadow-orange-500/40">
                    {followUpBadgeCount}
                  </span>
                )}
              </Link>

              {/* Kapsul Profil + Dropdown Popover */}
              {user && (
                <div className="relative" ref={dropdownRef}>
                  <button
                    type="button"
                    onClick={() => setProfileMenuOpen((prev) => !prev)}
                    className={`flex items-center gap-2.5 rounded-full border bg-white py-1 pl-1.5 pr-3.5 shadow-[0_2px_10px_rgba(37,99,235,0.08)] transition-all ${
                      profileMenuOpen
                        ? 'border-[#2563EB] ring-2 ring-blue-500/15'
                        : 'border-[#93C5FD] hover:border-[#2563EB]'
                    }`}
                  >
                    <div
                      style={{ backgroundColor: user.avatarColor || '#2563EB' }}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl text-xs font-extrabold text-white shadow-sm"
                    >
                      {getInitials(user.name)}
                    </div>
                    <div className="hidden text-right sm:block leading-tight">
                      <p className="max-w-[120px] truncate text-xs font-bold text-[#2563EB]">
                        {shortUsername}
                      </p>
                      <p className="text-[11px] font-medium text-[#3B5B9A]">
                        {roleLabel}
                      </p>
                    </div>
                  </button>

                  {/* Dropdown Popover */}
                  {profileMenuOpen && (
                    <div className="absolute right-0 mt-2.5 w-72 overflow-hidden rounded-3xl border border-slate-200/90 bg-white p-2.5 shadow-2xl shadow-slate-900/15">
                      {/* Kartu Header Profil di Dalam Dropdown */}
                      <div className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50/80 p-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-blue-200 bg-blue-50 text-sm font-bold text-[#2563EB]">
                          {getInitials(user.name)}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-slate-900">
                            {user.name}
                          </p>
                          <p className="truncate text-xs text-slate-500">
                            {roleLabel}
                          </p>
                        </div>
                      </div>

                      {/* Daftar Menu Aksi */}
                      <div className="mt-2 space-y-0.5 px-1 py-1">
                        <button
                          type="button"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            setGuideOpen(true);
                          }}
                          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-bold text-[#2563EB] transition-colors hover:bg-blue-50"
                        >
                          <BookOpen className="h-4 w-4 shrink-0" />
                          <span>Panduan SIMPEL</span>
                        </button>

                        <button
                          type="button"
                          onClick={openProfileModal}
                          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
                        >
                          <UserIcon className="h-4 w-4 shrink-0 text-slate-400" />
                          <span>Profil Pengguna</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            setPwError('');
                            setPwSuccess('');
                            setPasswordModalOpen(true);
                          }}
                          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
                        >
                          <KeyRound className="h-4 w-4 shrink-0 text-slate-400" />
                          <span>Ubah Password</span>
                        </button>

                        <button
                          type="button"
                          onClick={toggleDarkMode}
                          className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
                        >
                          <span className="flex items-center gap-3">
                            {darkMode ? (
                              <Sun className="h-4 w-4 shrink-0 text-amber-400" />
                            ) : (
                              <Moon className="h-4 w-4 shrink-0 text-slate-400" />
                            )}
                            <span>{darkMode ? 'Mode Terang' : 'Mode Gelap'}</span>
                          </span>
                          <span
                            className={`inline-flex h-5 w-9 items-center rounded-full p-0.5 transition-colors ${
                              darkMode ? 'bg-[#2563EB]' : 'bg-slate-200'
                            }`}
                          >
                            <span
                              className={`h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${
                                darkMode ? 'translate-x-4' : 'translate-x-0'
                              }`}
                            />
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            setAboutOpen(true);
                          }}
                          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
                        >
                          <Info className="h-4 w-4 shrink-0 text-slate-400" />
                          <span>Tentang Aplikasi</span>
                        </button>
                      </div>

                      {/* Garis Pemisah & Tombol Keluar Merah */}
                      <div className="mt-1 border-t border-slate-100 px-1 pt-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            setLogoutModalOpen(true);
                          }}
                          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-rose-600 transition-colors hover:bg-rose-50"
                        >
                          <LogOut className="h-4 w-4 shrink-0" />
                          <span>Keluar</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </header>
        </div>

        {/* Halaman Anak */}
        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>

      {/* Modal Panduan SIMPEL */}
      <Modal
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        title="Panduan Singkat SIMPEL CRM"
        subtitle="Cara cepat mengelola lead, follow up WhatsApp, dan laporan harian"
        maxWidthClass="max-w-lg"
      >
        <div className="space-y-3 text-xs text-slate-600">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <p className="flex items-center gap-2 font-bold text-slate-900">
              <KanbanSquare className="h-4 w-4 text-[#2563EB]" />
              1. Kanban Board &amp; Smart Table 14 Kolom
            </p>
            <p className="mt-1 leading-relaxed">
              Buka menu <strong>Workspace Leads</strong> untuk beralih antara
              tampilan papan Kanban (tarik &amp; lepas kartu antar tahap) dan
              Smart Table 14 kolom lengkap dengan edit status &amp; prioritas
              langsung di baris tabel.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <p className="flex items-center gap-2 font-bold text-slate-900">
              <MessageCircle className="h-4 w-4 text-[#059669]" />
              2. Follow Up WhatsApp 1-Klik &amp; Timeline
            </p>
            <p className="mt-1 leading-relaxed">
              Klik tombol <strong>Chat WA</strong> untuk langsung menyapa
              pelanggan dengan pesan template ramah, lalu catat hasil follow up
              &amp; jadwal berikutnya pada panel detail agar tidak ada prospek
              terlewat.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <p className="flex items-center gap-2 font-bold text-slate-900">
              <FileSpreadsheet className="h-4 w-4 text-[#2563EB]" />
              3. Laporan Harian &amp; Download Excel
            </p>
            <p className="mt-1 leading-relaxed">
              Buka menu <strong>Laporan Harian</strong> untuk melihat performa
              per PIC CS berdasarkan tanggal, menyalin rekap format WhatsApp,
              atau mengunduh file Excel (<code>.xlsx</code>) multi-sheet.
            </p>
          </div>
          <div className="flex justify-end pt-2">
            <Button size="sm" onClick={() => setGuideOpen(false)}>
              Mengerti
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal Profil Pengguna (Bisa Diedit Sendiri) */}
      <Modal
        open={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        title="Profil Pengguna"
        subtitle="Ubah nama, nomor WhatsApp, dan warna avatar akun Anda"
        maxWidthClass="max-w-md"
      >
        {user && (
          <form onSubmit={handleSaveMyProfile} className="space-y-4">
            <div className="flex items-center gap-3.5 rounded-2xl border border-blue-100 bg-blue-50/60 p-4">
              <div
                style={{ backgroundColor: profileAvatarColor }}
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-sm font-extrabold text-white shadow-sm"
              >
                {getInitials(profileName || user.name)}
              </div>
              <div className="min-w-0">
                <p className="truncate text-base font-bold text-slate-900">
                  {profileName || user.name}
                </p>
                <p className="text-xs font-medium text-[#2563EB]">
                  {roleLabel} • {user.email}
                </p>
              </div>
            </div>

            {profileError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {profileError}
              </div>
            )}
            {profileSuccess && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-[#059669]">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                {profileSuccess}
              </div>
            )}

            <Input
              label="Nama Lengkap *"
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              required
            />

            <Input
              label="No. Telepon / WhatsApp"
              placeholder="Contoh: 081234567890"
              value={profilePhone}
              onChange={(e) => setProfilePhone(e.target.value)}
              helperText="Otomatis dinormalisasi ke format 628..."
            />

            <div className="grid grid-cols-2 gap-3">
              <Input label="Email Akun" value={user.email} disabled />
              <Input label="Peran (RBAC)" value={roleLabel} disabled />
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold text-slate-700">
                Warna Avatar
              </p>
              <div className="flex items-center gap-2">
                {AVATAR_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setProfileAvatarColor(color)}
                    style={{ backgroundColor: color }}
                    className={`h-7 w-7 rounded-full transition-transform ${
                      profileAvatarColor === color
                        ? 'scale-110 ring-2 ring-slate-900 ring-offset-2'
                        : 'opacity-80 hover:opacity-100'
                    }`}
                    aria-label={`Pilih warna ${color}`}
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 pt-4">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  setProfileModalOpen(false);
                  setPasswordModalOpen(true);
                }}
              >
                Ubah Password
              </Button>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setProfileModalOpen(false)}
                >
                  Tutup
                </Button>
                <Button type="submit" size="sm" loading={profileSaving}>
                  <Save className="h-3.5 w-3.5" />
                  Simpan Profil
                </Button>
              </div>
            </div>
          </form>
        )}
      </Modal>

      {/* Modal Ubah Password */}
      <Modal
        open={passwordModalOpen}
        onClose={() => setPasswordModalOpen(false)}
        title="Ubah Password"
        subtitle="Perbarui kata sandi akun Anda untuk menjaga keamanan akses"
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleChangePassword} className="space-y-4">
          {pwError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {pwError}
            </div>
          )}
          {pwSuccess && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-[#059669]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {pwSuccess}
            </div>
          )}

          <Input
            label="Kata Sandi Lama"
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
          />
          <Input
            label="Kata Sandi Baru"
            type="password"
            placeholder="Minimal 6 karakter"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
          />
          <Input
            label="Konfirmasi Kata Sandi Baru"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setPasswordModalOpen(false)}
            >
              Batal
            </Button>
            <Button type="submit" size="sm" loading={pwLoading}>
              Simpan Password
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Tentang Aplikasi */}
      <Modal
        open={aboutOpen}
        onClose={() => setAboutOpen(false)}
        title="Tentang Aplikasi"
        subtitle="Informasi sistem dan pengembang aplikasi"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-5">
          <div className="about-logo-surface flex flex-col items-center justify-center rounded-2xl border border-slate-200/80 bg-white px-6 py-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/synergy-dynamics-logo.png"
              alt="Synergy Dynamics — Integrated Solutions"
              className="h-44 w-auto max-w-full object-contain"
            />
          </div>

          <dl className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white text-xs">
            <div className="flex items-center justify-between px-4 py-3">
              <dt className="font-medium text-slate-500">Nama Aplikasi</dt>
              <dd className="font-semibold text-slate-900">simpel-crm</dd>
            </div>
            <div className="flex items-center justify-between px-4 py-3">
              <dt className="font-medium text-slate-500">Pengembang</dt>
              <dd className="font-semibold text-slate-900">Miftahus Surur</dd>
            </div>
            <div className="flex items-center justify-between px-4 py-3">
              <dt className="font-medium text-slate-500">Publisher</dt>
              <dd className="font-semibold text-slate-900">Synergy Dynamics</dd>
            </div>
            <div className="flex items-center justify-between px-4 py-3">
              <dt className="font-medium text-slate-500">Divisi</dt>
              <dd className="font-semibold text-slate-900">
                Integrated Solutions
              </dd>
            </div>
            <div className="flex items-center justify-between px-4 py-3">
              <dt className="font-medium text-slate-500">Hak Cipta</dt>
              <dd className="font-semibold text-[#2563EB]">@2026 simpel-crm</dd>
            </div>
          </dl>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setAboutOpen(false)}
              className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8]"
            >
              Tutup
            </button>
          </div>
        </div>
      </Modal>

      {/* Modal Konfirmasi Logout (Ya / Tidak) */}
      <Modal
        open={logoutModalOpen}
        onClose={() => setLogoutModalOpen(false)}
        title="Konfirmasi Keluar"
        subtitle="Sesi login Anda akan diakhiri"
        maxWidthClass="max-w-sm"
      >
        <div className="space-y-5">
          <div className="flex items-start gap-3.5 rounded-2xl border border-rose-100 bg-rose-50/70 p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
              <LogOut className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">
                Yakin ingin keluar?
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Anda akan keluar dari akun{' '}
                <strong>{user?.name || 'pengguna'}</strong> dan diarahkan
                kembali ke halaman login.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setLogoutModalOpen(false)}
            >
              Tidak
            </Button>
            <Button
              type="button"
              variant="danger"
              size="sm"
              onClick={handleConfirmLogout}
            >
              <LogOut className="h-3.5 w-3.5" />
              Ya, Keluar
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

import React, { useEffect, useRef, useState } from 'react';
import { signOut, User } from 'firebase/auth';
import {
  BarChart3,
  Calendar,
  ChevronDown,
  ClipboardList,
  Home,
  Info,
  Layers,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Sun,
  UploadCloud,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import { MOCK_PROGRAM_INFO } from '../data/mockInfo';
import { auth } from '../lib/firebase';
import { DemoSession } from '../lib/demoAuth';
import { Link, useRouter } from '../lib/router';
import { useTheme } from '../lib/theme';
import { ParticipantProfile, PrakerinProgramInfo, UserProfile } from '../types/prakerin';
import { ClasnetBackground } from './ClasnetBackground';
import { ClasnetLogo } from './ClasnetLogo';
import { ParticipantAvatar } from './ParticipantAvatar';
import { useToast } from './Toast';
import { WhatsAppFloatingButton } from './WhatsAppFloatingButton';

interface LayoutProps {
  firebaseUser: User | null;
  demoSession?: DemoSession | null;
  userProfile: UserProfile | null;
  myParticipantProfile?: ParticipantProfile | null;
  isAdmin?: boolean;
  programInfo?: PrakerinProgramInfo;
  onSignedOut: () => void;
  children: React.ReactNode;
}

export function Layout({
  firebaseUser,
  demoSession,
  userProfile,
  myParticipantProfile,
  isAdmin = false,
  programInfo = MOCK_PROGRAM_INFO,
  onSignedOut,
  children,
}: LayoutProps) {
  const { pathname, search, navigate } = useRouter();
  const { showToast } = useToast();
  const { theme, toggleTheme } = useTheme();
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setAccountMenuOpen(false);
    setMobileMenuOpen(false);
  }, [pathname, search]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setAccountMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen && !accountMenuOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
        setAccountMenuOpen(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen, accountMenuOpen]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileMenuOpen]);

  const isSignedIn = Boolean(firebaseUser || demoSession);
  const isAdminRoute = pathname === '/admin' || pathname.startsWith('/admin/');
  const currentAdminTab = (() => {
    if (!isAdminRoute) return '';
    const tab = new URLSearchParams(search).get('tab');
    if (tab === 'pendaftar' || tab === 'info' || tab === 'statistika') return tab;
    return 'statistika';
  })();

  const navItems: {
    label: string;
    to: string;
    icon: React.ComponentType<{ className?: string }>;
    match: (p: string) => boolean;
  }[] = isAdmin
    ? [
        { label: 'Beranda', to: '/', icon: Home, match: (p) => p === '/' },
        {
          label: 'Statistika',
          to: '/admin?tab=statistika',
          icon: BarChart3,
          match: (p) => (p === '/admin' || p.startsWith('/admin/')) && currentAdminTab === 'statistika',
        },
        {
          label: 'Pendaftar',
          to: '/admin?tab=pendaftar',
          icon: Users,
          match: (p) => (p === '/admin' || p.startsWith('/admin/')) && currentAdminTab === 'pendaftar',
        },
        {
          label: 'Info',
          to: '/admin?tab=info',
          icon: Info,
          match: (p) => (p === '/admin' || p.startsWith('/admin/')) && currentAdminTab === 'info',
        },
      ]
    : [
        { label: 'Beranda', to: '/', icon: Home, match: (p) => p === '/' },
        { label: 'Katalog Karya', to: '/karya', icon: Layers, match: (p) => p.startsWith('/karya') },
        {
          label: 'Peserta PKL',
          to: '/peserta',
          icon: Users,
          match: (p) =>
            p.startsWith('/peserta') ||
            p.startsWith('/tahun') ||
            p.startsWith('/batch') ||
            p === '/info-prakerin',
        },
        {
          label: 'Upload Karya',
          to: '/submit',
          icon: UploadCloud,
          match: (p) => p === '/submit',
        },
      ];

  const handleSignOut = async () => {
    if (firebaseUser) {
      await signOut(auth);
    }
    setAccountMenuOpen(false);
    setMobileMenuOpen(false);
    onSignedOut();
    showToast('Anda telah keluar dari akun.', 'info');
    if (pathname === '/submit') {
      navigate('/login');
    }
  };

  const accountFullName =
    userProfile?.displayName ||
    firebaseUser?.displayName ||
    demoSession?.displayName ||
    firebaseUser?.email?.split('@')[0] ||
    'Peserta PKL';

  const accountShortName = accountFullName.split(' ')[0];
  const accountAvatarUrl =
    myParticipantProfile?.avatarUrl ||
    userProfile?.avatarUrl ||
    demoSession?.avatarUrl ||
    firebaseUser?.photoURL ||
    undefined;
  const accountDivision = myParticipantProfile?.division || 'RPL / PPLG';

  return (
    <div className="relative min-h-[100dvh] flex flex-col bg-[#F6F8FC] text-[#0F172A] dark:bg-[#0B0F1A] dark:text-[#F8FAFC] font-sans antialiased overflow-x-hidden transition-colors duration-200">
      <ClasnetBackground />
      <header className="sticky top-0 z-[100] bg-[#FFFFFF]/90 dark:bg-[#121826]/90 backdrop-blur-md border-b border-[#E2E8F0] dark:border-[#243047]">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          {/* Zone 1: Crisp Brand Mark + Wordmark */}
          <Link
            to="/"
            className="inline-flex items-center gap-2 sm:gap-2.5 font-display text-base sm:text-lg font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D9231B]"
          >
            <ClasnetLogo
              variant="mark"
              tone={theme === 'dark' ? 'dark-surface' : 'light-card'}
              className="h-6 w-auto"
            />
            <span>Clasnet Prakerin</span>
          </Link>

          {/* Zone 2: Desktop Single-Line Nav Links */}
          <nav
            aria-label="Navigasi utama"
            className="hidden md:flex items-center gap-5 lg:gap-6 text-sm"
          >
            {navItems.map((item) => {
              const active = item.match(pathname);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`whitespace-nowrap shrink-0 py-1.5 transition-colors duration-150 border-b-2 ${
                    active
                      ? 'border-[#D9231B] font-bold text-[#0F172A] dark:text-[#F8FAFC]'
                      : 'border-transparent font-medium text-[#475569] hover:text-[#0F172A] dark:text-[#CBD5E1] dark:hover:text-[#FFFFFF]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Zone 3: Theme Toggle + Desktop Account Action + Mobile Burger Trigger */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
              title={theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#EEF2F9] text-[#252E78] hover:bg-[#E5ECF8] dark:bg-[#1A2235] dark:text-[#FBBF24] dark:hover:bg-[#232E47] border border-[#E2E8F0] dark:border-[#2B3954] transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#252E78]"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            {isSignedIn ? (
              <div className="relative hidden md:block" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((v) => !v)}
                  aria-expanded={accountMenuOpen}
                  aria-haspopup="menu"
                  className="inline-flex items-center gap-2 rounded-full bg-[#D9231B] pl-2 pr-3.5 py-1.5 text-xs font-bold uppercase tracking-[1.2px] text-[#FFFFFF] transition-all duration-150 hover:bg-[#BE1E17] hover:scale-[1.02] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#252E78]"
                >
                  <ParticipantAvatar
                    name={accountFullName}
                    avatarUrl={accountAvatarUrl}
                    division={accountDivision}
                    sizeClass="h-6 w-6"
                    textClass="text-[10px]"
                    roundedClass="rounded-full"
                  />
                  <span>{accountShortName}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-[#FFFFFF]" />
                </button>

                {accountMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-72 rounded-lg bg-[#FFFFFF] dark:bg-[#121826] border border-[#E2E8F0] dark:border-[#243047] p-2 sp-shadow-heavy z-[200]"
                  >
                    <div className="px-3 py-2.5 border-b border-[#E2E8F0] dark:border-[#243047] flex items-center gap-3">
                      <ParticipantAvatar
                        name={accountFullName}
                        avatarUrl={accountAvatarUrl}
                        division={accountDivision}
                        sizeClass="h-10 w-10"
                        textClass="text-xs"
                        roundedClass="rounded-full"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                          {accountFullName}
                        </p>
                        <p className="text-xs text-[#64748B] dark:text-[#94A3B8] truncate">
                          {firebaseUser?.email || demoSession?.email}
                          {demoSession && !firebaseUser ? ' · Mode Demo' : ''}
                        </p>
                      </div>
                    </div>
                    <div className="py-1.5 space-y-1">
                      {isAdmin ? (
                        <>
                          <Link
                            to="/admin?tab=statistika"
                            className="flex items-center gap-2.5 rounded-md px-3 py-2 text-xs text-[#475569] dark:text-[#CBD5E1] hover:bg-[#EEF2F9] dark:hover:bg-[#1A2235] hover:text-[#0F172A] dark:hover:text-[#FFFFFF] transition-colors"
                          >
                            <BarChart3 className="h-4 w-4 text-[#252E78] dark:text-[#8CA4FF]" />
                            <span>Statistika</span>
                          </Link>
                          <Link
                            to="/admin?tab=pendaftar"
                            className="flex items-center gap-2.5 rounded-md px-3 py-2 text-xs text-[#475569] dark:text-[#CBD5E1] hover:bg-[#EEF2F9] dark:hover:bg-[#1A2235] hover:text-[#0F172A] dark:hover:text-[#FFFFFF] transition-colors"
                          >
                            <Users className="h-4 w-4 text-[#252E78] dark:text-[#8CA4FF]" />
                            <span>Pendaftar</span>
                          </Link>
                          <Link
                            to="/admin?tab=info"
                            className="flex items-center gap-2.5 rounded-md px-3 py-2 text-xs text-[#475569] dark:text-[#CBD5E1] hover:bg-[#EEF2F9] dark:hover:bg-[#1A2235] hover:text-[#0F172A] dark:hover:text-[#FFFFFF] transition-colors"
                          >
                            <Info className="h-4 w-4 text-[#252E78] dark:text-[#8CA4FF]" />
                            <span>Info</span>
                          </Link>
                          <Link
                            to="/login"
                            className="flex items-center gap-2.5 rounded-md px-3 py-2 text-xs text-[#475569] dark:text-[#CBD5E1] hover:bg-[#EEF2F9] dark:hover:bg-[#1A2235] hover:text-[#0F172A] dark:hover:text-[#FFFFFF] transition-colors"
                          >
                            <UserIcon className="h-4 w-4 text-[#64748B] dark:text-[#94A3B8]" />
                            <span>Info Akun Saya</span>
                          </Link>
                        </>
                      ) : (
                        <>
                          <Link
                            to="/submit"
                            className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#EEF2F9] dark:hover:bg-[#1A2235] transition-colors"
                          >
                            <UploadCloud className="h-4 w-4 text-[#252E78] dark:text-[#8CA4FF]" />
                            <span>Upload Karya</span>
                          </Link>
                          {myParticipantProfile?.isPublic && (
                            <Link
                              to={`/peserta/${myParticipantProfile.slug}`}
                              className="flex items-center gap-2.5 rounded-md px-3 py-2 text-xs text-[#475569] dark:text-[#CBD5E1] hover:bg-[#EEF2F9] dark:hover:bg-[#1A2235] hover:text-[#0F172A] dark:hover:text-[#FFFFFF] transition-colors"
                            >
                              <UserIcon className="h-4 w-4 text-[#252E78] dark:text-[#8CA4FF]" />
                              <span>Profil Publik Saya</span>
                            </Link>
                          )}
                          <Link
                            to="/login"
                            className="flex items-center gap-2.5 rounded-md px-3 py-2 text-xs text-[#475569] dark:text-[#CBD5E1] hover:bg-[#EEF2F9] dark:hover:bg-[#1A2235] hover:text-[#0F172A] dark:hover:text-[#FFFFFF] transition-colors"
                          >
                            <UserIcon className="h-4 w-4 text-[#64748B] dark:text-[#94A3B8]" />
                            <span>Info Akun Saya</span>
                          </Link>
                        </>
                      )}
                    </div>
                    <div className="border-t border-[#E2E8F0] dark:border-[#243047] pt-1.5">
                      <button
                        type="button"
                        onClick={handleSignOut}
                        className="w-full flex items-center gap-2.5 rounded-md px-3 py-2 text-xs font-bold text-[#BE123C] dark:text-[#FB7185] hover:bg-[#FFF1F2] dark:hover:bg-[#4C0519]/40 transition-colors"
                      >
                        <LogOut className="h-4 w-4" />
                        <span>Keluar Akun</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <Link
                to="/login"
                className="hidden md:inline-flex items-center gap-2 rounded-full bg-[#D9231B] px-5 py-2 text-xs font-bold uppercase tracking-[1.3px] text-[#FFFFFF] transition-all duration-150 hover:bg-[#BE1E17] hover:scale-[1.02] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#252E78]"
              >
                Masuk / Daftar
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu navigasi"
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-sidebar-drawer"
              className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#EEF2F9] dark:bg-[#1A2235] border border-[#E2E8F0] dark:border-[#2B3954] text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#E5ECF8] dark:hover:bg-[#232E47] transition-colors shrink-0"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Slide-Over Sidebar Burger Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-[220] md:hidden flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Menu navigasi ponsel"
        >
          <div
            aria-hidden="true"
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-[#0B0F1A]/55 backdrop-blur-[2px] transition-opacity"
          />

          <aside
            id="mobile-sidebar-drawer"
            className="relative z-10 flex h-full w-80 max-w-[85vw] flex-col bg-[#FFFFFF] dark:bg-[#121826] border-l border-[#E2E8F0] dark:border-[#243047] shadow-2xl"
          >
            {/* Sidebar Drawer Top Bar */}
            <div className="flex h-16 items-center justify-between border-b border-[#E2E8F0] dark:border-[#243047] px-5 shrink-0">
              <div className="flex items-center gap-2.5">
                <ClasnetLogo
                  variant="mark"
                  tone={theme === 'dark' ? 'dark-surface' : 'light-card'}
                  className="h-5 w-auto"
                />
                <span className="font-display text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  Menu Portal
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Tutup menu"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#EEF2F9] dark:bg-[#1A2235] text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#FFFFFF] transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Sidebar Drawer Scrollable Content */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
              {/* Account Profile Card inside Mobile Sidebar */}
              {isSignedIn ? (
                <div className="rounded-lg bg-[#F8FAFC] dark:bg-[#1A2235] border border-[#E2E8F0] dark:border-[#243047] p-3.5 space-y-3">
                  <div className="flex items-center gap-3">
                    <ParticipantAvatar
                      name={accountFullName}
                      avatarUrl={accountAvatarUrl}
                      division={accountDivision}
                      sizeClass="h-11 w-11"
                      textClass="text-sm"
                      roundedClass="rounded-full"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                        {accountFullName}
                      </p>
                      <p className="text-xs text-[#64748B] dark:text-[#94A3B8] truncate">
                        {firebaseUser?.email || demoSession?.email}
                        {demoSession && !firebaseUser ? ' · Demo' : ''}
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-1 border-t border-[#E2E8F0] dark:border-[#243047]">
                    <Link
                      to="/login"
                      className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#FFFFFF] dark:bg-[#121826] border border-[#E2E8F0] dark:border-[#2B3954] px-2.5 py-2 text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#252E78] transition-colors"
                    >
                      <UserIcon className="h-3.5 w-3.5 text-[#252E78] dark:text-[#8CA4FF]" />
                      <span>Info Akun</span>
                    </Link>
                    {isAdmin ? (
                      <Link
                        to="/admin?tab=statistika"
                        className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#252E78] px-2.5 py-2 text-xs font-bold text-[#FFFFFF] hover:bg-[#1D2460] transition-colors"
                      >
                        <BarChart3 className="h-3.5 w-3.5" />
                        <span>Statistika</span>
                      </Link>
                    ) : myParticipantProfile?.isPublic ? (
                      <Link
                        to={`/peserta/${myParticipantProfile.slug}`}
                        className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#FFFFFF] dark:bg-[#121826] border border-[#E2E8F0] dark:border-[#2B3954] px-2.5 py-2 text-xs font-bold text-[#252E78] dark:text-[#8CA4FF] hover:border-[#252E78] transition-colors"
                      >
                        <Users className="h-3.5 w-3.5" />
                        <span>Profil Publik</span>
                      </Link>
                    ) : (
                      <Link
                        to="/submit"
                        className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#D9231B] px-2.5 py-2 text-xs font-bold text-[#FFFFFF] hover:bg-[#BE1E17] transition-colors"
                      >
                        <UploadCloud className="h-3.5 w-3.5" />
                        <span>Upload</span>
                      </Link>
                    )}
                  </div>
                </div>
              ) : (
                <Link
                  to="/login"
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-[#D9231B] px-5 py-3 text-xs font-bold uppercase tracking-[1.3px] text-[#FFFFFF] hover:bg-[#BE1E17] transition-colors"
                >
                  <LogIn className="h-4 w-4" />
                  <span>Masuk / Daftar Akun</span>
                </Link>
              )}

              {/* Vertical Navigation Menu */}
              <div>
                <p className="px-2 pb-2 text-[11px] font-mono font-semibold uppercase tracking-[1.2px] text-[#64748B] dark:text-[#94A3B8]">
                  Navigasi Utama
                </p>
                <nav aria-label="Navigasi seluler" className="flex flex-col gap-1">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    const active = item.match(pathname);
                    return (
                      <React.Fragment key={item.to}>
                        <Link
                          to={item.to}
                          className={`flex items-center gap-3 rounded-md border-l-[3px] px-3 py-2.5 text-sm transition-colors ${
                            active
                              ? 'border-[#D9231B] bg-[#EEF2F9] dark:bg-[#1A2235] font-bold text-[#0F172A] dark:text-[#F8FAFC]'
                              : 'border-transparent font-medium text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F8FAFC] dark:hover:bg-[#1A2235]/60 hover:text-[#0F172A] dark:hover:text-[#FFFFFF]'
                          }`}
                        >
                          <Icon
                            className={`h-4 w-4 shrink-0 ${
                              active
                                ? 'text-[#D9231B] dark:text-[#F87171]'
                                : 'text-[#64748B] dark:text-[#94A3B8]'
                            }`}
                          />
                          <span>{item.label}</span>
                        </Link>

                        {item.to === '/peserta' && (
                          <div className="ml-5 pl-3 border-l border-[#E2E8F0] dark:border-[#243047] flex flex-col gap-1 my-1">
                            <Link
                              to="/tahun"
                              className={`flex items-center gap-2.5 rounded-md px-3 py-2 text-xs transition-colors ${
                                pathname.startsWith('/tahun') || pathname.startsWith('/batch')
                                  ? 'bg-[#EEF2F9] dark:bg-[#1A2235] font-bold text-[#D9231B] dark:text-[#F87171]'
                                  : 'font-medium text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F8FAFC] dark:hover:bg-[#1A2235]/60'
                              }`}
                            >
                              <Calendar className="h-3.5 w-3.5 shrink-0" />
                              <span>Tahun Angkatan</span>
                            </Link>
                            <Link
                              to="/info-prakerin"
                              className={`flex items-center gap-2.5 rounded-md px-3 py-2 text-xs transition-colors ${
                                pathname === '/info-prakerin'
                                  ? 'bg-[#EEF2F9] dark:bg-[#1A2235] font-bold text-[#D9231B] dark:text-[#F87171]'
                                  : 'font-medium text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F8FAFC] dark:hover:bg-[#1A2235]/60'
                              }`}
                            >
                              <ClipboardList className="h-3.5 w-3.5 shrink-0" />
                              <span>Info Prakerin</span>
                            </Link>
                          </div>
                        )}
                      </React.Fragment>
                    );
                  })}
                </nav>
              </div>
            </div>

            {/* Sidebar Drawer Footer */}
            <div className="border-t border-[#E2E8F0] dark:border-[#243047] p-4 space-y-2 shrink-0">
              <button
                type="button"
                onClick={toggleTheme}
                className="w-full flex items-center justify-between rounded-md bg-[#F8FAFC] dark:bg-[#1A2235] px-3 py-2.5 text-xs font-semibold text-[#334155] dark:text-[#CBD5E1] hover:bg-[#EEF2F9] dark:hover:bg-[#232E47] transition-colors"
              >
                <span>{theme === 'dark' ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap'}</span>
                {theme === 'dark' ? (
                  <Sun className="h-4 w-4 text-[#FBBF24]" />
                ) : (
                  <Moon className="h-4 w-4 text-[#252E78]" />
                )}
              </button>
              {isSignedIn && (
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="w-full flex items-center justify-center gap-2 rounded-md border border-[#FECDD3] dark:border-[#9F1239] bg-[#FFF1F2] dark:bg-[#4C0519]/40 px-3 py-2.5 text-xs font-bold text-[#BE123C] dark:text-[#FB7185] hover:bg-[#FFE4E6] dark:hover:bg-[#4C0519]/60 transition-colors"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Keluar Akun</span>
                </button>
              )}
            </div>
          </aside>
        </div>
      )}

      <main
        key={pathname}
        className="relative z-10 flex-1 editorial-page-enter"
      >
        {children}
      </main>

      <footer className="relative z-10 border-t border-[#E2E8F0] dark:border-[#243047] bg-[#FFFFFF]/95 dark:bg-[#121826]/95 backdrop-blur-sm">
        <div
          className={`mx-auto max-w-7xl px-4 sm:px-6 ${
            isAdminRoute ? 'py-5 pb-20 sm:py-5' : 'py-8 pb-24 sm:py-10 sm:pb-10'
          }`}
        >
          {!isAdminRoute && (
            <div className="grid grid-cols-1 gap-7 md:grid-cols-3 md:gap-8">
              <div>
                <p className="font-display text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  Portal Dokumentasi Prakerin Clasnet
                </p>
                <p className="mt-2 text-sm leading-relaxed text-[#475569] dark:text-[#CBD5E1] max-w-sm">
                  Arsip proyek dan dokumentasi hasil praktik kerja lapangan siswa SMK serta mahasiswa magang di lingkungan teknis Clasnet.
                </p>
                <p className="mt-3 text-xs font-mono font-medium text-[#252E78] dark:text-[#8CA4FF]">
                  Clasnet Group · Arsip Karya & Deskripsi AI
                </p>
              </div>

              <div className="grid grid-cols-2 gap-6 md:col-span-2 md:gap-8">
                <div>
                  <p className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">Navigasi Portal</p>
                  <ul className="mt-2.5 space-y-2 text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1]">
                    <li>
                      <Link to="/karya" className="hover:text-[#252E78] dark:hover:text-[#8CA4FF] transition-colors">
                        Katalog Karya PKL
                      </Link>
                    </li>
                    <li>
                      <Link to="/peserta" className="hover:text-[#252E78] dark:hover:text-[#8CA4FF] transition-colors">
                        Profil Peserta & Alumni
                      </Link>
                    </li>
                    <li>
                      <Link to="/tahun" className="hover:text-[#252E78] dark:hover:text-[#8CA4FF] transition-colors">
                        Direktori Tahun
                      </Link>
                    </li>
                    <li>
                      <Link to="/info-prakerin" className="hover:text-[#252E78] dark:hover:text-[#8CA4FF] transition-colors">
                        Info & Pendaftaran
                      </Link>
                    </li>
                    <li>
                      <Link to="/login" className="hover:text-[#252E78] dark:hover:text-[#8CA4FF] transition-colors">
                        Masuk / Daftar Akun
                      </Link>
                    </li>
                  </ul>
                </div>

                <div>
                  <p className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">Upload & Arsip</p>
                  <ul className="mt-2.5 space-y-2 text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1]">
                    <li>
                      <Link to="/submit" className="hover:text-[#252E78] dark:hover:text-[#8CA4FF] transition-colors">
                        Upload Karya Pribadi
                      </Link>
                    </li>
                    <li>
                      <Link to="/karya" className="hover:text-[#252E78] dark:hover:text-[#8CA4FF] transition-colors">
                        Jelajahi Karya Terbit
                      </Link>
                    </li>
                    <li>
                      <Link
                        to="/info-prakerin"
                        className="hover:text-[#C81E17] dark:hover:text-[#F87171] transition-colors"
                      >
                        Daftar Prakerin →
                      </Link>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          <div
            className={`${
              isAdminRoute ? '' : 'mt-7 border-t border-[#E2E8F0] dark:border-[#243047] pt-5 '
            }flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-[#64748B] dark:text-[#94A3B8]`}
          >
            <p>© {new Date().getFullYear()} Clasnet Group Prakerin Archive. Materi program diadaptasi dari prakerin.clasnet.id.</p>
            <p className="font-mono">Portal Dokumentasi Prakerin Clasnet</p>
          </div>
        </div>
      </footer>

      <WhatsAppFloatingButton
        phone={programInfo.contactWhatsapp}
        prefillMessage={programInfo.whatsappPrefillMessage}
      />
    </div>
  );
}

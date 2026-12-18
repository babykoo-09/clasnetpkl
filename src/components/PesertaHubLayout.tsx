import React from 'react';
import { Calendar, ChevronRight, ClipboardList, Users } from 'lucide-react';
import { Link } from '../lib/router';

export type PesertaHubTab = 'peserta' | 'tahun' | 'info-prakerin';

interface PesertaHubLayoutProps {
  activeTab: PesertaHubTab;
  children: React.ReactNode;
}

const HUB_ITEMS: {
  id: PesertaHubTab;
  label: string;
  mobileLabel: string;
  description: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: 'peserta',
    label: 'Peserta PKL',
    mobileLabel: 'Peserta',
    description: 'Profil peserta aktif & alumni',
    to: '/peserta',
    icon: Users,
  },
  {
    id: 'tahun',
    label: 'Tahun',
    mobileLabel: 'Tahun',
    description: 'Direktori angkatan per tahun',
    to: '/tahun',
    icon: Calendar,
  },
  {
    id: 'info-prakerin',
    label: 'Info Prakerin',
    mobileLabel: 'Info PKL',
    description: 'Panduan jurusan & pendaftaran',
    to: '/info-prakerin',
    icon: ClipboardList,
  },
];

export function PesertaHubLayout({ activeTab, children }: PesertaHubLayoutProps) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10">
      <div className="flex flex-col lg:flex-row items-start gap-5 lg:gap-8">
        {/* Compact Mobile Segmented Switcher */}
        <nav
          aria-label="Pilihan bagian Peserta PKL"
          className="w-full lg:hidden grid grid-cols-3 gap-1.5 rounded-xl bg-[#FFFFFF] dark:bg-[#121826] border border-[#E2E8F0] dark:border-[#243047] p-1.5 sp-shadow-card"
        >
          {HUB_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = item.id === activeTab;
            return (
              <Link
                key={item.id}
                to={item.to}
                aria-current={isActive ? 'page' : undefined}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg min-h-[42px] px-2 text-xs transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[#D9231B] font-bold text-[#FFFFFF] shadow-xs'
                    : 'font-semibold text-[#475569] dark:text-[#CBD5E1] hover:bg-[#EEF2F9] dark:hover:bg-[#1A2235]'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{item.mobileLabel}</span>
              </Link>
            );
          })}
        </nav>

        {/* Desktop Vertical Sidebar */}
        <aside
          aria-label="Navigasi Peserta PKL, Tahun, dan Info Prakerin"
          className="hidden lg:block w-64 shrink-0 sticky top-24"
        >
          <div className="rounded-lg bg-[#FFFFFF] dark:bg-[#121826] border border-[#E2E8F0] dark:border-[#243047] p-3 sp-shadow-card">
            <p className="px-3 pt-1 pb-2.5 text-[11px] font-mono font-semibold uppercase tracking-[1.2px] text-[#64748B] dark:text-[#94A3B8] border-b border-[#E2E8F0] dark:border-[#243047]">
              Menu Peserta & Prakerin
            </p>

            <nav aria-label="Pilihan bagian Peserta PKL desktop" className="mt-2 flex flex-col gap-1">
              {HUB_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = item.id === activeTab;
                return (
                  <Link
                    key={item.id}
                    to={item.to}
                    aria-current={isActive ? 'page' : undefined}
                    className={`group flex items-center justify-between gap-3 rounded-md border-l-[3px] px-3 py-2.5 transition-all duration-150 ${
                      isActive
                        ? 'border-[#D9231B] bg-[#EEF2F9] dark:bg-[#1A2235] text-[#0F172A] dark:text-[#F8FAFC]'
                        : 'border-transparent text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F8FAFC] dark:hover:bg-[#1A2235]/60 hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
                    }`}
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <Icon
                        className={`mt-0.5 h-4 w-4 shrink-0 transition-colors ${
                          isActive
                            ? 'text-[#D9231B] dark:text-[#F87171]'
                            : 'text-[#64748B] dark:text-[#94A3B8] group-hover:text-[#252E78] dark:group-hover:text-[#8CA4FF]'
                        }`}
                      />
                      <div className="min-w-0">
                        <span
                          className={`block text-sm leading-snug ${
                            isActive ? 'font-bold' : 'font-semibold'
                          }`}
                        >
                          {item.label}
                        </span>
                        <span className="mt-0.5 block text-[11px] leading-tight text-[#64748B] dark:text-[#94A3B8]">
                          {item.description}
                        </span>
                      </div>
                    </div>
                    <ChevronRight
                      className={`h-4 w-4 shrink-0 transition-transform ${
                        isActive
                          ? 'text-[#D9231B] dark:text-[#F87171] translate-x-0.5'
                          : 'text-[#94A3B8] dark:text-[#64748B] opacity-0 group-hover:opacity-100'
                      }`}
                    />
                  </Link>
                );
              })}
            </nav>
          </div>
        </aside>

        <div className="w-full min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}

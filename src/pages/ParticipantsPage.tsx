import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, RotateCcw, Search, UserCheck, X } from 'lucide-react';
import { ParticipantCard } from '../components/ParticipantCard';
import { useToast } from '../components/Toast';
import { DIVISION_OPTIONS, getCurrentYear, getYearBatches, normalizeBatchYear } from '../data/mockInfo';
import { getWorksForProfile } from '../data/mockProfiles';
import { Link } from '../lib/router';
import { Division, ParticipantProfile, ParticipantStatus, Work } from '../types/prakerin';

interface ParticipantsPageProps {
  profiles: ParticipantProfile[];
  works: Work[];
  isSignedIn: boolean;
}

const DIVISIONS: ('Semua' | Division)[] = ['Semua', ...DIVISION_OPTIONS];

const STATUS_OPTIONS: ('Semua' | ParticipantStatus)[] = [
  'Semua',
  'Peserta Aktif',
  'Alumni',
];

export function ParticipantsPage({
  profiles,
  works,
  isSignedIn,
}: ParticipantsPageProps) {
  const { showToast } = useToast();
  const [query, setQuery] = useState('');
  const [selectedDivision, setSelectedDivision] = useState<'Semua' | Division>('Semua');
  const [selectedBatch, setSelectedBatch] = useState<string>('Semua');
  const [selectedStatus, setSelectedStatus] = useState<'Semua' | ParticipantStatus>('Semua');
  const currentYear = getCurrentYear();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const qParam = params.get('q');
    if (qParam) setQuery(qParam);
  }, []);

  const publicProfiles = useMemo(
    () => profiles.filter((p) => p.isPublic),
    [profiles]
  );

  const publishedWorks = useMemo(
    () => works.filter((w) => w.status === 'published'),
    [works]
  );

  const yearOptions = useMemo(
    () => getYearBatches({ works: publishedWorks, profiles: publicProfiles }),
    [publishedWorks, publicProfiles, currentYear]
  );

  const workCountByUid = useMemo(() => {
    const map = new Map<string, number>();
    for (const profile of publicProfiles) {
      map.set(profile.uid, getWorksForProfile(profile, publishedWorks).length);
    }
    return map;
  }, [publicProfiles, publishedWorks]);

  const filteredProfiles = useMemo(() => {
    const q = query.trim().toLowerCase();
    return publicProfiles.filter((p) => {
      if (selectedDivision !== 'Semua' && p.division !== selectedDivision) return false;
      if (selectedBatch !== 'Semua' && normalizeBatchYear(p.batchPeriod) !== selectedBatch) return false;
      if (selectedStatus !== 'Semua' && p.status !== selectedStatus) return false;
      if (!q) return true;

      return (
        p.fullName.toLowerCase().includes(q) ||
        p.school.toLowerCase().includes(q) ||
        p.major.toLowerCase().includes(q) ||
        p.roleTitle.toLowerCase().includes(q) ||
        p.bio.toLowerCase().includes(q) ||
        p.skills.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [publicProfiles, query, selectedDivision, selectedBatch, selectedStatus]);

  const hasActiveFilter =
    query.trim() !== '' ||
    selectedDivision !== 'Semua' ||
    selectedBatch !== 'Semua' ||
    selectedStatus !== 'Semua';

  const handleReset = () => {
    setQuery('');
    setSelectedDivision('Semua');
    setSelectedBatch('Semua');
    setSelectedStatus('Semua');
    showToast('Filter direktori peserta telah diatur ulang.', 'info');
  };

  return (
    <div className="min-w-0">
      <div className="border-b border-[#E2E8F0] dark:border-[#243047] pb-4 sm:pb-6 flex flex-col xl:flex-row xl:items-end xl:justify-between gap-4 sm:gap-6">
        <div>
          <p className="text-[11px] sm:text-xs font-mono font-medium text-[#C81E17] dark:text-[#F87171]">
            Direktori Orang · Peserta Aktif & Alumni Prakerin Clasnet
          </p>
          <h1 className="mt-1.5 sm:mt-2 font-display text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] sm:text-3xl">
            Profil Peserta & Alumni PKL
          </h1>
          <p className="mt-1.5 sm:mt-2 text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1] max-w-2xl">
            Kenali siswa SMK dan mahasiswa magang di balik karya-karya Clasnet—lengkap dengan asal sekolah, keahlian, pengalaman selama PKL, dan arsip proyek yang mereka bangun.
          </p>
        </div>

        <Link
          to={isSignedIn ? '/submit' : '/login'}
          className="inline-flex items-center justify-center gap-2 rounded-full border border-[#252E78]/35 dark:border-[#4C64E8]/50 bg-[#FFFFFF] dark:bg-[#121826] px-4 sm:px-5 py-2.5 text-xs font-bold uppercase tracking-[1.1px] sm:tracking-[1.2px] text-[#252E78] dark:text-[#8CA4FF] hover:bg-[#EEF2F9] dark:hover:bg-[#1A2235] transition-colors whitespace-nowrap shrink-0 self-start lg:self-auto"
        >
          <UserCheck className="h-4 w-4" />
          <span>{isSignedIn ? 'Lengkapi Profil Publik Saya' : 'Buat Profil Peserta'}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Filter Toolbar */}
      <div className="mt-4 sm:mt-6 rounded-lg bg-[#FFFFFF] dark:bg-[#121826] border border-[#E2E8F0] dark:border-[#243047] p-3.5 sm:p-5 space-y-3 sm:space-y-4 sp-shadow-card">
        <div className="grid grid-cols-1 gap-2.5 sm:gap-3 lg:grid-cols-12">
          <div className="lg:col-span-6 relative">
            <Search className="pointer-events-none absolute left-3.5 sm:left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B] dark:text-[#94A3B8]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama peserta, sekolah, atau keahlian..."
              aria-label="Cari peserta PKL"
              className="w-full rounded-full bg-[#EEF2F9] dark:bg-[#1A2235] py-2.5 pl-10 sm:pl-11 pr-9 text-sm text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] sp-input-inset focus:bg-[#FFFFFF] dark:focus:bg-[#121826] focus:outline-none focus:ring-2 focus:ring-[#252E78] dark:focus:ring-[#8CA4FF]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Hapus kata kunci"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5 lg:col-span-6 lg:gap-3">
            <div>
              <label htmlFor="filter-peserta-batch" className="sr-only">
                Pilih Tahun
              </label>
              <select
                id="filter-peserta-batch"
                value={selectedBatch}
                onChange={(e) => setSelectedBatch(e.target.value)}
                className="w-full rounded-full bg-[#EEF2F9] dark:bg-[#1A2235] px-3 sm:px-4 py-2.5 text-xs sm:text-sm text-[#0F172A] dark:text-[#F8FAFC] sp-input-inset focus:bg-[#FFFFFF] dark:focus:bg-[#121826] focus:outline-none focus:ring-2 focus:ring-[#252E78] dark:focus:ring-[#8CA4FF]"
              >
                <option value="Semua">Semua Tahun</option>
                {yearOptions.map((b) => (
                  <option key={b.period} value={b.period}>
                    Tahun {b.period}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filter-peserta-status" className="sr-only">
                Pilih Status Peserta
              </label>
              <select
                id="filter-peserta-status"
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value as 'Semua' | ParticipantStatus)}
                className="w-full rounded-full bg-[#EEF2F9] dark:bg-[#1A2235] px-3 sm:px-4 py-2.5 text-xs sm:text-sm text-[#0F172A] dark:text-[#F8FAFC] sp-input-inset focus:bg-[#FFFFFF] dark:focus:bg-[#121826] focus:outline-none focus:ring-2 focus:ring-[#252E78] dark:focus:ring-[#8CA4FF]"
              >
                {STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {st === 'Semua' ? 'Semua Status' : st}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:flex-wrap md:items-center md:justify-between gap-2.5 sm:gap-3 pt-2.5 border-t border-[#E2E8F0] dark:border-[#243047]">
          <div
            className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar md:flex-wrap pb-0.5 md:pb-0 -mx-0.5 px-0.5"
            role="group"
            aria-label="Filter divisi peserta"
          >
            {DIVISIONS.map((div) => {
              const active = selectedDivision === div;
              return (
                <button
                  key={div}
                  type="button"
                  onClick={() => setSelectedDivision(div)}
                  className={`rounded-full px-3.5 sm:px-4 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#D9231B] text-[#FFFFFF]'
                      : 'bg-[#EEF2F9] dark:bg-[#1A2235] text-[#334155] dark:text-[#CBD5E1] hover:bg-[#E5ECF8] dark:hover:bg-[#232E47] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
                  }`}
                >
                  {div}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between md:justify-end gap-4 text-xs text-[#64748B] dark:text-[#94A3B8]">
            <span className="tabular-nums">
              Menampilkan <strong className="text-[#0F172A] dark:text-[#F8FAFC]">{filteredProfiles.length}</strong> dari{' '}
              {publicProfiles.length} profil
            </span>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 font-bold text-[#C81E17] dark:text-[#F87171] hover:underline whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset Filter</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Grid or Empty State */}
      {filteredProfiles.length > 0 ? (
        <div className="mt-5 sm:mt-7 grid grid-cols-1 gap-4 sm:gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {filteredProfiles.map((profile) => (
            <ParticipantCard
              key={profile.uid}
              profile={profile}
              workCount={workCountByUid.get(profile.uid) ?? 0}
            />
          ))}
        </div>
      ) : (
        <div className="mt-8 rounded-lg bg-[#FFFFFF] dark:bg-[#121826] border border-[#E2E8F0] dark:border-[#243047] px-6 py-14 text-center sp-shadow-card">
          <Search className="mx-auto h-7 w-7 text-[#252E78] dark:text-[#8CA4FF]" />
          <h2 className="mt-4 font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Profil peserta tidak ditemukan
          </h2>
          <p className="mt-2 text-sm text-[#475569] dark:text-[#CBD5E1] max-w-md mx-auto">
            Coba kata kunci nama lain, pilih semua divisi, atau atur ulang filter yang aktif.
          </p>
          <button
            type="button"
            onClick={handleReset}
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#D9231B] px-6 py-2.5 text-xs font-bold uppercase tracking-[1.4px] text-[#FFFFFF] hover:bg-[#BE1E17] transition-colors"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Tampilkan Semua Peserta</span>
          </button>
        </div>
      )}
    </div>
  );
}

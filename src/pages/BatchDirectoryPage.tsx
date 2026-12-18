import { ArrowRight } from 'lucide-react';
import { WorkCard } from '../components/WorkCard';
import { getYearBatches, normalizeBatchYear } from '../data/mockInfo';
import { Link } from '../lib/router';
import { ParticipantProfile, Work } from '../types/prakerin';

interface BatchDirectoryPageProps {
  period?: string;
  works: Work[];
  profiles?: ParticipantProfile[];
}

export function BatchDirectoryPage({
  period,
  works,
  profiles = [],
}: BatchDirectoryPageProps) {
  const publishedWorks = works.filter((w) => w.status === 'published');
  const publicProfiles = profiles.filter((p) => p.isPublic);
  const yearBatches = getYearBatches({ works: publishedWorks, profiles: publicProfiles });
  const normalizedPeriod = period ? normalizeBatchYear(period) : undefined;
  const activeBatch = period
    ? yearBatches.find(
        (b) => b.period.toLowerCase() === normalizedPeriod?.toLowerCase()
      )
    : undefined;

  if (period && !activeBatch) {
    return (
      <div className="py-12 text-center">
        <h1 className="font-display text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
          Tahun angkatan tidak ditemukan
        </h1>
        <p className="mt-2 text-sm text-[#475569] dark:text-[#CBD5E1]">
          Tahun <span className="font-mono">{period}</span> belum tersedia dalam direktori.
        </p>
        <Link
          to="/tahun"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#D9231B] px-6 py-2.5 text-xs font-bold uppercase tracking-[1.4px] text-[#FFFFFF] hover:bg-[#BE1E17]"
        >
          Lihat Semua Tahun
        </Link>
      </div>
    );
  }

  const batchWorks = activeBatch
    ? publishedWorks.filter((w) => normalizeBatchYear(w.batchPeriod) === activeBatch.period)
    : [];

  return (
    <div className="min-w-0">
      <div className="border-b border-[#E2E8F0] dark:border-[#243047] pb-4 sm:pb-6">
        <p className="text-[11px] sm:text-xs font-mono font-medium text-[#C81E17] dark:text-[#F87171]">
          Direktori Angkatan · Pengelompokan Per Tahun
        </p>
        <h1 className="mt-1.5 sm:mt-2 font-display text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] sm:text-3xl">
          {activeBatch ? `Tahun ${activeBatch.period} — ${activeBatch.label}` : 'Direktori Tahun Prakerin'}
        </h1>
        <p className="mt-1.5 sm:mt-2 text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1] max-w-2xl">
          {activeBatch
            ? activeBatch.highlight
            : 'Rekap jumlah peserta, sekolah/kampus mitra, dan daftar karya terdokumentasi per tahun pelaksanaan Prakerin di Clasnet.'}
        </p>
      </div>

      {/* Year Quick Switcher */}
      <div className="mt-4 sm:mt-6 flex items-center gap-2 overflow-x-auto no-scrollbar sm:flex-wrap pb-0.5 sm:pb-0">
        <Link
          to="/tahun"
          className={`rounded-full px-4 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
            !activeBatch
              ? 'bg-[#D9231B] text-[#FFFFFF]'
              : 'bg-[#EEF2F9] dark:bg-[#1A2235] text-[#334155] dark:text-[#CBD5E1] hover:bg-[#E5ECF8] dark:hover:bg-[#232E47] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
          }`}
        >
          Semua Tahun
        </Link>
        {yearBatches.map((b) => {
          const isCurrent = activeBatch?.period === b.period;
          return (
            <Link
              key={b.period}
              to={`/tahun/${b.period}`}
              className={`rounded-full px-4 py-2 text-xs font-bold font-mono transition-colors whitespace-nowrap shrink-0 ${
                isCurrent
                  ? 'bg-[#D9231B] text-[#FFFFFF]'
                  : 'bg-[#EEF2F9] dark:bg-[#1A2235] text-[#334155] dark:text-[#CBD5E1] hover:bg-[#E5ECF8] dark:hover:bg-[#232E47] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
              }`}
            >
              {b.period}
            </Link>
          );
        })}
      </div>

      {activeBatch ? (
        <div className="mt-5 sm:mt-8 space-y-6 sm:space-y-8">
          <div className="grid grid-cols-2 divide-x divide-y divide-[#E2E8F0] dark:divide-[#243047] rounded-lg bg-[#FFFFFF] dark:bg-[#121826] border border-[#E2E8F0] dark:border-[#243047] sm:grid-cols-4 sm:divide-y-0 sp-shadow-card">
            <div className="px-3.5 py-3.5 sm:px-5 sm:py-4">
              <p className="text-[11px] sm:text-xs text-[#64748B] dark:text-[#94A3B8]">Periode</p>
              <p className="mt-1 font-display text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                {activeBatch.dateRange}
              </p>
            </div>
            <div className="px-3.5 py-3.5 sm:px-5 sm:py-4">
              <p className="text-[11px] sm:text-xs text-[#64748B] dark:text-[#94A3B8]">Peserta</p>
              <p className="mt-1 font-display text-xl sm:text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                {activeBatch.participantCount}
              </p>
            </div>
            <div className="px-3.5 py-3.5 sm:px-5 sm:py-4">
              <p className="text-[11px] sm:text-xs text-[#64748B] dark:text-[#94A3B8]">Sekolah Mitra</p>
              <p className="mt-1 font-display text-xl sm:text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                {activeBatch.partnerSchoolsCount}
              </p>
            </div>
            <div className="px-3.5 py-3.5 sm:px-5 sm:py-4">
              <p className="text-[11px] sm:text-xs text-[#64748B] dark:text-[#94A3B8]">Karya Terbit</p>
              <p className="mt-1 font-display text-xl sm:text-2xl font-bold text-[#252E78] dark:text-[#8CA4FF] tabular-nums">
                {batchWorks.length}
              </p>
            </div>
          </div>

          {batchWorks.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 sm:gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {batchWorks.map((work) => (
                <WorkCard key={work.id} work={work} />
              ))}
            </div>
          ) : (
            <div className="rounded-lg bg-[#FFFFFF] dark:bg-[#121826] border border-[#E2E8F0] dark:border-[#243047] px-5 py-10 sm:px-6 sm:py-12 text-center sp-shadow-card">
              <p className="font-display text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Belum ada karya terpublikasi pada tahun {activeBatch.period}
              </p>
              <p className="mt-1.5 text-sm text-[#475569] dark:text-[#CBD5E1]">
                Unggah karya pertama pada tahun ini melalui beranda upload setelah masuk akun.
              </p>
            </div>
          )}
        </div>
      ) : (
        <div className="mt-5 sm:mt-8 grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2">
          {yearBatches.map((batch) => {
            const count = publishedWorks.filter(
              (w) => normalizeBatchYear(w.batchPeriod) === batch.period
            ).length;
            return (
              <Link
                key={batch.period}
                to={`/tahun/${batch.period}`}
                className="group flex flex-col justify-between rounded-lg bg-[#FFFFFF] dark:bg-[#121826] border border-[#E2E8F0] dark:border-[#243047] p-4 sm:p-6 sp-shadow-card transition-all duration-200 hover:border-[#252E78]/35 dark:hover:border-[#8CA4FF]/45 hover:shadow-[0_10px_24px_rgba(37,46,120,0.08)] dark:hover:shadow-[0_10px_24px_rgba(0,0,0,0.45)]"
              >
                <div>
                  <div className="flex items-center justify-between gap-3 text-xs text-[#64748B] dark:text-[#94A3B8]">
                    <span className="font-mono font-bold text-[#252E78] dark:text-[#8CA4FF]">{batch.period}</span>
                    <span>
                      {batch.dateRange} · {batch.status}
                    </span>
                  </div>

                  <h2 className="mt-2 font-display text-lg sm:text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC] group-hover:text-[#D9231B] dark:group-hover:text-[#F87171] transition-colors">
                    {batch.label}
                  </h2>

                  <p className="mt-1.5 sm:mt-2 text-sm leading-relaxed text-[#475569] dark:text-[#CBD5E1]">
                    {batch.highlight}
                  </p>
                </div>

                <div className="mt-4 sm:mt-6 flex items-center justify-between border-t border-[#E2E8F0] dark:border-[#243047] pt-3.5 sm:pt-4 text-xs text-[#64748B] dark:text-[#94A3B8]">
                  <div className="flex items-center gap-3 tabular-nums">
                    <span>
                      <strong className="text-[#0F172A] dark:text-[#F8FAFC]">{batch.participantCount}</strong> Peserta
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      <strong className="text-[#0F172A] dark:text-[#F8FAFC]">{count}</strong> Karya
                    </span>
                  </div>

                  <span className="inline-flex items-center gap-1 font-bold text-[#252E78] dark:text-[#8CA4FF] group-hover:text-[#D9231B] dark:group-hover:text-[#F87171]">
                    <span>Buka Tahun</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

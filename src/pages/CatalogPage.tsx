import { useMemo, useState } from 'react';
import { RotateCcw, Search, X } from 'lucide-react';
import { useToast } from '../components/Toast';
import { WorkCard } from '../components/WorkCard';
import { DIVISION_OPTIONS, getCurrentYear, getYearBatches, normalizeBatchYear } from '../data/mockInfo';
import { Division, Work } from '../types/prakerin';

interface CatalogPageProps {
  works: Work[];
}

const DIVISIONS: ('Semua' | Division)[] = ['Semua', ...DIVISION_OPTIONS];

export function CatalogPage({ works }: CatalogPageProps) {
  const { showToast } = useToast();
  const [query, setQuery] = useState('');
  const [selectedDivision, setSelectedDivision] = useState<'Semua' | Division>('Semua');
  const [selectedBatch, setSelectedBatch] = useState<string>('Semua');
  const [selectedSchool, setSelectedSchool] = useState<string>('Semua');
  const currentYear = getCurrentYear();

  const publishedWorks = useMemo(
    () => works.filter((w) => w.status === 'published'),
    [works]
  );

  const yearOptions = useMemo(
    () => getYearBatches({ works: publishedWorks }),
    [publishedWorks, currentYear]
  );

  const schoolOptions = useMemo(() => {
    const set = new Set(publishedWorks.map((w) => w.school));
    return ['Semua', ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  }, [publishedWorks]);

  const filteredWorks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return publishedWorks.filter((w) => {
      if (selectedDivision !== 'Semua' && w.division !== selectedDivision) {
        return false;
      }
      if (selectedBatch !== 'Semua' && normalizeBatchYear(w.batchPeriod) !== selectedBatch) {
        return false;
      }
      if (selectedSchool !== 'Semua' && w.school !== selectedSchool) {
        return false;
      }
      if (!q) return true;

      const matchTitle = w.title.toLowerCase().includes(q);
      const matchSummary = w.summary.toLowerCase().includes(q);
      const matchMember = w.members.some((m) => m.name.toLowerCase().includes(q));
      const matchTech = w.technologies.some((t) => t.toLowerCase().includes(q));
      const matchSchool = w.school.toLowerCase().includes(q);
      return matchTitle || matchSummary || matchMember || matchTech || matchSchool;
    });
  }, [publishedWorks, query, selectedDivision, selectedBatch, selectedSchool]);

  const hasActiveFilter =
    query.trim() !== '' ||
    selectedDivision !== 'Semua' ||
    selectedBatch !== 'Semua' ||
    selectedSchool !== 'Semua';

  const handleReset = () => {
    setQuery('');
    setSelectedDivision('Semua');
    setSelectedBatch('Semua');
    setSelectedSchool('Semua');
    showToast('Filter katalog telah diatur ulang.', 'info');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10">
      <div className="border-b border-[#E2E8F0] dark:border-[#243047] pb-4 sm:pb-6">
        <p className="text-[11px] sm:text-xs font-mono font-medium text-[#C81E17] dark:text-[#F87171]">
          Katalog Publik · Arsip Proyek Prakerin Clasnet
        </p>
        <h1 className="mt-1.5 sm:mt-2 font-display text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] sm:text-3xl">
          Katalog Karya PKL & Magang
        </h1>
        <p className="mt-1.5 sm:mt-2 text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1] max-w-2xl">
          Cari proyek berdasarkan judul, nama peserta, atau teknologi yang digunakan. Saring menurut divisi, tahun angkatan, dan asal sekolah atau kampus mitra.
        </p>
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
              placeholder="Cari judul karya, peserta, atau teknologi..."
              aria-label="Cari karya PKL"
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
              <label htmlFor="filter-batch" className="sr-only">
                Pilih Tahun
              </label>
              <select
                id="filter-batch"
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
              <label htmlFor="filter-school" className="sr-only">
                Pilih Sekolah atau Kampus
              </label>
              <select
                id="filter-school"
                value={selectedSchool}
                onChange={(e) => setSelectedSchool(e.target.value)}
                className="w-full rounded-full bg-[#EEF2F9] dark:bg-[#1A2235] px-3 sm:px-4 py-2.5 text-xs sm:text-sm text-[#0F172A] dark:text-[#F8FAFC] sp-input-inset focus:bg-[#FFFFFF] dark:focus:bg-[#121826] focus:outline-none focus:ring-2 focus:ring-[#252E78] dark:focus:ring-[#8CA4FF]"
              >
                {schoolOptions.map((s) => (
                  <option key={s} value={s}>
                    {s === 'Semua' ? 'Semua Sekolah' : s}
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
            aria-label="Filter divisi"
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
              Menampilkan <strong className="text-[#0F172A] dark:text-[#F8FAFC]">{filteredWorks.length}</strong> dari{' '}
              {publishedWorks.length} karya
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

      {/* Uniform Card Grid or Empty State */}
      {filteredWorks.length > 0 ? (
        <div className="mt-5 sm:mt-7 grid grid-cols-1 gap-4 sm:gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredWorks.map((work) => (
            <WorkCard key={work.id} work={work} />
          ))}
        </div>
      ) : (
        <div className="mt-8 rounded-lg bg-[#FFFFFF] dark:bg-[#121826] border border-[#E2E8F0] dark:border-[#243047] px-6 py-14 text-center sp-shadow-card">
          <Search className="mx-auto h-7 w-7 text-[#252E78] dark:text-[#8CA4FF]" />
          <h2 className="mt-4 font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Tidak ada karya yang sesuai filter
          </h2>
          <p className="mt-2 text-sm text-[#475569] dark:text-[#CBD5E1] max-w-md mx-auto">
            Coba gunakan kata kunci lain, perluas pilihan tahun angkatan, atau atur ulang seluruh kriteria filter.
          </p>
          <button
            type="button"
            onClick={handleReset}
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#D9231B] px-6 py-2.5 text-xs font-bold uppercase tracking-[1.4px] text-[#FFFFFF] hover:bg-[#BE1E17] transition-colors"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Tampilkan Semua Karya</span>
          </button>
        </div>
      )}
    </div>
  );
}

import { ArrowRight } from 'lucide-react';
import { ParticipantCard } from '../components/ParticipantCard';
import { WorkCard } from '../components/WorkCard';
import { getCurrentYear, getYearBatches } from '../data/mockInfo';
import { getWorksForProfile } from '../data/mockProfiles';
import { Link } from '../lib/router';
import { ParticipantProfile, Work } from '../types/prakerin';

interface HomePageProps {
  works: Work[];
  profiles: ParticipantProfile[];
}

export function HomePage({ works, profiles }: HomePageProps) {
  const publishedWorks = works.filter((w) => w.status === 'published');
  const featuredWorks = publishedWorks.filter((w) => w.featured).slice(0, 6);
  const displayWorks =
    featuredWorks.length >= 3 ? featuredWorks : publishedWorks.slice(0, 6);

  const uniqueSchoolsCount = new Set(
    publishedWorks.map((w) => w.school.trim().toLowerCase()).filter(Boolean)
  ).size;
  const yearBatches = getYearBatches({ works: publishedWorks, profiles });
  const currentYear = getCurrentYear();
  const oldestYear = yearBatches[yearBatches.length - 1]?.year ?? currentYear;
  const newestYear = yearBatches[0]?.year ?? currentYear;

  const publicProfiles = profiles.filter((p) => p.isPublic);
  const featuredProfiles = [
    ...publicProfiles.filter((p) => Boolean(p.avatarUrl)),
    ...publicProfiles.filter((p) => !p.avatarUrl),
  ].slice(0, 6);

  return (
    <div>
      {/* Top Hero & Stat Strip */}
      <section className="border-b border-[#E2E8F0] dark:border-[#243047] bg-gradient-to-b from-[#FFFFFF]/75 to-transparent dark:from-[#121826]/70 dark:to-transparent">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-14 lg:py-20">
          <div className="grid grid-cols-1 items-center gap-7 sm:gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="font-mono text-[11px] sm:text-xs font-medium tracking-wide text-[#C81E17] dark:text-[#F87171]">
                Clasnet Group · Portal Dokumentasi Prakerin
              </p>

              <h1 className="mt-2.5 sm:mt-4 font-display text-[1.65rem] leading-[1.2] font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] sm:text-4xl lg:text-[2.65rem] lg:leading-[1.15]">
                Dokumentasi Karya Nyata Peserta Prakerin Clasnet
              </h1>

              <p className="mt-3 sm:mt-5 text-sm sm:text-base leading-relaxed text-[#475569] dark:text-[#CBD5E1] max-w-lg">
                Arsip proyek software, jaringan, desain, dan multimedia dari peserta PKL & magang di Clasnet.
              </p>

              <div className="mt-6 sm:mt-8 grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3.5">
                <Link
                  to="/karya"
                  className="inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-full bg-[#D9231B] px-4 py-3 sm:px-6 text-[11px] sm:text-xs font-bold uppercase tracking-[1px] sm:tracking-[1.4px] text-[#FFFFFF] transition-all duration-150 hover:bg-[#BE1E17] hover:scale-[1.02] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#252E78]"
                >
                  <span>Jelajahi Karya</span>
                  <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </Link>
                <Link
                  to="/info-prakerin"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-[#252E78]/35 dark:border-[#4C64E8]/50 bg-[#FFFFFF] dark:bg-[#121826] px-4 py-3 sm:px-6 text-[11px] sm:text-xs font-bold uppercase tracking-[1px] sm:tracking-[1.4px] text-[#252E78] dark:text-[#8CA4FF] transition-colors duration-150 hover:border-[#252E78] dark:hover:border-[#8CA4FF] hover:bg-[#EEF2F9] dark:hover:bg-[#1A2235] whitespace-nowrap shrink-0"
                >
                  Info Prakerin
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="aspect-[16/9] w-full overflow-hidden rounded-lg bg-[#EEF2F9] dark:bg-[#1A2235] sp-shadow-heavy">
                <img
                  src="/src/assets/images/clasnet_building_angled_1797582950807.jpg"
                  alt="Bangunan kantor Clasnet Group tampak samping untuk program Prakerin dan PKL"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-center"
                />
              </div>
            </div>
          </div>

          {/* Clean Stat Cards — single crisp 3-col strip on mobile & desktop */}
          <div className="mt-8 sm:mt-14 grid grid-cols-3 divide-x divide-[#E2E8F0] dark:divide-[#243047] rounded-lg bg-[#FFFFFF] dark:bg-[#121826] border border-[#E2E8F0] dark:border-[#243047] sp-shadow-card">
            <div className="px-2.5 py-4 sm:px-6 sm:py-6 text-center sm:text-left">
              <p className="font-mono text-2xl sm:text-4xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                {publishedWorks.length}
              </p>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm font-medium leading-tight text-[#475569] dark:text-[#CBD5E1]">
                Karya Terbit
              </p>
            </div>
            <div className="px-2.5 py-4 sm:px-6 sm:py-6 text-center sm:text-left">
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-center sm:justify-start gap-0.5 sm:gap-2.5">
                <p className="font-mono text-2xl sm:text-4xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                  {yearBatches.length}
                </p>
                <span className="hidden sm:inline font-mono text-xs font-medium text-[#252E78] dark:text-[#8CA4FF]">
                  {oldestYear}–{newestYear}
                </span>
              </div>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm font-medium leading-tight text-[#475569] dark:text-[#CBD5E1]">
                <span className="sm:hidden">Angkatan</span>
                <span className="hidden sm:inline">Tahun Angkatan</span>
              </p>
            </div>
            <div className="px-2.5 py-4 sm:px-6 sm:py-6 text-center sm:text-left">
              <p className="font-mono text-2xl sm:text-4xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                {uniqueSchoolsCount}
              </p>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm font-medium leading-tight text-[#475569] dark:text-[#CBD5E1]">
                <span className="sm:hidden">Sekolah Mitra</span>
                <span className="hidden sm:inline">Sekolah & Kampus Mitra</span>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Karya Pilihan Peserta PKL */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16 lg:py-20">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
            Karya Pilihan Peserta PKL
          </h2>
          <Link
            to="/karya"
            className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold uppercase tracking-[1.2px] sm:tracking-[1.4px] text-[#252E78] dark:text-[#8CA4FF] hover:text-[#D9231B] dark:hover:text-[#F87171] transition-colors whitespace-nowrap shrink-0"
          >
            <span>Lihat Semua</span>
            <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </Link>
        </div>

        <div className="mt-5 sm:mt-8 grid grid-cols-1 gap-4 sm:gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {displayWorks.map((work, idx) => (
            <div key={work.id} className={idx >= 4 ? 'hidden sm:block' : undefined}>
              <WorkCard work={work} />
            </div>
          ))}
        </div>
      </section>

      {/* Profil Peserta & Alumni PKL Clasnet */}
      <section className="border-t border-[#E2E8F0] dark:border-[#243047] bg-[#FFFFFF]/55 dark:bg-[#121826]/45">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16 lg:py-20">
          <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
                Peserta & Alumni PKL Clasnet
              </h2>
              <p className="mt-1 sm:mt-1.5 text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1]">
                Kenali talenta siswa SMK dan mahasiswa magang yang pernah berkarya di Clasnet.
              </p>
            </div>
            <Link
              to="/peserta"
              className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold uppercase tracking-[1.2px] sm:tracking-[1.4px] text-[#252E78] dark:text-[#8CA4FF] hover:text-[#D9231B] dark:hover:text-[#F87171] transition-colors whitespace-nowrap shrink-0"
            >
              <span>Lihat Semua Peserta</span>
              <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </Link>
          </div>

          <div className="mt-5 sm:mt-8 grid grid-cols-1 gap-4 sm:gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featuredProfiles.map((profile, idx) => (
              <div key={profile.uid} className={idx >= 4 ? 'hidden sm:block' : undefined}>
                <ParticipantCard
                  profile={profile}
                  workCount={getWorksForProfile(profile, publishedWorks).length}
                />
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

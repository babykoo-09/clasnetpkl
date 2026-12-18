import { useState } from 'react';
import {
  ArrowLeft,
  ExternalLink,
  FileDown,
  GraduationCap,
  Quote,
  UploadCloud,
} from 'lucide-react';
import { ParticipantAvatar } from '../components/ParticipantAvatar';
import { PortfolioDownloadModal } from '../components/PortfolioDownloadModal';
import { WorkCard } from '../components/WorkCard';
import { getWorksForProfile } from '../data/mockProfiles';
import { isSafeHttpUrl } from '../lib/firebaseWorks';
import { Link } from '../lib/router';
import { ParticipantProfile, PrakerinProgramInfo, Work } from '../types/prakerin';

interface ParticipantDetailPageProps {
  slug: string;
  profiles: ParticipantProfile[];
  works: Work[];
  currentUserUid?: string | null;
  programInfo?: PrakerinProgramInfo;
}

export function ParticipantDetailPage({
  slug,
  profiles,
  works,
  currentUserUid,
  programInfo,
}: ParticipantDetailPageProps) {
  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const profile = profiles.find((p) => p.slug === slug);

  if (!profile) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
          Profil peserta tidak ditemukan
        </h1>
        <p className="mt-2 text-sm text-[#475569] dark:text-[#CBD5E1]">
          Tautan profil mungkin telah berubah atau peserta belum mempublikasikan profilnya.
        </p>
        <Link
          to="/peserta"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#D9231B] px-6 py-2.5 text-xs font-bold uppercase tracking-[1.4px] text-[#FFFFFF] hover:bg-[#BE1E17]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali ke Direktori Peserta</span>
        </Link>
      </div>
    );
  }

  const publishedWorks = works.filter((w) => w.status === 'published');
  const participantWorks = getWorksForProfile(profile, publishedWorks);
  const isOwnProfile = Boolean(currentUserUid && currentUserUid === profile.uid);

  const externalLinks = [
    { label: 'GitHub', url: profile.githubUrl },
    { label: 'LinkedIn', url: profile.linkedinUrl },
    { label: 'Portofolio', url: profile.portfolioUrl },
  ].filter((item) => item.url && isSafeHttpUrl(item.url));

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10 space-y-6 sm:space-y-10">
      <div>
        <Link
          to="/peserta"
          className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[1.4px] text-[#475569] dark:text-[#CBD5E1] hover:text-[#252E78] dark:hover:text-[#8CA4FF] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali ke Direktori Peserta</span>
        </Link>
      </div>

      {/* Hero Profile Card */}
      <section className="rounded-lg bg-[#FFFFFF] dark:bg-[#121826] border border-[#E2E8F0] dark:border-[#243047] p-4 sm:p-8 sp-shadow-heavy">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-5 sm:gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6">
            <ParticipantAvatar
              name={profile.fullName}
              avatarUrl={profile.avatarUrl}
              division={profile.division}
              sizeClass="h-20 w-20 sm:h-28 sm:w-28"
              textClass="text-xl sm:text-2xl"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
                <span className="font-bold text-[#C81E17] dark:text-[#F87171]">
                  {profile.division}
                </span>
                <span aria-hidden="true">·</span>
                <Link
                  to={`/tahun/${profile.batchPeriod}`}
                  className="font-mono hover:text-[#252E78] dark:hover:text-[#8CA4FF] underline underline-offset-4"
                >
                  Tahun {profile.batchPeriod}
                </Link>
                <span aria-hidden="true">·</span>
                <span
                  className={
                    profile.status === 'Peserta Aktif'
                      ? 'font-semibold text-[#15803D] dark:text-[#4ADE80]'
                      : 'font-medium'
                  }
                >
                  {profile.status}
                </span>
              </div>

              <h1 className="mt-1.5 sm:mt-2 font-display text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] sm:text-3xl">
                {profile.fullName}
              </h1>
              <p className="mt-1 text-sm sm:text-base font-medium text-[#252E78] dark:text-[#8CA4FF]">
                {profile.roleTitle}
              </p>

              <div className="mt-2 sm:mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1]">
                <span className="inline-flex items-center gap-1.5">
                  <GraduationCap className="h-4 w-4 text-[#64748B] dark:text-[#94A3B8]" />
                  <span>{profile.school}</span>
                </span>
                <span aria-hidden="true" className="text-[#CBD5E1] dark:text-[#334155]">
                  ·
                </span>
                <span>{profile.major}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 md:justify-end">
            {externalLinks.map((link) => (
              <a
                key={link.label}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF2F9] dark:bg-[#1A2235] border border-[#E2E8F0] dark:border-[#243047] px-3.5 sm:px-4 py-2 text-xs font-bold uppercase tracking-[1.1px] text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#E5ECF8] dark:hover:bg-[#232E47] transition-colors"
              >
                <span>{link.label}</span>
                <ExternalLink className="h-3.5 w-3.5 text-[#252E78] dark:text-[#8CA4FF]" />
              </a>
            ))}
            <button
              type="button"
              onClick={() => setPdfModalOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#252E78] px-4 py-2 text-xs font-bold uppercase tracking-[1.1px] text-[#FFFFFF] hover:bg-[#1D2460] transition-colors w-full sm:w-auto"
            >
              <FileDown className="h-3.5 w-3.5" />
              <span>Download Portofolio PDF</span>
            </button>
            {isOwnProfile && (
              <Link
                to="/submit"
                className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#D9231B] px-4 py-2 text-xs font-bold uppercase tracking-[1.1px] text-[#FFFFFF] hover:bg-[#BE1E17] transition-colors w-full sm:w-auto"
              >
                <span>Edit Profil Saya</span>
              </Link>
            )}
          </div>
        </div>

        {/* Bio, Quote & Skills */}
        <div className="mt-8 grid grid-cols-1 gap-8 border-t border-[#E2E8F0] dark:border-[#243047] pt-6 lg:grid-cols-12">
          <div className="lg:col-span-8 space-y-5">
            <div>
              <h2 className="text-xs font-bold uppercase tracking-[1.4px] text-[#64748B] dark:text-[#94A3B8]">
                Tentang & Peran Selama PKL di Clasnet
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[#334155] dark:text-[#CBD5E1]">
                {profile.bio}
              </p>
            </div>

            {profile.quote && (
              <div className="rounded-lg bg-[#F8FAFC] dark:bg-[#161E2E] border border-[#E2E8F0] dark:border-[#243047] p-4 sm:p-5">
                <div className="flex items-start gap-3">
                  <Quote className="h-5 w-5 shrink-0 text-[#C81E17] dark:text-[#F87171] mt-0.5" />
                  <div>
                    <p className="text-sm italic leading-relaxed text-[#0F172A] dark:text-[#F8FAFC]">
                      "{profile.quote}"
                    </p>
                    <p className="mt-2 text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">
                      Kesan selama Prakerin · {profile.fullName}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-4 space-y-5">
            <div className="rounded-lg bg-[#F8FAFC] dark:bg-[#161E2E] border border-[#E2E8F0] dark:border-[#243047] p-5">
              <h2 className="text-xs font-bold uppercase tracking-[1.4px] text-[#64748B] dark:text-[#94A3B8]">
                Keahlian & Teknologi
              </h2>
              <p className="mt-2.5 font-mono text-sm font-medium leading-relaxed text-[#252E78] dark:text-[#8CA4FF]">
                {profile.skills.join(' · ')}
              </p>
              <div className="mt-5 border-t border-[#E2E8F0] dark:border-[#243047] pt-4 flex items-center justify-between text-xs text-[#64748B] dark:text-[#94A3B8]">
                <span>Karya Terarsip</span>
                <span className="font-mono text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                  {participantWorks.length}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Works by this participant */}
      <section>
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] sm:text-2xl">
            Karya yang Dibangun oleh {profile.fullName.split(' ')[0]}
          </h2>
          <span className="font-mono text-xs font-medium text-[#252E78] dark:text-[#8CA4FF] tabular-nums">
            {participantWorks.length} proyek
          </span>
        </div>

        {participantWorks.length > 0 ? (
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {participantWorks.map((work) => (
              <WorkCard key={work.id} work={work} />
            ))}
          </div>
        ) : (
          <div className="mt-6 rounded-lg bg-[#FFFFFF] dark:bg-[#121826] border border-[#E2E8F0] dark:border-[#243047] px-6 py-12 text-center sp-shadow-card">
            <UploadCloud className="mx-auto h-7 w-7 text-[#252E78] dark:text-[#8CA4FF]" />
            <p className="mt-3 font-display text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Belum ada karya tertaut ke profil ini
            </p>
            <p className="mt-1.5 text-sm text-[#475569] dark:text-[#CBD5E1]">
              {isOwnProfile
                ? 'Unggah karya pertama Anda di Beranda Upload Karya agar tampil di halaman profil ini.'
                : 'Peserta ini belum mempublikasikan proyek ke katalog portal.'}
            </p>
            {isOwnProfile && (
              <Link
                to="/submit"
                className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#D9231B] px-6 py-2.5 text-xs font-bold uppercase tracking-[1.3px] text-[#FFFFFF] hover:bg-[#BE1E17]"
              >
                Upload Karya Sekarang
              </Link>
            )}
          </div>
        )}
      </section>

      <PortfolioDownloadModal
        open={pdfModalOpen}
        onClose={() => setPdfModalOpen(false)}
        profile={profile}
        works={participantWorks}
        programInfo={programInfo}
      />
    </div>
  );
}

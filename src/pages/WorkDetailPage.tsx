import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowUpRight, ExternalLink, Maximize2, X } from 'lucide-react';
import { ParticipantAvatar } from '../components/ParticipantAvatar';
import { WorkVisual } from '../components/WorkVisual';
import { findProfileForMemberName } from '../data/mockProfiles';
import { isSafeHttpUrl } from '../lib/firebaseWorks';
import { Link } from '../lib/router';
import { ParticipantProfile, Work } from '../types/prakerin';

interface WorkDetailPageProps {
  slug: string;
  works: Work[];
  profiles?: ParticipantProfile[];
}

export function WorkDetailPage({ slug, works, profiles = [] }: WorkDetailPageProps) {
  const work = works.find((w) => w.slug === slug);
  const [selectedGalleryIdx, setSelectedGalleryIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    setSelectedGalleryIdx(0);
    setLightboxOpen(false);
  }, [slug]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxOpen]);

  if (!work) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
          Karya tidak ditemukan
        </h1>
        <p className="mt-2 text-sm text-[#475569] dark:text-[#CBD5E1]">
          Tautan karya mungkin telah berubah atau karya telah dihapus oleh pemiliknya.
        </p>
        <Link
          to="/karya"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#D9231B] px-6 py-2.5 text-xs font-bold uppercase tracking-[1.4px] text-[#FFFFFF] hover:bg-[#BE1E17]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali ke Katalog Karya</span>
        </Link>
      </div>
    );
  }

  const gallery =
    work.galleryImages.length > 0
      ? work.galleryImages
      : work.coverImage
        ? [work.coverImage]
        : [];
  const activeImage = gallery[selectedGalleryIdx] || '';

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10">
      <Link
        to="/karya"
        className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[1.4px] text-[#475569] dark:text-[#CBD5E1] hover:text-[#252E78] dark:hover:text-[#8CA4FF] transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Kembali ke Katalog</span>
      </Link>

      {/* Project Header */}
      <header className="mt-4 sm:mt-6 border-b border-[#E2E8F0] dark:border-[#243047] pb-4 sm:pb-6">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
          <span className="font-bold text-[#C81E17] dark:text-[#F87171]">{work.division}</span>
          <span aria-hidden="true">·</span>
          <Link
            to={`/tahun/${work.batchPeriod}`}
            className="font-mono hover:text-[#252E78] dark:hover:text-[#8CA4FF] underline underline-offset-4"
          >
            Tahun {work.batchPeriod}
          </Link>
          <span aria-hidden="true">·</span>
          <span>{work.school}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">Terbit {work.publishedAt}</span>
        </div>

        <h1 className="mt-2 sm:mt-3 font-display text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] sm:text-3xl max-w-4xl">
          {work.title}
        </h1>
        <p className="mt-2 sm:mt-3 text-sm sm:text-base leading-relaxed text-[#475569] dark:text-[#CBD5E1] max-w-3xl">
          {work.summary}
        </p>
      </header>

      <div className="mt-6 sm:mt-8 grid grid-cols-1 gap-6 sm:gap-8 lg:grid-cols-12">
        {/* Main Column */}
        <div className="lg:col-span-8 space-y-6 sm:space-y-8">
          <div>
            <div className="relative group overflow-hidden rounded-lg bg-[#FFFFFF] dark:bg-[#121826] border border-[#E2E8F0] dark:border-[#243047] sp-shadow-heavy">
              <WorkVisual
                imageSrc={activeImage}
                title={work.title}
                division={work.division}
                preset={work.visualPreset}
                aspectClass="aspect-[16/10]"
              />
              {activeImage && (
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  aria-label="Perbesar gambar proyek"
                  className="absolute bottom-4 right-4 inline-flex items-center gap-1.5 rounded-full bg-[#FFFFFF]/95 dark:bg-[#121826]/95 border border-[#E2E8F0] dark:border-[#243047] px-4 py-2 text-xs font-bold uppercase tracking-[1.2px] text-[#0F172A] dark:text-[#F8FAFC] shadow-md hover:bg-[#D9231B] dark:hover:bg-[#D9231B] hover:border-[#D9231B] hover:text-[#FFFFFF] transition-colors"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                  <span>Perbesar</span>
                </button>
              )}
            </div>

            {gallery.length > 1 && (
              <div className="mt-3 flex items-center gap-3 overflow-x-auto pb-1">
                {gallery.map((img, idx) => (
                  <button
                    key={`gallery-${idx}`}
                    type="button"
                    onClick={() => setSelectedGalleryIdx(idx)}
                    className={`relative h-16 w-24 shrink-0 overflow-hidden rounded-md border transition-all ${
                      selectedGalleryIdx === idx
                        ? 'ring-2 ring-[#D9231B] border-[#D9231B]'
                        : 'border-[#E2E8F0] dark:border-[#243047] opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={img}
                      alt={`${work.title} tangkapan layar ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          <section className="rounded-lg bg-[#FFFFFF] dark:bg-[#121826] border border-[#E2E8F0] dark:border-[#243047] p-4 sm:p-6 space-y-5 sm:space-y-6 sp-shadow-card">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Latar Belakang Masalah
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#334155] dark:text-[#CBD5E1]">
                {work.problemBackground}
              </p>
            </div>

            <div className="border-t border-[#E2E8F0] dark:border-[#243047] pt-5">
              <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Solusi & Implementasi
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#334155] dark:text-[#CBD5E1]">
                {work.solutionOverview}
              </p>
            </div>

            <div className="border-t border-[#E2E8F0] dark:border-[#243047] pt-5">
              <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Teknologi & Perangkat yang Digunakan
              </h2>
              <p className="mt-2 font-mono text-sm font-medium text-[#252E78] dark:text-[#8CA4FF] leading-relaxed">
                {work.technologies.join(' · ')}
              </p>
            </div>
          </section>
        </div>

        {/* Sidebar */}
        <aside className="lg:col-span-4 space-y-5 sm:space-y-6">
          <div className="rounded-lg bg-[#FFFFFF] dark:bg-[#121826] border border-[#E2E8F0] dark:border-[#243047] p-4 sm:p-6 space-y-5 sm:space-y-6 sp-shadow-card">
            <div>
              <h2 className="text-xs font-bold uppercase tracking-[1.4px] text-[#64748B] dark:text-[#94A3B8]">
                Tim Peserta
              </h2>
              <ul className="mt-3 space-y-3">
                {work.members.map((member, idx) => {
                  const matchedProfile = findProfileForMemberName(member.name, profiles);
                  const profileHref = matchedProfile
                    ? `/peserta/${matchedProfile.slug}`
                    : `/peserta?q=${encodeURIComponent(member.name)}`;
                  return (
                    <li
                      key={member.name + idx}
                      className="border-b border-[#E2E8F0] dark:border-[#243047] pb-3 last:border-b-0 last:pb-0"
                    >
                      <Link
                        to={profileHref}
                        className="group flex items-center justify-between gap-3 text-sm"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <ParticipantAvatar
                            name={member.name}
                            avatarUrl={matchedProfile?.avatarUrl}
                            division={matchedProfile?.division || work.division}
                            sizeClass="h-10 w-10"
                            textClass="text-xs"
                          />
                          <div className="min-w-0">
                            <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] group-hover:text-[#D9231B] dark:group-hover:text-[#F87171] transition-colors inline-flex items-center gap-1 truncate">
                              <span className="truncate">{member.name}</span>
                              <ArrowUpRight className="h-3.5 w-3.5 text-[#64748B] dark:text-[#94A3B8] group-hover:text-[#D9231B] dark:group-hover:text-[#F87171] shrink-0" />
                            </p>
                            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] truncate">
                              {member.school}
                            </p>
                          </div>
                        </div>
                        <span className="text-xs font-medium text-[#252E78] dark:text-[#8CA4FF] shrink-0">
                          {member.roleInTeam}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>

            {((work.demoUrl && isSafeHttpUrl(work.demoUrl)) ||
              (work.repoUrl && isSafeHttpUrl(work.repoUrl))) && (
              <div className="border-t border-[#E2E8F0] dark:border-[#243047] pt-5 space-y-2.5">
                <h2 className="text-xs font-bold uppercase tracking-[1.4px] text-[#64748B] dark:text-[#94A3B8]">
                  Tautan Proyek
                </h2>
                {work.demoUrl && isSafeHttpUrl(work.demoUrl) && (
                  <a
                    href={work.demoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between rounded-full bg-[#EEF2F9] dark:bg-[#1A2235] px-4 py-2.5 text-xs font-bold uppercase tracking-[1.2px] text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#E5ECF8] dark:hover:bg-[#232E47] transition-colors"
                  >
                    <span>Pratinjau Demo</span>
                    <ExternalLink className="h-4 w-4 text-[#C81E17] dark:text-[#F87171]" />
                  </a>
                )}
                {work.repoUrl && isSafeHttpUrl(work.repoUrl) && (
                  <a
                    href={work.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between rounded-full border border-[#252E78]/35 dark:border-[#4C64E8]/50 px-4 py-2.5 text-xs font-bold uppercase tracking-[1.2px] text-[#252E78] dark:text-[#8CA4FF] hover:border-[#252E78] dark:hover:border-[#8CA4FF] hover:bg-[#EEF2F9] dark:hover:bg-[#1A2235] transition-colors"
                  >
                    <span>Repositori / Docs</span>
                    <ExternalLink className="h-4 w-4 text-[#252E78] dark:text-[#8CA4FF]" />
                  </a>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Lightbox Modal (z-300) */}
      {lightboxOpen && activeImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Tampilan penuh: ${work.title}`}
          onClick={() => setLightboxOpen(false)}
          className="fixed inset-0 z-[300] flex items-center justify-center bg-slate-950/85 p-4 sm:p-8"
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Tutup tampilan penuh"
            className="absolute right-5 top-5 rounded-full bg-[#FFFFFF] dark:bg-[#121826] p-2.5 text-[#0F172A] dark:text-[#F8FAFC] shadow-lg hover:bg-[#EEF2F9] dark:hover:bg-[#1A2235] transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={activeImage}
            alt={work.title}
            referrerPolicy="no-referrer"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85vh] max-w-5xl w-full rounded-lg object-contain"
          />
        </div>
      )}
    </div>
  );
}

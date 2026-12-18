import { ArrowUpRight } from 'lucide-react';
import { Link } from '../lib/router';
import { ParticipantProfile } from '../types/prakerin';
import { ParticipantAvatar } from './ParticipantAvatar';

interface ParticipantCardProps {
  profile: ParticipantProfile;
  workCount: number;
}

export function ParticipantCard({ profile, workCount }: ParticipantCardProps) {
  return (
    <Link
      to={`/peserta/${profile.slug}`}
      className="group flex h-full flex-col rounded-lg bg-[#FFFFFF] dark:bg-[#121826] border border-[#E2E8F0] dark:border-[#243047] p-4 sm:p-5 sp-shadow-card transition-all duration-200 hover:border-[#252E78]/35 dark:hover:border-[#4C64E8]/50 hover:shadow-[0_10px_24px_rgba(37,46,120,0.09)] dark:hover:shadow-[0_12px_28px_rgba(0,0,0,0.45)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D9231B]"
    >
      <div className="flex items-start justify-between gap-3 sm:gap-4">
        <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
          <ParticipantAvatar
            name={profile.fullName}
            avatarUrl={profile.avatarUrl}
            division={profile.division}
            sizeClass="h-12 w-12 sm:h-14 sm:w-14"
            textClass="text-sm sm:text-base"
          />
          <div className="min-w-0">
            <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] truncate group-hover:text-[#D9231B] dark:group-hover:text-[#F87171] transition-colors">
              {profile.fullName}
            </h3>
            <p className="text-xs font-medium text-[#252E78] dark:text-[#8CA4FF] truncate mt-0.5">
              {profile.roleTitle}
            </p>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] truncate mt-0.5">
              {profile.school}
            </p>
          </div>
        </div>

        <span
          aria-hidden="true"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EEF2F9] dark:bg-[#1A2235] text-[#252E78] dark:text-[#8CA4FF] group-hover:bg-[#D9231B] group-hover:text-[#FFFFFF] transition-colors"
        >
          <ArrowUpRight className="h-4 w-4" />
        </span>
      </div>

      <div className="mt-3 sm:mt-4 flex flex-wrap items-center gap-1.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
        <span className="font-semibold text-[#C81E17] dark:text-[#F87171]">{profile.division}</span>
        <span aria-hidden="true">·</span>
        <span className="font-mono tabular-nums">{profile.batchPeriod}</span>
        <span aria-hidden="true">·</span>
        <span
          className={
            profile.status === 'Peserta Aktif'
              ? 'font-semibold text-[#15803D] dark:text-[#4ADE80]'
              : ''
          }
        >
          {profile.status}
        </span>
      </div>

      <p className="mt-2 sm:mt-2.5 text-sm leading-relaxed text-[#475569] dark:text-[#CBD5E1] line-clamp-2 sm:min-h-[2.625rem]">
        {profile.bio}
      </p>

      <div className="mt-3 sm:mt-auto pt-3 sm:pt-4 flex items-center justify-between gap-3 border-t border-[#E2E8F0] dark:border-[#243047] text-xs">
        <span className="font-mono text-[#64748B] dark:text-[#94A3B8] truncate">
          {profile.skills.slice(0, 3).join(' · ')}
        </span>
        <span className="font-mono font-bold text-[#0F172A] dark:text-[#F8FAFC] shrink-0 tabular-nums">
          {workCount} Karya
        </span>
      </div>
    </Link>
  );
}

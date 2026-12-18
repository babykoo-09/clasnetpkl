import { ArrowUpRight } from 'lucide-react';
import { Link } from '../lib/router';
import { Work } from '../types/prakerin';
import { WorkVisual } from './WorkVisual';

interface WorkCardProps {
  work: Work;
}

export function WorkCard({ work }: WorkCardProps) {
  return (
    <Link
      to={`/karya/${work.slug}`}
      className="group flex h-full flex-col rounded-lg bg-[#FFFFFF] dark:bg-[#121826] border border-[#E2E8F0] dark:border-[#243047] p-3.5 sm:p-4 sp-shadow-card transition-all duration-200 hover:border-[#252E78]/35 dark:hover:border-[#4C64E8]/50 hover:shadow-[0_10px_24px_rgba(37,46,120,0.09)] dark:hover:shadow-[0_12px_28px_rgba(0,0,0,0.45)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D9231B]"
    >
      <div className="relative overflow-hidden rounded-md bg-[#EEF2F9] dark:bg-[#1A2235]">
        <WorkVisual
          imageSrc={work.coverImage}
          title={work.title}
          division={work.division}
          preset={work.visualPreset}
          aspectClass="aspect-[4/3]"
        />
        <span
          aria-hidden="true"
          className="absolute bottom-2.5 right-2.5 inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#D9231B] text-[#FFFFFF] sp-shadow-heavy opacity-0 translate-y-2 transition-all duration-200 group-hover:opacity-100 group-hover:translate-y-0"
        >
          <ArrowUpRight className="h-5 w-5 stroke-[2.25]" />
        </span>
      </div>

      <div className="mt-3 sm:mt-4 flex flex-1 flex-col">
        <div className="flex items-center gap-1.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
          <span className="font-semibold text-[#252E78] dark:text-[#8CA4FF] truncate">{work.division}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums shrink-0">{work.batchPeriod}</span>
        </div>

        <h3 className="mt-1.5 font-display text-base font-bold leading-snug text-[#0F172A] dark:text-[#F8FAFC] line-clamp-2 sm:min-h-[2.75rem]">
          {work.title}
        </h3>

        <p className="mt-1.5 text-sm leading-relaxed text-[#475569] dark:text-[#CBD5E1] line-clamp-2 sm:min-h-[2.625rem]">
          {work.summary}
        </p>

        <div className="mt-3 sm:mt-auto pt-2.5 sm:pt-3 flex items-center justify-between gap-3 border-t border-[#E2E8F0] dark:border-[#243047] text-xs text-[#64748B] dark:text-[#94A3B8]">
          <span className="truncate">{work.school}</span>
          <span className="font-semibold text-[#252E78] dark:text-[#8CA4FF] group-hover:text-[#D9231B] dark:group-hover:text-[#F87171] transition-colors shrink-0">
            Detail
          </span>
        </div>
      </div>
    </Link>
  );
}

import { useEffect, useState } from 'react';
import { Division, VisualPreset } from '../types/prakerin';

interface WorkVisualProps {
  imageSrc?: string;
  title: string;
  division: Division;
  preset: VisualPreset;
  className?: string;
  aspectClass?: string;
}

export function WorkVisual({
  imageSrc,
  title,
  division,
  preset,
  className = '',
  aspectClass = 'aspect-[4/3]',
}: WorkVisualProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [imageSrc]);

  if (imageSrc && !imgFailed) {
    return (
      <div className={`relative overflow-hidden bg-[#EEF2F9] dark:bg-[#1A2235] ${aspectClass} ${className}`}>
        <img
          src={imageSrc}
          alt={title}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden bg-[#EEF2F9] dark:bg-[#1A2235] ${aspectClass} ${className}`}
      aria-label={`Pratinjau visual ${division}: ${title}`}
    >
      <ArchitecturalPreview preset={preset} division={division} title={title} />
    </div>
  );
}

function ArchitecturalPreview({
  preset,
  division,
  title,
}: {
  preset: VisualPreset;
  division: Division;
  title: string;
}) {
  return (
    <div className="h-full w-full flex flex-col justify-between p-4 bg-gradient-to-br from-[#FFFFFF] via-[#F2F6FC] to-[#E6EDF9] dark:from-[#161E2E] dark:via-[#121826] dark:to-[#0F172A] text-[#0F172A] dark:text-[#F8FAFC] select-none">
      <div className="flex items-center justify-between text-[11px] font-mono text-[#475569] dark:text-[#94A3B8]">
        <span>{division}</span>
        <span className="text-[#C81E17] dark:text-[#F87171] font-medium">Clasnet Archive</span>
      </div>

      <div className="my-auto py-2">
        {preset === 'topology' && (
          <svg viewBox="0 0 280 120" className="w-full h-24" fill="none">
            <rect x="110" y="8" width="60" height="24" rx="4" className="fill-[#FFFFFF] dark:fill-[#1A2235] stroke-[#D9231B]" strokeWidth="1.5" />
            <text x="140" y="24" textAnchor="middle" className="fill-[#0F172A] dark:fill-[#F8FAFC] text-[9px] font-mono font-semibold">CORE CCR</text>
            <path d="M140 32 V52 M140 52 H55 V76 M140 52 V76 M140 52 H225 V76" className="stroke-[#252E78] dark:stroke-[#8CA4FF]" strokeWidth="1.5" />
            <rect x="25" y="76" width="60" height="26" rx="4" className="fill-[#FFFFFF] dark:fill-[#1A2235] stroke-[#CBD5E1] dark:stroke-[#334155]" strokeWidth="1.5" />
            <text x="55" y="93" textAnchor="middle" className="fill-[#334155] dark:fill-[#CBD5E1] text-[8.5px] font-mono">VLAN 10</text>
            <rect x="110" y="76" width="60" height="26" rx="4" className="fill-[#FFFFFF] dark:fill-[#1A2235] stroke-[#CBD5E1] dark:stroke-[#334155]" strokeWidth="1.5" />
            <text x="140" y="93" textAnchor="middle" className="fill-[#334155] dark:fill-[#CBD5E1] text-[8.5px] font-mono">VLAN 20</text>
            <rect x="195" y="76" width="60" height="26" rx="4" className="fill-[#FFFFFF] dark:fill-[#1A2235] stroke-[#CBD5E1] dark:stroke-[#334155]" strokeWidth="1.5" />
            <text x="225" y="93" textAnchor="middle" className="fill-[#334155] dark:fill-[#CBD5E1] text-[8.5px] font-mono">VLAN 30</text>
          </svg>
        )}

        {preset === 'dashboard' && (
          <div className="rounded-md bg-[#FFFFFF] dark:bg-[#1A2235] border border-[#E2E8F0] dark:border-[#243047] p-3 space-y-2.5 sp-shadow-card">
            <div className="flex items-center justify-between">
              <div className="h-2 w-20 rounded bg-[#252E78] dark:bg-[#8CA4FF]" />
              <div className="h-2 w-10 rounded bg-[#D9231B]" />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="h-8 rounded bg-[#EEF2F9] dark:bg-[#232E47]" />
              <div className="h-8 rounded bg-[#EEF2F9] dark:bg-[#232E47]" />
              <div className="h-8 rounded bg-[#FEF2F2] dark:bg-[#4C0519]/40 border border-[#D9231B]/50" />
            </div>
            <div className="space-y-1.5">
              <div className="h-2 w-full rounded bg-[#DCE3F0] dark:bg-[#334155]" />
              <div className="h-2 w-4/5 rounded bg-[#DCE3F0] dark:bg-[#334155]" />
            </div>
          </div>
        )}

        {preset === 'wireframe' && (
          <div className="grid grid-cols-12 gap-2.5 items-center">
            <div className="col-span-5 rounded-md bg-[#FFFFFF] dark:bg-[#1A2235] border border-[#E2E8F0] dark:border-[#243047] p-2.5 space-y-2">
              <div className="h-2 w-12 rounded bg-[#D9231B]" />
              <div className="h-10 rounded border border-dashed border-[#252E78] dark:border-[#8CA4FF] bg-[#EEF2F9] dark:bg-[#232E47]" />
              <div className="h-2 w-full rounded bg-[#CBD5E1] dark:bg-[#334155]" />
              <div className="h-2 w-2/3 rounded bg-[#CBD5E1] dark:bg-[#334155]" />
            </div>
            <div className="col-span-7 rounded-md bg-[#FFFFFF] dark:bg-[#1A2235] border border-[#E2E8F0] dark:border-[#243047] p-2.5 space-y-2">
              <div className="flex gap-1.5">
                <div className="h-3 w-3 rounded-full bg-[#D9231B]" />
                <div className="h-3 w-3 rounded-full bg-[#252E78] dark:bg-[#8CA4FF]" />
                <div className="h-3 w-3 rounded-full bg-[#CBD5E1] dark:bg-[#475569]" />
              </div>
              <div className="h-12 rounded bg-[#EEF2F9] dark:bg-[#232E47]" />
              <div className="grid grid-cols-2 gap-1.5">
                <div className="h-4 rounded bg-[#EEF2F9] dark:bg-[#232E47]" />
                <div className="h-4 rounded bg-[#D9231B]/20" />
              </div>
            </div>
          </div>
        )}

        {preset === 'storyboard' && (
          <div className="space-y-2">
            <div className="grid grid-cols-3 gap-2">
              <div className="aspect-video rounded bg-[#FFFFFF] dark:bg-[#1A2235] border border-[#CBD5E1] dark:border-[#334155] flex items-center justify-center text-[10px] font-mono text-[#475569] dark:text-[#CBD5E1]">
                01
              </div>
              <div className="aspect-video rounded border border-[#D9231B] bg-[#FFFFFF] dark:bg-[#1A2235] flex items-center justify-center text-[10px] font-mono font-bold text-[#C81E17] dark:text-[#F87171]">
                02
              </div>
              <div className="aspect-video rounded bg-[#FFFFFF] dark:bg-[#1A2235] border border-[#CBD5E1] dark:border-[#334155] flex items-center justify-center text-[10px] font-mono text-[#475569] dark:text-[#CBD5E1]">
                03
              </div>
            </div>
            <div className="rounded bg-[#FFFFFF] dark:bg-[#1A2235] border border-[#E2E8F0] dark:border-[#243047] p-2 space-y-1">
              <div className="h-1.5 w-3/4 rounded bg-[#252E78] dark:bg-[#8CA4FF]" />
              <div className="h-1.5 w-1/2 rounded bg-[#CBD5E1] dark:bg-[#334155]" />
            </div>
          </div>
        )}

        {preset === 'terminal' && (
          <div className="rounded-md bg-[#0F172A] border border-[#1E293B] p-3 font-mono text-[10px] text-[#F8FAFC] space-y-1 shadow-sm">
            <div className="text-[#94A3B8]">$ systemctl status node_exporter</div>
            <div className="text-[#4ADE80]">active (running) — 99.98% uptime</div>
            <div className="text-[#94A3B8]">$ prometheus --check-targets</div>
            <div className="text-[#93C5FD]">4/4 endpoints scraping @ 15s</div>
          </div>
        )}
      </div>

      <p className="text-xs font-semibold text-[#1E293B] dark:text-[#E2E8F0] truncate">{title}</p>
    </div>
  );
}

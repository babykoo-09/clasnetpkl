import { useEffect, useState } from 'react';
import { Division } from '../types/prakerin';

interface ParticipantAvatarProps {
  name: string;
  avatarUrl?: string;
  division: Division;
  sizeClass?: string;
  textClass?: string;
  roundedClass?: string;
}

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'CP';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function divisionAccentClass(division: Division): string {
  switch (division) {
    case 'RPL / PPLG':
      return 'bg-[#EEF2F9] text-[#252E78] dark:bg-[#1E2942] dark:text-[#8CA4FF]';
    case 'TKJ / TJKT':
      return 'bg-[#FEF2F2] text-[#C81E17] dark:bg-[#3A1721] dark:text-[#F87171]';
    case 'Elektro / TEI / Mekatronika':
      return 'bg-[#ECFDF5] text-[#065F46] dark:bg-[#064E3B]/50 dark:text-[#6EE7B7]';
    case 'Multimedia / Animasi / Broadcast':
      return 'bg-[#FFF7ED] text-[#9A3412] dark:bg-[#431407]/50 dark:text-[#FDBA74]';
    case 'Teknik Informatika / Sistem Informasi':
      return 'bg-[#F0F4FF] text-[#1E3A8A] dark:bg-[#172554]/60 dark:text-[#93C5FD]';
  }
}

export function ParticipantAvatar({
  name,
  avatarUrl,
  division,
  sizeClass = 'h-16 w-16',
  textClass = 'text-lg',
  roundedClass = 'rounded-lg',
}: ParticipantAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [avatarUrl]);

  const showImage = Boolean(avatarUrl && avatarUrl.trim() && !imgFailed);

  if (showImage) {
    return (
      <div
        className={`${sizeClass} ${roundedClass} shrink-0 overflow-hidden bg-[#EEF2F9] dark:bg-[#1A2235] border border-[#E2E8F0] dark:border-[#243047]`}
      >
        <img
          src={avatarUrl}
          alt={`Foto profil ${name}`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      aria-label={`Inisial ${name}`}
      className={`${sizeClass} ${roundedClass} shrink-0 flex items-center justify-center border border-[#E2E8F0] dark:border-[#243047] font-display font-bold tracking-tight ${textClass} ${divisionAccentClass(
        division
      )}`}
    >
      {getInitials(name)}
    </div>
  );
}

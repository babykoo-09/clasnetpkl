interface ClasnetBgAnimationProps {
  /** Opacity class or custom layout positioning classes */
  className?: string;
  /** Optional tone adjustment for light or dark backgrounds */
  tone?: 'light' | 'dark';
}

/**
 * Sequential animated Clasnet emblem background component.
 * Stage 1 (0.0s - 1.1s): Red outer ring draws smoothly via stroke-dashoffset around the right gap.
 * Stage 2 (1.1s - 2.0s): Three blue crescent arcs sweep & fade in sequentially (0.25s stagger).
 * Stage 3 (2.0s - 2.5s): Right blue circle pops in with smooth scale(0.4 -> 1) and opacity.
 * Idle (> 2.6s): Subtle ambient breathing float.
 */
export function ClasnetBgAnimation({
  className = '',
  tone = 'light',
}: ClasnetBgAnimationProps) {
  const redColor = '#E3261F';
  const blueColor = tone === 'dark' ? '#4C64E8' : '#252E78';

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none bg-transparent ${className}`}
    >
      <div className="h-full w-full clasnet-seq-idle">
        <svg
          viewBox="0 0 240 200"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-full w-full bg-transparent"
        >
          {/* Tahap 1 (0s - 1.1s): Cincin merah utama tergambar dari titik putus kanan atas ke kanan bawah */}
          <path
            d="M 192 66 A 76 76 0 1 0 192 134"
            pathLength={100}
            stroke={redColor}
            strokeWidth="15"
            strokeLinecap="butt"
            className="clasnet-seq-ring"
          />

          {/* Tahap 2 (1.1s - 2.0s): Tiga lengkung biru muncul berurutan (stagger 0.25s) dari kiri ke dalam lingkaran */}
          <path
            d="M 38 40 C 31 67, 73 82, 160 54 C 95 94, 24 88, 38 40 Z"
            fill={blueColor}
            className="clasnet-seq-arc-1"
          />
          <path
            d="M 30 78 C 25 106, 70 118, 154 88 C 90 128, 18 124, 30 78 Z"
            fill={blueColor}
            className="clasnet-seq-arc-2"
          />
          <path
            d="M 28 115 C 24 143, 72 152, 150 122 C 90 162, 17 160, 28 115 Z"
            fill={blueColor}
            className="clasnet-seq-arc-3"
          />

          {/* Tahap 3 (2.0s - 2.5s): Titik biru di celah kanan muncul dengan efek pop/scale halus */}
          <circle
            cx="198"
            cy="100"
            r="20"
            fill={blueColor}
            className="clasnet-seq-dot"
          />
        </svg>
      </div>
    </div>
  );
}

export default ClasnetBgAnimation;

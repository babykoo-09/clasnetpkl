interface ClasnetLogoProps {
  variant?: 'full' | 'mark';
  tone?: 'light-card' | 'dark-surface';
  animated?: boolean;
  className?: string;
}

/**
 * High-definition scalable vector rendition of the Clasnet Group emblem & wordmark.
 * Supports optional sequential draw-in animation for the loading splash screen.
 */
export function ClasnetLogo({
  variant = 'full',
  tone = 'light-card',
  animated = false,
  className = '',
}: ClasnetLogoProps) {
  const isDarkSurface = tone === 'dark-surface';
  const navyColor = isDarkSurface ? '#4C64E8' : '#252E78';
  const redColor = '#E3261F';
  const wordmarkColor = isDarkSurface ? '#F8FAFC' : '#0B0F19';

  const ringClass = animated ? 'clasnet-splash-ring' : '';
  const arc1Class = animated ? 'clasnet-splash-arc-1' : '';
  const arc2Class = animated ? 'clasnet-splash-arc-2' : '';
  const arc3Class = animated ? 'clasnet-splash-arc-3' : '';
  const dotClass = animated ? 'clasnet-splash-dot' : '';
  const wordmarkClass = animated ? 'clasnet-splash-wordmark' : '';

  if (variant === 'mark') {
    return (
      <svg
        viewBox="0 0 240 200"
        className={className}
        role="img"
        aria-label="Logo Clasnet Group"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Outer Crimson Red Open Ring (gap on the right for orbital sphere) */}
        <path
          d="M 192 66 A 76 76 0 1 0 192 134"
          pathLength={100}
          stroke={redColor}
          strokeWidth="15"
          strokeLinecap="butt"
          className={ringClass}
        />

        {/* Three Sweeping Cobalt Crescent Arcs */}
        <path
          d="M 38 40 C 31 67, 73 82, 160 54 C 95 94, 24 88, 38 40 Z"
          fill={navyColor}
          className={arc1Class}
        />
        <path
          d="M 30 78 C 25 106, 70 118, 154 88 C 90 128, 18 124, 30 78 Z"
          fill={navyColor}
          className={arc2Class}
        />
        <path
          d="M 28 115 C 24 143, 72 152, 150 122 C 90 162, 17 160, 28 115 Z"
          fill={navyColor}
          className={arc3Class}
        />

        {/* Right Cobalt Orbital Sphere */}
        <circle cx="198" cy="100" r="20" fill={navyColor} className={dotClass} />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 420 310"
      className={className}
      role="img"
      aria-label="Logo Clasnet Group"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Emblem centered horizontally */}
      <g transform="translate(90, 8)">
        <path
          d="M 192 66 A 76 76 0 1 0 192 134"
          pathLength={100}
          stroke={redColor}
          strokeWidth="15"
          strokeLinecap="butt"
          className={ringClass}
        />
        <path
          d="M 38 40 C 31 67, 73 82, 160 54 C 95 94, 24 88, 38 40 Z"
          fill={navyColor}
          className={arc1Class}
        />
        <path
          d="M 30 78 C 25 106, 70 118, 154 88 C 90 128, 18 124, 30 78 Z"
          fill={navyColor}
          className={arc2Class}
        />
        <path
          d="M 28 115 C 24 143, 72 152, 150 122 C 90 162, 17 160, 28 115 Z"
          fill={navyColor}
          className={arc3Class}
        />
        <circle cx="198" cy="100" r="20" fill={navyColor} className={dotClass} />
      </g>

      {/* Bold Italic Geometric Wordmark */}
      <g className={wordmarkClass}>
        <g transform="translate(210, 244) skewX(-14)">
          <text
            x="0"
            y="0"
            textAnchor="middle"
            fill={wordmarkColor}
            fontFamily="'Plus Jakarta Sans', 'Arial Black', sans-serif"
            fontWeight="800"
            fontSize="50"
            letterSpacing="3"
          >
            CLASNET
          </text>
        </g>
        <g transform="translate(206, 288) skewX(-14)">
          <text
            x="0"
            y="0"
            textAnchor="middle"
            fill={wordmarkColor}
            fontFamily="'Plus Jakarta Sans', 'Arial Black', sans-serif"
            fontWeight="800"
            fontSize="36"
            letterSpacing="3.5"
          >
            .GROUP
          </text>
        </g>
      </g>
    </svg>
  );
}

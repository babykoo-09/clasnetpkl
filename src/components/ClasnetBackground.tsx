import { useTheme } from '../lib/theme';
import { ClasnetBgAnimation } from './ClasnetBgAnimation';

/**
 * Animated ambient Clasnet Group logo watermark layered cleanly behind all page content.
 * Adapts emblem colors automatically to Light or Dark mode.
 */
export function ClasnetBackground() {
  const { theme } = useTheme();
  const tone = theme === 'dark' ? 'dark' : 'light';

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none select-none overflow-hidden bg-transparent"
    >
      {/* Soft brand color ambient wash */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_88%_14%,rgba(37,46,120,0.05),transparent_48%),radial-gradient(circle_at_12%_84%,rgba(217,35,27,0.04),transparent_45%)] dark:bg-[radial-gradient(circle_at_88%_14%,rgba(76,100,232,0.12),transparent_48%),radial-gradient(circle_at_12%_84%,rgba(227,38,31,0.09),transparent_45%)]" />

      {/* Primary Hero/Backdrop Sequential Clasnet Emblem (Top-Right) */}
      <ClasnetBgAnimation
        tone={tone}
        className="absolute -top-12 -right-12 sm:-top-8 sm:-right-6 h-[22rem] w-[26rem] sm:h-[32rem] sm:w-[38rem] opacity-15 dark:opacity-20"
      />

      {/* Secondary Ambient Clasnet Emblem (Bottom-Left) */}
      <ClasnetBgAnimation
        tone={tone}
        className="absolute -bottom-16 -left-16 sm:-bottom-10 sm:-left-8 h-[16rem] w-[20rem] sm:h-[24rem] sm:w-[29rem] opacity-10 dark:opacity-15"
      />
    </div>
  );
}

import { useEffect, useState } from 'react';
import { useTheme } from '../lib/theme';
import { ClasnetLogo } from './ClasnetLogo';

interface LoadingSplashProps {
  ready: boolean;
}

export function LoadingSplash({ ready }: LoadingSplashProps) {
  const { theme } = useTheme();
  const [minElapsed, setMinElapsed] = useState(false);
  const [fadingOut, setFadingOut] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setMinElapsed(true);
    }, 2050);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!ready || !minElapsed) return;
    setFadingOut(true);
    const hideTimer = window.setTimeout(() => {
      setDismissed(true);
    }, 420);
    return () => window.clearTimeout(hideTimer);
  }, [ready, minElapsed]);

  if (dismissed) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Memuat Portal Dokumentasi Prakerin Clasnet"
      className={`fixed inset-0 z-[999] flex flex-col items-center justify-center bg-[#F6F8FC] dark:bg-[#0B0F1A] px-6 transition-opacity duration-400 ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Subtle Clasnet Navy & Red ambient radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,rgba(37,46,120,0.08),transparent_58%),radial-gradient(circle_at_62%_38%,rgba(217,35,27,0.07),transparent_44%)] dark:bg-[radial-gradient(circle_at_50%_42%,rgba(76,100,232,0.16),transparent_58%),radial-gradient(circle_at_62%_38%,rgba(227,38,31,0.12),transparent_44%)]"
      />

      <div className="relative flex flex-col items-center text-center">
        {/* Crisp plate framing the animated HD Clasnet logo */}
        <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#121826] px-10 py-7 shadow-[0_18px_48px_rgba(37,46,120,0.12)] dark:shadow-[0_20px_54px_rgba(0,0,0,0.55)] ring-1 ring-[#E2E8F0] dark:ring-[#243047] splash-logo-enter">
          <ClasnetLogo
            variant="full"
            tone={theme === 'dark' ? 'dark-surface' : 'light-card'}
            animated
            className="h-36 w-auto sm:h-44"
          />
        </div>

        <p className="mt-7 font-display text-base font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] sm:text-lg">
          Portal Dokumentasi Prakerin Clasnet
        </p>

        <div className="mt-4 h-1.5 w-56 overflow-hidden rounded-full bg-[#DCE3F0] dark:bg-[#1E293B]">
          <div className="h-full w-1/2 rounded-full bg-gradient-to-r from-[#252E78] via-[#3B4CC0] to-[#D9231B] splash-bar-slide" />
        </div>

        <p className="mt-3 font-mono text-xs text-[#475569] dark:text-[#94A3B8]">
          Menyiapkan arsip karya peserta PKL...
        </p>
      </div>
    </div>
  );
}

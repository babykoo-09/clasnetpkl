import React from 'react';
import { RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readable = error.message;
    try {
      const parsed = JSON.parse(error.message) as { error?: string; path?: string };
      if (parsed?.error) {
        readable = `${parsed.error}${parsed.path ? ` (${parsed.path})` : ''}`;
      }
    } catch {
      // Keep raw message
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error) {
    console.error('Portal ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[100dvh] bg-[#F6F8FC] dark:bg-[#0B0F1A] text-[#0F172A] dark:text-[#F8FAFC] flex items-center justify-center px-6">
          <div className="max-w-lg w-full rounded-lg bg-[#FFFFFF] dark:bg-[#121826] p-8 sp-shadow-heavy border border-[#E2E8F0] dark:border-[#243047]">
            <p className="text-xs font-mono font-medium text-[#BE123C] dark:text-[#FB7185]">
              Gangguan Akses Data
            </p>
            <h1 className="mt-2 font-display text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Terjadi kendala saat memuat data portal
            </h1>
            <p className="mt-2 text-sm text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
              {this.state.message || 'Silakan muat ulang halaman atau periksa status akun Anda.'}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#D9231B] px-5 py-2.5 text-xs font-bold uppercase tracking-[1.2px] text-[#FFFFFF] hover:bg-[#BE1E17]"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Muat Ulang Halaman</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

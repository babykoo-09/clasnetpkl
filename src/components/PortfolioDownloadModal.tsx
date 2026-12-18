import React, { useEffect, useState } from 'react';
import {
  Check,
  Download,
  FileText,
  Layers,
  Loader2,
  X,
} from 'lucide-react';
import { useToast } from './Toast';
import { ParticipantAvatar } from './ParticipantAvatar';
import { generatePortfolioPdf, PortfolioPdfTemplate } from '../lib/portfolioPdf';
import { ParticipantProfile, PrakerinProgramInfo, Work } from '../types/prakerin';

interface PortfolioDownloadModalProps {
  open: boolean;
  onClose: () => void;
  profile: ParticipantProfile;
  works: Work[];
  programInfo?: PrakerinProgramInfo;
}

export function PortfolioDownloadModal({
  open,
  onClose,
  profile,
  works,
  programInfo,
}: PortfolioDownloadModalProps) {
  const { showToast } = useToast();
  const [template, setTemplate] = useState<PortfolioPdfTemplate>('editorial');
  const [includeNarrative, setIncludeNarrative] = useState(true);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && !generating) {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, generating, onClose]);

  if (!open) return null;

  const handleDownload = async () => {
    setGenerating(true);
    try {
      const fileName = await generatePortfolioPdf({
        profile,
        works,
        programInfo,
        template,
        includeNarrativeDetails: includeNarrative,
      });
      showToast(`Portofolio PDF berhasil diunduh (${fileName}).`, 'success');
      onClose();
    } catch {
      showToast('Gagal membuat berkas PDF portofolio. Silakan coba lagi.', 'error');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[240] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="portfolio-pdf-modal-title"
    >
      <div
        aria-hidden="true"
        onClick={() => !generating && onClose()}
        className="fixed inset-0 bg-[#0B0F1A]/60 backdrop-blur-[2px]"
      />

      <div className="relative z-10 w-full max-w-2xl rounded-xl bg-[#FFFFFF] dark:bg-[#121826] border border-[#E2E8F0] dark:border-[#243047] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#E2E8F0] dark:border-[#243047] px-6 py-4">
          <div>
            <p className="text-xs font-mono font-medium text-[#252E78] dark:text-[#8CA4FF]">
              Ekspor Dokumen A4 · Template Portofolio PDF
            </p>
            <h2
              id="portfolio-pdf-modal-title"
              className="mt-1 font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]"
            >
              Download Portofolio {profile.fullName}
            </h2>
          </div>
          <button
            type="button"
            disabled={generating}
            onClick={onClose}
            aria-label="Tutup jendela ekspor PDF"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#F1F5F9] dark:bg-[#1A2235] text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#FFFFFF] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* Template Options */}
          <div>
            <p className="text-xs font-semibold text-[#334155] dark:text-[#CBD5E1] mb-2.5">
              Pilih Gaya Template PDF
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setTemplate('editorial')}
                className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition-all ${
                  template === 'editorial'
                    ? 'border-[#252E78] dark:border-[#8CA4FF] bg-[#EEF2F9]/70 dark:bg-[#1A2235]'
                    : 'border-[#E2E8F0] dark:border-[#243047] bg-[#F8FAFC] dark:bg-[#161E2E] hover:border-[#CBD5E1]'
                }`}
              >
                <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#252E78] text-[#FFFFFF]">
                  {template === 'editorial' ? <Check className="h-3 w-3" /> : null}
                </div>
                <div>
                  <p className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    Editorial Clasnet
                  </p>
                  <p className="mt-0.5 text-xs text-[#475569] dark:text-[#CBD5E1]">
                    Aksen biru dongker & merah Clasnet, cocok untuk arsip PKL resmi dan presentasi sekolah.
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setTemplate('minimalist')}
                className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition-all ${
                  template === 'minimalist'
                    ? 'border-[#0F172A] dark:border-[#F8FAFC] bg-[#F1F5F9] dark:bg-[#1A2235]'
                    : 'border-[#E2E8F0] dark:border-[#243047] bg-[#F8FAFC] dark:bg-[#161E2E] hover:border-[#CBD5E1]'
                }`}
              >
                <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0F172A] dark:bg-[#475569] text-[#FFFFFF]">
                  {template === 'minimalist' ? <Check className="h-3 w-3" /> : null}
                </div>
                <div>
                  <p className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    Minimalis Monokrom
                  </p>
                  <p className="mt-0.5 text-xs text-[#475569] dark:text-[#CBD5E1]">
                    Tata letak bersih hitam-putih bergaya CV profesional untuk melamar kerja atau magang lanjutan.
                  </p>
                </div>
              </button>
            </div>
          </div>

          {/* Detail Level Checkbox */}
          <label className="flex items-start gap-3 rounded-lg bg-[#F8FAFC] dark:bg-[#161E2E] border border-[#E2E8F0] dark:border-[#243047] p-3.5 cursor-pointer">
            <input
              type="checkbox"
              checked={includeNarrative}
              onChange={(e) => setIncludeNarrative(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#D9231B]"
            />
            <div>
              <p className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Sertakan uraian Latar Belakang & Solusi tiap proyek
              </p>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                Hilangkan centang jika Anda hanya ingin mencetak ringkasan singkat setiap karya agar PDF lebih ringkas.
              </p>
            </div>
          </label>

          {/* Compact A4 Paper Preview */}
          <div className="rounded-xl bg-[#EEF2F9] dark:bg-[#0B0F1A] border border-[#E2E8F0] dark:border-[#243047] p-4 sm:p-5">
            <div className="mx-auto max-w-lg rounded-md bg-[#FFFFFF] text-[#0F172A] border border-[#CBD5E1] shadow-sm overflow-hidden">
              <div
                className={`h-1.5 w-full ${
                  template === 'editorial'
                    ? 'bg-gradient-to-r from-[#D9231B] via-[#D9231B] to-[#252E78]'
                    : 'bg-[#0F172A]'
                }`}
              />
              <div className="p-4 sm:p-5 space-y-3.5">
                <div className="flex items-center justify-between text-[10px] font-mono text-[#64748B] border-b border-[#E2E8F0] pb-2">
                  <span
                    className={
                      template === 'editorial' ? 'font-bold text-[#D9231B]' : 'font-bold text-[#0F172A]'
                    }
                  >
                    PORTOFOLIO PRAKERIN · CLASNET
                  </span>
                  <span>Angkatan {profile.batchPeriod}</span>
                </div>

                <div className="flex items-center gap-3">
                  <ParticipantAvatar
                    name={profile.fullName}
                    avatarUrl={profile.avatarUrl}
                    division={profile.division}
                    sizeClass="h-11 w-11"
                    textClass="text-xs"
                    roundedClass="rounded-md"
                  />
                  <div className="min-w-0">
                    <p className="font-display text-sm font-bold text-[#0F172A] truncate">
                      {profile.fullName}
                    </p>
                    <p
                      className={`text-xs font-semibold truncate ${
                        template === 'editorial' ? 'text-[#252E78]' : 'text-[#334155]'
                      }`}
                    >
                      {profile.roleTitle} · {profile.school}
                    </p>
                  </div>
                </div>

                <div className="rounded bg-[#F8FAFC] border border-[#E2E8F0] p-2.5 text-[11px] text-[#475569] line-clamp-2">
                  {profile.bio}
                </div>

                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold text-[#0F172A] flex items-center gap-1.5">
                    <Layers className="h-3.5 w-3.5 text-[#64748B]" />
                    <span>Karya yang Dimasukkan ({works.length})</span>
                  </p>
                  {works.length === 0 ? (
                    <p className="text-[11px] text-[#64748B] italic">
                      Hanya memuat biodata profil (belum ada karya terbit).
                    </p>
                  ) : (
                    <ul className="space-y-1">
                      {works.slice(0, 3).map((w, idx) => (
                        <li
                          key={w.id}
                          className="flex items-center justify-between gap-2 text-[11px] text-[#334155] border-b border-[#F1F5F9] pb-1 last:border-none"
                        >
                          <span className="truncate font-medium">
                            {idx + 1}. {w.title}
                          </span>
                          <span className="font-mono text-[10px] text-[#64748B] shrink-0">
                            {w.division}
                          </span>
                        </li>
                      ))}
                      {works.length > 3 && (
                        <li className="text-[10px] text-[#64748B]">
                          +{works.length - 3} karya lainnya akan dicetak rapi pada halaman berikutnya
                        </li>
                      )}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] dark:border-[#243047] px-6 py-4 bg-[#F8FAFC] dark:bg-[#161E2E]">
          <div className="inline-flex items-center gap-1.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
            <FileText className="h-3.5 w-3.5" />
            <span>Format A4 Siap Cetak / Kirim Lamaran</span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={generating}
              onClick={onClose}
              className="rounded-full border border-[#CBD5E1] dark:border-[#334155] px-4 py-2 text-xs font-bold text-[#475569] dark:text-[#CBD5E1] hover:bg-[#FFFFFF] dark:hover:bg-[#121826] transition-colors"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={generating}
              onClick={() => void handleDownload()}
              className="inline-flex items-center gap-2 rounded-full bg-[#D9231B] px-5 py-2 text-xs font-bold uppercase tracking-[1.2px] text-[#FFFFFF] hover:bg-[#BE1E17] disabled:opacity-60 transition-colors"
            >
              {generating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Menyusun PDF...</span>
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" />
                  <span>Unduh Portofolio PDF</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

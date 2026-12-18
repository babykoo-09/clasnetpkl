import React, { useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  FileText,
  List,
  Plus,
  Type,
} from 'lucide-react';
import { ClasnetLogo } from './ClasnetLogo';
import { PrakerinProgramInfo } from '../types/prakerin';

interface WordLetterEditorProps {
  subject: string;
  onSubjectChange: (value: string) => void;
  body: string;
  onBodyChange: (value: string) => void;
  programInfo: PrakerinProgramInfo;
  recipientEmail?: string;
  onRecipientEmailChange?: (value: string) => void;
  adminNotes?: string;
  onAdminNotesChange?: (value: string) => void;
  quickInsertFields?: { label: string; token: string }[];
  statusBadge?: { label: string; tone: 'accepted' | 'rejected' };
  documentTitle?: string;
  minRows?: number;
}

type FontStyle = 'serif' | 'sans';
type FontScale = 'sm' | 'base' | 'lg';
type TextAlign = 'left' | 'center' | 'right';

export function WordLetterEditor({
  subject,
  onSubjectChange,
  body,
  onBodyChange,
  programInfo,
  recipientEmail,
  onRecipientEmailChange,
  adminNotes,
  onAdminNotesChange,
  quickInsertFields,
  statusBadge,
  documentTitle = 'Surat Resmi Clasnet Prakerin.docx',
  minRows = 16,
}: WordLetterEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [fontStyle, setFontStyle] = useState<FontStyle>('serif');
  const [fontScale, setFontScale] = useState<FontScale>('base');
  const [textAlign, setTextAlign] = useState<TextAlign>('left');
  const [headerBold, setHeaderBold] = useState(false);

  const stats = useMemo(() => {
    const trimmed = body.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const paragraphs = trimmed ? trimmed.split(/\n+/).length : 0;
    return { words, chars: body.length, paragraphs };
  }, [body]);

  const insertAtCursor = (snippet: string) => {
    const el = textareaRef.current;
    if (!el) {
      onBodyChange(`${body}${body.endsWith('\n') || !body ? '' : ' '}${snippet}`);
      return;
    }
    const start = el.selectionStart ?? body.length;
    const end = el.selectionEnd ?? body.length;
    const next = `${body.slice(0, start)}${snippet}${body.slice(end)}`;
    onBodyChange(next);
    window.requestAnimationFrame(() => {
      el.focus();
      const caret = start + snippet.length;
      el.setSelectionRange(caret, caret);
    });
  };

  const handleInsertBullet = () => {
    const el = textareaRef.current;
    if (!el) {
      onBodyChange(`${body}\n• `);
      return;
    }
    const start = el.selectionStart ?? body.length;
    const prefix = start === 0 || body[start - 1] === '\n' ? '• ' : '\n• ';
    insertAtCursor(prefix);
  };

  const wrapSelectionBoldMarker = () => {
    const el = textareaRef.current;
    if (!el) {
      setHeaderBold((v) => !v);
      return;
    }
    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? 0;
    if (start === end) {
      setHeaderBold((v) => !v);
      return;
    }
    const selected = body.slice(start, end);
    const wrapped = selected.toUpperCase() === selected ? selected.toLowerCase() : selected.toUpperCase();
    const next = `${body.slice(0, start)}${wrapped}${body.slice(end)}`;
    onBodyChange(next);
  };

  const fontClass = fontStyle === 'serif' ? 'font-serif' : 'font-sans';
  const sizeClass =
    fontScale === 'sm' ? 'text-[13.5px]' : fontScale === 'lg' ? 'text-[16.5px]' : 'text-[15px]';
  const alignClass =
    textAlign === 'center' ? 'text-center' : textAlign === 'right' ? 'text-right' : 'text-left';

  return (
    <div className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] overflow-hidden sp-shadow-card bg-[#E2E8F0] dark:bg-[#1E293B]">
      {/* Word-style Window Title Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#252E78] px-4 py-2 text-[#FFFFFF]">
        <div className="flex items-center gap-2 min-w-0">
          <FileText className="h-4 w-4 shrink-0 text-[#93C5FD]" />
          <span className="text-xs font-semibold truncate">{documentTitle}</span>
        </div>
        {statusBadge && (
          <span
            className={`rounded px-2 py-0.5 text-[11px] font-bold ${
              statusBadge.tone === 'accepted'
                ? 'bg-[#DCFCE7] text-[#15803D]'
                : 'bg-[#FFE4E6] text-[#BE123C]'
            }`}
          >
            Status: {statusBadge.label}
          </span>
        )}
      </div>

      {/* Word-style Formatting Ribbon */}
      <div className="flex flex-wrap items-center gap-2 bg-[#F8FAFC] dark:bg-[#0F172A] border-b border-[#CBD5E1] dark:border-[#334155] px-3 py-2 text-xs">
        {/* Font Family */}
        <div className="inline-flex items-center gap-1 rounded-md border border-[#CBD5E1] dark:border-[#334155] bg-[#FFFFFF] dark:bg-[#1E293B] p-0.5">
          <button
            type="button"
            onClick={() => setFontStyle('serif')}
            className={`rounded px-2.5 py-1 font-serif text-xs transition-colors ${
              fontStyle === 'serif'
                ? 'bg-[#252E78] text-[#FFFFFF] font-semibold'
                : 'text-[#334155] dark:text-[#CBD5E1] hover:bg-[#EEF2F9] dark:hover:bg-[#334155]'
            }`}
          >
            Serif Resmi
          </button>
          <button
            type="button"
            onClick={() => setFontStyle('sans')}
            className={`rounded px-2.5 py-1 font-sans text-xs transition-colors ${
              fontStyle === 'sans'
                ? 'bg-[#252E78] text-[#FFFFFF] font-semibold'
                : 'text-[#334155] dark:text-[#CBD5E1] hover:bg-[#EEF2F9] dark:hover:bg-[#334155]'
            }`}
          >
            Sans Modern
          </button>
        </div>

        {/* Font Scale */}
        <div className="inline-flex items-center gap-1 rounded-md border border-[#CBD5E1] dark:border-[#334155] bg-[#FFFFFF] dark:bg-[#1E293B] px-1.5 py-0.5">
          <Type className="h-3.5 w-3.5 text-[#64748B] dark:text-[#94A3B8] mr-0.5" />
          {(['sm', 'base', 'lg'] as const).map((sz) => (
            <button
              key={sz}
              type="button"
              onClick={() => setFontScale(sz)}
              className={`rounded px-2 py-1 text-[11px] font-semibold transition-colors ${
                fontScale === sz
                  ? 'bg-[#252E78] text-[#FFFFFF]'
                  : 'text-[#334155] dark:text-[#CBD5E1] hover:bg-[#EEF2F9] dark:hover:bg-[#334155]'
              }`}
            >
              {sz === 'sm' ? '11pt' : sz === 'lg' ? '14pt' : '12pt'}
            </button>
          ))}
        </div>

        {/* Text Alignment + Emphasis + Bullet */}
        <div className="inline-flex items-center gap-0.5 rounded-md border border-[#CBD5E1] dark:border-[#334155] bg-[#FFFFFF] dark:bg-[#1E293B] p-0.5">
          <button
            type="button"
            title="Huruf Besar/Tegas pada Teks Terpilih"
            onClick={wrapSelectionBoldMarker}
            className={`rounded p-1.5 transition-colors ${
              headerBold
                ? 'bg-[#252E78] text-[#FFFFFF]'
                : 'text-[#334155] dark:text-[#CBD5E1] hover:bg-[#EEF2F9] dark:hover:bg-[#334155]'
            }`}
          >
            <Bold className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title="Sisipkan Poin Daftar"
            onClick={handleInsertBullet}
            className="rounded p-1.5 text-[#334155] dark:text-[#CBD5E1] hover:bg-[#EEF2F9] dark:hover:bg-[#334155] transition-colors"
          >
            <List className="h-3.5 w-3.5" />
          </button>
          <span className="mx-1 h-4 w-px bg-[#CBD5E1] dark:bg-[#334155]" />
          <button
            type="button"
            title="Rata Kiri"
            onClick={() => setTextAlign('left')}
            className={`rounded p-1.5 transition-colors ${
              textAlign === 'left'
                ? 'bg-[#252E78] text-[#FFFFFF]'
                : 'text-[#334155] dark:text-[#CBD5E1] hover:bg-[#EEF2F9] dark:hover:bg-[#334155]'
            }`}
          >
            <AlignLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title="Rata Tengah"
            onClick={() => setTextAlign('center')}
            className={`rounded p-1.5 transition-colors ${
              textAlign === 'center'
                ? 'bg-[#252E78] text-[#FFFFFF]'
                : 'text-[#334155] dark:text-[#CBD5E1] hover:bg-[#EEF2F9] dark:hover:bg-[#334155]'
            }`}
          >
            <AlignCenter className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title="Rata Kanan"
            onClick={() => setTextAlign('right')}
            className={`rounded p-1.5 transition-colors ${
              textAlign === 'right'
                ? 'bg-[#252E78] text-[#FFFFFF]'
                : 'text-[#334155] dark:text-[#CBD5E1] hover:bg-[#EEF2F9] dark:hover:bg-[#334155]'
            }`}
          >
            <AlignRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Optional Quick-Insert Field Chips for Master Template */}
        {quickInsertFields && quickInsertFields.length > 0 && (
          <div className="w-full pt-2 mt-1 border-t border-[#E2E8F0] dark:border-[#334155] flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8] mr-1">
              Sisipkan Data Otomatis:
            </span>
            {quickInsertFields.map((field) => (
              <button
                key={field.token}
                type="button"
                onClick={() => insertAtCursor(field.token)}
                className="inline-flex items-center gap-1 rounded border border-[#CBD5E1] dark:border-[#475569] bg-[#FFFFFF] dark:bg-[#1E293B] px-2 py-0.5 text-[11px] font-medium text-[#252E78] dark:text-[#93C5FD] hover:bg-[#EEF2F9] dark:hover:bg-[#334155] transition-colors"
              >
                <Plus className="h-2.5 w-2.5" />
                <span>{field.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Document Workspace Canvas with White A4 Paper Sheet */}
      <div className="p-3 sm:p-6 bg-[#CBD5E1]/70 dark:bg-[#0F172A]/85">
        <div className="mx-auto max-w-[740px] rounded-sm bg-[#FFFFFF] text-[#0F172A] shadow-lg border border-[#CBD5E1] px-6 py-7 sm:px-11 sm:py-9 space-y-5">
          {/* Official Clasnet Paper Letterhead (Kop Surat) */}
          <div className="border-b-[3px] border-double border-[#0F172A] pb-4 flex flex-col sm:flex-row sm:items-center gap-4">
            <ClasnetLogo variant="mark" tone="light-card" className="h-10 w-auto shrink-0" />
            <div className="min-w-0">
              <p className="font-display text-sm sm:text-base font-extrabold tracking-wide text-[#0F172A] uppercase">
                Clasnet Group — Divisi Prakerin & Magang
              </p>
              <p className="text-xs text-[#334155] leading-snug mt-0.5">
                {programInfo.officeAddress}
              </p>
              <p className="text-[11px] text-[#475569] mt-0.5">
                Telp: {programInfo.contactPhone} · Email: {programInfo.contactEmail}
              </p>
            </div>
          </div>

          {/* Document Envelope Header (Email Tujuan, Catatan Admin, & Perihal/Subjek) */}
          <div className="space-y-2.5 rounded-md bg-[#F8FAFC] border border-[#E2E8F0] p-3.5 text-sm">
            {onRecipientEmailChange && (
              <div className="grid grid-cols-1 sm:grid-cols-12 sm:items-center gap-1.5">
                <label
                  htmlFor="word-recipient-email"
                  className="sm:col-span-3 text-xs font-bold text-[#475569]"
                >
                  Email Penerima
                </label>
                <input
                  id="word-recipient-email"
                  type="email"
                  required
                  value={recipientEmail || ''}
                  onChange={(e) => onRecipientEmailChange(e.target.value)}
                  className="sm:col-span-9 rounded border border-[#CBD5E1] bg-[#FFFFFF] px-3 py-1.5 text-sm text-[#0F172A] focus:border-[#252E78] focus:outline-none"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-12 sm:items-center gap-1.5">
              <label
                htmlFor="word-letter-subject"
                className="sm:col-span-3 text-xs font-bold text-[#475569]"
              >
                Perihal / Subjek Email
              </label>
              <input
                id="word-letter-subject"
                type="text"
                required
                value={subject}
                onChange={(e) => onSubjectChange(e.target.value)}
                className="sm:col-span-9 rounded border border-[#CBD5E1] bg-[#FFFFFF] px-3 py-1.5 text-sm font-semibold text-[#0F172A] focus:border-[#252E78] focus:outline-none"
              />
            </div>

            {onAdminNotesChange && (
              <div className="grid grid-cols-1 sm:grid-cols-12 sm:items-center gap-1.5">
                <label
                  htmlFor="word-admin-notes"
                  className="sm:col-span-3 text-xs font-bold text-[#475569]"
                >
                  Catatan Admin
                </label>
                <input
                  id="word-admin-notes"
                  type="text"
                  value={adminNotes || ''}
                  onChange={(e) => onAdminNotesChange(e.target.value)}
                  placeholder="Catatan khusus penempatan atau jadwal..."
                  className="sm:col-span-9 rounded border border-[#CBD5E1] bg-[#FFFFFF] px-3 py-1.5 text-sm text-[#0F172A] focus:border-[#252E78] focus:outline-none"
                />
              </div>
            )}
          </div>

          {/* Paper Letter Body Editor */}
          <div>
            <textarea
              ref={textareaRef}
              rows={minRows}
              required
              value={body}
              onChange={(e) => onBodyChange(e.target.value)}
              aria-label="Isi Surat Keputusan"
              className={`w-full resize-y bg-transparent text-[#0F172A] leading-relaxed focus:outline-none ${fontClass} ${sizeClass} ${alignClass} ${
                headerBold ? 'font-semibold' : 'font-normal'
              }`}
            />
          </div>
        </div>
      </div>

      {/* Word-style Bottom Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#F8FAFC] dark:bg-[#0F172A] border-t border-[#CBD5E1] dark:border-[#334155] px-4 py-1.5 text-[11px] text-[#475569] dark:text-[#94A3B8]">
        <span>Halaman 1 dari 1 · Dokumen Surat Resmi</span>
        <span>
          {stats.paragraphs} Paragraf · {stats.words} Kata · {stats.chars} Karakter
        </span>
      </div>
    </div>
  );
}

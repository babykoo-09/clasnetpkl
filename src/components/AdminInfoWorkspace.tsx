import React, { useMemo, useState } from 'react';
import {
  Building2,
  Check,
  Clock,
  ExternalLink,
  GraduationCap,
  Layers,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { Link } from '../lib/router';
import { buildWhatsappHref, formatWhatsappDisplay } from '../lib/whatsapp';
import { PrakerinProgramInfo } from '../types/prakerin';

type EditorSection = 'identitas' | 'kontak' | 'syarat' | 'jurusan';

interface AdminInfoWorkspaceProps {
  editInfo: PrakerinProgramInfo;
  savedInfo: PrakerinProgramInfo;
  savingInfo: boolean;
  onChange: React.Dispatch<React.SetStateAction<PrakerinProgramInfo>>;
  onSubmit: (e: React.FormEvent) => void;
  onReset: () => void;
}

const SECTION_ITEMS: {
  id: EditorSection;
  label: string;
  caption: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: 'identitas',
    label: 'Identitas & Lokasi',
    caption: 'Judul, profil & alamat kantor',
    icon: Building2,
  },
  {
    id: 'kontak',
    label: 'Kontak & WhatsApp',
    caption: 'Nomor WA tujuan, telepon & jam',
    icon: MessageCircle,
  },
  {
    id: 'syarat',
    label: 'Durasi & Persyaratan',
    caption: 'Durasi PKL & ketentuan pendaftaran',
    icon: Layers,
  },
  {
    id: 'jurusan',
    label: 'Kegiatan Jurusan',
    caption: 'Kompetensi per jurusan SMK',
    icon: GraduationCap,
  },
];

export function AdminInfoWorkspace({
  editInfo,
  savedInfo,
  savingInfo,
  onChange,
  onSubmit,
  onReset,
}: AdminInfoWorkspaceProps) {
  const [section, setSection] = useState<EditorSection>('identitas');
  const [activeGroupIdx, setActiveGroupIdx] = useState(0);
  const [newActivityDraft, setNewActivityDraft] = useState('');

  const safeGroupIdx = Math.min(
    activeGroupIdx,
    Math.max(0, editInfo.majorActivities.length - 1)
  );
  const currentGroup = editInfo.majorActivities[safeGroupIdx];

  const hasUnsavedChanges = useMemo(() => {
    return JSON.stringify(editInfo) !== JSON.stringify(savedInfo);
  }, [editInfo, savedInfo]);

  const previewWhatsappHref = buildWhatsappHref(
    editInfo.contactWhatsapp,
    editInfo.whatsappPrefillMessage
  );
  const previewWhatsappFormatted = formatWhatsappDisplay(editInfo.contactWhatsapp);

  const fieldInputClass =
    'mt-1.5 w-full rounded-lg bg-[#F8FAFC] dark:bg-[#161E2E] border border-[#E2E8F0] dark:border-[#243047] px-4 py-2.5 text-sm text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] transition-colors focus:bg-[#FFFFFF] dark:focus:bg-[#121826] focus:border-[#252E78] dark:focus:border-[#8CA4FF] focus:outline-none';

  const handleAddActivity = () => {
    const trimmed = newActivityDraft.trim();
    if (!trimmed || !currentGroup) return;
    onChange((prev) => ({
      ...prev,
      majorActivities: prev.majorActivities.map((item, idx) =>
        idx === safeGroupIdx
          ? { ...item, activities: [...item.activities, trimmed] }
          : item
      ),
    }));
    setNewActivityDraft('');
  };

  const handleAddGroup = () => {
    const nextIdx = editInfo.majorActivities.length;
    onChange((prev) => ({
      ...prev,
      majorActivities: [
        ...prev.majorActivities,
        { title: 'Jurusan Baru', activities: ['Kegiatan praktik perdana'] },
      ],
    }));
    setActiveGroupIdx(nextIdx);
    setSection('jurusan');
  };

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      {/* Studio Toolbar: Chapter Tabs + Action Controls */}
      <div className="rounded-xl bg-[#FFFFFF] dark:bg-[#121826] border border-[#E2E8F0] dark:border-[#243047] p-3 sm:p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <nav
          aria-label="Bagian editor info prakerin"
          className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5"
        >
          {SECTION_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all whitespace-nowrap ${
                  active
                    ? 'bg-[#252E78] text-[#FFFFFF] shadow-sm'
                    : 'text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F1F5F9] dark:hover:bg-[#1A2235]'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="flex flex-wrap items-center justify-between lg:justify-end gap-2.5 pt-2 lg:pt-0 border-t lg:border-t-0 border-[#E2E8F0] dark:border-[#243047]">
          <Link
            to="/info-prakerin"
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-[#252E78] dark:text-[#8CA4FF] hover:bg-[#EEF2F9] dark:hover:bg-[#1A2235] transition-colors whitespace-nowrap"
          >
            <span>Halaman Publik</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>

          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#334155] px-3.5 py-2 text-xs font-semibold text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F8FAFC] dark:hover:bg-[#1A2235] transition-colors whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>

          <button
            type="submit"
            disabled={savingInfo}
            className="inline-flex items-center gap-2 rounded-lg bg-[#D9231B] px-4 py-2 text-xs font-bold text-[#FFFFFF] hover:bg-[#BE1E17] disabled:opacity-60 transition-colors whitespace-nowrap"
          >
            <Save className="h-3.5 w-3.5" />
            <span>
              {savingInfo
                ? 'Menyimpan...'
                : hasUnsavedChanges
                  ? 'Simpan Perubahan'
                  : 'Tersimpan'}
            </span>
          </button>
        </div>
      </div>

      {/* Main 2-Pane Split: Left Editorial Canvas + Right Live Visual Preview */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
        {/* LEFT PANE: Active Editorial Section */}
        <div className="xl:col-span-7 rounded-xl bg-[#FFFFFF] dark:bg-[#121826] border border-[#E2E8F0] dark:border-[#243047] p-6 sm:p-8 space-y-6">
          {section === 'identitas' && (
            <>
              <div className="border-b border-[#E2E8F0] dark:border-[#243047] pb-4">
                <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  Identitas Program & Lokasi Kantor
                </h2>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1">
                  Atur tajuk utama yang menyambut sekolah mitra beserta alamat resmi pelaksanaan Prakerin.
                </p>
              </div>

              <div className="space-y-5">
                <div>
                  <label
                    htmlFor="info-tagline"
                    className="block text-sm font-semibold text-[#1E293B] dark:text-[#E2E8F0]"
                  >
                    Judul Utama Halaman
                  </label>
                  <input
                    id="info-tagline"
                    type="text"
                    required
                    value={editInfo.tagline}
                    onChange={(e) => onChange((p) => ({ ...p, tagline: e.target.value }))}
                    className={fieldInputClass}
                    placeholder="Tempat Pendaftaran Prakerin SMK..."
                  />
                </div>

                <div>
                  <label
                    htmlFor="info-overview"
                    className="block text-sm font-semibold text-[#1E293B] dark:text-[#E2E8F0]"
                  >
                    Ringkasan Program Prakerin
                  </label>
                  <textarea
                    id="info-overview"
                    rows={4}
                    required
                    value={editInfo.overview}
                    onChange={(e) => onChange((p) => ({ ...p, overview: e.target.value }))}
                    className={fieldInputClass}
                  />
                </div>

                <div>
                  <label
                    htmlFor="info-locsum"
                    className="block text-sm font-semibold text-[#1E293B] dark:text-[#E2E8F0]"
                  >
                    Ringkasan Kota / Wilayah
                  </label>
                  <input
                    id="info-locsum"
                    type="text"
                    required
                    value={editInfo.locationSummary}
                    onChange={(e) =>
                      onChange((p) => ({ ...p, locationSummary: e.target.value }))
                    }
                    className={fieldInputClass}
                  />
                </div>

                <div>
                  <label
                    htmlFor="info-address"
                    className="block text-sm font-semibold text-[#1E293B] dark:text-[#E2E8F0]"
                  >
                    Alamat Lengkap Kantor & Lab Clasnet
                  </label>
                  <textarea
                    id="info-address"
                    rows={3}
                    required
                    value={editInfo.officeAddress}
                    onChange={(e) =>
                      onChange((p) => ({ ...p, officeAddress: e.target.value }))
                    }
                    className={fieldInputClass}
                  />
                  <p className="mt-1.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                    Alamat ini otomatis digunakan pada kop surat keputusan email dan halaman Info Prakerin.
                  </p>
                </div>
              </div>
            </>
          )}

          {section === 'kontak' && (
            <>
              <div className="border-b border-[#E2E8F0] dark:border-[#243047] pb-4">
                <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  Kontak Resmi & Tombol WhatsApp Mengambang
                </h2>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1">
                  Pengaturan WhatsApp di sini langsung memperbarui tombol Chat WhatsApp di pojok kanan bawah seluruh halaman portal.
                </p>
              </div>

              <div className="rounded-xl bg-[#F0FDF4] dark:bg-[#052E16]/45 border border-[#BBF7D0] dark:border-[#166534] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-[#14532D] dark:text-[#86EFAC]">
                      Konfigurasi Tombol WhatsApp Portal
                    </p>
                    <p className="text-xs text-[#166534] dark:text-[#BBF7D0] mt-0.5">
                      Format fleksibel (contoh: 085643195442 atau 6285643195442).
                    </p>
                  </div>
                  <a
                    href={previewWhatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-3 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#166534] transition-colors"
                  >
                    <span>Uji Chat</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="info-whatsapp"
                      className="block text-sm font-semibold text-[#14532D] dark:text-[#DCFCE7]"
                    >
                      Nomor WhatsApp Tujuan
                    </label>
                    <input
                      id="info-whatsapp"
                      type="tel"
                      value={editInfo.contactWhatsapp || ''}
                      onChange={(e) =>
                        onChange((p) => ({ ...p, contactWhatsapp: e.target.value }))
                      }
                      placeholder="085643195442"
                      className="mt-1.5 w-full rounded-lg bg-[#FFFFFF] dark:bg-[#0B0F1A] border border-[#86EFAC] dark:border-[#166534] px-4 py-2.5 text-sm font-mono text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                    />
                    <p className="mt-1 text-[11px] font-mono text-[#166534] dark:text-[#86EFAC]">
                      Terformat: {previewWhatsappFormatted}
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="info-hours"
                      className="block text-sm font-semibold text-[#14532D] dark:text-[#DCFCE7]"
                    >
                      Jam Layanan Admin
                    </label>
                    <input
                      id="info-hours"
                      type="text"
                      required
                      value={editInfo.serviceHours}
                      onChange={(e) =>
                        onChange((p) => ({ ...p, serviceHours: e.target.value }))
                      }
                      className="mt-1.5 w-full rounded-lg bg-[#FFFFFF] dark:bg-[#0B0F1A] border border-[#86EFAC] dark:border-[#166534] px-4 py-2.5 text-sm text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="info-wa-msg"
                    className="block text-sm font-semibold text-[#14532D] dark:text-[#DCFCE7]"
                  >
                    Pesan Pembuka Otomatis WhatsApp
                  </label>
                  <textarea
                    id="info-wa-msg"
                    rows={2}
                    value={editInfo.whatsappPrefillMessage || ''}
                    onChange={(e) =>
                      onChange((p) => ({
                        ...p,
                        whatsappPrefillMessage: e.target.value,
                      }))
                    }
                    placeholder="Halo Admin Clasnet, saya ingin bertanya mengenai program Prakerin..."
                    className="mt-1.5 w-full rounded-lg bg-[#FFFFFF] dark:bg-[#0B0F1A] border border-[#86EFAC] dark:border-[#166534] px-4 py-2.5 text-sm text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="info-phone"
                    className="block text-sm font-semibold text-[#1E293B] dark:text-[#E2E8F0]"
                  >
                    Nomor Telepon Kantor
                  </label>
                  <input
                    id="info-phone"
                    type="text"
                    required
                    value={editInfo.contactPhone}
                    onChange={(e) =>
                      onChange((p) => ({ ...p, contactPhone: e.target.value }))
                    }
                    className={fieldInputClass}
                  />
                </div>
                <div>
                  <label
                    htmlFor="info-email"
                    className="block text-sm font-semibold text-[#1E293B] dark:text-[#E2E8F0]"
                  >
                    Email Resmi Prakerin
                  </label>
                  <input
                    id="info-email"
                    type="email"
                    required
                    value={editInfo.contactEmail}
                    onChange={(e) =>
                      onChange((p) => ({ ...p, contactEmail: e.target.value }))
                    }
                    className={fieldInputClass}
                  />
                </div>
              </div>
            </>
          )}

          {section === 'syarat' && (
            <>
              <div className="border-b border-[#E2E8F0] dark:border-[#243047] pb-4">
                <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  Durasi & Ketentuan Pendaftaran
                </h2>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1">
                  Atur rentang waktu pelaksanaan PKL serta persyaratan berkas pengajuan bagi peserta individu maupun kelompok.
                </p>
              </div>

              <div className="space-y-5">
                <div>
                  <label
                    htmlFor="info-dur"
                    className="block text-sm font-semibold text-[#1E293B] dark:text-[#E2E8F0]"
                  >
                    Rentang Durasi Pelaksanaan PKL
                  </label>
                  <input
                    id="info-dur"
                    type="text"
                    required
                    value={editInfo.durationSummary}
                    onChange={(e) =>
                      onChange((p) => ({ ...p, durationSummary: e.target.value }))
                    }
                    className={fieldInputClass}
                  />
                </div>

                <div>
                  <label
                    htmlFor="info-req"
                    className="block text-sm font-semibold text-[#1E293B] dark:text-[#E2E8F0]"
                  >
                    Ketentuan & Persyaratan Pendaftaran
                  </label>
                  <textarea
                    id="info-req"
                    rows={5}
                    required
                    value={editInfo.requirementsSummary}
                    onChange={(e) =>
                      onChange((p) => ({ ...p, requirementsSummary: e.target.value }))
                    }
                    className={fieldInputClass}
                  />
                </div>
              </div>
            </>
          )}

          {section === 'jurusan' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] dark:border-[#243047] pb-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    Daftar Kegiatan per Jurusan
                  </h2>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1">
                    Pilih jurusan untuk menyunting butir kegiatannya secara terstruktur tanpa kode mentah.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddGroup}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#252E78]/35 dark:border-[#4C64E8]/50 px-3.5 py-2 text-xs font-semibold text-[#252E78] dark:text-[#8CA4FF] hover:bg-[#EEF2F9] dark:hover:bg-[#1A2235] transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Tambah Jurusan</span>
                </button>
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
                {/* Jurusan Rail */}
                <div className="md:col-span-5 space-y-1.5">
                  {editInfo.majorActivities.map((group, idx) => {
                    const selected = idx === safeGroupIdx;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setActiveGroupIdx(idx)}
                        className={`w-full flex items-center justify-between gap-2 rounded-lg px-3.5 py-2.5 text-left text-xs transition-colors ${
                          selected
                            ? 'bg-[#EEF2F9] dark:bg-[#1A2235] font-bold text-[#252E78] dark:text-[#8CA4FF] border border-[#252E78]/30 dark:border-[#4C64E8]/40'
                            : 'bg-[#F8FAFC] dark:bg-[#161E2E] font-medium text-[#475569] dark:text-[#CBD5E1] border border-transparent hover:border-[#E2E8F0] dark:hover:border-[#243047]'
                        }`}
                      >
                        <span className="truncate">{group.title || `Jurusan #${idx + 1}`}</span>
                        <span className="font-mono tabular-nums text-[11px] opacity-75 shrink-0">
                          {group.activities.filter((a) => a.trim()).length}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Selected Jurusan Interactive Item Editor */}
                {currentGroup && (
                  <div className="md:col-span-7 space-y-4">
                    <div className="flex items-end gap-2">
                      <div className="flex-1">
                        <label
                          htmlFor="active-group-title"
                          className="block text-xs font-semibold text-[#475569] dark:text-[#CBD5E1]"
                        >
                          Nama Kelompok Jurusan
                        </label>
                        <input
                          id="active-group-title"
                          type="text"
                          value={currentGroup.title}
                          onChange={(e) => {
                            const val = e.target.value;
                            onChange((prev) => ({
                              ...prev,
                              majorActivities: prev.majorActivities.map((item, i) =>
                                i === safeGroupIdx ? { ...item, title: val } : item
                              ),
                            }));
                          }}
                          className={fieldInputClass}
                        />
                      </div>
                      {editInfo.majorActivities.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            onChange((prev) => ({
                              ...prev,
                              majorActivities: prev.majorActivities.filter(
                                (_, i) => i !== safeGroupIdx
                              ),
                            }));
                            setActiveGroupIdx(Math.max(0, safeGroupIdx - 1));
                          }}
                          title="Hapus kelompok jurusan ini"
                          className="inline-flex h-[42px] items-center justify-center rounded-lg border border-[#FECDD3] dark:border-[#9F1239] px-3 text-xs font-semibold text-[#BE123C] dark:text-[#FB7185] hover:bg-[#FFF1F2] dark:hover:bg-[#4C0519]/40 transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>

                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-[#475569] dark:text-[#CBD5E1]">
                        Butir Kegiatan Praktik
                      </p>
                      <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                        {currentGroup.activities.map((activity, actIdx) => (
                          <div key={actIdx} className="flex items-center gap-2">
                            <span className="font-mono text-[11px] tabular-nums text-[#64748B] w-5 text-right shrink-0">
                              {actIdx + 1}.
                            </span>
                            <input
                              type="text"
                              value={activity}
                              onChange={(e) => {
                                const val = e.target.value;
                                onChange((prev) => ({
                                  ...prev,
                                  majorActivities: prev.majorActivities.map((grp, gIdx) =>
                                    gIdx === safeGroupIdx
                                      ? {
                                          ...grp,
                                          activities: grp.activities.map((act, aIdx) =>
                                            aIdx === actIdx ? val : act
                                          ),
                                        }
                                      : grp
                                  ),
                                }));
                              }}
                              className="flex-1 rounded-lg bg-[#F8FAFC] dark:bg-[#161E2E] border border-[#E2E8F0] dark:border-[#243047] px-3 py-2 text-xs text-[#0F172A] dark:text-[#F8FAFC] focus:border-[#252E78] dark:focus:border-[#8CA4FF] focus:outline-none"
                            />
                            <button
                              type="button"
                              aria-label="Hapus butir kegiatan"
                              onClick={() =>
                                onChange((prev) => ({
                                  ...prev,
                                  majorActivities: prev.majorActivities.map((grp, gIdx) =>
                                    gIdx === safeGroupIdx
                                      ? {
                                          ...grp,
                                          activities: grp.activities.filter(
                                            (_, aIdx) => aIdx !== actIdx
                                          ),
                                        }
                                      : grp
                                  ),
                                }))
                              }
                              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#94A3B8] hover:text-[#BE123C] dark:hover:text-[#FB7185] hover:bg-[#FFF1F2] dark:hover:bg-[#4C0519]/30 transition-colors shrink-0"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>

                      <div className="flex items-center gap-2 pt-2">
                        <input
                          type="text"
                          value={newActivityDraft}
                          onChange={(e) => setNewActivityDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddActivity();
                            }
                          }}
                          placeholder="Ketik kegiatan baru lalu tekan Enter..."
                          className="flex-1 rounded-lg bg-[#F8FAFC] dark:bg-[#161E2E] border border-dashed border-[#CBD5E1] dark:border-[#334155] px-3 py-2 text-xs text-[#0F172A] dark:text-[#F8FAFC] focus:border-[#252E78] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={handleAddActivity}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#252E78] px-3 py-2 text-xs font-semibold text-[#FFFFFF] hover:bg-[#1D2460] transition-colors shrink-0"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Tambah</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* RIGHT PANE: Sticky Live Visual Preview */}
        <aside className="xl:col-span-5 xl:sticky xl:top-20 space-y-5">
          <div className="rounded-xl bg-[#FFFFFF] dark:bg-[#121826] border border-[#E2E8F0] dark:border-[#243047] overflow-hidden">
            <div className="px-5 py-3.5 bg-[#F8FAFC] dark:bg-[#161E2E] border-b border-[#E2E8F0] dark:border-[#243047] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#252E78] dark:text-[#8CA4FF]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Pratinjau Tampilan Pengunjung</span>
              </div>
              <span className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                {hasUnsavedChanges ? 'Perubahan belum disimpan' : 'Sesuai halaman publik'}
              </span>
            </div>

            <div className="p-5 sm:p-6 space-y-5">
              {/* Live Header Preview */}
              <div className="space-y-2 border-b border-[#E2E8F0] dark:border-[#243047] pb-4">
                <p className="text-[11px] font-mono font-medium text-[#C81E17] dark:text-[#F87171]">
                  Tempat Pendaftaran Prakerin · Clasnet Group
                </p>
                <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] leading-snug">
                  {editInfo.tagline || 'Judul program'}
                </h3>
                <p className="text-xs leading-relaxed text-[#475569] dark:text-[#CBD5E1] line-clamp-3">
                  {editInfo.overview}
                </p>
                <div className="pt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                  <span>{editInfo.locationSummary}</span>
                  <span aria-hidden="true">·</span>
                  <span>{editInfo.durationSummary}</span>
                </div>
              </div>

              {/* Live Contact & Address Preview */}
              <div className="grid grid-cols-1 gap-3 text-xs">
                <div className="flex items-start gap-2.5 text-[#334155] dark:text-[#CBD5E1]">
                  <MapPin className="h-4 w-4 text-[#C81E17] dark:text-[#F87171] shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{editInfo.officeAddress}</p>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[#334155] dark:text-[#CBD5E1]">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-[#252E78] dark:text-[#8CA4FF]" />
                    <span>{editInfo.serviceHours}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono">
                    <Phone className="h-3.5 w-3.5 text-[#64748B]" />
                    <span>{editInfo.contactPhone}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono">
                    <Mail className="h-3.5 w-3.5 text-[#64748B]" />
                    <span>{editInfo.contactEmail}</span>
                  </span>
                </div>
              </div>

              {/* Live Active Jurusan Preview */}
              {currentGroup && (
                <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#243047] space-y-2.5">
                  <p className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    {currentGroup.title}
                  </p>
                  <ul className="space-y-1.5">
                    {currentGroup.activities
                      .filter((a) => a.trim())
                      .slice(0, 6)
                      .map((act, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-2 text-xs text-[#475569] dark:text-[#CBD5E1]"
                        >
                          <Check className="h-3.5 w-3.5 text-[#15803D] dark:text-[#4ADE80] shrink-0 mt-0.5" />
                          <span>{act}</span>
                        </li>
                      ))}
                    {currentGroup.activities.filter((a) => a.trim()).length > 6 && (
                      <li className="text-[11px] text-[#64748B] pl-5">
                        +{currentGroup.activities.filter((a) => a.trim()).length - 6} kegiatan lainnya
                      </li>
                    )}
                  </ul>
                </div>
              )}

              {/* Live Floating WhatsApp Button Preview */}
              <div className="rounded-lg bg-[#F8FAFC] dark:bg-[#161E2E] border border-[#E2E8F0] dark:border-[#243047] p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                    Tombol WhatsApp Pojok Kanan Bawah
                  </p>
                  <p className="text-[11px] font-mono text-[#15803D] dark:text-[#4ADE80] truncate mt-0.5">
                    {previewWhatsappFormatted}
                  </p>
                </div>

                <a
                  href={previewWhatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-[#15803D] hover:bg-[#166534] px-3.5 py-2 text-xs font-semibold text-[#FFFFFF] shadow-sm shrink-0 transition-colors"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>Chat WhatsApp</span>
                </a>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </form>
  );
}

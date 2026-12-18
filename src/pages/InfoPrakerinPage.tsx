import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Copy,
  GraduationCap,
  Mail,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  Send,
  UserCheck,
  Users,
} from 'lucide-react';
import { useToast } from '../components/Toast';
import { DIVISION_OPTIONS, getCurrentYear, getYearBatches, MOCK_PROGRAM_INFO } from '../data/mockInfo';
import { saveRegistrationForDemoAdmin } from '../lib/demoAdmin';
import { Link } from '../lib/router';
import { buildWhatsappHref, formatWhatsappDisplay } from '../lib/whatsapp';
import { Division, PrakerinProgramInfo, PrakerinRegistration } from '../types/prakerin';

const REGISTRATION_STORAGE_KEY = 'clasnet_prakerin_registrations_v1';

const MAJOR_OPTIONS = [
  'TKJ / TJKT (Teknik Komputer & Jaringan)',
  'RPL / PPLG (Rekayasa Perangkat Lunak)',
  'Elektro / TEI / Mekatronika',
  'Multimedia / Animasi / Broadcast',
  'Teknik Informatika / Sistem Informasi (Kampus)',
  'Lainnya',
];

function loadSavedRegistrations(): PrakerinRegistration[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(REGISTRATION_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as PrakerinRegistration[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

interface InfoPrakerinPageProps {
  programInfo?: PrakerinProgramInfo;
  isAdmin?: boolean;
  onRegistrationSubmitted?: (reg: PrakerinRegistration) => void;
}

export function InfoPrakerinPage({
  programInfo = MOCK_PROGRAM_INFO,
  isAdmin = false,
  onRegistrationSubmitted,
}: InfoPrakerinPageProps) {
  const { showToast } = useToast();

  const [fullName, setFullName] = useState('');
  const [nisnOrNim, setNisnOrNim] = useState('');
  const [gender, setGender] = useState<'Laki-laki' | 'Perempuan'>('Laki-laki');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [school, setSchool] = useState('');
  const [majorChoice, setMajorChoice] = useState(MAJOR_OPTIONS[0]);
  const [customMajor, setCustomMajor] = useState('');
  const [gradeOrSemester, setGradeOrSemester] = useState('Kelas XI');
  const yearOptions = getYearBatches({ includeNextYear: true });
  const [division, setDivision] = useState<Division>('TKJ / TJKT');
  const [batchPeriod, setBatchPeriod] = useState(String(getCurrentYear()));
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [participantMode, setParticipantMode] = useState<'Individu' | 'Kelompok'>('Individu');
  const [teamMembers, setTeamMembers] = useState('');
  const [notes, setNotes] = useState('');
  const [agreed, setAgreed] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [latestRegistration, setLatestRegistration] = useState<PrakerinRegistration | null>(null);
  const [savedRegistrations, setSavedRegistrations] = useState<PrakerinRegistration[]>(
    loadSavedRegistrations
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(
        REGISTRATION_STORAGE_KEY,
        JSON.stringify(savedRegistrations)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [savedRegistrations]);

  const resolvedMajor =
    majorChoice === 'Lainnya' ? customMajor.trim() : majorChoice;

  const handleSubmitRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (fullName.trim().length < 2) {
      setFormError('Nama lengkap calon peserta wajib diisi (minimal 2 karakter).');
      return;
    }
    const cleanPhone = whatsapp.replace(/[^\d+]/g, '');
    if (cleanPhone.length < 9) {
      setFormError('Nomor WhatsApp aktif tidak valid (minimal 9 digit).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError('Format alamat email tidak valid.');
      return;
    }
    if (school.trim().length < 2) {
      setFormError('Nama asal sekolah / perguruan tinggi wajib diisi.');
      return;
    }
    if (resolvedMajor.length < 2) {
      setFormError('Jurusan / kompetensi keahlian wajib diisi.');
      return;
    }
    if (!startDate || !endDate) {
      setFormError('Tanggal mulai dan tanggal selesai Prakerin wajib dipilih.');
      return;
    }
    if (endDate < startDate) {
      setFormError('Tanggal selesai tidak boleh lebih awal dari tanggal mulai.');
      return;
    }
    if (!agreed) {
      setFormError('Centang pernyataan kesediaan mengikuti ketentuan Prakerin Clasnet.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/prakerin/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          nisnOrNim: nisnOrNim.trim(),
          gender,
          whatsapp: whatsapp.trim(),
          email: email.trim(),
          address: address.trim(),
          school: school.trim(),
          major: resolvedMajor,
          gradeOrSemester: gradeOrSemester.trim(),
          division,
          batchPeriod,
          startDate,
          endDate,
          participantMode,
          teamMembers: participantMode === 'Kelompok' ? teamMembers.trim() : '',
          notes: notes.trim(),
        }),
      });

      const payload = (await response.json()) as {
        registration?: PrakerinRegistration;
        error?: string;
      };

      if (!response.ok || !payload.registration) {
        setFormError(
          payload.error || 'Gagal mengirim formulir pendaftaran. Periksa kembali data Anda.'
        );
        return;
      }

      setLatestRegistration(payload.registration);
      setSavedRegistrations((prev) => [payload.registration!, ...prev].slice(0, 10));
      saveRegistrationForDemoAdmin(payload.registration);
      onRegistrationSubmitted?.(payload.registration);
      showToast(
        `Pendaftaran Prakerin berhasil dikirim (${payload.registration.registrationCode})!`,
        'success'
      );
    } catch {
      setFormError('Gagal terhubung ke server pendaftaran. Silakan coba lagi.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyReceipt = async (reg: PrakerinRegistration) => {
    const summaryText = [
      `BUKTI PENDAFTARAN PESERTA PRAKERIN CLASNET`,
      `Kode Registrasi : ${reg.registrationCode}`,
      `Nama Lengkap    : ${reg.fullName}`,
      reg.nisnOrNim ? `NIS / NIM       : ${reg.nisnOrNim}` : '',
      `Sekolah/Kampus  : ${reg.school} (${reg.major} · ${reg.gradeOrSemester})`,
      `Divisi Pilihan  : ${reg.division}`,
      `Tahun Angkatan  : ${reg.batchPeriod} (${reg.startDate} s.d. ${reg.endDate})`,
      `Mode Peserta    : ${reg.participantMode}${reg.teamMembers ? ` (${reg.teamMembers})` : ''}`,
      `WhatsApp/Email  : ${reg.whatsapp} · ${reg.email}`,
    ]
      .filter(Boolean)
      .join('\n');

    try {
      await navigator.clipboard.writeText(summaryText);
      showToast('Ringkasan bukti pendaftaran disalin ke clipboard.', 'success');
    } catch {
      showToast('Tidak dapat menyalin otomatis pada peramban ini.', 'info');
    }
  };

  const resetFormForAnother = () => {
    setLatestRegistration(null);
    setFullName('');
    setNisnOrNim('');
    setWhatsapp('');
    setEmail('');
    setAddress('');
    setTeamMembers('');
    setNotes('');
    setAgreed(false);
    setFormError('');
  };

  const inputClass =
    'mt-1.5 w-full rounded-md bg-[#EEF2F9] dark:bg-[#1A2235] px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] sp-input-inset focus:bg-[#FFFFFF] dark:focus:bg-[#121826] focus:outline-none focus:ring-2 focus:ring-[#252E78] dark:focus:ring-[#8CA4FF]';

  return (
    <div className="min-w-0">
      {/* 1. Tempat Pendaftaran Prakerin SMK */}
      <header className="border-b border-[#E2E8F0] dark:border-[#243047] pb-5 sm:pb-7 flex flex-col xl:flex-row xl:items-end xl:justify-between gap-4 sm:gap-6">
        <div>
          <p className="text-[11px] sm:text-xs font-mono font-medium text-[#C81E17] dark:text-[#F87171]">
            Tempat Pendaftaran Prakerin · Clasnet Group
          </p>
          <h1 className="mt-1.5 sm:mt-2 font-display text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] sm:text-3xl max-w-3xl">
            {programInfo.tagline}
          </h1>
          <p className="mt-2 sm:mt-3 text-xs sm:text-sm leading-relaxed text-[#475569] dark:text-[#CBD5E1] max-w-3xl">
            {programInfo.overview}
          </p>

          <div className="mt-4 sm:mt-5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#475569] dark:text-[#CBD5E1]">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-[#C81E17] dark:text-[#F87171]" />
              <span>
                <strong className="text-[#0F172A] dark:text-[#F8FAFC]">Lokasi:</strong>{' '}
                {programInfo.locationSummary}
              </span>
            </span>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <span>
              <strong className="text-[#0F172A] dark:text-[#F8FAFC]">Durasi:</strong>{' '}
              {programInfo.durationSummary}
            </span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 shrink-0 w-full sm:w-auto">
          {isAdmin && (
            <Link
              to="/admin?tab=info"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-[#252E78]/40 dark:border-[#4C64E8]/60 bg-[#FFFFFF] dark:bg-[#121826] px-5 py-3 text-xs font-bold uppercase tracking-[1.2px] text-[#252E78] dark:text-[#8CA4FF] hover:bg-[#EEF2F9] dark:hover:bg-[#1A2235] transition-colors whitespace-nowrap"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>Edit Info di Panel Admin</span>
            </Link>
          )}
          <a
            href="#formulir-pendaftaran"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#D9231B] px-6 py-3 text-xs font-bold uppercase tracking-[1.4px] text-[#FFFFFF] hover:bg-[#BE1E17] transition-colors whitespace-nowrap"
          >
            <span>Isi Formulir Pendaftaran</span>
            <ArrowRight className="h-4 w-4" />
          </a>
        </div>
      </header>

      {/* Informasi Lengkap Tempat Pendaftaran Prakerin (Di dalam web ini) */}
      <section className="mt-6 sm:mt-8 grid grid-cols-1 gap-3.5 sm:gap-5 md:grid-cols-3">
        <div className="rounded-lg bg-[#FFFFFF] dark:bg-[#121826] border border-[#E2E8F0] dark:border-[#243047] p-4 sm:p-5 sp-shadow-card space-y-1.5 sm:space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-mono font-semibold text-[#C81E17] dark:text-[#F87171]">
            <MapPin className="h-4 w-4" />
            <span>Lokasi Kantor & Lab Clasnet</span>
          </div>
          <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Tempat Pendaftaran & Pelaksanaan
          </h2>
          <p className="text-sm leading-relaxed text-[#475569] dark:text-[#CBD5E1]">
            {programInfo.officeAddress}
          </p>
        </div>

        <div className="rounded-lg bg-[#FFFFFF] dark:bg-[#121826] border border-[#E2E8F0] dark:border-[#243047] p-4 sm:p-5 sp-shadow-card space-y-1.5 sm:space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-mono font-semibold text-[#252E78] dark:text-[#8CA4FF]">
            <Clock className="h-4 w-4" />
            <span>Jam Layanan & Kontak Resmi</span>
          </div>
          <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            {programInfo.serviceHours}
          </h2>
          <div className="space-y-1 text-sm text-[#475569] dark:text-[#CBD5E1]">
            <p className="inline-flex items-center gap-2">
              <Phone className="h-3.5 w-3.5 text-[#64748B] dark:text-[#94A3B8]" />
              <span className="font-mono">{programInfo.contactPhone}</span>
            </p>
            <p className="flex items-center gap-2">
              <MessageCircle className="h-3.5 w-3.5 text-[#15803D] dark:text-[#4ADE80]" />
              <a
                href={buildWhatsappHref(
                  programInfo.contactWhatsapp,
                  programInfo.whatsappPrefillMessage
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono font-medium text-[#15803D] dark:text-[#4ADE80] hover:underline"
              >
                WA {formatWhatsappDisplay(programInfo.contactWhatsapp)}
              </a>
            </p>
            <p className="flex items-center gap-2">
              <Mail className="h-3.5 w-3.5 text-[#64748B] dark:text-[#94A3B8]" />
              <span className="font-mono break-all">{programInfo.contactEmail}</span>
            </p>
          </div>
        </div>

        <div className="rounded-lg bg-[#FFFFFF] dark:bg-[#121826] border border-[#E2E8F0] dark:border-[#243047] p-4 sm:p-5 sp-shadow-card space-y-1.5 sm:space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-mono font-semibold text-[#252E78] dark:text-[#8CA4FF]">
            <ClipboardCheck className="h-4 w-4" />
            <span>Ketentuan & Persyaratan</span>
          </div>
          <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Pengajuan Individu & Kelompok
          </h2>
          <p className="text-sm leading-relaxed text-[#475569] dark:text-[#CBD5E1]">
            {programInfo.requirementsSummary}
          </p>
        </div>
      </section>

      {/* 2. Kegiatan Prakerin Sesuai Jurusanmu */}
      <section className="mt-8 sm:mt-10">
        <div className="text-left sm:text-center max-w-2xl sm:mx-auto">
          <h2 className="font-display text-xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
            Kegiatan Prakerin Sesuai Jurusanmu
          </h2>
          <p className="mt-1.5 sm:mt-2 text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1]">
            Daftar pekerjaan yang dijalankan siswa prakerin di Clasnet, disesuaikan dengan jurusan masing-masing.
          </p>
        </div>

        <div className="mt-5 sm:mt-8 grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2">
          {programInfo.majorActivities.map((group, groupIdx) => (
            <div
              key={`${group.title}-${groupIdx}`}
              className="rounded-lg bg-[#FFFFFF] dark:bg-[#121826] border border-[#E2E8F0] dark:border-[#243047] p-4 sm:p-7 sp-shadow-card"
            >
              <h3 className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                {group.title}
              </h3>

              <ul className="mt-3 sm:mt-4 space-y-2 sm:space-y-2.5">
                {group.activities.map((item, itemIdx) => (
                  <li
                    key={`${item}-${itemIdx}`}
                    className="flex items-start gap-2.5 text-sm text-[#334155] dark:text-[#CBD5E1]"
                  >
                    <span
                      aria-hidden="true"
                      className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#334155] dark:bg-[#8CA4FF] text-[#FFFFFF] dark:text-[#0B0F1A]"
                    >
                      <Check className="h-2.5 w-2.5 stroke-[3]" />
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Formulir Pendaftaran Prakerin / PKL (SMK TKJ, RPL, Multimedia, TEI) */}
      <section
        id="formulir-pendaftaran"
        className="mt-10 sm:mt-14 border-t border-[#E2E8F0] dark:border-[#243047] pt-8 sm:pt-10 scroll-mt-24"
      >
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div>
            <p className="text-xs font-mono font-medium text-[#C81E17] dark:text-[#F87171]">
              Formulir Pendaftaran Online · SMK (TKJ, RPL, Multimedia, TEI) & Mahasiswa
            </p>
            <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
              Formulir Pendaftaran Prakerin / PKL Clasnet
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#475569] dark:text-[#CBD5E1] max-w-2xl">
              Isi formulir pendaftaran peserta Prakerin langsung di halaman ini tanpa perlu berpindah ke halaman web lain.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              to="/peserta"
              className="inline-flex items-center gap-2 rounded-full border border-[#252E78]/35 dark:border-[#4C64E8]/50 bg-[#FFFFFF] dark:bg-[#121826] px-5 py-2.5 text-xs font-bold uppercase tracking-[1.2px] text-[#252E78] dark:text-[#8CA4FF] hover:border-[#252E78] dark:hover:border-[#8CA4FF] hover:bg-[#EEF2F9] dark:hover:bg-[#1A2235] transition-colors"
            >
              <span>Lihat Profil Peserta & Alumni</span>
            </Link>
          </div>
        </div>

        <div className="mt-7 grid grid-cols-1 gap-8 xl:grid-cols-12">
          {/* Left: Form or Confirmation Card */}
          <div className="xl:col-span-8">
            {latestRegistration ? (
              <div className="rounded-lg bg-[#FFFFFF] dark:bg-[#121826] border border-[#E2E8F0] dark:border-[#243047] p-6 sm:p-8 sp-shadow-heavy space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#E2E8F0] dark:border-[#243047] pb-5">
                  <div>
                    <div className="inline-flex items-center gap-2 text-xs font-mono font-semibold text-[#15803D] dark:text-[#4ADE80]">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Pendaftaran Berhasil Direkam</span>
                    </div>
                    <h3 className="mt-1.5 font-display text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      Bukti Pengajuan Peserta Prakerin
                    </h3>
                  </div>
                  <div className="rounded-md bg-[#EEF2F9] dark:bg-[#1A2235] border border-[#252E78]/20 dark:border-[#4C64E8]/35 px-4 py-2 text-left sm:text-right">
                    <p className="text-[11px] font-mono uppercase text-[#64748B] dark:text-[#94A3B8]">Kode Registrasi</p>
                    <p className="font-mono text-base font-bold text-[#252E78] dark:text-[#8CA4FF]">
                      {latestRegistration.registrationCode}
                    </p>
                  </div>
                </div>

                <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm">
                  <div className="rounded-md bg-[#F8FAFC] dark:bg-[#161E2E] border border-[#E2E8F0] dark:border-[#243047] p-3.5">
                    <dt className="text-xs text-[#64748B] dark:text-[#94A3B8]">Nama Lengkap & NIS/NIM</dt>
                    <dd className="mt-1 font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                      {latestRegistration.fullName}
                      {latestRegistration.nisnOrNim ? ` (${latestRegistration.nisnOrNim})` : ''}
                    </dd>
                  </div>
                  <div className="rounded-md bg-[#F8FAFC] dark:bg-[#161E2E] border border-[#E2E8F0] dark:border-[#243047] p-3.5">
                    <dt className="text-xs text-[#64748B] dark:text-[#94A3B8]">Kontak Peserta</dt>
                    <dd className="mt-1 font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                      {latestRegistration.whatsapp} · {latestRegistration.email}
                    </dd>
                  </div>
                  <div className="rounded-md bg-[#F8FAFC] dark:bg-[#161E2E] border border-[#E2E8F0] dark:border-[#243047] p-3.5">
                    <dt className="text-xs text-[#64748B] dark:text-[#94A3B8]">Asal Sekolah / Kampus</dt>
                    <dd className="mt-1 font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                      {latestRegistration.school}
                    </dd>
                    <dd className="text-xs text-[#475569] dark:text-[#CBD5E1] mt-0.5">
                      {latestRegistration.major} · {latestRegistration.gradeOrSemester}
                    </dd>
                  </div>
                  <div className="rounded-md bg-[#F8FAFC] dark:bg-[#161E2E] border border-[#E2E8F0] dark:border-[#243047] p-3.5">
                    <dt className="text-xs text-[#64748B] dark:text-[#94A3B8]">Penempatan & Periode</dt>
                    <dd className="mt-1 font-semibold text-[#252E78] dark:text-[#8CA4FF]">
                      Divisi {latestRegistration.division} · Tahun {latestRegistration.batchPeriod}
                    </dd>
                    <dd className="font-mono text-xs text-[#475569] dark:text-[#CBD5E1] mt-0.5">
                      {latestRegistration.startDate} s.d. {latestRegistration.endDate}
                    </dd>
                  </div>
                </dl>

                {latestRegistration.participantMode === 'Kelompok' &&
                  latestRegistration.teamMembers && (
                    <div className="rounded-md bg-[#EEF2F9] dark:bg-[#1A2235] p-4 text-xs text-[#334155] dark:text-[#CBD5E1]">
                      <strong className="text-[#0F172A] dark:text-[#F8FAFC] block mb-1">
                        Anggota Kelompok / Tim:
                      </strong>
                      {latestRegistration.teamMembers}
                    </div>
                  )}

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => handleCopyReceipt(latestRegistration)}
                    className="inline-flex items-center gap-2 rounded-full bg-[#252E78] px-6 py-2.5 text-xs font-bold uppercase tracking-[1.3px] text-[#FFFFFF] hover:bg-[#1D2460] transition-colors"
                  >
                    <Copy className="h-4 w-4" />
                    <span>Salin Bukti Pendaftaran</span>
                  </button>
                  <button
                    type="button"
                    onClick={resetFormForAnother}
                    className="inline-flex items-center gap-2 rounded-full border border-[#D9231B]/40 dark:border-[#F87171]/40 bg-[#FFFFFF] dark:bg-[#121826] px-6 py-2.5 text-xs font-bold uppercase tracking-[1.3px] text-[#C81E17] dark:text-[#F87171] hover:bg-[#FFF1F2] dark:hover:bg-[#4C0519]/40 transition-colors"
                  >
                    <span>Daftarkan Peserta Lain</span>
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleSubmitRegistration}
                className="rounded-lg bg-[#FFFFFF] dark:bg-[#121826] border border-[#E2E8F0] dark:border-[#243047] p-4 sm:p-8 sp-shadow-heavy space-y-5 sm:space-y-6"
              >
                {formError && (
                  <div
                    role="alert"
                    className="rounded-md border border-[#FECDD3] dark:border-[#9F1239] bg-[#FFF1F2] dark:bg-[#4C0519]/40 px-4 py-3 text-sm text-[#BE123C] dark:text-[#FB7185]"
                  >
                    {formError}
                  </div>
                )}

                {/* Section 1: Identitas Calon Peserta */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2 border-b border-[#E2E8F0] dark:border-[#243047] pb-2.5">
                    <UserCheck className="h-4 w-4 text-[#C81E17] dark:text-[#F87171]" />
                    <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      1. Identitas Calon Peserta
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
                    <div className="sm:col-span-7">
                      <label
                        htmlFor="reg-fullname"
                        className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]"
                      >
                        Nama Lengkap <span className="text-[#BE123C] dark:text-[#FB7185]">*</span>
                      </label>
                      <input
                        id="reg-fullname"
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Contoh: Bagas Aditya Pratama"
                        className={inputClass}
                      />
                    </div>
                    <div className="sm:col-span-5">
                      <label
                        htmlFor="reg-nisn"
                        className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]"
                      >
                        NIS / NISN / NIM
                      </label>
                      <input
                        id="reg-nisn"
                        type="text"
                        value={nisnOrNim}
                        onChange={(e) => setNisnOrNim(e.target.value)}
                        placeholder="Contoh: 0074128890"
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div>
                      <label
                        htmlFor="reg-gender"
                        className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]"
                      >
                        Jenis Kelamin
                      </label>
                      <select
                        id="reg-gender"
                        value={gender}
                        onChange={(e) => setGender(e.target.value as 'Laki-laki' | 'Perempuan')}
                        className={inputClass}
                      >
                        <option value="Laki-laki">Laki-laki</option>
                        <option value="Perempuan">Perempuan</option>
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="reg-whatsapp"
                        className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]"
                      >
                        Nomor WhatsApp Aktif <span className="text-[#BE123C] dark:text-[#FB7185]">*</span>
                      </label>
                      <input
                        id="reg-whatsapp"
                        type="tel"
                        required
                        value={whatsapp}
                        onChange={(e) => setWhatsapp(e.target.value)}
                        placeholder="08xxxxxxxxxx"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="reg-email"
                        className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]"
                      >
                        Alamat Email <span className="text-[#BE123C] dark:text-[#FB7185]">*</span>
                      </label>
                      <input
                        id="reg-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="siswa@sekolah.sch.id"
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="reg-address"
                      className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]"
                    >
                      Alamat Domisili Saat Ini
                    </label>
                    <input
                      id="reg-address"
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Kota / Kecamatan tempat tinggal selama Prakerin"
                      className={inputClass}
                    />
                  </div>
                </div>

                {/* Section 2: Data Sekolah / Kampus & Jurusan */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2 border-b border-[#E2E8F0] dark:border-[#243047] pb-2.5">
                    <GraduationCap className="h-4 w-4 text-[#252E78] dark:text-[#8CA4FF]" />
                    <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      2. Asal Sekolah / Kampus & Kompetensi Keahlian
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="reg-school"
                        className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]"
                      >
                        Nama Sekolah / Perguruan Tinggi <span className="text-[#BE123C] dark:text-[#FB7185]">*</span>
                      </label>
                      <input
                        id="reg-school"
                        type="text"
                        required
                        value={school}
                        onChange={(e) => setSchool(e.target.value)}
                        placeholder="Contoh: SMKN 1 Purwokerto"
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="reg-grade"
                        className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]"
                      >
                        Kelas / Semester <span className="text-[#BE123C] dark:text-[#FB7185]">*</span>
                      </label>
                      <input
                        id="reg-grade"
                        type="text"
                        required
                        value={gradeOrSemester}
                        onChange={(e) => setGradeOrSemester(e.target.value)}
                        placeholder="Contoh: Kelas XI / Semester 6"
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="reg-major"
                        className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]"
                      >
                        Jurusan / Program Studi <span className="text-[#BE123C] dark:text-[#FB7185]">*</span>
                      </label>
                      <select
                        id="reg-major"
                        value={majorChoice}
                        onChange={(e) => setMajorChoice(e.target.value)}
                        className={inputClass}
                      >
                        {MAJOR_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>

                    {majorChoice === 'Lainnya' && (
                      <div>
                        <label
                          htmlFor="reg-custom-major"
                          className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]"
                        >
                          Tuliskan Nama Jurusan <span className="text-[#BE123C] dark:text-[#FB7185]">*</span>
                        </label>
                        <input
                          id="reg-custom-major"
                          type="text"
                          required
                          value={customMajor}
                          onChange={(e) => setCustomMajor(e.target.value)}
                          placeholder="Contoh: Teknik Mekatronika"
                          className={inputClass}
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* Section 3: Pilihan Divisi & Jadwal Prakerin */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2 border-b border-[#E2E8F0] dark:border-[#243047] pb-2.5">
                    <Calendar className="h-4 w-4 text-[#C81E17] dark:text-[#F87171]" />
                    <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      3. Pilihan Divisi & Rencana Periode Prakerin
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="reg-division"
                        className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]"
                      >
                        Divisi Peminatan di Clasnet <span className="text-[#BE123C] dark:text-[#FB7185]">*</span>
                      </label>
                      <select
                        id="reg-division"
                        value={division}
                        onChange={(e) => setDivision(e.target.value as Division)}
                        className={inputClass}
                      >
                        {DIVISION_OPTIONS.map((div) => (
                          <option key={div} value={div}>
                            {div}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="reg-batch"
                        className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]"
                      >
                        Tahun Pelaksanaan Target
                      </label>
                      <select
                        id="reg-batch"
                        value={batchPeriod}
                        onChange={(e) => setBatchPeriod(e.target.value)}
                        className={inputClass}
                      >
                        {yearOptions.map((b) => (
                          <option key={b.period} value={b.period}>
                            Tahun {b.period}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="reg-start"
                        className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]"
                      >
                        Rencana Tanggal Mulai <span className="text-[#BE123C] dark:text-[#FB7185]">*</span>
                      </label>
                      <input
                        id="reg-start"
                        type="date"
                        required
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="reg-end"
                        className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]"
                      >
                        Rencana Tanggal Selesai <span className="text-[#BE123C] dark:text-[#FB7185]">*</span>
                      </label>
                      <input
                        id="reg-end"
                        type="date"
                        required
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div>
                    <span className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]">
                      Bentuk Pengajuan
                    </span>
                    <div className="mt-2 grid grid-cols-2 gap-2.5 sm:gap-3">
                      <button
                        type="button"
                        onClick={() => setParticipantMode('Individu')}
                        className={`flex items-center justify-center sm:justify-start gap-2 rounded-lg p-3 border text-left transition-all ${
                          participantMode === 'Individu'
                            ? 'bg-[#EEF2F9] dark:bg-[#1A2235] border-[#D9231B] ring-1 ring-[#D9231B]/30'
                            : 'bg-[#F8FAFC] dark:bg-[#161E2E] border-[#E2E8F0] dark:border-[#243047] hover:bg-[#EEF2F9] dark:hover:bg-[#1A2235]'
                        }`}
                      >
                        <UserCheck
                          className={`h-4 w-4 shrink-0 ${
                            participantMode === 'Individu' ? 'text-[#C81E17] dark:text-[#F87171]' : 'text-[#64748B] dark:text-[#94A3B8]'
                          }`}
                        />
                        <span className="text-xs sm:text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">Individu</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setParticipantMode('Kelompok')}
                        className={`flex items-center justify-center sm:justify-start gap-2 rounded-lg p-3 border text-left transition-all ${
                          participantMode === 'Kelompok'
                            ? 'bg-[#EEF2F9] dark:bg-[#1A2235] border-[#D9231B] ring-1 ring-[#D9231B]/30'
                            : 'bg-[#F8FAFC] dark:bg-[#161E2E] border-[#E2E8F0] dark:border-[#243047] hover:bg-[#EEF2F9] dark:hover:bg-[#1A2235]'
                        }`}
                      >
                        <Users
                          className={`h-4 w-4 shrink-0 ${
                            participantMode === 'Kelompok' ? 'text-[#C81E17] dark:text-[#F87171]' : 'text-[#64748B] dark:text-[#94A3B8]'
                          }`}
                        />
                        <span className="text-xs sm:text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                          Kelompok
                        </span>
                      </button>
                    </div>
                  </div>

                  {participantMode === 'Kelompok' && (
                    <div>
                      <label
                        htmlFor="reg-team"
                        className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]"
                      >
                        Daftar Nama Anggota Kelompok (pisahkan koma)
                      </label>
                      <input
                        id="reg-team"
                        type="text"
                        value={teamMembers}
                        onChange={(e) => setTeamMembers(e.target.value)}
                        placeholder="Contoh: Bagas Aditya, Dimas Prasetyo, Fajar Nugroho"
                        className={inputClass}
                      />
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="reg-notes"
                      className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]"
                    >
                      Keterampilan Dasar & Motivasi Mengikuti Prakerin
                    </label>
                    <textarea
                      id="reg-notes"
                      rows={3}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Ceritakan minat Anda (misal: perakitan komputer/jaringan, pembuatan website/database, IoT/smarthome, atau video tutorial/podcast)."
                      className={inputClass}
                    />
                  </div>
                </div>

                <label className="flex items-start gap-3 rounded-md bg-[#F8FAFC] dark:bg-[#161E2E] border border-[#E2E8F0] dark:border-[#243047] p-4 text-xs leading-relaxed text-[#334155] dark:text-[#CBD5E1] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={agreed}
                    onChange={(e) => setAgreed(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-[#CBD5E1] dark:border-[#334155] accent-[#D9231B]"
                  />
                  <span>
                    Saya menyatakan data yang diisikan pada formulir pendaftaran peserta Prakerin Clasnet di atas adalah benar dan bersedia mengikuti ketentuan pelaksanaan praktik kerja lapangan di lingkungan Clasnet.
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-[#D9231B] px-7 py-3 text-xs font-bold uppercase tracking-[1.4px] text-[#FFFFFF] hover:bg-[#BE1E17] disabled:opacity-60 transition-colors"
                >
                  <Send className="h-4 w-4" />
                  <span>{submitting ? 'Mengirim Pendaftaran...' : 'Kirim Pendaftaran Prakerin'}</span>
                </button>
              </form>
            )}
          </div>

          {/* Right: Registration Guidelines & Local Saved Receipts */}
          <aside className="xl:col-span-4 space-y-6">
            <div className="rounded-lg bg-[#FFFFFF] dark:bg-[#121826] border border-[#E2E8F0] dark:border-[#243047] p-6 sp-shadow-card space-y-4">
              <div className="flex items-center gap-2 text-xs font-mono font-semibold text-[#252E78] dark:text-[#8CA4FF]">
                <ClipboardCheck className="h-4 w-4" />
                <span>Jurusan yang Diterima</span>
              </div>
              <h3 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Terbuka untuk SMK & Mahasiswa IT
              </h3>
              <ul className="space-y-2.5 text-sm text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
                <li className="border-b border-[#E2E8F0] dark:border-[#243047] pb-2">
                  <strong className="text-[#0F172A] dark:text-[#F8FAFC]">TKJ / TJKT:</strong> Perakitan komputer, topologi jaringan, instalasi server, lab komputer, dan CCTV.
                </li>
                <li className="border-b border-[#E2E8F0] dark:border-[#243047] pb-2">
                  <strong className="text-[#0F172A] dark:text-[#F8FAFC]">RPL / PPLG:</strong> Pembuatan website, aplikasi, perancangan dan pembersihan database.
                </li>
                <li className="border-b border-[#E2E8F0] dark:border-[#243047] pb-2">
                  <strong className="text-[#0F172A] dark:text-[#F8FAFC]">Elektro / TEI / Mekatronika:</strong> Perakitan modul IoT, peralatan & jaringan smarthome, dan solar panel.
                </li>
                <li>
                  <strong className="text-[#0F172A] dark:text-[#F8FAFC]">Multimedia / Animasi / Broadcast:</strong> Video tutorial, konten digital marketing, video streaming, dan podcast.
                </li>
              </ul>
            </div>

            {savedRegistrations.length > 0 && (
              <div className="rounded-lg bg-[#FFFFFF] dark:bg-[#121826] border border-[#E2E8F0] dark:border-[#243047] p-6 sp-shadow-card space-y-3">
                <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#243047] pb-3">
                  <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    Riwayat Pendaftaran Anda
                  </h3>
                  <span className="font-mono text-xs font-semibold text-[#252E78] dark:text-[#8CA4FF]">
                    {savedRegistrations.length}
                  </span>
                </div>
                <ul className="divide-y divide-[#E2E8F0] dark:divide-[#243047]">
                  {savedRegistrations.map((reg) => (
                    <li key={reg.registrationCode} className="py-3 first:pt-1 last:pb-0 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-[#252E78] dark:text-[#8CA4FF]">
                          {reg.registrationCode}
                        </span>
                        <span
                          className={`text-[11px] font-semibold ${
                            reg.decisionStatus === 'Diterima'
                              ? 'text-[#15803D] dark:text-[#4ADE80]'
                              : reg.decisionStatus === 'Ditolak'
                                ? 'text-[#BE123C] dark:text-[#FB7185]'
                                : 'text-[#B45309] dark:text-[#FBBF24]'
                          }`}
                        >
                          {reg.decisionStatus === 'Diterima'
                            ? 'Diterima'
                            : reg.decisionStatus === 'Ditolak'
                              ? 'Ditolak'
                              : 'Menunggu Konfirmasi'}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] truncate">{reg.fullName}</p>
                      <p className="text-xs text-[#475569] dark:text-[#CBD5E1] truncate">
                        {reg.school} · Divisi {reg.division}
                      </p>
                      <div className="pt-1 flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => setLatestRegistration(reg)}
                          className="text-xs font-bold text-[#C81E17] dark:text-[#F87171] hover:underline"
                        >
                          Lihat Bukti
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopyReceipt(reg)}
                          className="text-xs font-medium text-[#252E78] dark:text-[#8CA4FF] hover:underline"
                        >
                          Salin
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        </div>
      </section>
    </div>
  );
}

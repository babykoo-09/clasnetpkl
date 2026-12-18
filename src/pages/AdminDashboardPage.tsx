import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Check,
  CheckCircle2,
  ClipboardList,
  Copy,
  FileText,
  Lock,
  Mail,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Send,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { AdminInfoWorkspace } from '../components/AdminInfoWorkspace';
import { useToast } from '../components/Toast';
import { WordLetterEditor } from '../components/WordLetterEditor';
import { MOCK_PROGRAM_INFO } from '../data/mockInfo';
import {
  getDemoVisitStatsSummary,
  loadDemoEmailTemplates,
  loadDemoRegistrations,
  resetDemoProgramInfo,
  saveDemoEmailTemplate,
  saveDemoProgramInfo,
  updateDemoRegistrationDecision,
} from '../lib/demoAdmin';
import {
  DEFAULT_EMAIL_TEMPLATES,
  LETTER_FIELD_CHIPS,
  renderEmailTemplate,
} from '../lib/emailTemplates';
import {
  fetchEmailTemplatesCloud,
  saveEmailTemplateCloud,
  saveProgramInfoCloud,
} from '../lib/firebaseAdmin';
import { Link, useRouter } from '../lib/router';
import {
  EmailLetterTemplate,
  PrakerinProgramInfo,
  PrakerinRegistration,
  RegistrationDecisionStatus,
  VisitStatsSummary,
} from '../types/prakerin';

type AdminTab = 'statistika' | 'pendaftar' | 'info';

interface AdminDashboardPageProps {
  isAdmin: boolean;
  isDemoAdmin: boolean;
  firebaseUser: User | null;
  programInfo: PrakerinProgramInfo;
  onProgramInfoUpdated: (next: PrakerinProgramInfo) => void;
}

function buildLetterWithKop(body: string, programInfo: PrakerinProgramInfo): string {
  const trimmed = body.trim();
  if (/^CLASNET GROUP/i.test(trimmed)) return trimmed;
  return [
    'CLASNET GROUP — DIVISI PRAKERIN & MAGANG',
    programInfo.officeAddress,
    `Telp: ${programInfo.contactPhone} | Email: ${programInfo.contactEmail}`,
    '',
    trimmed,
  ].join('\n');
}

function parseAdminTab(search: string): AdminTab {
  const params = new URLSearchParams(search);
  const raw = params.get('tab');
  if (raw === 'pendaftar' || raw === 'info' || raw === 'statistika') {
    return raw;
  }
  return 'statistika';
}

function buildSafeMailtoHref(recipient: string, subject: string, body: string): string {
  const safeEmail = recipient.trim();
  return `mailto:${encodeURIComponent(safeEmail)}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(body)}`;
}

const EMPTY_VISIT_STATS: VisitStatsSummary = {
  totalVisits: 0,
  uniqueVisitors: 0,
  todayVisits: 0,
  daily: [],
  topPages: [],
};

export function AdminDashboardPage({
  isAdmin,
  isDemoAdmin,
  firebaseUser,
  programInfo,
  onProgramInfoUpdated,
}: AdminDashboardPageProps) {
  const { showToast } = useToast();
  const { search } = useRouter();
  const activeTab = useMemo(() => parseAdminTab(search), [search]);

  // Statistika state
  const [visitStats, setVisitStats] = useState<VisitStatsSummary>(() =>
    isDemoAdmin ? getDemoVisitStatsSummary() : EMPTY_VISIT_STATS
  );
  const [loadingStats, setLoadingStats] = useState(false);

  // Pendaftar & Email templates state
  const [registrations, setRegistrations] = useState<PrakerinRegistration[]>(() =>
    isDemoAdmin ? loadDemoRegistrations() : []
  );
  const [loadingRegistrations, setLoadingRegistrations] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'Semua' | RegistrationDecisionStatus>('Semua');
  const [searchQuery, setSearchQuery] = useState('');

  const [templates, setTemplates] = useState<Record<'accepted' | 'rejected', EmailLetterTemplate>>(
    () => loadDemoEmailTemplates()
  );
  const [masterTemplateTab, setMasterTemplateTab] = useState<'accepted' | 'rejected'>('accepted');
  const [masterSubject, setMasterSubject] = useState(templates.accepted.subject);
  const [masterBody, setMasterBody] = useState(templates.accepted.body);
  const [savingTemplate, setSavingTemplate] = useState(false);
  const [showMasterTemplateEditor, setShowMasterTemplateEditor] = useState(false);

  // Active letter composer state
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [composerDecision, setComposerDecision] = useState<'Diterima' | 'Ditolak'>('Diterima');
  const [composerEmail, setComposerEmail] = useState('');
  const [composerSubject, setComposerSubject] = useState('');
  const [composerBody, setComposerBody] = useState('');
  const [composerAdminNotes, setComposerAdminNotes] = useState('');
  const [sendingEmail, setSendingEmail] = useState(false);
  const [lastMailtoHref, setLastMailtoHref] = useState<string | null>(null);

  // Info Prakerin Editor state
  const [editInfo, setEditInfo] = useState<PrakerinProgramInfo>(programInfo);
  const [savingInfo, setSavingInfo] = useState(false);

  useEffect(() => {
    setEditInfo(programInfo);
  }, [programInfo]);

  useEffect(() => {
    const activeTmpl = templates[masterTemplateTab];
    setMasterSubject(activeTmpl.subject);
    setMasterBody(activeTmpl.body);
  }, [masterTemplateTab, templates]);

  const loadAdminData = useCallback(async () => {
    if (!isAdmin) return;

    if (firebaseUser && firebaseUser.emailVerified && !isDemoAdmin) {
      setLoadingStats(true);
      setLoadingRegistrations(true);
      try {
        const idToken = await firebaseUser.getIdToken();
        const headers = { Authorization: `Bearer ${idToken}` };

        const [statsRes, regRes, cloudTemplates] = await Promise.all([
          fetch('/api/admin/stats', { headers }),
          fetch('/api/admin/registrations', { headers }),
          fetchEmailTemplatesCloud(),
        ]);

        if (statsRes.ok) {
          const serverStats = (await statsRes.json()) as VisitStatsSummary;
          setVisitStats(serverStats);
        } else {
          setVisitStats(EMPTY_VISIT_STATS);
          showToast('Gagal memuat statistika kunjungan dari server.', 'error');
        }

        if (regRes.ok) {
          const regData = (await regRes.json()) as { registrations?: PrakerinRegistration[] };
          const serverRegs = Array.isArray(regData.registrations) ? regData.registrations : [];
          setRegistrations(serverRegs);
        } else {
          setRegistrations([]);
          showToast('Gagal memuat daftar pendaftar dari server.', 'error');
        }

        setTemplates(cloudTemplates);
      } catch {
        setVisitStats(EMPTY_VISIT_STATS);
        setRegistrations([]);
        showToast('Tidak dapat terhubung ke server admin. Periksa koneksi lalu coba muat ulang.', 'error');
      } finally {
        setLoadingStats(false);
        setLoadingRegistrations(false);
      }
    } else if (isDemoAdmin) {
      setVisitStats(getDemoVisitStatsSummary());
      setRegistrations(loadDemoRegistrations());
      setTemplates(loadDemoEmailTemplates());
    }
  }, [isAdmin, firebaseUser, isDemoAdmin, showToast]);

  useEffect(() => {
    void loadAdminData();
  }, [loadAdminData]);

  const registrationCounts = useMemo(() => {
    const counts = { total: registrations.length, menunggu: 0, diterima: 0, ditolak: 0 };
    for (const r of registrations) {
      const st = r.decisionStatus || 'Menunggu';
      if (st === 'Diterima') counts.diterima += 1;
      else if (st === 'Ditolak') counts.ditolak += 1;
      else counts.menunggu += 1;
    }
    return counts;
  }, [registrations]);

  const filteredRegistrations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return registrations.filter((reg) => {
      const st = reg.decisionStatus || 'Menunggu';
      if (statusFilter !== 'Semua' && st !== statusFilter) return false;
      if (!q) return true;
      return (
        reg.fullName.toLowerCase().includes(q) ||
        reg.school.toLowerCase().includes(q) ||
        reg.division.toLowerCase().includes(q) ||
        reg.email.toLowerCase().includes(q) ||
        reg.registrationCode.toLowerCase().includes(q)
      );
    });
  }, [registrations, statusFilter, searchQuery]);

  const selectedRegistration = useMemo(
    () => registrations.find((r) => r.registrationCode === selectedCode) || null,
    [registrations, selectedCode]
  );

  const openLetterComposer = (reg: PrakerinRegistration, decision: 'Diterima' | 'Ditolak') => {
    const tmplKey = decision === 'Diterima' ? 'accepted' : 'rejected';
    const initialNotes = reg.adminNotes || '';
    const rendered = renderEmailTemplate(templates[tmplKey], reg, programInfo, initialNotes);
    setSelectedCode(reg.registrationCode);
    setComposerDecision(decision);
    setComposerEmail(reg.email);
    setComposerAdminNotes(initialNotes);
    setComposerSubject(rendered.subject);
    setComposerBody(rendered.body);
    setLastMailtoHref(null);
  };

  const reapplyTemplateToComposer = () => {
    if (!selectedRegistration) return;
    const tmplKey = composerDecision === 'Diterima' ? 'accepted' : 'rejected';
    const rendered = renderEmailTemplate(
      templates[tmplKey],
      selectedRegistration,
      programInfo,
      composerAdminNotes
    );
    setComposerSubject(rendered.subject);
    setComposerBody(rendered.body);
    showToast('Isi surat diperbarui ulang dari template master.', 'info');
  };

  const handleSaveMasterTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (masterSubject.trim().length < 3 || masterBody.trim().length < 10) {
      showToast('Subjek dan isi template surat minimal 3 dan 10 karakter.', 'error');
      return;
    }

    setSavingTemplate(true);
    try {
      const nextTemplate: EmailLetterTemplate = {
        id: masterTemplateTab,
        subject: masterSubject.trim(),
        body: masterBody.trim(),
        updatedAt: new Date().toISOString(),
      };

      if (firebaseUser && firebaseUser.emailVerified && !isDemoAdmin) {
        const saved = await saveEmailTemplateCloud(firebaseUser, nextTemplate);
        setTemplates((prev) => ({ ...prev, [masterTemplateTab]: saved }));
      }
      const nextLocal = saveDemoEmailTemplate(nextTemplate);
      setTemplates((prev) => ({ ...prev, [masterTemplateTab]: nextLocal[masterTemplateTab] }));
      showToast(
        `Template surat ${masterTemplateTab === 'accepted' ? 'Diterima' : 'Ditolak'} berhasil disimpan!`,
        'success'
      );
    } catch {
      showToast('Gagal menyimpan template surat. Periksa hak akses admin Anda.', 'error');
    } finally {
      setSavingTemplate(false);
    }
  };

  const handleResetMasterTemplate = async () => {
    const def = DEFAULT_EMAIL_TEMPLATES[masterTemplateTab];
    setMasterSubject(def.subject);
    setMasterBody(def.body);
    if (firebaseUser && firebaseUser.emailVerified && !isDemoAdmin) {
      try {
        await saveEmailTemplateCloud(firebaseUser, def);
      } catch {
        // ignore cloud fallback
      }
    }
    saveDemoEmailTemplate(def);
    setTemplates((prev) => ({ ...prev, [masterTemplateTab]: def }));
    showToast('Template dikembalikan ke standar Clasnet.', 'info');
  };

  const handleQuickDecisionOnly = async (
    reg: PrakerinRegistration,
    decisionStatus: RegistrationDecisionStatus
  ) => {
    const notesToSave =
      selectedCode === reg.registrationCode ? composerAdminNotes : reg.adminNotes || '';
    if (firebaseUser && firebaseUser.emailVerified && !isDemoAdmin) {
      try {
        const idToken = await firebaseUser.getIdToken();
        const res = await fetch(
          `/api/admin/registrations/${encodeURIComponent(reg.registrationCode)}`,
          {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${idToken}`,
            },
            body: JSON.stringify({ decisionStatus, adminNotes: notesToSave }),
          }
        );
        if (!res.ok) {
          showToast('Gagal memperbarui status pendaftar di server.', 'error');
          return;
        }
        const data = (await res.json()) as { registration: PrakerinRegistration };
        setRegistrations((prev) =>
          prev.map((item) =>
            item.registrationCode === reg.registrationCode ? data.registration : item
          )
        );
        showToast(`Status ${reg.fullName} diperbarui menjadi ${decisionStatus}.`, 'success');
      } catch {
        showToast('Gagal terhubung ke server saat memperbarui status pendaftar.', 'error');
      }
      return;
    }

    const updatedLocal = updateDemoRegistrationDecision(reg.registrationCode, {
      decisionStatus,
      adminNotes: notesToSave,
      reviewedBy: firebaseUser?.email || 'Admin Demo',
    });
    setRegistrations(updatedLocal);
    showToast(`Status ${reg.fullName} diperbarui menjadi ${decisionStatus}.`, 'success');
  };

  const handleSendDecisionEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRegistration) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(composerEmail.trim())) {
      showToast('Alamat email tujuan tidak valid.', 'error');
      return;
    }
    if (composerSubject.trim().length < 3 || composerBody.trim().length < 10) {
      showToast('Subjek dan isi surat wajib diisi.', 'error');
      return;
    }

    setSendingEmail(true);
    try {
      const fullLetterBody = buildLetterWithKop(composerBody, programInfo);
      const mailtoHref = buildSafeMailtoHref(
        composerEmail.trim(),
        composerSubject.trim(),
        fullLetterBody
      );
      let deliveryMethod: 'smtp' | 'mailto' = 'mailto';
      let smtpSent = false;

      if (firebaseUser && firebaseUser.emailVerified && !isDemoAdmin) {
        const idToken = await firebaseUser.getIdToken();
        const res = await fetch('/api/admin/send-decision-email', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            registrationCode: selectedRegistration.registrationCode,
            decisionStatus: composerDecision,
            recipientEmail: composerEmail.trim(),
            subject: composerSubject.trim(),
            body: fullLetterBody,
            adminNotes: composerAdminNotes.trim(),
          }),
        });

        const rawText = await res.text();
        let payload: {
          registration?: PrakerinRegistration | null;
          emailDeliveryMethod?: 'smtp' | 'mailto';
          smtpConfigured?: boolean;
          error?: string;
        } = {};
        if (rawText) {
          try {
            payload = JSON.parse(rawText) as typeof payload;
          } catch {
            payload = {};
          }
        }

        if (!res.ok) {
          showToast(payload.error || 'Gagal memproses pengiriman surat.', 'error');
          return;
        }
        if (payload.emailDeliveryMethod === 'smtp') {
          deliveryMethod = 'smtp';
          smtpSent = true;
        }

        const nowIso = new Date().toISOString();
        setRegistrations((prev) =>
          prev.map((item) => {
            if (item.registrationCode !== selectedRegistration.registrationCode) return item;
            return (
              payload.registration || {
                ...item,
                decisionStatus: composerDecision,
                adminNotes: composerAdminNotes.trim(),
                reviewedAt: nowIso,
                reviewedBy: firebaseUser.email || 'Admin Clasnet',
                emailSentAt: nowIso,
                emailDeliveryMethod: deliveryMethod,
                lastEmailSubject: composerSubject.trim(),
                lastEmailBody: fullLetterBody,
              }
            );
          })
        );
      } else {
        const nowIso = new Date().toISOString();
        const updatedLocal = updateDemoRegistrationDecision(selectedRegistration.registrationCode, {
          decisionStatus: composerDecision,
          adminNotes: composerAdminNotes.trim(),
          reviewedBy: 'Admin Demo',
          emailSentAt: nowIso,
          emailDeliveryMethod: deliveryMethod,
          lastEmailSubject: composerSubject.trim(),
          lastEmailBody: fullLetterBody,
        });
        setRegistrations(updatedLocal);
      }

      if (smtpSent) {
        setLastMailtoHref(null);
        showToast(
          `Keputusan ${composerDecision} disimpan dan surat berhasil dikirim ke ${composerEmail}!`,
          'success'
        );
      } else {
        setLastMailtoHref(mailtoHref);
        showToast(
          `Status ${composerDecision} & draft surat tersimpan! Klik "Buka di Aplikasi Email" untuk mengirim ke ${composerEmail}.`,
          'success'
        );
      }
    } finally {
      setSendingEmail(false);
    }
  };

  const handleCopyLetter = async () => {
    const fullLetterBody = buildLetterWithKop(composerBody, programInfo);
    const fullText = `Kepada: ${composerEmail}\nSubjek: ${composerSubject}\n\n${fullLetterBody}`;
    try {
      await navigator.clipboard.writeText(fullText);
      showToast('Subjek dan isi surat disalin ke clipboard.', 'success');
    } catch {
      showToast('Tidak dapat menyalin otomatis pada peramban ini.', 'info');
    }
  };

  const handleSaveProgramInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editInfo.officeAddress.trim().length < 5 || editInfo.tagline.trim().length < 5) {
      showToast('Judul halaman dan alamat kantor wajib diisi lengkap.', 'error');
      return;
    }

    const cleanedGroups = editInfo.majorActivities
      .map((g) => ({
        title: g.title.trim(),
        activities: g.activities.map((a) => a.trim()).filter(Boolean),
      }))
      .filter((g) => g.title && g.activities.length > 0);

    if (cleanedGroups.length === 0) {
      showToast('Minimal harus ada 1 kelompok kegiatan jurusan.', 'error');
      return;
    }

    const whatsappDigits = (editInfo.contactWhatsapp || '').replace(/[^\d]/g, '');
    if (whatsappDigits.length < 9) {
      showToast('Nomor WhatsApp tujuan wajib diisi minimal 9 digit angka yang valid.', 'error');
      return;
    }

    const nextInfo: PrakerinProgramInfo = {
      ...editInfo,
      tagline: editInfo.tagline.trim(),
      overview: editInfo.overview.trim(),
      durationSummary: editInfo.durationSummary.trim(),
      locationSummary: editInfo.locationSummary.trim(),
      officeAddress: editInfo.officeAddress.trim(),
      serviceHours: editInfo.serviceHours.trim(),
      contactPhone: editInfo.contactPhone.trim(),
      contactEmail: editInfo.contactEmail.trim(),
      contactWhatsapp: (editInfo.contactWhatsapp || MOCK_PROGRAM_INFO.contactWhatsapp || '').trim(),
      whatsappPrefillMessage: (
        editInfo.whatsappPrefillMessage ||
        MOCK_PROGRAM_INFO.whatsappPrefillMessage ||
        ''
      ).trim(),
      requirementsSummary: editInfo.requirementsSummary.trim(),
      outputExpectation: editInfo.outputExpectation.trim(),
      majorActivities: cleanedGroups,
    };

    setSavingInfo(true);
    try {
      if (firebaseUser && firebaseUser.emailVerified && !isDemoAdmin) {
        await saveProgramInfoCloud(firebaseUser, nextInfo);
      }
      saveDemoProgramInfo(nextInfo);
      onProgramInfoUpdated(nextInfo);
      showToast('Informasi Info Prakerin & kontak WhatsApp berhasil diperbarui!', 'success');
    } catch {
      showToast('Gagal menyimpan perubahan Info Prakerin.', 'error');
    } finally {
      setSavingInfo(false);
    }
  };

  const handleResetProgramInfo = async () => {
    if (firebaseUser && firebaseUser.emailVerified && !isDemoAdmin) {
      try {
        await saveProgramInfoCloud(firebaseUser, MOCK_PROGRAM_INFO);
      } catch {
        // ignore
      }
    }
    const def = resetDemoProgramInfo();
    setEditInfo(def);
    onProgramInfoUpdated(def);
    showToast('Info Prakerin dikembalikan ke data awal Clasnet.', 'info');
  };

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-16">
        <div className="rounded-lg bg-[#FFFFFF] dark:bg-[#121826] border border-[#E2E8F0] dark:border-[#243047] p-8 sp-shadow-heavy text-center space-y-4">
          <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#FFF1F2] dark:bg-[#4C0519]/40 text-[#C81E17] dark:text-[#F87171]">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Akses Khusus Admin Clasnet
          </h1>
          <p className="text-sm leading-relaxed text-[#475569] dark:text-[#CBD5E1]">
            Panel ini hanya dapat dibuka oleh akun Admin untuk melihat statistika kunjungan, mengelola pendaftar Prakerin, menyunting surat keputusan, dan memperbarui halaman Info Prakerin.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-full bg-[#D9231B] px-6 py-2.5 text-xs font-bold uppercase tracking-[1.3px] text-[#FFFFFF] hover:bg-[#BE1E17] transition-colors"
            >
              <span>Masuk sebagai Admin / Mode Demo Admin</span>
            </Link>
            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-full border border-[#CBD5E1] dark:border-[#334155] px-5 py-2.5 text-xs font-bold uppercase tracking-[1.2px] text-[#334155] dark:text-[#CBD5E1] hover:bg-[#EEF2F9] dark:hover:bg-[#1A2235] transition-colors"
            >
              <span>Kembali ke Beranda</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const maxDailyCount = Math.max(1, ...visitStats.daily.map((d) => d.count));

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10 space-y-6 sm:space-y-8">
      {/* Header */}
      <header className="border-b border-[#E2E8F0] dark:border-[#243047] pb-4 sm:pb-6 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-[11px] sm:text-xs font-mono font-semibold text-[#C81E17] dark:text-[#F87171]">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span className="truncate">
              Admin Clasnet · {isDemoAdmin ? 'Mode Demo Admin' : firebaseUser?.email}
            </span>
          </div>
          <h1 className="mt-1.5 sm:mt-2 font-display text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] sm:text-3xl">
            {activeTab === 'statistika'
              ? 'Statistika Kunjungan Portal'
              : activeTab === 'pendaftar'
                ? `Pendaftar Prakerin & Surat Email (${registrationCounts.menunggu} Menunggu)`
                : 'Edit Informasi Prakerin Clasnet'}
          </h1>
          <p className="mt-1.5 sm:mt-2 text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1] max-w-2xl">
            {activeTab === 'statistika'
              ? 'Pantau jumlah kunjungan portal, pengunjung unik, grafik harian 7 hari terakhir, dan halaman terpopuler.'
              : activeTab === 'pendaftar'
                ? 'Verifikasi pengajuan pendaftar Prakerin, tetapkan status Diterima atau Ditolak, serta sunting surat resmi bergaya dokumen Word sebelum dikirim ke email pendaftar.'
                : 'Perbarui alamat kantor, jam layanan, kontak resmi, persyaratan, serta daftar kegiatan per jurusan yang tampil pada halaman Info Prakerin.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadAdminData()}
          disabled={loadingStats || loadingRegistrations}
          className="inline-flex items-center gap-2 rounded-full border border-[#252E78]/35 dark:border-[#4C64E8]/50 bg-[#FFFFFF] dark:bg-[#121826] px-4 sm:px-5 py-2.5 text-xs font-bold uppercase tracking-[1.2px] text-[#252E78] dark:text-[#8CA4FF] hover:bg-[#EEF2F9] dark:hover:bg-[#1A2235] disabled:opacity-60 transition-colors self-start lg:self-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loadingStats ? 'animate-spin' : ''}`} />
          <span>Muat Ulang Data</span>
        </button>
      </header>

      {/* TAB 1: STATISTIKA KUNJUNGAN */}
      {activeTab === 'statistika' && (
        <div className="space-y-6 sm:space-y-8">
          <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            <div className="rounded-lg bg-[#FFFFFF] dark:bg-[#121826] border border-[#E2E8F0] dark:border-[#243047] p-3.5 sm:p-5 sp-shadow-card">
              <p className="text-[11px] sm:text-xs font-mono uppercase tracking-[0.8px] sm:tracking-[1px] text-[#64748B] dark:text-[#94A3B8]">
                Total Kunjungan
              </p>
              <p className="mt-1.5 sm:mt-2 font-display text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                {visitStats.totalVisits.toLocaleString('id-ID')}
              </p>
              <p className="mt-1 text-[11px] sm:text-xs text-[#475569] dark:text-[#CBD5E1]">
                Akumulasi kunjungan portal
              </p>
            </div>

            <div className="rounded-lg bg-[#FFFFFF] dark:bg-[#121826] border border-[#E2E8F0] dark:border-[#243047] p-3.5 sm:p-5 sp-shadow-card">
              <p className="text-[11px] sm:text-xs font-mono uppercase tracking-[0.8px] sm:tracking-[1px] text-[#64748B] dark:text-[#94A3B8]">
                Pengunjung Unik
              </p>
              <p className="mt-1.5 sm:mt-2 font-display text-2xl sm:text-3xl font-bold text-[#252E78] dark:text-[#8CA4FF] tabular-nums">
                {visitStats.uniqueVisitors.toLocaleString('id-ID')}
              </p>
              <p className="mt-1 text-[11px] sm:text-xs text-[#475569] dark:text-[#CBD5E1]">
                Sesi peramban unik
              </p>
            </div>

            <div className="rounded-lg bg-[#FFFFFF] dark:bg-[#121826] border border-[#E2E8F0] dark:border-[#243047] p-3.5 sm:p-5 sp-shadow-card">
              <p className="text-[11px] sm:text-xs font-mono uppercase tracking-[0.8px] sm:tracking-[1px] text-[#64748B] dark:text-[#94A3B8]">
                Hari Ini
              </p>
              <p className="mt-1.5 sm:mt-2 font-display text-2xl sm:text-3xl font-bold text-[#C81E17] dark:text-[#F87171] tabular-nums">
                {visitStats.todayVisits.toLocaleString('id-ID')}
              </p>
              <p className="mt-1 text-[11px] sm:text-xs text-[#475569] dark:text-[#CBD5E1]">
                Pembaca hari berjalan
              </p>
            </div>

            <div className="rounded-lg bg-[#FFFFFF] dark:bg-[#121826] border border-[#E2E8F0] dark:border-[#243047] p-3.5 sm:p-5 sp-shadow-card">
              <p className="text-[11px] sm:text-xs font-mono uppercase tracking-[0.8px] sm:tracking-[1px] text-[#64748B] dark:text-[#94A3B8]">
                Pendaftar
              </p>
              <p className="mt-1.5 sm:mt-2 font-display text-2xl sm:text-3xl font-bold text-[#15803D] dark:text-[#4ADE80] tabular-nums">
                {registrationCounts.total}
              </p>
              <p className="mt-1 text-[11px] sm:text-xs text-[#475569] dark:text-[#CBD5E1]">
                {registrationCounts.menunggu} menunggu · {registrationCounts.diterima} diterima
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:gap-6 lg:grid-cols-12">
            {/* 7-day bar chart */}
            <div className="lg:col-span-7 rounded-lg bg-[#FFFFFF] dark:bg-[#121826] border border-[#E2E8F0] dark:border-[#243047] p-4 sm:p-6 sp-shadow-card space-y-4 sm:space-y-5">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  Grafik Kunjungan 7 Hari Terakhir
                </h2>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1">
                  Distribusi pembaca harian seluruh halaman portal Clasnet Prakerin.
                </p>
              </div>

              <div className="grid grid-cols-7 gap-2 sm:gap-4 items-end h-52 pt-6 border-b border-[#E2E8F0] dark:border-[#243047] pb-2">
                {visitStats.daily.map((item) => {
                  const pct = Math.max(8, Math.round((item.count / maxDailyCount) * 100));
                  const labelDate = item.date.slice(5);
                  return (
                    <div key={item.date} className="flex flex-col items-center justify-end h-full gap-2">
                      <span className="font-mono text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                        {item.count}
                      </span>
                      <div className="w-full max-w-[44px] h-32 flex items-end bg-[#F1F5F9] dark:bg-[#1A2235] rounded-t-md overflow-hidden">
                        <div
                          style={{ height: `${pct}%` }}
                          className="w-full bg-[#252E78] dark:bg-[#4C64E8] rounded-t-md transition-all duration-300"
                        />
                      </div>
                      <span className="font-mono text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                        {labelDate}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Top Pages */}
            <div className="lg:col-span-5 rounded-lg bg-[#FFFFFF] dark:bg-[#121826] border border-[#E2E8F0] dark:border-[#243047] p-6 sp-shadow-card space-y-4">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  Halaman Paling Sering Dikunjungi
                </h2>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1">
                  Peringkat halaman berdasarkan jumlah tayangan.
                </p>
              </div>

              <div className="space-y-3">
                {visitStats.topPages.length === 0 ? (
                  <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
                    Belum ada catatan kunjungan halaman.
                  </p>
                ) : (
                  (() => {
                    const topMax = Math.max(1, ...visitStats.topPages.map((p) => p.count));
                    return visitStats.topPages.map((page) => {
                      const widthPct = Math.max(10, Math.round((page.count / topMax) * 100));
                      return (
                        <div key={page.path} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                              {page.label}
                            </span>
                            <span className="font-mono font-bold text-[#252E78] dark:text-[#8CA4FF] shrink-0">
                              {page.count}x
                            </span>
                          </div>
                          <div className="h-2 w-full rounded-full bg-[#EEF2F9] dark:bg-[#1A2235] overflow-hidden">
                            <div
                              style={{ width: `${widthPct}%` }}
                              className="h-full rounded-full bg-[#D9231B]"
                            />
                          </div>
                        </div>
                      );
                    });
                  })()
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PENDAFTAR & SURAT EMAIL */}
      {activeTab === 'pendaftar' && (
        <div className="space-y-8">
          {/* Master Template Editor Toggle Card */}
          <div className="rounded-lg bg-[#FFFFFF] dark:bg-[#121826] border border-[#E2E8F0] dark:border-[#243047] p-5 sp-shadow-card space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-2">
                  <FileText className="h-4 w-4 text-[#252E78] dark:text-[#8CA4FF]" />
                  <span>Template Master Surat Keputusan Email</span>
                </h2>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                  Atur format dasar surat Diterima & Ditolak. Admin juga tetap dapat mengedit ulang isi tiap surat sebelum dikirim ke email pendaftar.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowMasterTemplateEditor((v) => !v)}
                className="inline-flex items-center gap-2 rounded-full border border-[#252E78]/35 dark:border-[#4C64E8]/50 px-4 py-2 text-xs font-bold text-[#252E78] dark:text-[#8CA4FF] hover:bg-[#EEF2F9] dark:hover:bg-[#1A2235] transition-colors"
              >
                <span>{showMasterTemplateEditor ? 'Tutup Editor Template' : 'Edit Template Master'}</span>
              </button>
            </div>

            {showMasterTemplateEditor && (
              <form
                onSubmit={handleSaveMasterTemplate}
                className="pt-4 border-t border-[#E2E8F0] dark:border-[#243047] space-y-4"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMasterTemplateTab('accepted')}
                    className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
                      masterTemplateTab === 'accepted'
                        ? 'bg-[#15803D] text-[#FFFFFF]'
                        : 'bg-[#EEF2F9] dark:bg-[#1A2235] text-[#334155] dark:text-[#CBD5E1]'
                    }`}
                  >
                    Template Surat Diterima
                  </button>
                  <button
                    type="button"
                    onClick={() => setMasterTemplateTab('rejected')}
                    className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
                      masterTemplateTab === 'rejected'
                        ? 'bg-[#BE123C] text-[#FFFFFF]'
                        : 'bg-[#EEF2F9] dark:bg-[#1A2235] text-[#334155] dark:text-[#CBD5E1]'
                    }`}
                  >
                    Template Surat Ditolak
                  </button>
                </div>

                <WordLetterEditor
                  subject={masterSubject}
                  onSubjectChange={setMasterSubject}
                  body={masterBody}
                  onBodyChange={setMasterBody}
                  programInfo={programInfo}
                  quickInsertFields={LETTER_FIELD_CHIPS}
                  statusBadge={{
                    label: masterTemplateTab === 'accepted' ? 'Template Diterima' : 'Template Ditolak',
                    tone: masterTemplateTab,
                  }}
                  documentTitle={
                    masterTemplateTab === 'accepted'
                      ? 'Template Surat Diterima.docx'
                      : 'Template Surat Ditolak.docx'
                  }
                  minRows={15}
                />

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    disabled={savingTemplate}
                    className="inline-flex items-center gap-2 rounded-full bg-[#252E78] px-5 py-2 text-xs font-bold uppercase tracking-[1.2px] text-[#FFFFFF] hover:bg-[#1D2460] disabled:opacity-60 transition-colors"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>{savingTemplate ? 'Menyimpan...' : 'Simpan Template Master'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleResetMasterTemplate()}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#CBD5E1] dark:border-[#334155] px-4 py-2 text-xs font-bold text-[#475569] dark:text-[#CBD5E1] hover:bg-[#EEF2F9] dark:hover:bg-[#1A2235] transition-colors"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Reset Bawaan</span>
                  </button>
                </div>
              </form>
            )}
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            {/* Left: Applicants List */}
            <div className="xl:col-span-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-2.5 sm:gap-3">
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 sm:pb-0 sm:flex-wrap">
                  {(['Semua', 'Menunggu', 'Diterima', 'Ditolak'] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setStatusFilter(status)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                        statusFilter === status
                          ? 'bg-[#252E78] text-[#FFFFFF]'
                          : 'bg-[#FFFFFF] dark:bg-[#121826] border border-[#E2E8F0] dark:border-[#243047] text-[#475569] dark:text-[#CBD5E1]'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>

                <div className="relative flex-1 min-w-[200px]">
                  <Search className="h-4 w-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari nama, sekolah, kode..."
                    className="w-full rounded-full bg-[#FFFFFF] dark:bg-[#121826] border border-[#E2E8F0] dark:border-[#243047] pl-9 pr-4 py-2 text-xs text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#252E78]"
                  />
                </div>
              </div>

              {filteredRegistrations.length === 0 ? (
                <div className="rounded-lg bg-[#FFFFFF] dark:bg-[#121826] border border-[#E2E8F0] dark:border-[#243047] p-8 text-center text-sm text-[#64748B] dark:text-[#94A3B8]">
                  Tidak ada pendaftar Prakerin yang cocok dengan filter ini.
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredRegistrations.map((reg) => {
                    const st = reg.decisionStatus || 'Menunggu';
                    const isSelected = selectedCode === reg.registrationCode;
                    return (
                      <div
                        key={reg.registrationCode}
                        className={`rounded-lg bg-[#FFFFFF] dark:bg-[#121826] border p-5 sp-shadow-card space-y-3 transition-colors ${
                          isSelected
                            ? 'border-[#252E78] dark:border-[#8CA4FF] ring-1 ring-[#252E78]/30'
                            : 'border-[#E2E8F0] dark:border-[#243047]'
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs font-bold text-[#252E78] dark:text-[#8CA4FF]">
                                {reg.registrationCode}
                              </span>
                              <span
                                className={`rounded px-2 py-0.5 text-[11px] font-bold ${
                                  st === 'Diterima'
                                    ? 'bg-[#DCFCE7] text-[#15803D] dark:bg-[#052E16] dark:text-[#4ADE80]'
                                    : st === 'Ditolak'
                                      ? 'bg-[#FFE4E6] text-[#BE123C] dark:bg-[#4C0519] dark:text-[#FB7185]'
                                      : 'bg-[#FEF3C7] text-[#B45309] dark:bg-[#451A03] dark:text-[#FBBF24]'
                                }`}
                              >
                                {st}
                              </span>
                              {reg.emailSentAt && (
                                <span className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8]">
                                  · Surat {reg.emailDeliveryMethod === 'smtp' ? 'terkirim' : 'disiapkan'}
                                </span>
                              )}
                            </div>
                            <h3 className="mt-1 font-display text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                              {reg.fullName}
                            </h3>
                            <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
                              {reg.school} · {reg.major} ({reg.gradeOrSemester})
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[#475569] dark:text-[#CBD5E1] bg-[#F8FAFC] dark:bg-[#161E2E] rounded-md p-3">
                          <p>
                            <strong className="text-[#0F172A] dark:text-[#F8FAFC]">Divisi:</strong>{' '}
                            {reg.division}
                          </p>
                          <p>
                            <strong className="text-[#0F172A] dark:text-[#F8FAFC]">Jadwal:</strong>{' '}
                            {reg.startDate} s.d. {reg.endDate}
                          </p>
                          <p className="truncate">
                            <strong className="text-[#0F172A] dark:text-[#F8FAFC]">Email:</strong>{' '}
                            {reg.email}
                          </p>
                          <p>
                            <strong className="text-[#0F172A] dark:text-[#F8FAFC]">WhatsApp:</strong>{' '}
                            {reg.whatsapp}
                          </p>
                          {reg.participantMode === 'Kelompok' && reg.teamMembers && (
                            <p className="sm:col-span-2">
                              <strong className="text-[#0F172A] dark:text-[#F8FAFC]">Tim:</strong>{' '}
                              {reg.teamMembers}
                            </p>
                          )}
                          {reg.notes && (
                            <p className="sm:col-span-2">
                              <strong className="text-[#0F172A] dark:text-[#F8FAFC]">Catatan:</strong>{' '}
                              {reg.notes}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => openLetterComposer(reg, 'Diterima')}
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#15803D] px-4 py-1.5 text-xs font-bold text-[#FFFFFF] hover:bg-[#166534] transition-colors"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Terima & Buat Surat</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => openLetterComposer(reg, 'Ditolak')}
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#BE123C] px-4 py-1.5 text-xs font-bold text-[#FFFFFF] hover:bg-[#9F1239] transition-colors"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            <span>Tolak & Buat Surat</span>
                          </button>

                          {st !== 'Menunggu' && (
                            <button
                              type="button"
                              onClick={() => void handleQuickDecisionOnly(reg, 'Menunggu')}
                              className="inline-flex items-center gap-1 rounded-full border border-[#CBD5E1] dark:border-[#334155] px-3 py-1.5 text-xs font-semibold text-[#475569] dark:text-[#CBD5E1] hover:bg-[#EEF2F9] dark:hover:bg-[#1A2235]"
                            >
                              <span>Set Menunggu</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right: Word-Style Editable Letter Composer */}
            <div className="xl:col-span-7">
              {selectedRegistration ? (
                <form
                  onSubmit={handleSendDecisionEmail}
                  className="sticky top-20 rounded-lg bg-[#FFFFFF] dark:bg-[#121826] border border-[#E2E8F0] dark:border-[#243047] p-5 sm:p-6 sp-shadow-heavy space-y-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                        Edit Surat Keputusan Sebelum Dikirim
                      </h2>
                      <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                        Pendaftar: <strong>{selectedRegistration.fullName}</strong> ·{' '}
                        {selectedRegistration.registrationCode}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={reapplyTemplateToComposer}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#CBD5E1] dark:border-[#334155] px-3 py-1.5 text-xs font-semibold text-[#334155] dark:text-[#CBD5E1] hover:bg-[#EEF2F9] dark:hover:bg-[#1A2235]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Muat Ulang Template</span>
                    </button>
                  </div>

                  <WordLetterEditor
                    subject={composerSubject}
                    onSubjectChange={setComposerSubject}
                    body={composerBody}
                    onBodyChange={setComposerBody}
                    programInfo={programInfo}
                    recipientEmail={composerEmail}
                    onRecipientEmailChange={setComposerEmail}
                    adminNotes={composerAdminNotes}
                    onAdminNotesChange={setComposerAdminNotes}
                    statusBadge={{
                      label: composerDecision,
                      tone: composerDecision === 'Diterima' ? 'accepted' : 'rejected',
                    }}
                    documentTitle={`Surat ${composerDecision} — ${selectedRegistration.fullName}.docx`}
                    minRows={16}
                  />

                  <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#E2E8F0] dark:border-[#243047]">
                    <button
                      type="submit"
                      disabled={sendingEmail}
                      className="inline-flex items-center gap-2 rounded-full bg-[#D9231B] px-5 py-2.5 text-xs font-bold uppercase tracking-[1.2px] text-[#FFFFFF] hover:bg-[#BE1E17] disabled:opacity-60 transition-colors"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>
                        {sendingEmail
                          ? 'Memproses...'
                          : `Simpan Status ${composerDecision} & Kirim Surat`}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleQuickDecisionOnly(selectedRegistration, composerDecision)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#252E78]/35 dark:border-[#4C64E8]/50 px-4 py-2.5 text-xs font-bold text-[#252E78] dark:text-[#8CA4FF] hover:bg-[#EEF2F9] dark:hover:bg-[#1A2235] transition-colors"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Simpan Status Saja</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleCopyLetter()}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#CBD5E1] dark:border-[#334155] px-4 py-2.5 text-xs font-bold text-[#475569] dark:text-[#CBD5E1] hover:bg-[#EEF2F9] dark:hover:bg-[#1A2235] transition-colors"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      <span>Salin Surat</span>
                    </button>
                  </div>

                  {lastMailtoHref && (
                    <div className="rounded-md bg-[#EEF2F9] dark:bg-[#1A2235] border border-[#252E78]/25 dark:border-[#4C64E8]/40 p-4 space-y-2.5 text-xs text-[#334155] dark:text-[#CBD5E1]">
                      <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                        Status & surat tersimpan. Klik tombol berikut untuk langsung membuka draft surat di aplikasi email Anda (Gmail / Outlook / Mail):
                      </p>
                      <a
                        href={lastMailtoHref}
                        className="inline-flex items-center gap-2 rounded-full bg-[#252E78] px-5 py-2 text-xs font-bold uppercase tracking-[1.2px] text-[#FFFFFF] hover:bg-[#1D2460] transition-colors"
                      >
                        <Mail className="h-3.5 w-3.5" />
                        <span>Buka Draft di Aplikasi Email</span>
                      </a>
                    </div>
                  )}
                </form>
              ) : (
                <div className="rounded-lg bg-[#FFFFFF] dark:bg-[#121826] border border-dashed border-[#CBD5E1] dark:border-[#334155] p-10 text-center space-y-3">
                  <ClipboardList className="h-8 w-8 mx-auto text-[#64748B] dark:text-[#94A3B8]" />
                  <h3 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    Pilih Pendaftar di Sebelah Kiri
                  </h3>
                  <p className="text-sm text-[#475569] dark:text-[#CBD5E1] max-w-md mx-auto">
                    Klik tombol <strong>Terima & Buat Surat</strong> atau <strong>Tolak & Buat Surat</strong> pada salah satu pendaftar untuk meninjau, mengedit isi surat keputusan, lalu mengirimkannya ke email pendaftar.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: EDIT INFO PRAKERIN */}
      {activeTab === 'info' && (
        <AdminInfoWorkspace
          editInfo={editInfo}
          savedInfo={programInfo}
          savingInfo={savingInfo}
          onChange={setEditInfo}
          onSubmit={handleSaveProgramInfo}
          onReset={() => void handleResetProgramInfo()}
        />
      )}
    </div>
  );
}

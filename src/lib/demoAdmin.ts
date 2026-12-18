import { MOCK_PROGRAM_INFO } from '../data/mockInfo';
import { DEFAULT_EMAIL_TEMPLATES } from './emailTemplates';
import {
  EmailLetterTemplate,
  PrakerinProgramInfo,
  PrakerinRegistration,
  RegistrationDecisionStatus,
  VisitStatsSummary,
} from '../types/prakerin';

const DEMO_PROGRAM_INFO_KEY = 'clasnet_demo_program_info_v1';
const DEMO_EMAIL_TEMPLATES_KEY = 'clasnet_demo_email_templates_v2';
const DEMO_ADMIN_REGISTRATIONS_KEY = 'clasnet_demo_admin_registrations_v1';
const DEMO_VISIT_STATS_KEY = 'clasnet_demo_visit_stats_v1';
const VISITOR_ID_KEY = 'clasnet_visitor_id_v1';

const ROUTE_LABELS: Record<string, string> = {
  '/': 'Beranda Portal',
  '/karya': 'Katalog Karya',
  '/peserta': 'Direktori Peserta PKL',
  '/tahun': 'Tahun Angkatan',
  '/info-prakerin': 'Info & Pendaftaran Prakerin',
  '/submit': 'Upload Karya',
  '/login': 'Akun & Profil Pengguna',
  '/admin': 'Panel Admin',
};

export function normalizeVisitPath(rawPath: string): string {
  const pathOnly = (rawPath || '/').split('?')[0].split('#')[0] || '/';
  if (pathOnly === '' || pathOnly === '/') return '/';
  if (pathOnly.startsWith('/karya')) return '/karya';
  if (pathOnly.startsWith('/peserta')) return '/peserta';
  if (pathOnly.startsWith('/tahun') || pathOnly.startsWith('/batch')) return '/tahun';
  if (pathOnly.startsWith('/info-prakerin')) return '/info-prakerin';
  if (pathOnly.startsWith('/submit')) return '/submit';
  if (pathOnly.startsWith('/login') || pathOnly.startsWith('/register') || pathOnly.startsWith('/akun')) {
    return '/login';
  }
  if (pathOnly.startsWith('/admin')) return '/admin';
  return pathOnly.slice(0, 60);
}

export function getVisitPathLabel(normalizedPath: string): string {
  return ROUTE_LABELS[normalizedPath] || normalizedPath;
}

function getOrCreateVisitorId(): string {
  if (typeof window === 'undefined') return 'anon';
  try {
    const existing = window.localStorage.getItem(VISITOR_ID_KEY);
    if (existing) return existing;
    const generated = `vis_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    window.localStorage.setItem(VISITOR_ID_KEY, generated);
    return generated;
  } catch {
    return 'anon';
  }
}

interface StoredLocalVisitStats {
  dailyCounts: Record<string, number>;
  pageCounts: Record<string, number>;
  uniqueVisitors: string[];
}

function buildBaselineDailyCounts(): Record<string, number> {
  const counts: Record<string, number> = {};
  const today = new Date();
  const sampleOffsets = [18, 24, 19, 31, 27, 22, 14];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setUTCDate(today.getUTCDate() - i);
    const key = d.toISOString().slice(0, 10);
    counts[key] = sampleOffsets[6 - i] ?? 15;
  }
  return counts;
}

function loadLocalVisitStore(): StoredLocalVisitStats {
  if (typeof window === 'undefined') {
    return { dailyCounts: buildBaselineDailyCounts(), pageCounts: {}, uniqueVisitors: [] };
  }
  try {
    const raw = window.localStorage.getItem(DEMO_VISIT_STATS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StoredLocalVisitStats;
      if (parsed && parsed.dailyCounts && parsed.pageCounts) {
        return parsed;
      }
    }
  } catch {
    // ignore
  }
  const initial: StoredLocalVisitStats = {
    dailyCounts: buildBaselineDailyCounts(),
    pageCounts: {
      '/': 68,
      '/karya': 42,
      '/info-prakerin': 34,
      '/peserta': 29,
      '/tahun': 18,
    },
    uniqueVisitors: ['seed-1', 'seed-2', 'seed-3', 'seed-4', 'seed-5'],
  };
  try {
    window.localStorage.setItem(DEMO_VISIT_STATS_KEY, JSON.stringify(initial));
  } catch {
    // ignore
  }
  return initial;
}

export function recordVisitLocallyAndRemote(rawPath: string): void {
  const normalizedPath = normalizeVisitPath(rawPath);
  const visitorId = getOrCreateVisitorId();
  const todayKey = new Date().toISOString().slice(0, 10);

  if (typeof window !== 'undefined') {
    try {
      const store = loadLocalVisitStore();
      store.dailyCounts[todayKey] = (store.dailyCounts[todayKey] || 0) + 1;
      store.pageCounts[normalizedPath] = (store.pageCounts[normalizedPath] || 0) + 1;
      if (!store.uniqueVisitors.includes(visitorId)) {
        store.uniqueVisitors = [...store.uniqueVisitors, visitorId].slice(-1000);
      }
      window.localStorage.setItem(DEMO_VISIT_STATS_KEY, JSON.stringify(store));
    } catch {
      // ignore
    }
  }

  void fetch('/api/analytics/visit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ path: normalizedPath, visitorId }),
  }).catch(() => {});
}

export function getDemoVisitStatsSummary(): VisitStatsSummary {
  const store = loadLocalVisitStore();
  const today = new Date();
  const daily: { date: string; count: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setUTCDate(today.getUTCDate() - i);
    const key = d.toISOString().slice(0, 10);
    daily.push({ date: key, count: store.dailyCounts[key] || 0 });
  }
  const todayKey = today.toISOString().slice(0, 10);
  const totalVisits = Object.values(store.dailyCounts).reduce((acc, n) => acc + n, 0);
  const topPages = Object.entries(store.pageCounts)
    .map(([p, count]) => ({ path: p, label: getVisitPathLabel(p), count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  return {
    totalVisits,
    uniqueVisitors: store.uniqueVisitors.length,
    todayVisits: store.dailyCounts[todayKey] || 0,
    daily,
    topPages,
  };
}

export function loadDemoProgramInfo(): PrakerinProgramInfo {
  if (typeof window === 'undefined') return MOCK_PROGRAM_INFO;
  try {
    const raw = window.localStorage.getItem(DEMO_PROGRAM_INFO_KEY);
    if (!raw) return MOCK_PROGRAM_INFO;
    const parsed = JSON.parse(raw) as Partial<PrakerinProgramInfo>;
    return {
      ...MOCK_PROGRAM_INFO,
      ...parsed,
      contactWhatsapp:
        typeof parsed.contactWhatsapp === 'string' && parsed.contactWhatsapp.trim()
          ? parsed.contactWhatsapp
          : MOCK_PROGRAM_INFO.contactWhatsapp,
      whatsappPrefillMessage:
        typeof parsed.whatsappPrefillMessage === 'string' && parsed.whatsappPrefillMessage.trim()
          ? parsed.whatsappPrefillMessage
          : MOCK_PROGRAM_INFO.whatsappPrefillMessage,
      majorActivities:
        Array.isArray(parsed.majorActivities) && parsed.majorActivities.length > 0
          ? parsed.majorActivities
          : MOCK_PROGRAM_INFO.majorActivities,
    };
  } catch {
    return MOCK_PROGRAM_INFO;
  }
}

export function saveDemoProgramInfo(info: PrakerinProgramInfo): PrakerinProgramInfo {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(DEMO_PROGRAM_INFO_KEY, JSON.stringify(info));
    } catch {
      // ignore
    }
  }
  return info;
}

export function resetDemoProgramInfo(): PrakerinProgramInfo {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(DEMO_PROGRAM_INFO_KEY);
    } catch {
      // ignore
    }
  }
  return MOCK_PROGRAM_INFO;
}

export function loadDemoEmailTemplates(): Record<'accepted' | 'rejected', EmailLetterTemplate> {
  if (typeof window === 'undefined') return DEFAULT_EMAIL_TEMPLATES;
  try {
    const raw = window.localStorage.getItem(DEMO_EMAIL_TEMPLATES_KEY);
    if (!raw) return DEFAULT_EMAIL_TEMPLATES;
    const parsed = JSON.parse(raw) as Partial<Record<'accepted' | 'rejected', EmailLetterTemplate>>;
    return {
      accepted: parsed.accepted || DEFAULT_EMAIL_TEMPLATES.accepted,
      rejected: parsed.rejected || DEFAULT_EMAIL_TEMPLATES.rejected,
    };
  } catch {
    return DEFAULT_EMAIL_TEMPLATES;
  }
}

export function saveDemoEmailTemplate(
  template: EmailLetterTemplate
): Record<'accepted' | 'rejected', EmailLetterTemplate> {
  const current = loadDemoEmailTemplates();
  const next = {
    ...current,
    [template.id]: {
      ...template,
      updatedAt: new Date().toISOString(),
    },
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(DEMO_EMAIL_TEMPLATES_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }
  return next;
}

function getSeedDemoRegistrations(): PrakerinRegistration[] {
  const year = String(new Date().getFullYear());
  return [
    {
      registrationCode: 'REG-CLN-DEMO01',
      submittedAt: new Date(Date.now() - 86_400_000 * 2).toISOString(),
      fullName: 'Nadia Kusuma Wardani',
      nisnOrNim: '0081245612',
      gender: 'Perempuan',
      whatsapp: '081234567890',
      email: 'nadia.wardani@smkn1bawang.sch.id',
      address: 'Banjarnegara, Jawa Tengah',
      school: 'SMK Negeri 1 Bawang',
      major: 'RPL / PPLG (Rekayasa Perangkat Lunak)',
      gradeOrSemester: 'Kelas XI',
      division: 'RPL / PPLG',
      batchPeriod: year,
      startDate: `${year}-07-01`,
      endDate: `${year}-12-20`,
      participantMode: 'Individu',
      notes: 'Menguasai dasar HTML, CSS, React, serta pengelolaan basis data SQL.',
      decisionStatus: 'Menunggu',
    },
    {
      registrationCode: 'REG-CLN-DEMO02',
      submittedAt: new Date(Date.now() - 86_400_000 * 5).toISOString(),
      fullName: 'Rizky Fajar Ramadhan',
      nisnOrNim: '0085510293',
      gender: 'Laki-laki',
      whatsapp: '085291003344',
      email: 'rizky.tkj@smkn2bna.sch.id',
      address: 'Purbalingga, Jawa Tengah',
      school: 'SMK Negeri 2 Banjarnegara',
      major: 'TKJ / TJKT (Teknik Komputer & Jaringan)',
      gradeOrSemester: 'Kelas XI',
      division: 'TKJ / TJKT',
      batchPeriod: year,
      startDate: `${year}-07-15`,
      endDate: `${year}-11-30`,
      participantMode: 'Kelompok',
      teamMembers: 'Rizky Fajar, Dimas Saputra, Ahmad Fauzan',
      notes: 'Tim siap praktik instalasi MikroTik, VLAN, perakitan PC, dan jaringan CCTV.',
      decisionStatus: 'Menunggu',
    },
  ];
}

export function loadDemoRegistrations(): PrakerinRegistration[] {
  if (typeof window === 'undefined') return getSeedDemoRegistrations();
  try {
    const raw = window.localStorage.getItem(DEMO_ADMIN_REGISTRATIONS_KEY);
    if (!raw) {
      const seeded = getSeedDemoRegistrations();
      window.localStorage.setItem(DEMO_ADMIN_REGISTRATIONS_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw) as PrakerinRegistration[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch {
    // ignore
  }
  return getSeedDemoRegistrations();
}

export function saveRegistrationForDemoAdmin(reg: PrakerinRegistration): void {
  if (typeof window === 'undefined') return;
  try {
    const current = loadDemoRegistrations();
    const next = [
      { ...reg, decisionStatus: reg.decisionStatus || 'Menunggu' },
      ...current.filter((item) => item.registrationCode !== reg.registrationCode),
    ].slice(0, 100);
    window.localStorage.setItem(DEMO_ADMIN_REGISTRATIONS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

export function updateDemoRegistrationDecision(
  registrationCode: string,
  updates: {
    decisionStatus: RegistrationDecisionStatus;
    adminNotes?: string;
    reviewedBy?: string;
    emailSentAt?: string;
    emailDeliveryMethod?: 'smtp' | 'mailto' | 'recorded';
    lastEmailSubject?: string;
    lastEmailBody?: string;
  }
): PrakerinRegistration[] {
  const current = loadDemoRegistrations();
  const next = current.map((reg) =>
    reg.registrationCode === registrationCode
      ? {
          ...reg,
          decisionStatus: updates.decisionStatus,
          adminNotes: updates.adminNotes ?? reg.adminNotes,
          reviewedAt: new Date().toISOString(),
          reviewedBy: updates.reviewedBy || 'Admin Demo',
          ...(updates.emailSentAt ? { emailSentAt: updates.emailSentAt } : {}),
          ...(updates.emailDeliveryMethod ? { emailDeliveryMethod: updates.emailDeliveryMethod } : {}),
          ...(updates.lastEmailSubject ? { lastEmailSubject: updates.lastEmailSubject } : {}),
          ...(updates.lastEmailBody ? { lastEmailBody: updates.lastEmailBody } : {}),
        }
      : reg
  );
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(DEMO_ADMIN_REGISTRATIONS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }
  return next;
}

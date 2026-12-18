import { getCurrentYear, normalizeBatchYear, normalizeDivision } from '../data/mockInfo';
import { slugifyParticipantName } from '../data/mockProfiles';
import { ParticipantProfile, UserProfile, UserRole, Work } from '../types/prakerin';
import {
  CreateCloudWorkInput,
  presetForDivision,
  sanitizeAvatarUrl,
  sanitizeCoverImage,
  sanitizeOptionalUrl,
} from './firebaseWorks';
import { UpsertParticipantProfileInput } from './firebaseProfiles';

const DEMO_SESSION_KEY = 'clasnet_demo_session_v1';
const DEMO_WORKS_KEY = 'clasnet_demo_works_v1';
const DEMO_PROFILES_KEY = 'clasnet_demo_profiles_v1';

export interface DemoSession {
  uid: string;
  displayName: string;
  email: string;
  school: string;
  batchPeriod: string;
  avatarUrl?: string;
  role?: UserRole;
}

export function loadDemoSession(): DemoSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(DEMO_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DemoSession;
    if (!parsed || !parsed.uid || !parsed.displayName) return null;
    return {
      ...parsed,
      batchPeriod: normalizeBatchYear(parsed.batchPeriod),
      avatarUrl: sanitizeAvatarUrl(parsed.avatarUrl),
      role: parsed.role === 'admin' ? 'admin' : 'student',
    };
  } catch {
    return null;
  }
}

export function saveDemoSession(session: DemoSession): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(session));
  } catch {
    // ignore storage quota errors
  }
}

export function clearDemoSession(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(DEMO_SESSION_KEY);
  } catch {
    // ignore
  }
}

export function demoSessionToUserProfile(session: DemoSession): UserProfile {
  return {
    uid: session.uid,
    displayName: session.displayName,
    email: session.email,
    school: session.school,
    batchPeriod: normalizeBatchYear(session.batchPeriod),
    avatarUrl: sanitizeAvatarUrl(session.avatarUrl),
    role: session.role === 'admin' ? 'admin' : 'student',
  };
}

export function createQuickDemoSession(overrides?: {
  displayName?: string;
  email?: string;
  school?: string;
  batchPeriod?: string;
}): DemoSession {
  const displayName = (overrides?.displayName || '').trim() || 'Peserta Demo PKL';
  const email = (overrides?.email || '').trim() || 'peserta.demo@clasnet.id';
  const school = (overrides?.school || '').trim() || 'SMK Negeri 1 Bawang';
  const batchPeriod = normalizeBatchYear(overrides?.batchPeriod || String(getCurrentYear()));
  const slugPart = slugifyParticipantName(displayName) || 'peserta';
  const session: DemoSession = {
    uid: `demo-${slugPart.slice(0, 16)}`,
    displayName,
    email,
    school,
    batchPeriod,
    role: 'student',
  };
  saveDemoSession(session);
  return session;
}

export function createQuickDemoAdminSession(): DemoSession {
  const session: DemoSession = {
    uid: 'demo-admin-clasnet',
    displayName: 'Admin Clasnet',
    email: 'admin.demo@clasnet.id',
    school: 'Clasnet Group Banjarnegara',
    batchPeriod: String(getCurrentYear()),
    role: 'admin',
  };
  saveDemoSession(session);
  return session;
}

export function loadDemoWorks(): Work[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(DEMO_WORKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Work[];
    return Array.isArray(parsed)
      ? parsed.map((w) => ({
          ...w,
          division: normalizeDivision(w.division),
          batchPeriod: normalizeBatchYear(w.batchPeriod),
          coverImage: sanitizeCoverImage(w.coverImage),
          source: 'demo',
        }))
      : [];
  } catch {
    return [];
  }
}

function saveDemoWorks(works: Work[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DEMO_WORKS_KEY, JSON.stringify(works));
  } catch {
    // ignore
  }
}

function buildDemoSlug(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 80);
  return `${base || 'karya-demo'}-${Date.now().toString(36).slice(-5)}`;
}

export function createDemoWork(session: DemoSession, input: CreateCloudWorkInput): Work {
  const today = new Date().toISOString().slice(0, 10);
  const workId = `demo_wrk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const technologies = input.technologies
    .map((t) => t.trim().slice(0, 100))
    .filter(Boolean)
    .slice(0, 15);
  const memberNames = input.memberNames
    .map((m) => m.trim().slice(0, 100))
    .filter(Boolean)
    .slice(0, 10);

  const allowedCover = sanitizeCoverImage(input.coverImage);
  const normalizedDivision = normalizeDivision(input.division);

  const created: Work = {
    id: workId,
    slug: buildDemoSlug(input.title),
    title: input.title.trim().slice(0, 180),
    summary: input.summary.trim().slice(0, 600),
    problemBackground: input.problemBackground.trim().slice(0, 3000),
    solutionOverview: input.solutionOverview.trim().slice(0, 3000),
    division: normalizedDivision,
    batchPeriod: normalizeBatchYear(input.batchPeriod),
    school: input.school.trim().slice(0, 120),
    publishedAt: today,
    updatedAt: today,
    status: 'published',
    featured: false,
    isDigital: input.isDigital,
    coverImage: allowedCover,
    galleryImages: allowedCover ? [allowedCover] : [],
    visualPreset: presetForDivision(normalizedDivision),
    technologies: technologies.length > 0 ? technologies : ['Dokumentasi PKL'],
    members: (memberNames.length > 0 ? memberNames : [session.displayName]).map((name, idx) => ({
      name,
      school: input.school.trim().slice(0, 120),
      roleInTeam: idx === 0 ? 'Ketua Tim' : 'Anggota Tim',
    })),
    demoUrl: input.isDigital ? sanitizeOptionalUrl(input.demoUrl) : undefined,
    repoUrl: input.isDigital ? sanitizeOptionalUrl(input.repoUrl) : undefined,
    submittedByUserId: session.uid,
    source: 'demo',
  };

  const existing = loadDemoWorks();
  saveDemoWorks([created, ...existing]);
  return created;
}

export function updateDemoWork(
  workId: string,
  updates: {
    title: string;
    summary: string;
    problemBackground: string;
    solutionOverview: string;
    isDigital: boolean;
    demoUrl?: string;
    repoUrl?: string;
    coverImage?: string;
  }
): Work[] {
  const today = new Date().toISOString().slice(0, 10);
  const existing = loadDemoWorks();
  const next = existing.map((w) => {
    if (w.id !== workId) return w;
    const nextCover =
      updates.coverImage !== undefined ? sanitizeCoverImage(updates.coverImage) : w.coverImage;
    return {
      ...w,
      title: updates.title.trim().slice(0, 180),
      summary: updates.summary.trim().slice(0, 600),
      problemBackground: updates.problemBackground.trim().slice(0, 3000),
      solutionOverview: updates.solutionOverview.trim().slice(0, 3000),
      isDigital: updates.isDigital,
      coverImage: nextCover,
      galleryImages: nextCover ? [nextCover] : [],
      demoUrl: updates.isDigital ? sanitizeOptionalUrl(updates.demoUrl) : undefined,
      repoUrl: updates.isDigital ? sanitizeOptionalUrl(updates.repoUrl) : undefined,
      updatedAt: today,
    };
  });
  saveDemoWorks(next);
  return next;
}

export function deleteDemoWork(workId: string): Work[] {
  const next = loadDemoWorks().filter((w) => w.id !== workId);
  saveDemoWorks(next);
  return next;
}

export function loadDemoProfiles(): ParticipantProfile[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(DEMO_PROFILES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ParticipantProfile[];
    return Array.isArray(parsed)
      ? parsed.map((p) => ({
          ...p,
          division: normalizeDivision(p.division),
          batchPeriod: normalizeBatchYear(p.batchPeriod),
          source: 'demo',
        }))
      : [];
  } catch {
    return [];
  }
}

export function loadMyDemoParticipantProfile(uid: string): ParticipantProfile | null {
  return loadDemoProfiles().find((p) => p.uid === uid) || null;
}

export function upsertDemoParticipantProfile(
  session: DemoSession,
  input: UpsertParticipantProfileInput
): ParticipantProfile {
  const fullName = input.fullName.trim().slice(0, 100) || session.displayName;
  const baseSlug = slugifyParticipantName(fullName) || 'peserta-demo';
  const existing = loadDemoProfiles();
  const prev = existing.find((p) => p.uid === session.uid);
  const slug = prev?.slug || `${baseSlug}-demo`.slice(0, 140);

  const safeAvatar = sanitizeAvatarUrl(input.avatarUrl);

  const saved: ParticipantProfile = {
    uid: session.uid,
    slug,
    fullName,
    school: input.school.trim().slice(0, 120),
    major: input.major.trim().slice(0, 100),
    division: normalizeDivision(input.division),
    batchPeriod: normalizeBatchYear(input.batchPeriod),
    roleTitle: input.roleTitle.trim().slice(0, 100),
    status: input.status,
    bio: input.bio.trim().slice(0, 1200),
    skills: input.skills.length > 0 ? input.skills : ['Dokumentasi PKL'],
    quote: input.quote?.trim().slice(0, 500),
    avatarUrl: safeAvatar,
    githubUrl: sanitizeOptionalUrl(input.githubUrl),
    linkedinUrl: sanitizeOptionalUrl(input.linkedinUrl),
    portfolioUrl: sanitizeOptionalUrl(input.portfolioUrl),
    isPublic: input.isPublic,
    updatedAt: new Date().toISOString().slice(0, 10),
    source: 'demo',
  };

  const next = [saved, ...existing.filter((p) => p.uid !== session.uid)];
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(DEMO_PROFILES_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }
  return saved;
}

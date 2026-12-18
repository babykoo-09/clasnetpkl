import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { getCurrentYear, normalizeBatchYear, normalizeDivision } from '../data/mockInfo';
import { Division, UserProfile, VisualPreset, Work, WorkStatus } from '../types/prakerin';
import { db, handleFirestoreError, OperationType } from './firebase';

interface FirestoreWorkDoc {
  id: string;
  slug: string;
  title: string;
  summary: string;
  problemBackground: string;
  solutionOverview: string;
  division: Division;
  batchPeriod: string;
  school: string;
  publishedAt: string;
  status: WorkStatus;
  featured: boolean;
  isDigital: boolean;
  coverImage: string;
  visualPreset: VisualPreset;
  technologies: string[];
  memberNames: string[];
  demoUrl?: string;
  repoUrl?: string;
  ownerUid: string;
  ownerName: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export function isSafeHttpUrl(raw?: string): boolean {
  if (!raw) return false;
  try {
    const u = new URL(raw.trim());
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

export function sanitizeOptionalUrl(raw?: string): string | undefined {
  const trimmed = raw?.trim();
  if (!trimmed) return undefined;
  return isSafeHttpUrl(trimmed) ? trimmed.slice(0, 500) : undefined;
}

export function sanitizeCoverImage(raw?: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/src/assets/') && trimmed.length <= 500) {
    return trimmed;
  }
  if (isSafeHttpUrl(trimmed) && trimmed.length <= 500) {
    return trimmed;
  }
  if (
    /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed) &&
    trimmed.length <= 250_000
  ) {
    return trimmed;
  }
  return '';
}

export function sanitizeAvatarUrl(raw?: string): string | undefined {
  const safe = sanitizeCoverImage(raw);
  return safe || undefined;
}

function formatDateFromTimestamp(ts?: Timestamp, fallback?: string): string {
  if (ts && typeof ts.toDate === 'function') {
    return ts.toDate().toISOString().slice(0, 10);
  }
  return fallback || new Date().toISOString().slice(0, 10);
}

function mapDocToWork(data: FirestoreWorkDoc): Work {
  const safeDemo = sanitizeOptionalUrl(data.demoUrl);
  const safeRepo = sanitizeOptionalUrl(data.repoUrl);
  const cover = sanitizeCoverImage(data.coverImage);
  const normalizedDivision = normalizeDivision(data.division);
  return {
    id: data.id,
    slug: data.slug,
    title: data.title,
    summary: data.summary,
    problemBackground: data.problemBackground,
    solutionOverview: data.solutionOverview,
    division: normalizedDivision,
    batchPeriod: normalizeBatchYear(data.batchPeriod),
    school: data.school,
    publishedAt: data.publishedAt,
    updatedAt: formatDateFromTimestamp(data.updatedAt, data.publishedAt),
    status: 'published',
    featured: Boolean(data.featured),
    isDigital: data.isDigital ?? true,
    coverImage: cover,
    galleryImages: cover ? [cover] : [],
    visualPreset: data.visualPreset || presetForDivision(normalizedDivision),
    technologies: Array.isArray(data.technologies) ? data.technologies : [],
    members: (Array.isArray(data.memberNames) ? data.memberNames : [data.ownerName]).map(
      (name, idx) => ({
        name,
        school: data.school,
        roleInTeam: idx === 0 ? 'Ketua Tim' : 'Anggota Tim',
      })
    ),
    demoUrl: safeDemo,
    repoUrl: safeRepo,
    submittedByUserId: data.ownerUid,
    source: 'cloud',
  };
}

export function presetForDivision(division: Division): VisualPreset {
  switch (normalizeDivision(division)) {
    case 'RPL / PPLG':
    case 'Teknik Informatika / Sistem Informasi':
      return 'dashboard';
    case 'TKJ / TJKT':
    case 'Elektro / TEI / Mekatronika':
      return 'topology';
    case 'Multimedia / Animasi / Broadcast':
      return 'storyboard';
  }
}

function buildSlug(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 80);
  return `${base || 'karya-pkl'}-${Date.now().toString(36).slice(-5)}`;
}

export async function loadUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      uid: String(d.uid || uid),
      displayName: String(d.displayName || ''),
      email: String(d.email || ''),
      school: String(d.school || ''),
      batchPeriod: normalizeBatchYear(String(d.batchPeriod || getCurrentYear())),
      avatarUrl: sanitizeAvatarUrl(d.avatarUrl ? String(d.avatarUrl) : undefined),
      role: 'student',
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function ensureUserProfile(
  user: User,
  overrides?: {
    displayName?: string;
    school?: string;
    batchPeriod?: string;
    avatarUrl?: string;
  }
): Promise<UserProfile | null> {
  if (!user.emailVerified) {
    return null;
  }

  const path = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    const displayName = (
      overrides?.displayName ||
      user.displayName ||
      user.email?.split('@')[0] ||
      'Peserta PKL'
    )
      .trim()
      .slice(0, 100);
    const school = (overrides?.school || 'Sekolah / Kampus Mitra').trim().slice(0, 120);
    const batchPeriod = normalizeBatchYear(overrides?.batchPeriod || String(getCurrentYear()));

    if (!snap.exists()) {
      const initialAvatar =
        overrides?.avatarUrl !== undefined
          ? sanitizeAvatarUrl(overrides.avatarUrl)
          : sanitizeAvatarUrl(user.photoURL || undefined);
      const payload: Record<string, unknown> = {
        uid: user.uid,
        displayName: displayName.length >= 2 ? displayName : 'Peserta PKL',
        email: (user.email || 'user@clasnet.id').slice(0, 160),
        school: school.length >= 2 ? school : 'Sekolah Mitra',
        batchPeriod: batchPeriod.length >= 3 ? batchPeriod : String(getCurrentYear()),
        role: 'student' as const,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (initialAvatar) {
        payload.avatarUrl = initialAvatar;
      }
      await setDoc(ref, payload);
      return {
        uid: String(payload.uid),
        displayName: String(payload.displayName),
        email: String(payload.email),
        school: String(payload.school),
        batchPeriod: String(payload.batchPeriod),
        avatarUrl: initialAvatar,
        role: 'student',
      };
    }

    const existingData = snap.data();
    const existingAvatar = sanitizeAvatarUrl(
      existingData.avatarUrl ? String(existingData.avatarUrl) : undefined
    );
    if (
      overrides &&
      (overrides.displayName !== undefined ||
        overrides.school !== undefined ||
        overrides.batchPeriod !== undefined ||
        overrides.avatarUrl !== undefined)
    ) {
      const nextName = (overrides.displayName || String(existingData.displayName || displayName))
        .trim()
        .slice(0, 100);
      const nextSchool = (overrides.school || String(existingData.school || school))
        .trim()
        .slice(0, 120);
      const nextBatch = normalizeBatchYear(
        overrides.batchPeriod || String(existingData.batchPeriod || batchPeriod)
      );
      const nextAvatar =
        overrides.avatarUrl !== undefined
          ? sanitizeAvatarUrl(overrides.avatarUrl)
          : existingAvatar;

      const updatePayload: Record<string, unknown> = {
        displayName: nextName.length >= 2 ? nextName : 'Peserta PKL',
        school: nextSchool.length >= 2 ? nextSchool : 'Sekolah Mitra',
        batchPeriod: nextBatch.length >= 3 ? nextBatch : String(getCurrentYear()),
        updatedAt: serverTimestamp(),
      };
      if (overrides.avatarUrl !== undefined) {
        updatePayload.avatarUrl = nextAvatar ? nextAvatar : deleteField();
      }

      await updateDoc(ref, updatePayload);

      return {
        uid: user.uid,
        displayName: nextName,
        email: String(existingData.email || user.email || ''),
        school: nextSchool,
        batchPeriod: nextBatch,
        avatarUrl: nextAvatar,
        role: 'student',
      };
    }

    return {
      uid: user.uid,
      displayName: String(existingData.displayName || displayName),
      email: String(existingData.email || user.email || ''),
      school: String(existingData.school || school),
      batchPeriod: normalizeBatchYear(String(existingData.batchPeriod || batchPeriod)),
      avatarUrl: existingAvatar,
      role: 'student',
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function fetchPublishedCloudWorks(): Promise<Work[]> {
  const path = 'works';
  try {
    const q = query(
      collection(db, path),
      where('status', '==', 'published'),
      limit(200)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapDocToWork(d.data() as FirestoreWorkDoc))
      .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export function subscribeMyCloudWorks(
  uid: string,
  onData: (works: Work[]) => void
): () => void {
  const path = 'works';
  const q = query(
    collection(db, path),
    where('ownerUid', '==', uid),
    limit(100)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => mapDocToWork(d.data() as FirestoreWorkDoc))
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export interface CreateCloudWorkInput {
  title: string;
  summary: string;
  problemBackground: string;
  solutionOverview: string;
  division: Division;
  batchPeriod: string;
  school: string;
  isDigital: boolean;
  technologies: string[];
  memberNames: string[];
  demoUrl?: string;
  repoUrl?: string;
  coverImage?: string;
}

export async function createCloudWork(
  user: User,
  ownerName: string,
  input: CreateCloudWorkInput
): Promise<Work> {
  const workId = `wrk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const path = `works/${workId}`;
  const today = new Date().toISOString().slice(0, 10);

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

  const safeDemo = input.isDigital ? sanitizeOptionalUrl(input.demoUrl) : undefined;
  const safeRepo = input.isDigital ? sanitizeOptionalUrl(input.repoUrl) : undefined;

  const docPayload: Record<string, unknown> = {
    id: workId,
    slug: buildSlug(input.title),
    title: input.title.trim().slice(0, 180),
    summary: input.summary.trim().slice(0, 600),
    problemBackground: input.problemBackground.trim().slice(0, 3000),
    solutionOverview: input.solutionOverview.trim().slice(0, 3000),
    division: normalizedDivision,
    batchPeriod: normalizeBatchYear(input.batchPeriod),
    school: input.school.trim().slice(0, 120),
    publishedAt: today,
    status: 'published' as WorkStatus,
    featured: false,
    isDigital: input.isDigital,
    coverImage: allowedCover,
    visualPreset: presetForDivision(normalizedDivision),
    technologies: technologies.length > 0 ? technologies : ['Dokumentasi PKL'],
    memberNames: memberNames.length > 0 ? memberNames : [ownerName.slice(0, 100)],
    ownerUid: user.uid,
    ownerName: ownerName.trim().slice(0, 120) || 'Peserta PKL',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (safeDemo) docPayload.demoUrl = safeDemo;
  if (safeRepo) docPayload.repoUrl = safeRepo;

  try {
    await setDoc(doc(db, 'works', workId), docPayload);
    return mapDocToWork(docPayload as unknown as FirestoreWorkDoc);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateCloudWork(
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
): Promise<void> {
  const path = `works/${workId}`;
  const safeDemo = updates.isDigital ? sanitizeOptionalUrl(updates.demoUrl) : undefined;
  const safeRepo = updates.isDigital ? sanitizeOptionalUrl(updates.repoUrl) : undefined;

  const payload: Record<string, unknown> = {
    title: updates.title.trim().slice(0, 180),
    summary: updates.summary.trim().slice(0, 600),
    problemBackground: updates.problemBackground.trim().slice(0, 3000),
    solutionOverview: updates.solutionOverview.trim().slice(0, 3000),
    isDigital: updates.isDigital,
    demoUrl: safeDemo ? safeDemo : deleteField(),
    repoUrl: safeRepo ? safeRepo : deleteField(),
    updatedAt: serverTimestamp(),
  };

  if (updates.coverImage !== undefined) {
    payload.coverImage = sanitizeCoverImage(updates.coverImage);
  }

  try {
    await updateDoc(doc(db, 'works', workId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteCloudWork(workId: string): Promise<void> {
  const path = `works/${workId}`;
  try {
    await deleteDoc(doc(db, 'works', workId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

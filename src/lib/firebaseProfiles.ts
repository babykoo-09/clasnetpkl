import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
} from 'firebase/firestore';
import { normalizeBatchYear, normalizeDivision } from '../data/mockInfo';
import { slugifyParticipantName } from '../data/mockProfiles';
import { Division, ParticipantProfile, ParticipantStatus } from '../types/prakerin';
import { db, handleFirestoreError, OperationType } from './firebase';
import { sanitizeAvatarUrl, sanitizeOptionalUrl } from './firebaseWorks';

interface FirestoreParticipantDoc {
  uid: string;
  slug: string;
  fullName: string;
  school: string;
  major: string;
  division: Division;
  batchPeriod: string;
  roleTitle: string;
  status: ParticipantStatus;
  bio: string;
  skills: string[];
  isPublic: boolean;
  quote?: string;
  avatarUrl?: string;
  githubUrl?: string;
  linkedinUrl?: string;
  portfolioUrl?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

function mapDocToParticipantProfile(d: FirestoreParticipantDoc): ParticipantProfile {
  const safeAvatar = sanitizeAvatarUrl(d.avatarUrl) || '';
  return {
    uid: d.uid,
    slug: d.slug,
    fullName: d.fullName,
    school: d.school,
    major: d.major,
    division: normalizeDivision(d.division),
    batchPeriod: normalizeBatchYear(d.batchPeriod),
    roleTitle: d.roleTitle,
    status: d.status === 'Alumni' ? 'Alumni' : 'Peserta Aktif',
    bio: d.bio,
    skills: Array.isArray(d.skills) ? d.skills : [],
    quote: d.quote || '',
    avatarUrl: safeAvatar,
    githubUrl: sanitizeOptionalUrl(d.githubUrl),
    linkedinUrl: sanitizeOptionalUrl(d.linkedinUrl),
    portfolioUrl: sanitizeOptionalUrl(d.portfolioUrl),
    isPublic: d.isPublic === true,
    updatedAt:
      d.updatedAt && typeof d.updatedAt.toDate === 'function'
        ? d.updatedAt.toDate().toISOString().slice(0, 10)
        : undefined,
    source: 'cloud',
  };
}

export async function fetchPublicParticipantProfiles(): Promise<ParticipantProfile[]> {
  const path = 'participantProfiles';
  try {
    const q = query(
      collection(db, path),
      where('isPublic', '==', true),
      limit(200)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapDocToParticipantProfile(d.data() as FirestoreParticipantDoc))
      .sort((a, b) => a.fullName.localeCompare(b.fullName));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function loadMyParticipantProfile(
  uid: string
): Promise<ParticipantProfile | null> {
  const path = `participantProfiles/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'participantProfiles', uid));
    if (!snap.exists()) return null;
    return mapDocToParticipantProfile(snap.data() as FirestoreParticipantDoc);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export interface UpsertParticipantProfileInput {
  fullName: string;
  school: string;
  major: string;
  division: Division;
  batchPeriod: string;
  roleTitle: string;
  status: ParticipantStatus;
  bio: string;
  skills: string[];
  quote?: string;
  avatarUrl?: string;
  githubUrl?: string;
  linkedinUrl?: string;
  portfolioUrl?: string;
  isPublic: boolean;
}

export async function upsertMyParticipantProfile(
  user: User,
  input: UpsertParticipantProfileInput
): Promise<ParticipantProfile> {
  const path = `participantProfiles/${user.uid}`;
  const ref = doc(db, 'participantProfiles', user.uid);

  const fullName = input.fullName.trim().slice(0, 100);
  const baseSlug = slugifyParticipantName(fullName) || 'peserta-pkl';
  const slug = `${baseSlug}-${user.uid.slice(0, 6).toLowerCase()}`.slice(0, 140);

  const skills = input.skills
    .map((s) => s.trim().slice(0, 100))
    .filter(Boolean)
    .slice(0, 15);

  const safeAvatar = sanitizeAvatarUrl(input.avatarUrl);

  const safeGithub = sanitizeOptionalUrl(input.githubUrl);
  const safeLinkedin = sanitizeOptionalUrl(input.linkedinUrl);
  const safePortfolio = sanitizeOptionalUrl(input.portfolioUrl);
  const cleanQuote = input.quote?.trim().slice(0, 500);

  try {
    const existingSnap = await getDoc(ref);
    const createdAtValue = existingSnap.exists()
      ? existingSnap.data().createdAt
      : serverTimestamp();

    const normalizedDivision = normalizeDivision(input.division);

    const payload: Record<string, unknown> = {
      uid: user.uid,
      slug: existingSnap.exists() && existingSnap.data().slug ? String(existingSnap.data().slug) : slug,
      fullName: fullName.length >= 2 ? fullName : 'Peserta PKL',
      school: input.school.trim().slice(0, 120),
      major: input.major.trim().slice(0, 100),
      division: normalizedDivision,
      batchPeriod: normalizeBatchYear(input.batchPeriod),
      roleTitle: input.roleTitle.trim().slice(0, 100),
      status: input.status,
      bio: input.bio.trim().slice(0, 1200),
      skills: skills.length > 0 ? skills : ['Dokumentasi PKL'],
      isPublic: input.isPublic,
      createdAt: createdAtValue,
      updatedAt: serverTimestamp(),
    };

    if (cleanQuote) payload.quote = cleanQuote;
    if (safeAvatar) payload.avatarUrl = safeAvatar;
    if (safeGithub) payload.githubUrl = safeGithub;
    if (safeLinkedin) payload.linkedinUrl = safeLinkedin;
    if (safePortfolio) payload.portfolioUrl = safePortfolio;

    await setDoc(ref, payload);

    return {
      uid: user.uid,
      slug: String(payload.slug),
      fullName: String(payload.fullName),
      school: String(payload.school),
      major: String(payload.major),
      division: normalizedDivision,
      batchPeriod: String(payload.batchPeriod),
      roleTitle: String(payload.roleTitle),
      status: input.status,
      bio: String(payload.bio),
      skills: payload.skills as string[],
      quote: cleanQuote,
      avatarUrl: safeAvatar,
      githubUrl: safeGithub,
      linkedinUrl: safeLinkedin,
      portfolioUrl: safePortfolio,
      isPublic: input.isPublic,
      source: 'cloud',
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

import { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { MOCK_PROGRAM_INFO } from '../data/mockInfo';
import { DEFAULT_EMAIL_TEMPLATES } from './emailTemplates';
import { db, handleFirestoreError, OperationType } from './firebase';
import { EmailLetterTemplate, PrakerinProgramInfo } from '../types/prakerin';

const DEFAULT_ADMIN_EMAIL = 'y59855186@gmail.com';
const CONFIGURED_ADMIN_EMAILS = (
  import.meta.env.VITE_ADMIN_EMAIL || DEFAULT_ADMIN_EMAIL
)
  .split(',')
  .map((e: string) => e.trim().toLowerCase())
  .filter(Boolean);

export const PRIMARY_ADMIN_EMAIL = CONFIGURED_ADMIN_EMAILS[0] || DEFAULT_ADMIN_EMAIL;

export function isPrimaryAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return CONFIGURED_ADMIN_EMAILS.includes(email.trim().toLowerCase());
}

const PROGRAM_INFO_COLLECTION = 'programInfo';
const PROGRAM_INFO_DOC_ID = 'main';
const EMAIL_TEMPLATES_COLLECTION = 'emailTemplates';
const ADMINS_COLLECTION = 'admins';

export async function checkIsAdminUser(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (isPrimaryAdminEmail(user.email)) {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, ADMINS_COLLECTION, user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function fetchProgramInfoCloud(): Promise<PrakerinProgramInfo | null> {
  try {
    const snap = await getDoc(doc(db, PROGRAM_INFO_COLLECTION, PROGRAM_INFO_DOC_ID));
    if (!snap.exists()) return null;
    const data = snap.data() as Record<string, unknown>;
    const rawGroups = Array.isArray(data.majorActivities) ? data.majorActivities : [];
    const majorActivities = rawGroups
      .filter((g): g is { title: unknown; activities: unknown } => typeof g === 'object' && g !== null)
      .map((g) => ({
        title: String(g.title || '').trim(),
        activities: Array.isArray(g.activities)
          ? g.activities.map((a) => String(a).trim()).filter(Boolean)
          : [],
      }))
      .filter((g) => g.title && g.activities.length > 0);

    return {
      ...MOCK_PROGRAM_INFO,
      tagline: typeof data.tagline === 'string' ? data.tagline : MOCK_PROGRAM_INFO.tagline,
      overview: typeof data.overview === 'string' ? data.overview : MOCK_PROGRAM_INFO.overview,
      durationSummary:
        typeof data.durationSummary === 'string'
          ? data.durationSummary
          : MOCK_PROGRAM_INFO.durationSummary,
      locationSummary:
        typeof data.locationSummary === 'string'
          ? data.locationSummary
          : MOCK_PROGRAM_INFO.locationSummary,
      officeAddress:
        typeof data.officeAddress === 'string'
          ? data.officeAddress
          : MOCK_PROGRAM_INFO.officeAddress,
      serviceHours:
        typeof data.serviceHours === 'string' ? data.serviceHours : MOCK_PROGRAM_INFO.serviceHours,
      contactPhone:
        typeof data.contactPhone === 'string' ? data.contactPhone : MOCK_PROGRAM_INFO.contactPhone,
      contactEmail:
        typeof data.contactEmail === 'string' ? data.contactEmail : MOCK_PROGRAM_INFO.contactEmail,
      contactWhatsapp:
        typeof data.contactWhatsapp === 'string' && data.contactWhatsapp.trim()
          ? data.contactWhatsapp
          : MOCK_PROGRAM_INFO.contactWhatsapp,
      whatsappPrefillMessage:
        typeof data.whatsappPrefillMessage === 'string' && data.whatsappPrefillMessage.trim()
          ? data.whatsappPrefillMessage
          : MOCK_PROGRAM_INFO.whatsappPrefillMessage,
      requirementsSummary:
        typeof data.requirementsSummary === 'string'
          ? data.requirementsSummary
          : MOCK_PROGRAM_INFO.requirementsSummary,
      majorActivities:
        majorActivities.length > 0 ? majorActivities : MOCK_PROGRAM_INFO.majorActivities,
    };
  } catch {
    return null;
  }
}

export async function saveProgramInfoCloud(
  user: User,
  info: PrakerinProgramInfo
): Promise<PrakerinProgramInfo> {
  const cleanedGroups = info.majorActivities
    .map((g) => ({
      title: g.title.trim().slice(0, 120),
      activities: g.activities.map((a) => a.trim().slice(0, 160)).filter(Boolean),
    }))
    .filter((g) => g.title && g.activities.length > 0)
    .slice(0, 15);

  const payload = {
    id: PROGRAM_INFO_DOC_ID,
    tagline: info.tagline.trim().slice(0, 240),
    overview: info.overview.trim().slice(0, 1500),
    durationSummary: info.durationSummary.trim().slice(0, 160),
    locationSummary: info.locationSummary.trim().slice(0, 200),
    officeAddress: info.officeAddress.trim().slice(0, 400),
    serviceHours: info.serviceHours.trim().slice(0, 160),
    contactPhone: info.contactPhone.trim().slice(0, 60),
    contactEmail: info.contactEmail.trim().slice(0, 160),
    contactWhatsapp: (info.contactWhatsapp || MOCK_PROGRAM_INFO.contactWhatsapp || '')
      .trim()
      .slice(0, 40),
    whatsappPrefillMessage: (
      info.whatsappPrefillMessage ||
      MOCK_PROGRAM_INFO.whatsappPrefillMessage ||
      ''
    )
      .trim()
      .slice(0, 400),
    requirementsSummary: info.requirementsSummary.trim().slice(0, 800),
    majorActivities:
      cleanedGroups.length > 0 ? cleanedGroups : MOCK_PROGRAM_INFO.majorActivities,
    updatedBy: (user.email || user.uid).slice(0, 160),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, PROGRAM_INFO_COLLECTION, PROGRAM_INFO_DOC_ID), payload, {
      merge: true,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `${PROGRAM_INFO_COLLECTION}/${PROGRAM_INFO_DOC_ID}`);
  }

  return {
    ...info,
    contactWhatsapp: payload.contactWhatsapp,
    whatsappPrefillMessage: payload.whatsappPrefillMessage,
    majorActivities: payload.majorActivities,
  };
}

export async function fetchEmailTemplatesCloud(): Promise<
  Record<'accepted' | 'rejected', EmailLetterTemplate>
> {
  const result: Record<'accepted' | 'rejected', EmailLetterTemplate> = {
    accepted: { ...DEFAULT_EMAIL_TEMPLATES.accepted },
    rejected: { ...DEFAULT_EMAIL_TEMPLATES.rejected },
  };
  try {
    const snap = await getDocs(collection(db, EMAIL_TEMPLATES_COLLECTION));
    for (const d of snap.docs) {
      const data = d.data() as Record<string, unknown>;
      if (d.id === 'accepted' || d.id === 'rejected') {
        result[d.id] = {
          id: d.id,
          subject:
            typeof data.subject === 'string' && data.subject.trim()
              ? data.subject
              : result[d.id].subject,
          body:
            typeof data.body === 'string' && data.body.trim()
              ? data.body
              : result[d.id].body,
          updatedAt: new Date().toISOString(),
        };
      }
    }
  } catch {
    // Fallback to defaults if rules deny non-admin read
  }
  return result;
}

export async function saveEmailTemplateCloud(
  user: User,
  template: EmailLetterTemplate
): Promise<EmailLetterTemplate> {
  const payload = {
    id: template.id,
    subject: template.subject.trim().slice(0, 240),
    body: template.body.trim().slice(0, 8000),
    updatedBy: (user.email || user.uid).slice(0, 160),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, EMAIL_TEMPLATES_COLLECTION, template.id), payload, {
      merge: true,
    });
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.WRITE,
      `${EMAIL_TEMPLATES_COLLECTION}/${template.id}`
    );
  }

  return {
    id: template.id,
    subject: payload.subject,
    body: payload.body,
    updatedAt: new Date().toISOString(),
  };
}

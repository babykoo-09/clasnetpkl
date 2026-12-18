export type Division =
  | 'TKJ / TJKT'
  | 'RPL / PPLG'
  | 'Elektro / TEI / Mekatronika'
  | 'Multimedia / Animasi / Broadcast'
  | 'Teknik Informatika / Sistem Informasi';

export type WorkStatus = 'published';

export type VisualPreset =
  | 'dashboard'
  | 'topology'
  | 'wireframe'
  | 'storyboard'
  | 'terminal';

export interface WorkMember {
  name: string;
  school: string;
  roleInTeam: string;
}

export interface Work {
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
  updatedAt: string;
  status: WorkStatus;
  featured: boolean;
  isDigital?: boolean;
  coverImage: string;
  galleryImages: string[];
  visualPreset: VisualPreset;
  technologies: string[];
  members: WorkMember[];
  demoUrl?: string;
  repoUrl?: string;
  submittedByUserId: string;
  source?: 'cloud' | 'demo';
}

export type UserRole = 'student' | 'admin';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  school: string;
  batchPeriod: string;
  avatarUrl?: string;
  role: UserRole;
}

export type ParticipantStatus = 'Alumni' | 'Peserta Aktif';

export interface ParticipantProfile {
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
  quote?: string;
  avatarUrl?: string;
  githubUrl?: string;
  linkedinUrl?: string;
  portfolioUrl?: string;
  isPublic: boolean;
  updatedAt?: string;
  source?: 'cloud' | 'demo';
}

export interface Batch {
  period: string;
  label: string;
  dateRange: string;
  year: number;
  participantCount: number;
  partnerSchoolsCount: number;
  status: 'Selesai' | 'Berjalan';
  highlight: string;
}

export interface DivisionInfo {
  name: Division;
  headline: string;
  description: string;
  competencies: string[];
  tools: string[];
}

export interface RegistrationStep {
  stepNumber: string;
  title: string;
  description: string;
}

export interface MajorActivityGroup {
  title: string;
  activities: string[];
}

export interface PrakerinProgramInfo {
  sourceName: string;
  sourceUrl: string;
  registrationPageUrl: string;
  lastAdaptedAt: string;
  tagline: string;
  overview: string;
  durationSummary: string;
  locationSummary: string;
  officeAddress: string;
  serviceHours: string;
  contactPhone: string;
  contactEmail: string;
  contactWhatsapp?: string;
  whatsappPrefillMessage?: string;
  requirementsSummary: string;
  divisions: DivisionInfo[];
  majorActivities: MajorActivityGroup[];
  registrationFlow: RegistrationStep[];
  outputExpectation: string;
}

export type RegistrationDecisionStatus = 'Menunggu' | 'Diterima' | 'Ditolak';

export interface PrakerinRegistration {
  registrationCode: string;
  submittedAt: string;
  fullName: string;
  nisnOrNim?: string;
  gender: 'Laki-laki' | 'Perempuan';
  whatsapp: string;
  email: string;
  address?: string;
  school: string;
  major: string;
  gradeOrSemester: string;
  division: Division;
  batchPeriod: string;
  startDate: string;
  endDate: string;
  participantMode: 'Individu' | 'Kelompok';
  teamMembers?: string;
  notes?: string;
  decisionStatus?: RegistrationDecisionStatus;
  reviewedAt?: string;
  reviewedBy?: string;
  adminNotes?: string;
  emailSentAt?: string;
  emailDeliveryMethod?: 'smtp' | 'mailto' | 'recorded';
  lastEmailSubject?: string;
  lastEmailBody?: string;
}

export interface EmailLetterTemplate {
  id: 'accepted' | 'rejected';
  subject: string;
  body: string;
  updatedAt?: string;
}

export interface VisitStatsSummary {
  totalVisits: number;
  uniqueVisitors: number;
  todayVisits: number;
  daily: { date: string; count: number }[];
  topPages: { path: string; label: string; count: number }[];
}

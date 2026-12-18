import React, { useEffect, useRef, useState } from 'react';
import { signInWithPopup, sendEmailVerification, signOut, User } from 'firebase/auth';
import {
  CheckCircle2,
  ExternalLink,
  FileDown,
  FlaskConical,
  Globe,
  ImagePlus,
  Layers,
  LogIn,
  MailCheck,
  PencilLine,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
  Upload,
  UserCheck,
  X,
} from 'lucide-react';
import { ParticipantAvatar } from '../components/ParticipantAvatar';
import { PortfolioDownloadModal } from '../components/PortfolioDownloadModal';
import { useToast } from '../components/Toast';
import { WorkVisual } from '../components/WorkVisual';
import {
  DIVISION_OPTIONS,
  getCurrentYear,
  getYearBatches,
  normalizeBatchYear,
  normalizeDivision,
} from '../data/mockInfo';
import { compressDeviceImage } from '../lib/imageUpload';
import {
  createDemoWork,
  createQuickDemoSession,
  deleteDemoWork,
  DemoSession,
  demoSessionToUserProfile,
  saveDemoSession,
  updateDemoWork,
  upsertDemoParticipantProfile,
} from '../lib/demoAuth';
import { auth, googleProvider } from '../lib/firebase';
import { upsertMyParticipantProfile } from '../lib/firebaseProfiles';
import {
  createCloudWork,
  deleteCloudWork,
  ensureUserProfile,
  isSafeHttpUrl,
  presetForDivision,
  updateCloudWork,
} from '../lib/firebaseWorks';
import { Link } from '../lib/router';
import {
  Division,
  ParticipantProfile,
  ParticipantStatus,
  PrakerinProgramInfo,
  UserProfile,
  Work,
} from '../types/prakerin';

interface SubmitWorkPageProps {
  authReady: boolean;
  firebaseUser: User | null;
  demoSession?: DemoSession | null;
  userProfile: UserProfile | null;
  myParticipantProfile: ParticipantProfile | null;
  myWorks: Work[];
  programInfo?: PrakerinProgramInfo;
  onDemoSignedIn?: (session: DemoSession) => void;
  onProfileUpdated: (profile: UserProfile | null) => void;
  onParticipantProfileUpdated: (profile: ParticipantProfile) => void;
  onWorkCreated: (work: Work) => void;
  onWorkUpdated: () => void;
  onWorkDeleted: (workId: string) => void;
}

function sanitizeSchool(raw?: string): string {
  const val = (raw || '').trim();
  if (!val || val === 'Sekolah / Kampus Mitra' || val === 'Sekolah Mitra') return '';
  return val;
}

export function SubmitWorkPage({
  authReady,
  firebaseUser,
  demoSession = null,
  userProfile,
  myParticipantProfile,
  myWorks,
  programInfo,
  onDemoSignedIn,
  onProfileUpdated,
  onParticipantProfileUpdated,
  onWorkCreated,
  onWorkUpdated,
  onWorkDeleted,
}: SubmitWorkPageProps) {
  const isDemoMode = Boolean(demoSession && !firebaseUser);
  const { showToast } = useToast();
  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const coverInputRef = useRef<HTMLInputElement | null>(null);
  const pubAvatarInputRef = useRef<HTMLInputElement | null>(null);

  const [workType, setWorkType] = useState<'digital' | 'non-digital'>('digital');

  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [problemBackground, setProblemBackground] = useState('');
  const [solutionOverview, setSolutionOverview] = useState('');
  const yearOptions = getYearBatches({ includeNextYear: true });
  const [division, setDivision] = useState<Division>('RPL / PPLG');
  const [batchPeriod, setBatchPeriod] = useState(
    normalizeBatchYear(userProfile?.batchPeriod || String(getCurrentYear()))
  );
  const [school, setSchool] = useState(sanitizeSchool(userProfile?.school));
  const [membersText, setMembersText] = useState(
    userProfile?.displayName || firebaseUser?.displayName || ''
  );
  const [technologiesText, setTechnologiesText] = useState('React, TypeScript, Tailwind CSS');
  const [demoUrl, setDemoUrl] = useState('');
  const [repoUrl, setRepoUrl] = useState('');
  const [coverImage, setCoverImage] = useState('');
  const [coverFileName, setCoverFileName] = useState('');
  const [coverUploading, setCoverUploading] = useState(false);

  const [aiLoading, setAiLoading] = useState(false);
  const [aiNote, setAiNote] = useState('');
  const [aiError, setAiError] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const [editingProfile, setEditingProfile] = useState(false);
  const [pubFullName, setPubFullName] = useState(
    myParticipantProfile?.fullName || userProfile?.displayName || firebaseUser?.displayName || ''
  );
  const [pubSchool, setPubSchool] = useState(
    sanitizeSchool(myParticipantProfile?.school) || sanitizeSchool(userProfile?.school)
  );
  const [pubMajor, setPubMajor] = useState(
    myParticipantProfile?.major || 'Rekayasa Perangkat Lunak'
  );
  const [pubDivision, setPubDivision] = useState<Division>(
    normalizeDivision(myParticipantProfile?.division)
  );
  const [pubBatch, setPubBatch] = useState(
    normalizeBatchYear(
      myParticipantProfile?.batchPeriod || userProfile?.batchPeriod || String(getCurrentYear())
    )
  );
  const [pubRoleTitle, setPubRoleTitle] = useState(
    myParticipantProfile?.roleTitle || 'Peserta PKL'
  );
  const [pubStatus, setPubStatus] = useState<ParticipantStatus>(
    myParticipantProfile?.status || 'Peserta Aktif'
  );
  const [pubBio, setPubBio] = useState(myParticipantProfile?.bio || '');
  const [pubQuote, setPubQuote] = useState(myParticipantProfile?.quote || '');
  const [pubSkills, setPubSkills] = useState(
    myParticipantProfile?.skills.join(', ') || 'React, TypeScript, Tailwind CSS'
  );
  const [pubAvatarUrl, setPubAvatarUrl] = useState(
    myParticipantProfile?.avatarUrl || userProfile?.avatarUrl || ''
  );
  const [pubAvatarUploading, setPubAvatarUploading] = useState(false);
  const [pubGithubUrl, setPubGithubUrl] = useState(myParticipantProfile?.githubUrl || '');
  const [pubPortfolioUrl, setPubPortfolioUrl] = useState(
    myParticipantProfile?.portfolioUrl || ''
  );
  const [pubIsPublic, setPubIsPublic] = useState(
    myParticipantProfile ? myParticipantProfile.isPublic : true
  );
  const [savingPubProfile, setSavingPubProfile] = useState(false);

  const [editingWorkId, setEditingWorkId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editSummary, setEditSummary] = useState('');
  const [editProblem, setEditProblem] = useState('');
  const [editSolution, setEditSolution] = useState('');
  const [editDemoUrl, setEditDemoUrl] = useState('');
  const [editRepoUrl, setEditRepoUrl] = useState('');
  const [editCoverImage, setEditCoverImage] = useState('');
  const [editCoverUploading, setEditCoverUploading] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const activeAccountUid = firebaseUser?.uid || demoSession?.uid || null;
  useEffect(() => {
    setSchool('');
    setMembersText('');
    setPubFullName('');
    setPubSchool('');
    setPubAvatarUrl('');
    setEditingProfile(false);
    setEditingWorkId(null);
    setConfirmDeleteId(null);
  }, [activeAccountUid]);

  useEffect(() => {
    if (userProfile) {
      const cleanUserSchool = sanitizeSchool(userProfile.school);
      if (!school && cleanUserSchool) setSchool(cleanUserSchool);
      if (!membersText) setMembersText(userProfile.displayName);
      setBatchPeriod(normalizeBatchYear(userProfile.batchPeriod));
      if (!myParticipantProfile) {
        setPubFullName((prev) => prev || userProfile.displayName);
        if (cleanUserSchool) setPubSchool((prev) => prev || cleanUserSchool);
        setPubBatch(normalizeBatchYear(userProfile.batchPeriod));
        setPubAvatarUrl((prev) => prev || userProfile.avatarUrl || firebaseUser?.photoURL || '');
      }
    } else if (firebaseUser?.displayName && !membersText) {
      setMembersText(firebaseUser.displayName);
      if (!myParticipantProfile && firebaseUser.photoURL) {
        setPubAvatarUrl((prev) => prev || firebaseUser.photoURL || '');
      }
    } else if (demoSession?.displayName && !membersText) {
      setMembersText(demoSession.displayName);
    }
  }, [userProfile, firebaseUser?.displayName, firebaseUser?.photoURL, demoSession?.displayName, myParticipantProfile]);

  useEffect(() => {
    if (!myParticipantProfile) return;
    setPubFullName(myParticipantProfile.fullName);
    setPubSchool(sanitizeSchool(myParticipantProfile.school));
    setPubMajor(myParticipantProfile.major);
    setPubDivision(myParticipantProfile.division);
    setPubBatch(normalizeBatchYear(myParticipantProfile.batchPeriod));
    setPubRoleTitle(myParticipantProfile.roleTitle);
    setPubStatus(myParticipantProfile.status);
    setPubBio(myParticipantProfile.bio);
    setPubQuote(myParticipantProfile.quote || '');
    setPubSkills(myParticipantProfile.skills.join(', '));
    setPubAvatarUrl(myParticipantProfile.avatarUrl || '');
    setPubGithubUrl(myParticipantProfile.githubUrl || '');
    setPubPortfolioUrl(myParticipantProfile.portfolioUrl || '');
    setPubIsPublic(myParticipantProfile.isPublic);
  }, [myParticipantProfile]);

  if (!authReady) {
    return (
      <div className="mx-auto max-w-4xl px-6 py-16">
        <div className="rounded-lg bg-[#FFFFFF] dark:bg-[#121826] border border-[#E2E8F0] dark:border-[#243047] p-8 sp-shadow-card animate-pulse">
          <div className="h-4 w-48 rounded bg-[#EEF2F9] dark:bg-[#1A2235]" />
          <div className="mt-4 h-7 w-80 rounded bg-[#EEF2F9] dark:bg-[#1A2235]" />
          <div className="mt-3 h-4 w-full max-w-md rounded bg-[#EEF2F9] dark:bg-[#1A2235]" />
        </div>
      </div>
    );
  }

  if (!firebaseUser && !demoSession) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-16">
        <div className="rounded-lg bg-[#FFFFFF] dark:bg-[#121826] p-5 sm:p-10 sp-shadow-heavy border border-[#E2E8F0] dark:border-[#243047]">
          <p className="text-xs font-mono font-medium text-[#C81E17] dark:text-[#F87171]">
            Akses Wajib Akun · Beranda Upload Karya Pribadi
          </p>
          <h1 className="mt-2 font-display text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC] sm:text-3xl">
            Masuk atau Daftar Terlebih Dahulu untuk Upload Karya
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#475569] dark:text-[#CBD5E1]">
            Setiap peserta PKL memiliki beranda upload karya masing-masing. Masuk atau buat akun terlebih dahulu agar karya Anda tersimpan aman atas nama Anda dan dapat ditulis dengan bantuan AI maupun manual. Anda juga bisa mencoba langsung menggunakan Mode Demo lokal.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3.5">
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-full bg-[#D9231B] px-6 py-3 text-xs font-bold uppercase tracking-[1.4px] text-[#FFFFFF] hover:bg-[#BE1E17] transition-colors"
            >
              <LogIn className="h-4 w-4" />
              <span>Masuk / Daftar Akun</span>
            </Link>
            <button
              type="button"
              onClick={() => {
                const session = createQuickDemoSession();
                onDemoSignedIn?.(session);
                showToast('Masuk Mode Demo! Data upload dan profil tersimpan di browser Anda.', 'success');
              }}
              className="inline-flex items-center gap-2 rounded-full border border-[#252E78]/35 dark:border-[#4C64E8]/50 bg-[#EEF2F9] dark:bg-[#1A2235] px-6 py-3 text-xs font-bold uppercase tracking-[1.4px] text-[#252E78] dark:text-[#8CA4FF] hover:border-[#252E78] dark:hover:border-[#8CA4FF] transition-colors"
            >
              <FlaskConical className="h-4 w-4" />
              <span>Masuk Cepat Mode Demo</span>
            </button>
            <button
              type="button"
              onClick={async () => {
                try {
                  const cred = await signInWithPopup(auth, googleProvider);
                  const prof = await ensureUserProfile(cred.user);
                  onProfileUpdated(prof);
                  showToast('Berhasil masuk dengan Google!', 'success');
                } catch {
                  showToast('Domain preview belum diizinkan di Firebase. Gunakan Mode Demo atau halaman Masuk.', 'info');
                }
              }}
              className="inline-flex items-center gap-2 rounded-full border border-[#E2E8F0] dark:border-[#334155] bg-[#FFFFFF] dark:bg-[#121826] px-6 py-3 text-xs font-bold uppercase tracking-[1.4px] text-[#334155] dark:text-[#CBD5E1] hover:bg-[#EEF2F9] dark:hover:bg-[#1A2235] transition-colors"
            >
              <span>Masuk dengan Google</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (firebaseUser && !firebaseUser.emailVerified) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-16">
        <div className="rounded-lg bg-[#FFFFFF] dark:bg-[#121826] p-8 sp-shadow-heavy border border-[#E2E8F0] dark:border-[#243047] space-y-5">
          <div className="inline-flex items-center gap-2 text-xs font-mono font-medium text-[#B45309] dark:text-[#FBBF24]">
            <MailCheck className="h-4 w-4" />
            <span>Menunggu Verifikasi Email</span>
          </div>
          <h1 className="font-display text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Verifikasi Email Anda Terlebih Dahulu
          </h1>
          <p className="text-sm leading-relaxed text-[#475569] dark:text-[#CBD5E1]">
            Kami telah mengirim tautan verifikasi ke <strong className="text-[#0F172A] dark:text-[#F8FAFC]">{firebaseUser.email}</strong>. Klik tautan pada email Anda agar akun siap menyimpan karya ke database, atau gunakan Masuk dengan Google agar langsung aktif.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={async () => {
                await firebaseUser.reload();
                if (auth.currentUser?.emailVerified) {
                  let pendingMeta: { displayName?: string; school?: string; batchPeriod?: string } | undefined;
                  try {
                    const raw = window.sessionStorage.getItem(
                      `clasnet_pending_profile_${auth.currentUser.uid}`
                    );
                    if (raw) pendingMeta = JSON.parse(raw);
                  } catch {
                    // ignore
                  }
                  const prof = await ensureUserProfile(auth.currentUser, pendingMeta);
                  onProfileUpdated(prof);
                  showToast('Email terverifikasi! Beranda upload karya siap digunakan.', 'success');
                } else {
                  showToast('Email belum terverifikasi. Cek inbox/spam Anda lalu klik tautan verifikasi.', 'info');
                }
              }}
              className="inline-flex items-center gap-2 rounded-full bg-[#D9231B] px-5 py-2.5 text-xs font-bold uppercase tracking-[1.2px] text-[#FFFFFF] hover:bg-[#BE1E17]"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Saya Sudah Verifikasi</span>
            </button>
            <button
              type="button"
              onClick={async () => {
                await sendEmailVerification(firebaseUser);
                showToast('Email verifikasi baru telah dikirim.', 'success');
              }}
              className="rounded-full border border-[#252E78]/35 dark:border-[#4C64E8]/50 bg-[#FFFFFF] dark:bg-[#121826] px-5 py-2.5 text-xs font-bold uppercase tracking-[1.2px] text-[#252E78] dark:text-[#8CA4FF] hover:border-[#252E78] dark:hover:border-[#8CA4FF] hover:bg-[#EEF2F9] dark:hover:bg-[#1A2235]"
            >
              Kirim Ulang Email
            </button>
            <button
              type="button"
              onClick={async () => {
                await signOut(auth);
                onProfileUpdated(null);
              }}
              className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] px-3 py-2"
            >
              Keluar
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handlePubAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPubAvatarUploading(true);
    try {
      const compressed = await compressDeviceImage(file, {
        maxWidth: 480,
        maxHeight: 480,
        maxDataUrlLength: 160_000,
      });
      setPubAvatarUrl(compressed);
      showToast('Foto profil dipilih. Klik Simpan untuk menerapkan.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memproses foto profil.', 'error');
    } finally {
      setPubAvatarUploading(false);
    }
  };

  const handleSavePublicProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pubFullName.trim().length < 2) {
      showToast('Nama lengkap minimal 2 karakter.', 'error');
      return;
    }
    if (pubSchool.trim().length < 2 || pubMajor.trim().length < 2) {
      showToast('Asal sekolah/kampus dan jurusan wajib diisi.', 'error');
      return;
    }
    if (pubBio.trim().length < 10) {
      showToast('Cerita/bio singkat selama PKL minimal 10 karakter.', 'error');
      return;
    }
    if (pubGithubUrl.trim() && !isSafeHttpUrl(pubGithubUrl.trim())) {
      showToast('URL GitHub harus diawali http:// atau https://.', 'error');
      return;
    }
    if (pubPortfolioUrl.trim() && !isSafeHttpUrl(pubPortfolioUrl.trim())) {
      showToast('URL portofolio harus diawali http:// atau https://.', 'error');
      return;
    }

    setSavingPubProfile(true);
    try {
      const skills = pubSkills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const profilePayload = {
        fullName: pubFullName.trim(),
        school: pubSchool.trim(),
        major: pubMajor.trim(),
        division: pubDivision,
        batchPeriod: pubBatch,
        roleTitle: pubRoleTitle.trim() || 'Peserta PKL',
        status: pubStatus,
        bio: pubBio.trim(),
        quote: pubQuote.trim() || undefined,
        skills: skills.length > 0 ? skills : ['Dokumentasi PKL'],
        avatarUrl: pubAvatarUrl.trim() || undefined,
        githubUrl: pubGithubUrl.trim() || undefined,
        portfolioUrl: pubPortfolioUrl.trim() || undefined,
        isPublic: pubIsPublic,
      };

      if (isDemoMode && demoSession) {
        const updatedSession: DemoSession = {
          ...demoSession,
          displayName: pubFullName.trim(),
          school: pubSchool.trim(),
          batchPeriod: pubBatch,
          avatarUrl: pubAvatarUrl.trim() || undefined,
        };
        saveDemoSession(updatedSession);
        onProfileUpdated(demoSessionToUserProfile(updatedSession));
        const savedPublic = upsertDemoParticipantProfile(updatedSession, profilePayload);
        onParticipantProfileUpdated(savedPublic);
      } else if (firebaseUser) {
        const updatedAccount = await ensureUserProfile(firebaseUser, {
          displayName: pubFullName.trim(),
          school: pubSchool.trim(),
          batchPeriod: pubBatch,
          avatarUrl: pubAvatarUrl.trim(),
        });
        onProfileUpdated(updatedAccount);

        const savedPublic = await upsertMyParticipantProfile(firebaseUser, profilePayload);
        onParticipantProfileUpdated(savedPublic);
      }

      setSchool(pubSchool.trim());
      setBatchPeriod(pubBatch);
      setEditingProfile(false);
      showToast(
        pubIsPublic
          ? 'Profil publik Anda tersimpan dan tampil di direktori Peserta PKL!'
          : 'Profil peserta disimpan (mode privat).',
        'success'
      );
    } catch {
      showToast('Gagal menyimpan profil peserta. Periksa kembali isian Anda.', 'error');
    } finally {
      setSavingPubProfile(false);
    }
  };

  const handleGenerateWithAI = async () => {
    setAiError('');
    setAiNote('');

    if (title.trim().length < 3) {
      setAiError('Isi Judul Karya minimal 3 karakter terlebih dahulu sebelum meminta bantuan AI.');
      return;
    }

    if (workType === 'digital' && demoUrl.trim() && !isSafeHttpUrl(demoUrl.trim())) {
      setAiError('Format tautan karya harus diawali http:// atau https://.');
      return;
    }

    if (workType === 'digital' && repoUrl.trim() && !isSafeHttpUrl(repoUrl.trim())) {
      setAiError('Format tautan repositori harus diawali http:// atau https://.');
      return;
    }

    setAiLoading(true);
    try {
      const response = await fetch('/api/ai/generate-description', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          url: workType === 'digital' ? demoUrl.trim() : '',
          repoUrl: workType === 'digital' ? repoUrl.trim() : '',
          division,
          workType,
          technologiesHint: technologiesText.trim(),
        }),
      });

      const data = (await response.json()) as {
        summary?: string;
        problemBackground?: string;
        solutionOverview?: string;
        suggestedTechnologies?: string[];
        analysisNote?: string;
        error?: string;
      };

      if (!response.ok) {
        setAiError(
          data.error || 'Gagal menghasilkan deskripsi AI. Anda tetap dapat mengisi deskripsi secara manual.'
        );
        return;
      }

      if (data.summary) setSummary(data.summary);
      if (data.problemBackground) setProblemBackground(data.problemBackground);
      if (data.solutionOverview) setSolutionOverview(data.solutionOverview);
      if (Array.isArray(data.suggestedTechnologies) && data.suggestedTechnologies.length > 0) {
        setTechnologiesText(data.suggestedTechnologies.join(', '));
      }
      setAiNote(
        data.analysisNote ||
          'Deskripsi berhasil dibuat oleh AI. Anda bebas menyunting teks di bawah sebelum mengunggah.'
      );
      showToast('Deskripsi karya berhasil dibuat dengan bantuan AI.', 'success');
    } catch {
      setAiError(
        'Tidak dapat terhubung ke layanan AI server. Anda tetap dapat mengisi seluruh deskripsi secara manual.'
      );
    } finally {
      setAiLoading(false);
    }
  };

    const handleCoverFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCoverUploading(true);
    setFormError('');
    try {
      const compressed = await compressDeviceImage(file);
      setCoverImage(compressed);
      setCoverFileName(file.name);
      showToast('Gambar sampul berhasil dipilih dari perangkat.', 'success');
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Gagal memproses gambar dari perangkat.'
      );
    } finally {
      setCoverUploading(false);
      e.target.value = '';
    }
  };

  const handleEditCoverFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setEditCoverUploading(true);
    try {
      const compressed = await compressDeviceImage(file);
      setEditCoverImage(compressed);
      showToast('Gambar sampul baru siap disimpan.', 'success');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Gagal memproses gambar dari perangkat.',
        'error'
      );
    } finally {
      setEditCoverUploading(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (title.trim().length < 3) {
      setFormError('Judul karya minimal 3 karakter.');
      return;
    }
    if (summary.trim().length < 10) {
      setFormError('Ringkasan singkat minimal 10 karakter (gunakan bantuan AI atau isi manual).');
      return;
    }
    if (problemBackground.trim().length < 5 || solutionOverview.trim().length < 5) {
      setFormError('Latar belakang masalah dan solusi & implementasi wajib diisi.');
      return;
    }
    if (school.trim().length < 2) {
      setFormError('Asal sekolah / kampus wajib diisi.');
      return;
    }

    if (workType === 'digital') {
      if (demoUrl.trim() && !isSafeHttpUrl(demoUrl.trim())) {
        setFormError('Tautan karya / demo harus diawali http:// atau https://.');
        return;
      }
      if (repoUrl.trim() && !isSafeHttpUrl(repoUrl.trim())) {
        setFormError('Tautan repositori harus diawali http:// atau https://.');
        return;
      }
    }

    const chosenCover = coverImage;

    setSubmitting(true);
    try {
      const technologies = technologiesText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      const memberNames = membersText
        .split(',')
        .map((m) => m.trim())
        .filter(Boolean);

      const ownerName =
        userProfile?.displayName ||
        firebaseUser?.displayName ||
        firebaseUser?.email?.split('@')[0] ||
        demoSession?.displayName ||
        'Peserta PKL';

      const workInput = {
        title,
        summary,
        problemBackground,
        solutionOverview,
        division,
        batchPeriod,
        school,
        isDigital: workType === 'digital',
        technologies,
        memberNames: memberNames.length > 0 ? memberNames : [ownerName],
        demoUrl: workType === 'digital' ? demoUrl : undefined,
        repoUrl: workType === 'digital' ? repoUrl : undefined,
        coverImage: chosenCover,
      };

      let created: Work;
      if (isDemoMode && demoSession) {
        let activeDemoSession = demoSession;
        if (!userProfile || !sanitizeSchool(userProfile.school)) {
          activeDemoSession = {
            ...demoSession,
            displayName: ownerName,
            school: school.trim(),
            batchPeriod,
          };
          saveDemoSession(activeDemoSession);
          onProfileUpdated(demoSessionToUserProfile(activeDemoSession));
        }
        created = createDemoWork(activeDemoSession, workInput);
      } else if (firebaseUser) {
        if (!userProfile || !sanitizeSchool(userProfile.school)) {
          const synced = await ensureUserProfile(firebaseUser, {
            displayName: ownerName,
            school: school.trim(),
            batchPeriod,
          });
          onProfileUpdated(synced);
        }
        created = await createCloudWork(firebaseUser, ownerName, workInput);
      } else {
        throw new Error('Sesi akun tidak ditemukan. Silakan masuk kembali.');
      }

      onWorkCreated(created);
      setTitle('');
      setSummary('');
      setProblemBackground('');
      setSolutionOverview('');
      setDemoUrl('');
      setRepoUrl('');
      setCoverImage('');
      setCoverFileName('');
      setAiNote('');
      setAiError('');
      showToast('Karya berhasil diunggah dan langsung tampil di Katalog Karya!', 'success');
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'Gagal mengunggah karya. Periksa kembali isian formulir Anda.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const startWorkEdit = (w: Work) => {
    setEditingWorkId(w.id);
    setConfirmDeleteId(null);
    setEditTitle(w.title);
    setEditSummary(w.summary);
    setEditProblem(w.problemBackground);
    setEditSolution(w.solutionOverview);
    setEditDemoUrl(w.demoUrl || '');
    setEditRepoUrl(w.repoUrl || '');
    setEditCoverImage(w.coverImage || '');
  };

  const handleSaveWorkEdit = async (work: Work) => {
    if (editTitle.trim().length < 3) {
      showToast('Judul karya minimal 3 karakter.', 'error');
      return;
    }
    if (editSummary.trim().length < 10) {
      showToast('Ringkasan minimal 10 karakter.', 'error');
      return;
    }
    if (editProblem.trim().length < 5 || editSolution.trim().length < 5) {
      showToast('Latar belakang dan solusi minimal 5 karakter.', 'error');
      return;
    }
    if (work.isDigital !== false) {
      if (editDemoUrl.trim() && !isSafeHttpUrl(editDemoUrl.trim())) {
        showToast('Tautan demo harus diawali http:// atau https://.', 'error');
        return;
      }
      if (editRepoUrl.trim() && !isSafeHttpUrl(editRepoUrl.trim())) {
        showToast('Tautan repositori harus diawali http:// atau https://.', 'error');
        return;
      }
    }

    setSavingEdit(true);
    try {
      const editPayload = {
        title: editTitle,
        summary: editSummary,
        problemBackground: editProblem,
        solutionOverview: editSolution,
        isDigital: work.isDigital !== false,
        demoUrl: editDemoUrl.trim() || undefined,
        repoUrl: editRepoUrl.trim() || undefined,
        coverImage: editCoverImage,
      };
      if (isDemoMode || work.source === 'demo') {
        updateDemoWork(work.id, editPayload);
      } else {
        await updateCloudWork(work.id, editPayload);
      }
      setEditingWorkId(null);
      onWorkUpdated();
      showToast('Perubahan karya berhasil disimpan dan diperbarui di katalog.', 'success');
    } catch {
      showToast('Gagal menyimpan perubahan karya.', 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteWork = async (work: Work) => {
    try {
      if (isDemoMode || work.source === 'demo') {
        deleteDemoWork(work.id);
      } else {
        await deleteCloudWork(work.id);
      }
      setConfirmDeleteId(null);
      onWorkDeleted(work.id);
      showToast(`Karya "${work.title}" dihapus dari portal.`, 'info');
    } catch {
      showToast('Gagal menghapus karya.', 'error');
    }
  };

  const displayName =
    userProfile?.displayName ||
    firebaseUser?.displayName ||
    firebaseUser?.email ||
    demoSession?.displayName ||
    'Peserta PKL';
  const accountEmail = firebaseUser?.email || demoSession?.email || '';

  const inputClass =
    'mt-1.5 w-full rounded-md bg-[#EEF2F9] dark:bg-[#1A2235] px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] sp-input-inset focus:bg-[#FFFFFF] dark:focus:bg-[#121826] focus:outline-none focus:ring-2 focus:ring-[#252E78] dark:focus:ring-[#8CA4FF]';

  const activePreviewCover = coverImage;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10 space-y-6 sm:space-y-8">
      {/* Personal Workspace Header */}
      <div className="border-b border-[#E2E8F0] dark:border-[#243047] pb-4 sm:pb-6 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 sm:gap-6">
        <div>
          <p className="text-[11px] sm:text-xs font-mono font-medium text-[#C81E17] dark:text-[#F87171] truncate">
            Beranda Upload Karya Pribadi · {accountEmail}
            {isDemoMode ? ' · Mode Demo' : ''}
          </p>
          <h1 className="mt-1.5 sm:mt-2 font-display text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] sm:text-3xl">
            Halo, {displayName}
          </h1>
          <p className="mt-2 text-sm text-[#475569] dark:text-[#CBD5E1] max-w-2xl flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>
              {sanitizeSchool(userProfile?.school) || 'Lengkapi asal sekolah/kampus'} · Tahun{' '}
              <span className="font-mono font-medium text-[#0F172A] dark:text-[#F8FAFC]">
                {normalizeBatchYear(userProfile?.batchPeriod || batchPeriod)}
              </span>
            </span>
            <button
              type="button"
              onClick={() => setEditingProfile((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#252E78] dark:text-[#8CA4FF] hover:underline"
            >
              <UserCheck className="h-3.5 w-3.5" />
              <span>
                {editingProfile
                  ? 'Tutup Editor Profil'
                  : myParticipantProfile
                    ? 'Edit Profil Publik Saya'
                    : 'Buat Profil Publik Peserta'}
              </span>
            </button>
            {myParticipantProfile?.isPublic && (
              <Link
                to={`/peserta/${myParticipantProfile.slug}`}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#C81E17] dark:text-[#F87171] hover:underline"
              >
                <span>Lihat di Direktori Peserta</span>
                <ExternalLink className="h-3 w-3" />
              </Link>
            )}
            <button
              type="button"
              onClick={() => setPdfModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#252E78] px-3.5 py-1.5 text-xs font-bold text-[#FFFFFF] hover:bg-[#1D2460] transition-colors"
            >
              <FileDown className="h-3.5 w-3.5" />
              <span>Download Portofolio PDF</span>
            </button>
          </p>
        </div>

        <div className="grid grid-cols-2 divide-x divide-[#E2E8F0] dark:divide-[#243047] rounded-lg bg-[#FFFFFF] dark:bg-[#121826] border border-[#E2E8F0] dark:border-[#243047] sp-shadow-card shrink-0">
          <div className="px-6 py-3">
            <p className="font-mono text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
              {myWorks.length}
            </p>
            <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">Karya Saya</p>
          </div>
          <div className="px-6 py-3">
            <p className="font-mono text-2xl font-bold text-[#15803D] dark:text-[#4ADE80] tabular-nums">
              {myWorks.length}
            </p>
            <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">Terbit di Katalog</p>
          </div>
        </div>
      </div>

      {editingProfile && (
        <form
          onSubmit={handleSavePublicProfile}
          className="rounded-lg bg-[#FFFFFF] dark:bg-[#121826] border border-[#E2E8F0] dark:border-[#243047] p-6 sp-shadow-card space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E8F0] dark:border-[#243047] pb-4">
            <div className="flex items-center gap-3.5">
              <ParticipantAvatar
                name={pubFullName || displayName}
                avatarUrl={pubAvatarUrl}
                division={pubDivision}
                sizeClass="h-14 w-14"
                textClass="text-base"
              />
              <div>
                <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  Profil Publik Peserta PKL
                </h2>
                <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
                  Tampil di direktori <span className="font-mono">/peserta</span> tanpa menampilkan email atau nomor HP pribadi.
                </p>
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] cursor-pointer">
              <input
                type="checkbox"
                checked={pubIsPublic}
                onChange={(e) => setPubIsPublic(e.target.checked)}
                className="h-4 w-4 accent-[#D9231B]"
              />
              <span>Tampilkan di Direktori Peserta</span>
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]">
                Nama Lengkap <span className="text-[#BE123C] dark:text-[#FB7185]">*</span>
              </label>
              <input
                type="text"
                required
                value={pubFullName}
                onChange={(e) => setPubFullName(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]">
                Peran / Minat Teknis <span className="text-[#BE123C] dark:text-[#FB7185]">*</span>
              </label>
              <input
                type="text"
                required
                value={pubRoleTitle}
                onChange={(e) => setPubRoleTitle(e.target.value)}
                placeholder="Frontend Developer / Network Engineer"
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]">
                Status PKL
              </label>
              <select
                value={pubStatus}
                onChange={(e) => setPubStatus(e.target.value as ParticipantStatus)}
                className={inputClass}
              >
                <option value="Peserta Aktif">Peserta Aktif</option>
                <option value="Alumni">Alumni</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]">
                Asal Sekolah / Kampus <span className="text-[#BE123C] dark:text-[#FB7185]">*</span>
              </label>
              <input
                type="text"
                required
                value={pubSchool}
                onChange={(e) => setPubSchool(e.target.value)}
                placeholder="SMK Telkom Purwokerto"
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]">
                Jurusan / Prodi <span className="text-[#BE123C] dark:text-[#FB7185]">*</span>
              </label>
              <input
                type="text"
                required
                value={pubMajor}
                onChange={(e) => setPubMajor(e.target.value)}
                placeholder="RPL / TKJ / DKV"
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]">
                Divisi & Tahun
              </label>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                <select
                  value={pubDivision}
                  onChange={(e) => setPubDivision(e.target.value as Division)}
                  aria-label="Divisi profil"
                  className="rounded-md bg-[#EEF2F9] dark:bg-[#1A2235] px-2.5 py-2.5 text-xs text-[#0F172A] dark:text-[#F8FAFC] sp-input-inset"
                >
                  {DIVISION_OPTIONS.map((div) => (
                    <option key={div} value={div}>
                      {div}
                    </option>
                  ))}
                </select>
                <select
                  value={pubBatch}
                  onChange={(e) => setPubBatch(e.target.value)}
                  aria-label="Tahun profil"
                  className="rounded-md bg-[#EEF2F9] dark:bg-[#1A2235] px-2.5 py-2.5 text-xs font-mono text-[#0F172A] dark:text-[#F8FAFC] sp-input-inset"
                >
                  {yearOptions.map((b) => (
                    <option key={b.period} value={b.period}>
                      {b.period}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]">
                Cerita / Bio Singkat Selama PKL <span className="text-[#BE123C] dark:text-[#FB7185]">*</span>
              </label>
              <textarea
                rows={3}
                required
                value={pubBio}
                onChange={(e) => setPubBio(e.target.value)}
                placeholder="Ceritakan fokus proyek, hal baru yang dipelajari, dan peran Anda selama PKL di Clasnet."
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]">
                Kesan & Pesan (Opsional)
              </label>
              <textarea
                rows={3}
                value={pubQuote}
                onChange={(e) => setPubQuote(e.target.value)}
                placeholder="Satu kalimat kesan berharga selama menjalani Prakerin di Clasnet..."
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]">
                Keahlian (pisahkan koma)
              </label>
              <input
                type="text"
                value={pubSkills}
                onChange={(e) => setPubSkills(e.target.value)}
                placeholder="React, TypeScript, MikroTik, Figma"
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]">
                Foto Profil (dari Perangkat)
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                <input
                  ref={pubAvatarInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePubAvatarFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={pubAvatarUploading}
                  onClick={() => pubAvatarInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF2F9] dark:bg-[#1A2235] border border-[#CBD5E1] dark:border-[#334155] px-4 py-2 text-xs font-bold text-[#252E78] dark:text-[#8CA4FF] hover:bg-[#E5ECF8] dark:hover:bg-[#232E47] disabled:opacity-60 transition-colors"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>{pubAvatarUploading ? 'Memproses...' : pubAvatarUrl ? 'Ganti Foto' : 'Upload Foto'}</span>
                </button>
                {pubAvatarUrl && (
                  <button
                    type="button"
                    onClick={() => setPubAvatarUrl('')}
                    className="inline-flex items-center gap-1 rounded-full px-3 py-2 text-xs font-bold text-[#BE123C] dark:text-[#FB7185] hover:bg-[#FFF1F2] dark:hover:bg-[#4C0519]/40 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Hapus</span>
                  </button>
                )}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]">
                  GitHub URL
                </label>
                <input
                  type="url"
                  value={pubGithubUrl}
                  onChange={(e) => setPubGithubUrl(e.target.value)}
                  placeholder="https://github.com/..."
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]">
                  Portofolio URL
                </label>
                <input
                  type="url"
                  value={pubPortfolioUrl}
                  onChange={(e) => setPubPortfolioUrl(e.target.value)}
                  placeholder="https://..."
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-[#E2E8F0] dark:border-[#243047]">
            <button
              type="button"
              onClick={() => setEditingProfile(false)}
              className="rounded-full bg-[#EEF2F9] dark:bg-[#1A2235] px-5 py-2.5 text-xs font-bold text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={savingPubProfile}
              className="rounded-full bg-[#D9231B] px-6 py-2.5 text-xs font-bold uppercase tracking-[1.2px] text-[#FFFFFF] hover:bg-[#BE1E17] disabled:opacity-60"
            >
              {savingPubProfile ? 'Menyimpan Profil...' : 'Simpan & Publikasikan Profil'}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-6 sm:gap-8 lg:grid-cols-12">
        {/* Left: Upload Form with AI + Manual Description */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 rounded-lg bg-[#FFFFFF] dark:bg-[#121826] border border-[#E2E8F0] dark:border-[#243047] p-4 sm:p-6 space-y-5 sm:space-y-6 sp-shadow-card"
        >
          <div className="border-b border-[#E2E8F0] dark:border-[#243047] pb-4">
            <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Upload Dokumentasi Karya Baru
            </h2>
            <p className="text-xs text-[#475569] dark:text-[#CBD5E1] mt-1">
              Pilih jenis karya (digital dengan tautan atau non-digital/fisik manual), lalu gunakan bantuan AI atau isi deskripsi secara manual. Karya langsung tayang di katalog setelah diunggah.
            </p>
          </div>

          {formError && (
            <div
              role="alert"
              className="rounded-md border border-[#FECDD3] dark:border-[#9F1239] bg-[#FFF1F2] dark:bg-[#4C0519]/40 px-4 py-3 text-sm text-[#BE123C] dark:text-[#FB7185]"
            >
              {formError}
            </div>
          )}

          {/* Work Type Toggle */}
          <div>
            <span className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]">
              Jenis Karya
            </span>
            <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setWorkType('digital')}
                className={`flex items-start gap-3 rounded-lg p-3.5 text-left border transition-all ${
                  workType === 'digital'
                    ? 'bg-[#EEF2F9] dark:bg-[#1A2235] border-[#D9231B] ring-1 ring-[#D9231B]/30'
                    : 'bg-[#F8FAFC] dark:bg-[#161E2E] border-[#E2E8F0] dark:border-[#243047] hover:bg-[#EEF2F9] dark:hover:bg-[#1A2235]'
                }`}
              >
                <Globe
                  className={`h-5 w-5 shrink-0 mt-0.5 ${
                    workType === 'digital' ? 'text-[#C81E17] dark:text-[#F87171]' : 'text-[#64748B] dark:text-[#94A3B8]'
                  }`}
                />
                <div>
                  <p className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">Karya Digital (Dengan Link)</p>
                  <p className="text-xs text-[#475569] dark:text-[#CBD5E1] mt-0.5">
                    Website, aplikasi, repositori GitHub, desain Figma, atau video online.
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setWorkType('non-digital')}
                className={`flex items-start gap-3 rounded-lg p-3.5 text-left border transition-all ${
                  workType === 'non-digital'
                    ? 'bg-[#EEF2F9] dark:bg-[#1A2235] border-[#D9231B] ring-1 ring-[#D9231B]/30'
                    : 'bg-[#F8FAFC] dark:bg-[#161E2E] border-[#E2E8F0] dark:border-[#243047] hover:bg-[#EEF2F9] dark:hover:bg-[#1A2235]'
                }`}
              >
                <Layers
                  className={`h-5 w-5 shrink-0 mt-0.5 ${
                    workType === 'non-digital' ? 'text-[#C81E17] dark:text-[#F87171]' : 'text-[#64748B] dark:text-[#94A3B8]'
                  }`}
                />
                <div>
                  <p className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    Karya Non-Digital / Fisik
                  </p>
                  <p className="text-xs text-[#475569] dark:text-[#CBD5E1] mt-0.5">
                    Instalasi kabel, perakitan hardware, cetak grafis, atau proyek offline (isi manual).
                  </p>
                </div>
              </button>
            </div>
          </div>

          {/* Title & Division */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
            <div className="sm:col-span-8">
              <label
                htmlFor="work-title"
                className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]"
              >
                Judul Karya <span className="text-[#BE123C] dark:text-[#FB7185]">*</span>
              </label>
              <input
                id="work-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  workType === 'digital'
                    ? 'Contoh: Portal Inventaris Barang Lab Berbasis Web'
                    : 'Contoh: Instalasi Panel Rack Server & Crimping Kabel LAN Gedung B'
                }
                className={inputClass}
              />
            </div>

            <div className="sm:col-span-4">
              <label
                htmlFor="work-division"
                className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]"
              >
                Divisi
              </label>
              <select
                id="work-division"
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
          </div>

          {/* Digital URLs */}
          {workType === 'digital' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="work-demo"
                  className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]"
                >
                  Tautan Karya / Demo URL
                </label>
                <input
                  id="work-demo"
                  type="url"
                  value={demoUrl}
                  onChange={(e) => setDemoUrl(e.target.value)}
                  placeholder="https://proyek-anda.vercel.app"
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="work-repo"
                  className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]"
                >
                  Tautan Repositori / Dokumen (opsional)
                </label>
                <input
                  id="work-repo"
                  type="url"
                  value={repoUrl}
                  onChange={(e) => setRepoUrl(e.target.value)}
                  placeholder="https://github.com/username/repo"
                  className={inputClass}
                />
              </div>
            </div>
          )}

          {/* AI Description Generator Panel */}
          <div className="rounded-lg bg-[#EEF2F9] dark:bg-[#1A2235] border border-[#252E78]/20 dark:border-[#4C64E8]/35 p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[1.1px] text-[#252E78] dark:text-[#8CA4FF]">
                  <Sparkles className="h-4 w-4" />
                  <span>Asisten AI Penulis Deskripsi</span>
                </div>
                <p className="mt-1 text-xs text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
                  {workType === 'digital'
                    ? 'AI akan membaca judul dan menganalisis tautan karya Anda agar deskripsi sesuai dengan proyek sebenarnya. Anda tetap bisa mengedit manual setelahnya.'
                    : 'Untuk karya non-digital, Anda dapat mengisi seluruh deskripsi secara manual di bawah ini atau meminta AI menyusun draf awal dari judul karya.'}
                </p>
              </div>
              <button
                type="button"
                disabled={aiLoading}
                onClick={handleGenerateWithAI}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#252E78] px-5 py-2.5 text-xs font-bold uppercase tracking-[1.2px] text-[#FFFFFF] hover:bg-[#1D2460] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
              >
                <Sparkles className={`h-3.5 w-3.5 ${aiLoading ? 'animate-spin' : ''}`} />
                <span>{aiLoading ? 'Menganalisis...' : 'Buat Deskripsi AI'}</span>
              </button>
            </div>

            {aiNote && (
              <p className="rounded-md bg-[#FFFFFF] dark:bg-[#121826] border border-[#E2E8F0] dark:border-[#243047] px-3 py-2 text-xs font-medium text-[#252E78] dark:text-[#8CA4FF]">
                {aiNote}
              </p>
            )}

            {aiError && (
              <p className="rounded-md bg-[#FFF1F2] dark:bg-[#4C0519]/40 border border-[#FECDD3] dark:border-[#9F1239] px-3 py-2 text-xs text-[#BE123C] dark:text-[#FB7185]">
                {aiError}
              </p>
            )}
          </div>

          {/* Manual / Editable Description Section */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-mono text-[#475569] dark:text-[#CBD5E1]">
                <PencilLine className="h-3.5 w-3.5 text-[#C81E17] dark:text-[#F87171]" />
                <span>Area Deskripsi (Dapat Diedit & Diisi Manual)</span>
              </span>
              {(summary || problemBackground || solutionOverview) && (
                <button
                  type="button"
                  onClick={() => {
                    setSummary('');
                    setProblemBackground('');
                    setSolutionOverview('');
                    setAiNote('');
                  }}
                  className="text-xs text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]"
                >
                  Kosongkan teks
                </button>
              )}
            </div>

            <div>
              <label
                htmlFor="work-summary"
                className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]"
              >
                Ringkasan Singkat <span className="text-[#BE123C] dark:text-[#FB7185]">*</span>
              </label>
              <textarea
                id="work-summary"
                required
                rows={2}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Ringkas fungsi, hasil utama, dan manfaat karya dalam 1-2 kalimat."
                className={inputClass}
              />
            </div>

            <div>
              <label
                htmlFor="work-problem"
                className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]"
              >
                Latar Belakang Masalah <span className="text-[#BE123C] dark:text-[#FB7185]">*</span>
              </label>
              <textarea
                id="work-problem"
                required
                rows={3}
                value={problemBackground}
                onChange={(e) => setProblemBackground(e.target.value)}
                placeholder="Jelaskan kebutuhan atau kendala nyata yang melatarbelakangi pembuatan karya ini."
                className={inputClass}
              />
            </div>

            <div>
              <label
                htmlFor="work-solution"
                className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]"
              >
                Solusi, Fitur / Proses Pengerjaan <span className="text-[#BE123C] dark:text-[#FB7185]">*</span>
              </label>
              <textarea
                id="work-solution"
                required
                rows={3}
                value={solutionOverview}
                onChange={(e) => setSolutionOverview(e.target.value)}
                placeholder={
                  workType === 'digital'
                    ? 'Jelaskan arsitektur, fitur utama, dan cara kerja aplikasi/karya.'
                    : 'Jelaskan tahapan pengerjaan fisik, spesifikasi alat/bahan, dan hasil uji coba.'
                }
                className={inputClass}
              />
            </div>
          </div>

          {/* Metadata & Team */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="work-school"
                className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]"
              >
                Asal Sekolah / Kampus <span className="text-[#BE123C] dark:text-[#FB7185]">*</span>
              </label>
              <input
                id="work-school"
                type="text"
                required
                value={school}
                onChange={(e) => setSchool(e.target.value)}
                placeholder="SMK Telkom Purwokerto"
                className={inputClass}
              />
            </div>

            <div>
              <label
                htmlFor="work-batch"
                className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]"
              >
                Tahun Angkatan
              </label>
              <select
                id="work-batch"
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
                htmlFor="work-members"
                className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]"
              >
                Anggota Tim (pisahkan koma)
              </label>
              <input
                id="work-members"
                type="text"
                value={membersText}
                onChange={(e) => setMembersText(e.target.value)}
                placeholder="Nama Anda, Rekan Tim"
                className={inputClass}
              />
            </div>

            <div>
              <label
                htmlFor="work-tech"
                className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]"
              >
                {workType === 'digital'
                  ? 'Teknologi & Perangkat (pisahkan koma)'
                  : 'Alat, Bahan & Perangkat (pisahkan koma)'}
              </label>
              <input
                id="work-tech"
                type="text"
                value={technologiesText}
                onChange={(e) => setTechnologiesText(e.target.value)}
                placeholder={
                  workType === 'digital'
                    ? 'React, TypeScript, MikroTik, Figma'
                    : 'Kabel UTP Cat6, Crimping Tool, LAN Tester, Rack 12U'
                }
                className={inputClass}
              />
            </div>
          </div>

          {/* Device Cover Image Upload */}
          <div className="border-t border-[#E2E8F0] dark:border-[#243047] pt-4 space-y-3">
            <label
              htmlFor="work-cover-file"
              className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]"
            >
              Gambar Sampul Karya (Upload dari Perangkat)
            </label>

            <input
              ref={coverInputRef}
              id="work-cover-file"
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={handleCoverFileChange}
              className="sr-only"
            />

            {coverImage ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-lg border border-[#E2E8F0] dark:border-[#243047] bg-[#F8FAFC] dark:bg-[#161E2E] p-3.5">
                <div className="flex items-center gap-3.5 min-w-0">
                  <img
                    src={coverImage}
                    alt="Sampul karya dipilih"
                    className="h-14 w-20 rounded-md object-cover border border-[#E2E8F0] dark:border-[#243047] shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                      {coverFileName || 'Gambar sampul terpilih'}
                    </p>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      Diunggah dari perangkat · Siap dipublikasikan
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={coverUploading}
                    onClick={() => coverInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#252E78]/35 dark:border-[#4C64E8]/50 bg-[#FFFFFF] dark:bg-[#121826] px-3.5 py-1.5 text-xs font-bold text-[#252E78] dark:text-[#8CA4FF] hover:bg-[#EEF2F9] dark:hover:bg-[#1A2235] transition-colors"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>Ganti</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCoverImage('');
                      setCoverFileName('');
                    }}
                    aria-label="Hapus gambar sampul"
                    className="inline-flex items-center gap-1 rounded-full border border-[#FECDD3] dark:border-[#9F1239] bg-[#FFF1F2] dark:bg-[#4C0519]/40 px-3 py-1.5 text-xs font-bold text-[#BE123C] dark:text-[#FB7185] hover:opacity-90 transition-opacity"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>Hapus</span>
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={coverUploading}
                onClick={() => coverInputRef.current?.click()}
                className="w-full flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#161E2E] px-5 py-6 text-center hover:border-[#252E78] dark:hover:border-[#8CA4FF] hover:bg-[#EEF2F9] dark:hover:bg-[#1A2235] transition-colors"
              >
                <ImagePlus className="h-6 w-6 text-[#252E78] dark:text-[#8CA4FF]" />
                <div>
                  <p className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    {coverUploading ? 'Memproses gambar...' : 'Pilih Gambar Sampul dari Perangkat'}
                  </p>
                  <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                    Format JPG, PNG, atau WebP (otomatis dioptimalkan saat diunggah)
                  </p>
                </div>
              </button>
            )}
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-[#D9231B] px-7 py-3 text-xs font-bold uppercase tracking-[1.4px] text-[#FFFFFF] hover:bg-[#BE1E17] disabled:opacity-60 transition-colors"
            >
              <Send className="h-4 w-4" />
              <span>{submitting ? 'Mengunggah Karya...' : 'Upload & Publikasikan Karya'}</span>
            </button>
          </div>
        </form>

        {/* Right: Live Preview + Personal Works List */}
        <div className="lg:col-span-5 space-y-6">
          <div>
            <h2 className="text-xs font-bold uppercase tracking-[1.4px] text-[#64748B] dark:text-[#94A3B8]">
              Pratinjau Kartu Katalog
            </h2>
            <div className="mt-3 rounded-lg bg-[#FFFFFF] dark:bg-[#121826] border border-[#E2E8F0] dark:border-[#243047] p-4 sp-shadow-card">
              <div className="overflow-hidden rounded-md bg-[#EEF2F9] dark:bg-[#1A2235]">
                <WorkVisual
                  imageSrc={activePreviewCover}
                  title={title || 'Judul Karya PKL Anda'}
                  division={division}
                  preset={presetForDivision(division)}
                />
              </div>
              <div className="mt-4">
                <div className="flex items-center gap-1.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                  <span className="font-semibold text-[#252E78] dark:text-[#8CA4FF]">{division}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{batchPeriod}</span>
                  <span aria-hidden="true">·</span>
                  <span>{workType === 'digital' ? 'Digital' : 'Non-Digital'}</span>
                </div>
                <p className="mt-1.5 font-display text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] line-clamp-2 min-h-[2.75rem]">
                  {title || 'Judul Karya PKL Anda'}
                </p>
                <p className="mt-1.5 text-sm text-[#475569] dark:text-[#CBD5E1] line-clamp-2 min-h-[2.625rem]">
                  {summary || 'Ringkasan singkat karya akan tampil di sini.'}
                </p>
                <p className="mt-3 pt-3 border-t border-[#E2E8F0] dark:border-[#243047] text-xs text-[#64748B] dark:text-[#94A3B8] truncate">
                  {school || 'Asal Sekolah / Kampus'}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-lg bg-[#FFFFFF] dark:bg-[#121826] border border-[#E2E8F0] dark:border-[#243047] p-6 sp-shadow-card">
            <div className="flex items-center justify-between gap-2 border-b border-[#E2E8F0] dark:border-[#243047] pb-3">
              <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Daftar Karya Saya
              </h2>
              <span className="text-xs font-mono font-medium text-[#252E78] dark:text-[#8CA4FF] tabular-nums">
                {myWorks.length} karya
              </span>
            </div>

            {myWorks.length === 0 ? (
              <p className="mt-4 text-sm text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
                Anda belum mengunggah karya apa pun. Isi formulir di sebelah kiri untuk mengunggah karya pertama Anda.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-[#E2E8F0] dark:divide-[#243047]">
                {myWorks.map((item) => (
                  <li key={item.id} className="py-4 first:pt-1 last:pb-0 space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <Link
                          to={`/karya/${item.slug}`}
                          className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] hover:text-[#D9231B] dark:hover:text-[#F87171] inline-flex items-center gap-1"
                        >
                          <span className="truncate">{item.title}</span>
                          <ExternalLink className="h-3.5 w-3.5 text-[#64748B] dark:text-[#94A3B8] shrink-0" />
                        </Link>
                        <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                          {item.division} · <span className="font-mono">{item.batchPeriod}</span> ·{' '}
                          {item.isDigital === false ? 'Non-Digital' : 'Digital'}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803D] dark:text-[#4ADE80] whitespace-nowrap shrink-0">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Terbit</span>
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-4">
                      {editingWorkId !== item.id && (
                        <button
                          type="button"
                          onClick={() => startWorkEdit(item)}
                          className="inline-flex items-center gap-1 text-xs font-bold text-[#252E78] dark:text-[#8CA4FF] hover:underline"
                        >
                          <PencilLine className="h-3.5 w-3.5" />
                          <span>Edit Karya</span>
                        </button>
                      )}

                      {confirmDeleteId === item.id ? (
                        <span className="inline-flex items-center gap-2 text-xs">
                          <span className="text-[#475569] dark:text-[#CBD5E1]">Yakin hapus?</span>
                          <button
                            type="button"
                            onClick={() => handleDeleteWork(item)}
                            className="font-bold text-[#BE123C] dark:text-[#FB7185] hover:underline"
                          >
                            Ya, Hapus
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="font-medium text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]"
                          >
                            Batal
                          </button>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(item.id)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#BE123C] dark:text-[#FB7185] hover:underline"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Hapus</span>
                        </button>
                      )}
                    </div>

                    {editingWorkId === item.id && (
                      <div className="rounded-md bg-[#EEF2F9] dark:bg-[#1A2235] border border-[#E2E8F0] dark:border-[#243047] p-3.5 space-y-2.5">
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-[0.8px] text-[#334155] dark:text-[#CBD5E1]">
                            Judul Karya
                          </label>
                          <input
                            type="text"
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            className="mt-1 w-full rounded-md bg-[#FFFFFF] dark:bg-[#121826] px-3 py-2 text-xs text-[#0F172A] dark:text-[#F8FAFC] sp-input-inset"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-[0.8px] text-[#334155] dark:text-[#CBD5E1]">
                            Ringkasan Singkat
                          </label>
                          <textarea
                            rows={2}
                            value={editSummary}
                            onChange={(e) => setEditSummary(e.target.value)}
                            className="mt-1 w-full rounded-md bg-[#FFFFFF] dark:bg-[#121826] px-3 py-2 text-xs text-[#0F172A] dark:text-[#F8FAFC] sp-input-inset"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-[0.8px] text-[#334155] dark:text-[#CBD5E1]">
                            Latar Belakang Masalah
                          </label>
                          <textarea
                            rows={2}
                            value={editProblem}
                            onChange={(e) => setEditProblem(e.target.value)}
                            className="mt-1 w-full rounded-md bg-[#FFFFFF] dark:bg-[#121826] px-3 py-2 text-xs text-[#0F172A] dark:text-[#F8FAFC] sp-input-inset"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-[0.8px] text-[#334155] dark:text-[#CBD5E1]">
                            Solusi & Implementasi
                          </label>
                          <textarea
                            rows={2}
                            value={editSolution}
                            onChange={(e) => setEditSolution(e.target.value)}
                            className="mt-1 w-full rounded-md bg-[#FFFFFF] dark:bg-[#121826] px-3 py-2 text-xs text-[#0F172A] dark:text-[#F8FAFC] sp-input-inset"
                          />
                        </div>
                        {item.isDigital !== false && (
                          <div className="space-y-2">
                            <input
                              type="url"
                              value={editDemoUrl}
                              onChange={(e) => setEditDemoUrl(e.target.value)}
                              placeholder="Tautan demo/karya (https://...)"
                              className="w-full rounded-md bg-[#FFFFFF] dark:bg-[#121826] px-3 py-2 text-xs text-[#0F172A] dark:text-[#F8FAFC] sp-input-inset"
                            />
                            <input
                              type="url"
                              value={editRepoUrl}
                              onChange={(e) => setEditRepoUrl(e.target.value)}
                              placeholder="Tautan repositori/dokumen (https://...)"
                              className="w-full rounded-md bg-[#FFFFFF] dark:bg-[#121826] px-3 py-2 text-xs text-[#0F172A] dark:text-[#F8FAFC] sp-input-inset"
                            />
                          </div>
                        )}
                        <div className="space-y-1.5">
                          <label className="block text-[11px] font-bold uppercase tracking-[0.8px] text-[#334155] dark:text-[#CBD5E1]">
                            Gambar Sampul (Perangkat)
                          </label>
                          <div className="flex flex-wrap items-center gap-2">
                            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#FFFFFF] dark:bg-[#121826] border border-[#CBD5E1] dark:border-[#334155] px-3 py-1.5 text-[11px] font-bold text-[#252E78] dark:text-[#8CA4FF] hover:bg-[#F8FAFC] dark:hover:bg-[#161E2E]">
                              <Upload className="h-3 w-3" />
                              <span>
                                {editCoverUploading
                                  ? 'Memproses...'
                                  : editCoverImage
                                    ? 'Ganti Gambar'
                                    : 'Upload Gambar'}
                              </span>
                              <input
                                type="file"
                                accept="image/png,image/jpeg,image/webp,image/gif"
                                onChange={handleEditCoverFileChange}
                                className="sr-only"
                              />
                            </label>
                            {editCoverImage && (
                              <button
                                type="button"
                                onClick={() => setEditCoverImage('')}
                                className="text-[11px] font-semibold text-[#BE123C] dark:text-[#FB7185] hover:underline"
                              >
                                Hapus Gambar
                              </button>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 pt-1">
                          <button
                            type="button"
                            disabled={savingEdit}
                            onClick={() => handleSaveWorkEdit(item)}
                            className="rounded-full bg-[#D9231B] px-4 py-1.5 text-xs font-bold uppercase tracking-[1.2px] text-[#FFFFFF] hover:bg-[#BE1E17] disabled:opacity-60"
                          >
                            {savingEdit ? 'Menyimpan...' : 'Simpan Perubahan'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingWorkId(null)}
                            className="rounded-full bg-[#FFFFFF] dark:bg-[#121826] border border-[#CBD5E1] dark:border-[#334155] px-4 py-1.5 text-xs font-bold text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]"
                          >
                            Batal
                          </button>
                        </div>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      <PortfolioDownloadModal
        open={pdfModalOpen}
        onClose={() => setPdfModalOpen(false)}
        profile={
          myParticipantProfile || {
            uid: firebaseUser?.uid || demoSession?.uid || 'peserta',
            slug: displayName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
            fullName: pubFullName.trim() || displayName,
            school: pubSchool.trim() || userProfile?.school || 'SMK / Kampus Mitra',
            major: pubMajor.trim() || 'Rekayasa Perangkat Lunak',
            division: pubDivision,
            batchPeriod: normalizeBatchYear(pubBatch || userProfile?.batchPeriod),
            roleTitle: pubRoleTitle.trim() || 'Peserta PKL',
            status: pubStatus,
            bio:
              pubBio.trim() ||
              'Peserta Praktik Kerja Lapangan (Prakerin) yang aktif mendokumentasikan proyek teknis di Clasnet.',
            skills: pubSkills
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean),
            quote: pubQuote.trim() || undefined,
            avatarUrl: pubAvatarUrl.trim() || userProfile?.avatarUrl || undefined,
            githubUrl: pubGithubUrl.trim() || undefined,
            portfolioUrl: pubPortfolioUrl.trim() || undefined,
            isPublic: pubIsPublic,
          }
        }
        works={myWorks}
        programInfo={programInfo}
      />
    </div>
  );
}

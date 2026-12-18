import React, { useEffect, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  ExternalLink,
  FileDown,
  LogIn,
  LogOut,
  Mail,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { ParticipantAvatar } from '../components/ParticipantAvatar';
import { PortfolioDownloadModal } from '../components/PortfolioDownloadModal';
import { useToast } from '../components/Toast';
import {
  DIVISION_OPTIONS,
  getCurrentYear,
  getYearBatches,
  normalizeBatchYear,
  normalizeDivision,
} from '../data/mockInfo';
import {
  createQuickDemoAdminSession,
  createQuickDemoSession,
  DemoSession,
  demoSessionToUserProfile,
  saveDemoSession,
  upsertDemoParticipantProfile,
} from '../lib/demoAuth';
import { auth, googleProvider } from '../lib/firebase';
import { upsertMyParticipantProfile } from '../lib/firebaseProfiles';
import { ensureUserProfile, isSafeHttpUrl } from '../lib/firebaseWorks';
import { compressDeviceImage } from '../lib/imageUpload';
import { Link, useRouter } from '../lib/router';
import {
  Division,
  ParticipantProfile,
  ParticipantStatus,
  PrakerinProgramInfo,
  UserProfile,
  Work,
} from '../types/prakerin';

interface LoginPageProps {
  firebaseUser: User | null;
  demoSession?: DemoSession | null;
  userProfile: UserProfile | null;
  myParticipantProfile?: ParticipantProfile | null;
  myWorks?: Work[];
  myWorksCount?: number;
  isAdmin?: boolean;
  programInfo?: PrakerinProgramInfo;
  onProfileUpdated: (profile: UserProfile | null) => void;
  onParticipantProfileUpdated?: (profile: ParticipantProfile) => void;
  onDemoSignedIn?: (session: DemoSession) => void;
  onDemoSignedOut?: () => void;
}

type AuthTab = 'login' | 'register';

function mapFirebaseAuthError(err: unknown): {
  message: string;
  needsEmailProviderHint: boolean;
  suggestDemo: boolean;
} {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';

  switch (code) {
    case 'auth/unauthorized-domain':
      return {
        message:
          'Domain pratinjau aplikasi ini belum diizinkan pada proyek Firebase saat ini. Anda tetap bisa langsung mencoba seluruh fitur dengan Mode Demo di bawah, atau menyelesaikan pengaturan Firebase untuk aplikasi ini.',
        needsEmailProviderHint: false,
        suggestDemo: true,
      };
    case 'auth/operation-not-allowed':
      return {
        message:
          'Metode Email/Password belum diaktifkan di Firebase Console proyek ini. Gunakan tombol "Lanjutkan dengan Google" atau "Masuk Mode Demo" di bawah.',
        needsEmailProviderHint: true,
        suggestDemo: true,
      };
    case 'auth/email-already-in-use':
      return {
        message: 'Email ini sudah terdaftar. Silakan masuk menggunakan tab Masuk Akun.',
        needsEmailProviderHint: false,
        suggestDemo: false,
      };
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return {
        message: 'Email atau kata sandi tidak sesuai. Periksa kembali lalu coba lagi.',
        needsEmailProviderHint: false,
        suggestDemo: false,
      };
    case 'auth/weak-password':
      return {
        message: 'Kata sandi minimal 6 karakter.',
        needsEmailProviderHint: false,
        suggestDemo: false,
      };
    case 'auth/invalid-email':
      return {
        message: 'Format alamat email tidak valid.',
        needsEmailProviderHint: false,
        suggestDemo: false,
      };
    case 'auth/popup-closed-by-user':
      return {
        message: 'Jendela masuk Google ditutup sebelum proses selesai.',
        needsEmailProviderHint: false,
        suggestDemo: false,
      };
    case 'auth/popup-blocked':
      return {
        message: 'Popup login diblokir oleh peramban. Izinkan popup atau gunakan Mode Demo di bawah.',
        needsEmailProviderHint: false,
        suggestDemo: true,
      };
    default:
      return {
        message:
          err instanceof Error
            ? err.message
            : 'Terjadi kendala saat autentikasi. Silakan coba lagi atau gunakan Mode Demo.',
        needsEmailProviderHint: false,
        suggestDemo: true,
      };
  }
}

export function LoginPage({
  firebaseUser,
  demoSession,
  userProfile,
  myParticipantProfile,
  myWorks = [],
  myWorksCount = 0,
  isAdmin = false,
  programInfo,
  onProfileUpdated,
  onParticipantProfileUpdated,
  onDemoSignedIn,
  onDemoSignedOut,
}: LoginPageProps) {
  const { navigate } = useRouter();
  const { showToast } = useToast();
  const [pdfModalOpen, setPdfModalOpen] = useState(false);

  const yearOptions = getYearBatches({ includeNextYear: true });
  const [tab, setTab] = useState<AuthTab>('login');
  const [fullName, setFullName] = useState('');
  const [school, setSchool] = useState('');
  const [batchPeriod, setBatchPeriod] = useState(String(getCurrentYear()));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [showEmailProviderGuide, setShowEmailProviderGuide] = useState(false);
  const [suggestDemo, setSuggestDemo] = useState(false);

  const isSignedIn = Boolean(firebaseUser || demoSession);
  const isDemoMode = Boolean(demoSession && !firebaseUser);

  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [profFullName, setProfFullName] = useState('');
  const [profSchool, setProfSchool] = useState('');
  const [profMajor, setProfMajor] = useState('Rekayasa Perangkat Lunak');
  const [profDivision, setProfDivision] = useState<Division>('RPL / PPLG');
  const [profBatch, setProfBatch] = useState(String(getCurrentYear()));
  const [profRoleTitle, setProfRoleTitle] = useState('Peserta PKL');
  const [profStatus, setProfStatus] = useState<ParticipantStatus>('Peserta Aktif');
  const [profBio, setProfBio] = useState('');
  const [profQuote, setProfQuote] = useState('');
  const [profSkills, setProfSkills] = useState('Dokumentasi PKL');
  const [profAvatarUrl, setProfAvatarUrl] = useState('');
  const [profGithubUrl, setProfGithubUrl] = useState('');
  const [profLinkedinUrl, setProfLinkedinUrl] = useState('');
  const [profPortfolioUrl, setProfPortfolioUrl] = useState('');
  const [profIsPublic, setProfIsPublic] = useState(true);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileFormError, setProfileFormError] = useState('');

  const sanitizeSchool = (raw?: string) => {
    const val = (raw || '').trim();
    if (!val || val === 'Sekolah / Kampus Mitra' || val === 'Sekolah Mitra') return '';
    return val;
  };

  useEffect(() => {
    if (!isSignedIn) {
      setProfFullName('');
      setProfSchool('');
      setProfMajor('Rekayasa Perangkat Lunak');
      setProfDivision('RPL / PPLG');
      setProfBatch(String(getCurrentYear()));
      setProfRoleTitle('Peserta PKL');
      setProfStatus('Peserta Aktif');
      setProfBio('');
      setProfQuote('');
      setProfSkills('Dokumentasi PKL');
      setProfAvatarUrl('');
      setProfGithubUrl('');
      setProfLinkedinUrl('');
      setProfPortfolioUrl('');
      setProfIsPublic(true);
      setProfileFormError('');
      return;
    }
    const baseName =
      myParticipantProfile?.fullName ||
      userProfile?.displayName ||
      firebaseUser?.displayName ||
      demoSession?.displayName ||
      'Peserta PKL';
    const baseSchool =
      sanitizeSchool(myParticipantProfile?.school) ||
      sanitizeSchool(userProfile?.school) ||
      sanitizeSchool(demoSession?.school);
    const baseBatch = normalizeBatchYear(
      myParticipantProfile?.batchPeriod ||
        userProfile?.batchPeriod ||
        demoSession?.batchPeriod ||
        String(getCurrentYear())
    );
    const baseAvatar =
      myParticipantProfile?.avatarUrl ||
      userProfile?.avatarUrl ||
      demoSession?.avatarUrl ||
      firebaseUser?.photoURL ||
      '';

    setProfFullName(baseName);
    setProfSchool(baseSchool);
    setProfMajor(myParticipantProfile?.major || 'Rekayasa Perangkat Lunak');
    setProfDivision(normalizeDivision(myParticipantProfile?.division));
    setProfBatch(baseBatch);
    setProfRoleTitle(myParticipantProfile?.roleTitle || 'Peserta PKL');
    setProfStatus(myParticipantProfile?.status || 'Peserta Aktif');
    setProfBio(
      myParticipantProfile?.bio ||
        'Peserta Praktik Kerja Lapangan (Prakerin) yang aktif mendokumentasikan proyek teknis di Clasnet.'
    );
    setProfQuote(myParticipantProfile?.quote || '');
    setProfSkills(
      myParticipantProfile?.skills && myParticipantProfile.skills.length > 0
        ? myParticipantProfile.skills.join(', ')
        : 'Dokumentasi PKL, Kolaborasi Tim'
    );
    setProfAvatarUrl(baseAvatar);
    setProfGithubUrl(myParticipantProfile?.githubUrl || '');
    setProfLinkedinUrl(myParticipantProfile?.linkedinUrl || '');
    setProfPortfolioUrl(myParticipantProfile?.portfolioUrl || '');
    setProfIsPublic(myParticipantProfile ? myParticipantProfile.isPublic : true);
    setProfileFormError('');
  }, [isSignedIn, myParticipantProfile, userProfile, firebaseUser, demoSession]);

  const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setAvatarUploading(true);
    setProfileFormError('');
    try {
      const compressed = await compressDeviceImage(file, {
        maxWidth: 480,
        maxHeight: 480,
        maxDataUrlLength: 160_000,
      });
      setProfAvatarUrl(compressed);
      showToast('Foto profil dipilih. Klik "Simpan Perubahan Profil" untuk menerapkan.', 'success');
    } catch (err) {
      setProfileFormError(err instanceof Error ? err.message : 'Gagal memproses foto profil.');
    } finally {
      setAvatarUploading(false);
    }
  };

  const handleSaveUserProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileFormError('');

    if (profFullName.trim().length < 2) {
      setProfileFormError('Nama lengkap minimal 2 karakter.');
      return;
    }
    if (profSchool.trim().length < 2 || profMajor.trim().length < 2) {
      setProfileFormError('Asal sekolah/kampus dan jurusan wajib diisi.');
      return;
    }
    if (profBio.trim().length < 10) {
      setProfileFormError('Cerita / bio singkat selama PKL minimal 10 karakter.');
      return;
    }
    if (profGithubUrl.trim() && !isSafeHttpUrl(profGithubUrl.trim())) {
      setProfileFormError('URL GitHub harus diawali http:// atau https://.');
      return;
    }
    if (profLinkedinUrl.trim() && !isSafeHttpUrl(profLinkedinUrl.trim())) {
      setProfileFormError('URL LinkedIn harus diawali http:// atau https://.');
      return;
    }
    if (profPortfolioUrl.trim() && !isSafeHttpUrl(profPortfolioUrl.trim())) {
      setProfileFormError('URL portofolio harus diawali http:// atau https://.');
      return;
    }

    setSavingProfile(true);
    try {
      const skills = profSkills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const nextAvatar = profAvatarUrl.trim();
      const participantPayload = {
        fullName: profFullName.trim(),
        school: profSchool.trim(),
        major: profMajor.trim(),
        division: profDivision,
        batchPeriod: profBatch,
        roleTitle: profRoleTitle.trim() || 'Peserta PKL',
        status: profStatus,
        bio: profBio.trim(),
        quote: profQuote.trim() || undefined,
        skills: skills.length > 0 ? skills : ['Dokumentasi PKL'],
        avatarUrl: nextAvatar || undefined,
        githubUrl: profGithubUrl.trim() || undefined,
        linkedinUrl: profLinkedinUrl.trim() || undefined,
        portfolioUrl: profPortfolioUrl.trim() || undefined,
        isPublic: profIsPublic,
      };

      if (isDemoMode && demoSession) {
        const updatedSession: DemoSession = {
          ...demoSession,
          displayName: profFullName.trim(),
          school: profSchool.trim(),
          batchPeriod: profBatch,
          avatarUrl: nextAvatar || undefined,
        };
        saveDemoSession(updatedSession);
        onProfileUpdated(demoSessionToUserProfile(updatedSession));
        const savedPublic = upsertDemoParticipantProfile(updatedSession, participantPayload);
        onParticipantProfileUpdated?.(savedPublic);
      } else if (firebaseUser) {
        const updatedAccount = await ensureUserProfile(firebaseUser, {
          displayName: profFullName.trim(),
          school: profSchool.trim(),
          batchPeriod: profBatch,
          avatarUrl: nextAvatar,
        });
        onProfileUpdated(updatedAccount);

        const savedPublic = await upsertMyParticipantProfile(firebaseUser, participantPayload);
        onParticipantProfileUpdated?.(savedPublic);
      }

      showToast('Profil pengguna berhasil diperbarui!', 'success');
    } catch {
      setProfileFormError('Gagal menyimpan profil pengguna. Periksa kembali isian Anda.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleDemoLogin = () => {
    const session = createQuickDemoSession({
      displayName: fullName.trim() || undefined,
      email: email.trim() || undefined,
      school: school.trim() || undefined,
      batchPeriod,
    });
    onDemoSignedIn?.(session);
    showToast(`Masuk Mode Demo sebagai ${session.displayName}!`, 'success');
    navigate('/submit');
  };

  const handleDemoAdminLogin = () => {
    const session = createQuickDemoAdminSession();
    onDemoSignedIn?.(session);
    showToast('Masuk Mode Demo sebagai Admin Clasnet!', 'success');
    navigate('/admin?tab=statistika');
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setShowEmailProviderGuide(false);
    setSuggestDemo(false);
    setSubmitting(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const profile = await ensureUserProfile(cred.user);
      onProfileUpdated(profile);
      showToast(`Selamat datang, ${profile?.displayName || cred.user.displayName || 'Peserta'}!`, 'success');
      navigate('/submit');
    } catch (err) {
      const mapped = mapFirebaseAuthError(err);
      setErrorMsg(mapped.message);
      setSuggestDemo(mapped.suggestDemo);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setShowEmailProviderGuide(false);
    setSuggestDemo(false);

    if (tab === 'register') {
      if (fullName.trim().length < 2 || school.trim().length < 2) {
        setErrorMsg('Nama lengkap dan asal sekolah/kampus wajib diisi.');
        return;
      }
      if (password.length < 6) {
        setErrorMsg('Kata sandi minimal 6 karakter.');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (tab === 'register') {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await updateProfile(cred.user, { displayName: fullName.trim() });
        try {
          window.sessionStorage.setItem(
            `clasnet_pending_profile_${cred.user.uid}`,
            JSON.stringify({
              displayName: fullName.trim(),
              school: school.trim(),
              batchPeriod,
            })
          );
        } catch {
          // Ignore storage fallback
        }
        await sendEmailVerification(cred.user);
        showToast(
          'Akun dibuat! Cek kotak masuk email Anda untuk verifikasi sebelum mengunggah karya.',
          'success'
        );
        navigate('/submit');
      } else {
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
        if (cred.user.emailVerified) {
          const profile = await ensureUserProfile(cred.user);
          onProfileUpdated(profile);
        }
        showToast('Berhasil masuk ke akun Anda.', 'success');
        navigate('/submit');
      }
    } catch (err) {
      const mapped = mapFirebaseAuthError(err);
      setErrorMsg(mapped.message);
      setShowEmailProviderGuide(mapped.needsEmailProviderHint);
      setSuggestDemo(mapped.suggestDemo);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    if (firebaseUser) {
      await signOut(auth);
      onProfileUpdated(null);
    }
    if (demoSession) {
      onDemoSignedOut?.();
    }
    showToast('Anda telah keluar dari akun.', 'info');
  };

  const inputClass =
    'mt-1.5 w-full rounded-md bg-[#EEF2F9] dark:bg-[#1A2235] px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] sp-input-inset focus:bg-[#FFFFFF] dark:focus:bg-[#121826] focus:outline-none focus:ring-2 focus:ring-[#252E78] dark:focus:ring-[#8CA4FF]';

  const activeEmail = firebaseUser?.email || demoSession?.email || '';
  const exportProfileSnapshot: ParticipantProfile = {
    uid: firebaseUser?.uid || demoSession?.uid || 'peserta',
    slug:
      myParticipantProfile?.slug ||
      (profFullName || 'peserta-pkl')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, ''),
    fullName: profFullName.trim() || 'Peserta PKL Clasnet',
    school: profSchool.trim() || 'SMK / Kampus Mitra Clasnet',
    major: profMajor.trim() || 'Rekayasa Perangkat Lunak',
    division: profDivision,
    batchPeriod: profBatch,
    roleTitle: profRoleTitle.trim() || 'Peserta PKL',
    status: profStatus,
    bio:
      profBio.trim() ||
      'Peserta Praktik Kerja Lapangan (Prakerin) yang aktif mendokumentasikan proyek teknis di Clasnet.',
    skills: profSkills
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    quote: profQuote.trim() || undefined,
    avatarUrl: profAvatarUrl.trim() || undefined,
    githubUrl: profGithubUrl.trim() || undefined,
    linkedinUrl: profLinkedinUrl.trim() || undefined,
    portfolioUrl: profPortfolioUrl.trim() || undefined,
    isPublic: profIsPublic,
  };

  return (
    <div
      className={`mx-auto px-4 py-6 sm:px-6 sm:py-10 space-y-6 sm:space-y-8 ${
        isSignedIn ? 'max-w-5xl' : 'max-w-2xl'
      }`}
    >
      <div className="border-b border-[#E2E8F0] dark:border-[#243047] pb-4 sm:pb-6">
        <p className="text-[11px] sm:text-xs font-mono font-medium text-[#C81E17] dark:text-[#F87171]">
          {isSignedIn
            ? 'Info Akun Saya · Profil Pengguna'
            : 'Akun Peserta · Beranda Upload Karya Pribadi'}
        </p>
        <h1 className="mt-1.5 sm:mt-2 font-display text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] sm:text-3xl">
          {isSignedIn ? 'Profil Pengguna & Akun Peserta PKL' : 'Masuk atau Daftar Akun Peserta PKL'}
        </h1>
        <p className="mt-1.5 sm:mt-2 text-xs sm:text-sm leading-relaxed text-[#475569] dark:text-[#CBD5E1] max-w-2xl">
          {isSignedIn
            ? 'Kelola foto profil, identitas peserta, biodata, keahlian, dan pengaturan tampilan profil publik Anda di portal Clasnet Prakerin.'
            : 'Peserta wajib masuk atau mendaftar terlebih dahulu untuk memiliki beranda upload karya sendiri, menyimpan dokumentasi proyek, dan menerbitkannya langsung ke katalog portal.'}
        </p>
      </div>

      {isSignedIn ? (
        <div className="space-y-6 sm:space-y-8">
          {/* Active Profile Header Card */}
          <div className="rounded-lg bg-[#FFFFFF] dark:bg-[#121826] p-4 sm:p-8 sp-shadow-heavy border border-[#E2E8F0] dark:border-[#243047]">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
              <div className="flex items-center gap-4 sm:gap-5 min-w-0">
                <ParticipantAvatar
                  name={profFullName || 'Peserta PKL'}
                  avatarUrl={profAvatarUrl}
                  division={profDivision}
                  sizeClass="h-20 w-20"
                  textClass="text-xl"
                  roundedClass="rounded-xl"
                />
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-mono font-medium text-[#15803D] dark:text-[#4ADE80]">
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>
                        {isAdmin
                          ? isDemoMode
                            ? 'Sesi Mode Demo Admin Aktif'
                            : 'Sesi Admin Clasnet Aktif'
                          : isDemoMode
                            ? 'Sesi Mode Demo Aktif (Lokal)'
                            : 'Sesi Akun Aktif'}
                      </span>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#252E78] dark:text-[#8CA4FF]">
                      {myWorksCount} Karya Terbit
                    </span>
                  </div>
                  <h2 className="font-display text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                    {profFullName || 'Peserta PKL'}
                  </h2>
                  <p className="text-sm text-[#475569] dark:text-[#CBD5E1] truncate">
                    {activeEmail}
                    {profSchool ? ` · ${profSchool}` : ''}
                    {profBatch ? ` · Tahun ${profBatch}` : ''}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                {isAdmin ? (
                  <Link
                    to="/admin?tab=statistika"
                    className="inline-flex items-center gap-2 rounded-full bg-[#252E78] px-5 py-2.5 text-xs font-bold uppercase tracking-[1.3px] text-[#FFFFFF] hover:bg-[#1D2460] transition-colors"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    <span>Buka Statistika Admin</span>
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/submit"
                      className="inline-flex items-center gap-2 rounded-full bg-[#D9231B] px-5 py-2.5 text-xs font-bold uppercase tracking-[1.3px] text-[#FFFFFF] hover:bg-[#BE1E17] transition-colors"
                    >
                      <span>Upload Karya</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => setPdfModalOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#252E78] px-4 py-2.5 text-xs font-bold uppercase tracking-[1.2px] text-[#FFFFFF] hover:bg-[#1D2460] transition-colors"
                    >
                      <FileDown className="h-3.5 w-3.5" />
                      <span>Download Portofolio PDF</span>
                    </button>
                    {myParticipantProfile?.isPublic && (
                      <Link
                        to={`/peserta/${myParticipantProfile.slug}`}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#252E78]/35 dark:border-[#4C64E8]/50 bg-[#FFFFFF] dark:bg-[#121826] px-4 py-2.5 text-xs font-bold uppercase tracking-[1.2px] text-[#252E78] dark:text-[#8CA4FF] hover:bg-[#EEF2F9] dark:hover:bg-[#1A2235] transition-colors"
                      >
                        <span>Lihat Profil Publik</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                    )}
                  </>
                )}
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#FECDD3] dark:border-[#9F1239] bg-[#FFF1F2] dark:bg-[#4C0519]/30 px-4 py-2.5 text-xs font-bold uppercase tracking-[1.2px] text-[#BE123C] dark:text-[#FB7185] hover:bg-[#FFE4E6] dark:hover:bg-[#4C0519]/60 transition-colors"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Keluar</span>
                </button>
              </div>
            </div>
          </div>

          {/* Full Profile Editor */}
          <form
            onSubmit={handleSaveUserProfile}
            className="rounded-lg bg-[#FFFFFF] dark:bg-[#121826] border border-[#E2E8F0] dark:border-[#243047] p-4 sm:p-8 sp-shadow-card space-y-5 sm:space-y-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E8F0] dark:border-[#243047] pb-4">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  Pengaturan Foto & Biodata Pengguna
                </h2>
                <p className="text-xs text-[#475569] dark:text-[#CBD5E1] mt-1">
                  Foto dan informasi di bawah otomatis sinkron dengan profil Anda di direktori Peserta PKL.
                </p>
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] cursor-pointer">
                <input
                  type="checkbox"
                  checked={profIsPublic}
                  onChange={(e) => setProfIsPublic(e.target.checked)}
                  className="h-4 w-4 accent-[#D9231B]"
                />
                <span>Tampilkan di Direktori Peserta PKL</span>
              </label>
            </div>

            {profileFormError && (
              <div
                role="alert"
                className="rounded-md border border-[#FECDD3] dark:border-[#9F1239] bg-[#FFF1F2] dark:bg-[#4C0519]/40 px-4 py-3 text-sm text-[#BE123C] dark:text-[#FB7185]"
              >
                {profileFormError}
              </div>
            )}

            {/* Profile Photo Upload from Device */}
            <div className="rounded-lg bg-[#F8FAFC] dark:bg-[#161E2E] border border-[#E2E8F0] dark:border-[#243047] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <ParticipantAvatar
                  name={profFullName || 'Peserta PKL'}
                  avatarUrl={profAvatarUrl}
                  division={profDivision}
                  sizeClass="h-20 w-20"
                  textClass="text-xl"
                  roundedClass="rounded-xl"
                />
                <div className="space-y-1">
                  <p className="text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]">
                    Foto Profil Pengguna
                  </p>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    Unggah foto langsung dari perangkat (JPG, PNG, atau WebP). Jika kosong, portal menampilkan inisial otomatis.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={avatarUploading}
                  onClick={() => avatarInputRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-full bg-[#252E78] px-4 py-2 text-xs font-bold text-[#FFFFFF] hover:bg-[#1D2460] disabled:opacity-60 transition-colors"
                >
                  <Camera className="h-3.5 w-3.5" />
                  <span>
                    {avatarUploading
                      ? 'Memproses...'
                      : profAvatarUrl
                        ? 'Ganti Foto Profil'
                        : 'Upload Foto Profil'}
                  </span>
                </button>
                {profAvatarUrl && (
                  <button
                    type="button"
                    onClick={() => setProfAvatarUrl('')}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#FECDD3] dark:border-[#9F1239] bg-[#FFFFFF] dark:bg-[#121826] px-3.5 py-2 text-xs font-bold text-[#BE123C] dark:text-[#FB7185] hover:bg-[#FFF1F2] dark:hover:bg-[#4C0519]/40 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Hapus Foto</span>
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="prof-fullname"
                  className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]"
                >
                  Nama Lengkap <span className="text-[#BE123C] dark:text-[#FB7185]">*</span>
                </label>
                <input
                  id="prof-fullname"
                  type="text"
                  required
                  value={profFullName}
                  onChange={(e) => setProfFullName(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label
                  htmlFor="prof-role"
                  className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]"
                >
                  Peran / Minat Teknis <span className="text-[#BE123C] dark:text-[#FB7185]">*</span>
                </label>
                <input
                  id="prof-role"
                  type="text"
                  required
                  value={profRoleTitle}
                  onChange={(e) => setProfRoleTitle(e.target.value)}
                  placeholder="Frontend Developer / Network Engineer"
                  className={inputClass}
                />
              </div>
              <div>
                <label
                  htmlFor="prof-status"
                  className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]"
                >
                  Status PKL
                </label>
                <select
                  id="prof-status"
                  value={profStatus}
                  onChange={(e) => setProfStatus(e.target.value as ParticipantStatus)}
                  className={inputClass}
                >
                  <option value="Peserta Aktif">Peserta Aktif</option>
                  <option value="Alumni">Alumni</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
              <div className="sm:col-span-2">
                <label
                  htmlFor="prof-school"
                  className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]"
                >
                  Asal Sekolah / Kampus <span className="text-[#BE123C] dark:text-[#FB7185]">*</span>
                </label>
                <input
                  id="prof-school"
                  type="text"
                  required
                  value={profSchool}
                  onChange={(e) => setProfSchool(e.target.value)}
                  placeholder="SMK Negeri 1 Bawang"
                  className={inputClass}
                />
              </div>
              <div>
                <label
                  htmlFor="prof-major"
                  className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]"
                >
                  Jurusan / Prodi <span className="text-[#BE123C] dark:text-[#FB7185]">*</span>
                </label>
                <input
                  id="prof-major"
                  type="text"
                  required
                  value={profMajor}
                  onChange={(e) => setProfMajor(e.target.value)}
                  placeholder="TKJ / RPL / Elektro"
                  className={inputClass}
                />
              </div>
              <div>
                <label
                  htmlFor="prof-batch"
                  className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]"
                >
                  Tahun Angkatan
                </label>
                <select
                  id="prof-batch"
                  value={profBatch}
                  onChange={(e) => setProfBatch(e.target.value)}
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
                  htmlFor="prof-division"
                  className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]"
                >
                  Divisi / Bidang Jurusan
                </label>
                <select
                  id="prof-division"
                  value={profDivision}
                  onChange={(e) => setProfDivision(e.target.value as Division)}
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
                  htmlFor="prof-skills"
                  className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]"
                >
                  Keahlian (pisahkan koma)
                </label>
                <input
                  id="prof-skills"
                  type="text"
                  value={profSkills}
                  onChange={(e) => setProfSkills(e.target.value)}
                  placeholder="MikroTik, React, IoT, Desain Grafis"
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="prof-bio"
                  className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]"
                >
                  Cerita / Bio Singkat Selama PKL <span className="text-[#BE123C] dark:text-[#FB7185]">*</span>
                </label>
                <textarea
                  id="prof-bio"
                  rows={3}
                  required
                  value={profBio}
                  onChange={(e) => setProfBio(e.target.value)}
                  placeholder="Ceritakan fokus proyek, hal baru yang dipelajari, dan peran Anda selama PKL di Clasnet."
                  className={inputClass}
                />
              </div>
              <div>
                <label
                  htmlFor="prof-quote"
                  className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]"
                >
                  Kesan & Pesan (Opsional)
                </label>
                <textarea
                  id="prof-quote"
                  rows={3}
                  value={profQuote}
                  onChange={(e) => setProfQuote(e.target.value)}
                  placeholder="Satu kalimat kesan berharga selama menjalani Prakerin di Clasnet..."
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="prof-github"
                  className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]"
                >
                  GitHub URL (Opsional)
                </label>
                <input
                  id="prof-github"
                  type="url"
                  value={profGithubUrl}
                  onChange={(e) => setProfGithubUrl(e.target.value)}
                  placeholder="https://github.com/..."
                  className={inputClass}
                />
              </div>
              <div>
                <label
                  htmlFor="prof-linkedin"
                  className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]"
                >
                  LinkedIn URL (Opsional)
                </label>
                <input
                  id="prof-linkedin"
                  type="url"
                  value={profLinkedinUrl}
                  onChange={(e) => setProfLinkedinUrl(e.target.value)}
                  placeholder="https://linkedin.com/in/..."
                  className={inputClass}
                />
              </div>
              <div>
                <label
                  htmlFor="prof-portfolio"
                  className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]"
                >
                  Portofolio URL (Opsional)
                </label>
                <input
                  id="prof-portfolio"
                  type="url"
                  value={profPortfolioUrl}
                  onChange={(e) => setProfPortfolioUrl(e.target.value)}
                  placeholder="https://..."
                  className={inputClass}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#E2E8F0] dark:border-[#243047]">
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                Email akun: <span className="font-mono text-[#0F172A] dark:text-[#F8FAFC]">{activeEmail}</span> (hanya tampil untuk Anda)
              </p>
              <button
                type="submit"
                disabled={savingProfile || avatarUploading}
                className="inline-flex items-center gap-2 rounded-full bg-[#D9231B] px-6 py-2.5 text-xs font-bold uppercase tracking-[1.3px] text-[#FFFFFF] hover:bg-[#BE1E17] disabled:opacity-60 transition-colors"
              >
                <Save className="h-4 w-4" />
                <span>{savingProfile ? 'Menyimpan...' : 'Simpan Perubahan Profil'}</span>
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div className="rounded-lg bg-[#FFFFFF] dark:bg-[#121826] border border-[#E2E8F0] dark:border-[#243047] p-4 sm:p-8 sp-shadow-heavy">
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={handleDemoLogin}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#252E78] px-5 py-3 text-xs font-bold uppercase tracking-[1.1px] text-[#FFFFFF] shadow-xs hover:bg-[#1D2460] transition-colors"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>Mode Demo Peserta</span>
                </button>

                <button
                  type="button"
                  onClick={handleDemoAdminLogin}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#0F172A] dark:bg-[#1E293B] border border-[#334155] px-5 py-3 text-xs font-bold uppercase tracking-[1.1px] text-[#FFFFFF] shadow-xs hover:bg-[#1E293B] dark:hover:bg-[#334155] transition-colors"
                >
                  <ShieldCheck className="h-4 w-4 text-[#F87171]" />
                  <span>Mode Demo Admin</span>
                </button>
              </div>

              <button
                type="button"
                disabled={submitting}
                onClick={handleGoogleSignIn}
                className="w-full inline-flex items-center justify-center gap-3 rounded-full bg-[#FFFFFF] dark:bg-[#1A2235] border border-[#CBD5E1] dark:border-[#334155] px-6 py-3 text-xs font-bold uppercase tracking-[1.2px] text-[#0F172A] dark:text-[#F8FAFC] shadow-xs hover:bg-[#EEF2F9] dark:hover:bg-[#232E47] disabled:opacity-60 transition-colors"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
                <span>Lanjutkan dengan Google</span>
              </button>
            </div>

            <div className="my-6 flex items-center gap-3">
              <div className="h-px flex-1 bg-[#E2E8F0] dark:bg-[#243047]" />
              <span className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">atau gunakan email</span>
              <div className="h-px flex-1 bg-[#E2E8F0] dark:bg-[#243047]" />
            </div>

            <div className="grid grid-cols-2 sm:flex items-center gap-2 border-b border-[#E2E8F0] dark:border-[#243047] pb-4" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'login'}
                onClick={() => {
                  setTab('login');
                  setErrorMsg('');
                }}
                className={`inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-full px-3 sm:px-5 py-2.5 sm:py-2 text-[11px] sm:text-xs font-bold uppercase tracking-[1px] sm:tracking-[1.2px] transition-colors ${
                  tab === 'login'
                    ? 'bg-[#D9231B] text-[#FFFFFF]'
                    : 'bg-[#EEF2F9] dark:bg-[#1A2235] text-[#334155] dark:text-[#CBD5E1] hover:bg-[#E5ECF8] dark:hover:bg-[#232E47]'
                }`}
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Masuk Akun</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'register'}
                onClick={() => {
                  setTab('register');
                  setErrorMsg('');
                }}
                className={`inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-full px-3 sm:px-5 py-2.5 sm:py-2 text-[11px] sm:text-xs font-bold uppercase tracking-[1px] sm:tracking-[1.2px] transition-colors ${
                  tab === 'register'
                    ? 'bg-[#D9231B] text-[#FFFFFF]'
                    : 'bg-[#EEF2F9] dark:bg-[#1A2235] text-[#334155] dark:text-[#CBD5E1] hover:bg-[#E5ECF8] dark:hover:bg-[#232E47]'
                }`}
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>Daftar Baru</span>
              </button>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="mt-4 rounded-md border border-[#FECDD3] dark:border-[#9F1239] bg-[#FFF1F2] dark:bg-[#4C0519]/40 p-4 text-xs leading-relaxed text-[#BE123C] dark:text-[#FB7185] space-y-2.5"
              >
                <p>{errorMsg}</p>
                {showEmailProviderGuide && (
                  <p className="text-[#334155] dark:text-[#CBD5E1]">
                    Langkah aktivasi: Buka <strong>Firebase Console</strong> → pilih proyek Anda → <strong>Authentication</strong> → tab <strong>Sign-in method</strong> → klik <strong>Add new provider</strong> → aktifkan <strong>Email/Password</strong> → Save.
                  </p>
                )}
                {suggestDemo && (
                  <button
                    type="button"
                    onClick={handleDemoLogin}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#252E78] px-4 py-2 text-[11px] font-bold uppercase tracking-[1px] text-[#FFFFFF] hover:bg-[#1D2460] transition-colors"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Gunakan Mode Demo Sekarang</span>
                  </button>
                )}
              </div>
            )}

            <form onSubmit={handleEmailAuth} className="mt-5 space-y-4">
              {tab === 'register' && (
                <>
                  <div>
                    <label
                      htmlFor="auth-fullname"
                      className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]"
                    >
                      Nama Lengkap <span className="text-[#BE123C] dark:text-[#FB7185]">*</span>
                    </label>
                    <input
                      id="auth-fullname"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Contoh: Raka Pratama"
                      className={inputClass}
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="auth-school"
                        className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]"
                      >
                        Asal Sekolah / Kampus <span className="text-[#BE123C] dark:text-[#FB7185]">*</span>
                      </label>
                      <input
                        id="auth-school"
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
                        htmlFor="auth-batch"
                        className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]"
                      >
                        Tahun Angkatan
                      </label>
                      <select
                        id="auth-batch"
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
                </>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]"
                >
                  Alamat Email <span className="text-[#BE123C] dark:text-[#FB7185]">*</span>
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="peserta@sekolah.sch.id"
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-bold uppercase tracking-[1px] text-[#334155] dark:text-[#CBD5E1]"
                >
                  Kata Sandi <span className="text-[#BE123C] dark:text-[#FB7185]">*</span>
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className={inputClass}
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#D9231B] px-6 py-3 text-xs font-bold uppercase tracking-[1.4px] text-[#FFFFFF] hover:bg-[#BE1E17] disabled:opacity-60 transition-colors"
              >
                <Mail className="h-4 w-4" />
                <span>
                  {submitting
                    ? 'Memproses...'
                    : tab === 'register'
                      ? 'Daftar & Buat Beranda Saya'
                      : 'Masuk ke Beranda Saya'}
                </span>
              </button>
            </form>
        </div>
      )}
      <PortfolioDownloadModal
        open={pdfModalOpen}
        onClose={() => setPdfModalOpen(false)}
        profile={exportProfileSnapshot}
        works={myWorks}
        programInfo={programInfo}
      />
    </div>
  );
}

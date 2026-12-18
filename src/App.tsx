/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { LoadingSplash } from './components/LoadingSplash';
import { PesertaHubLayout } from './components/PesertaHubLayout';
import { ToastProvider } from './components/Toast';
import { MOCK_PARTICIPANT_PROFILES } from './data/mockProfiles';
import {
  loadDemoProgramInfo,
  recordVisitLocallyAndRemote,
} from './lib/demoAdmin';
import {
  clearDemoSession,
  DemoSession,
  demoSessionToUserProfile,
  loadDemoProfiles,
  loadDemoSession,
  loadDemoWorks,
} from './lib/demoAuth';
import { getSampleWorks } from './lib/demoStore';
import { auth } from './lib/firebase';
import {
  checkIsAdminUser,
  fetchProgramInfoCloud,
} from './lib/firebaseAdmin';
import {
  fetchPublicParticipantProfiles,
  loadMyParticipantProfile,
} from './lib/firebaseProfiles';
import {
  ensureUserProfile,
  fetchPublishedCloudWorks,
  subscribeMyCloudWorks,
} from './lib/firebaseWorks';
import { RouterProvider, useRouter } from './lib/router';
import { ThemeProvider } from './lib/theme';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { BatchDirectoryPage } from './pages/BatchDirectoryPage';
import { CatalogPage } from './pages/CatalogPage';
import { HomePage } from './pages/HomePage';
import { InfoPrakerinPage } from './pages/InfoPrakerinPage';
import { LoginPage } from './pages/LoginPage';
import { ParticipantDetailPage } from './pages/ParticipantDetailPage';
import { ParticipantsPage } from './pages/ParticipantsPage';
import { SubmitWorkPage } from './pages/SubmitWorkPage';
import { WorkDetailPage } from './pages/WorkDetailPage';
import {
  ParticipantProfile,
  PrakerinProgramInfo,
  UserProfile,
  Work,
} from './types/prakerin';

function mergeWorksLists(...lists: Work[][]): Work[] {
  const map = new Map<string, Work>();
  for (const list of lists) {
    for (const item of list) {
      if (!map.has(item.id)) {
        map.set(item.id, item);
      }
    }
  }
  return Array.from(map.values());
}

function mergeProfilesLists(...lists: ParticipantProfile[][]): ParticipantProfile[] {
  const map = new Map<string, ParticipantProfile>();
  for (const list of lists) {
    for (const item of list) {
      if (!map.has(item.uid)) {
        map.set(item.uid, item);
      }
    }
  }
  return Array.from(map.values());
}

function safeDecodeUriComponent(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

function PortalRoutes() {
  const { pathname } = useRouter();
  const normalizedPath = useMemo(() => {
    if (!pathname || pathname === '/') return '/';
    return pathname.replace(/\/+$/, '') || '/';
  }, [pathname]);
  const sampleWorks = useMemo(() => getSampleWorks(), []);

  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [myParticipantProfile, setMyParticipantProfile] = useState<ParticipantProfile | null>(null);

  const [demoSession, setDemoSession] = useState<DemoSession | null>(() => loadDemoSession());
  const [demoWorks, setDemoWorks] = useState<Work[]>(() => loadDemoWorks());
  const [demoProfiles, setDemoProfiles] = useState<ParticipantProfile[]>(() => loadDemoProfiles());

  const [cloudPublishedWorks, setCloudPublishedWorks] = useState<Work[]>([]);
  const [myCloudWorks, setMyCloudWorks] = useState<Work[]>([]);
  const [cloudParticipantProfiles, setCloudParticipantProfiles] = useState<ParticipantProfile[]>([]);
  const [isFirebaseAdmin, setIsFirebaseAdmin] = useState(false);
  const [programInfo, setProgramInfo] = useState<PrakerinProgramInfo>(() => loadDemoProgramInfo());

  const loadCloudData = useCallback(async () => {
    try {
      const [pubWorks, pubProfiles, cloudInfo] = await Promise.all([
        fetchPublishedCloudWorks(),
        fetchPublicParticipantProfiles(),
        fetchProgramInfoCloud(),
      ]);
      setCloudPublishedWorks(pubWorks);
      setCloudParticipantProfiles(pubProfiles);
      if (cloudInfo) {
        setProgramInfo(cloudInfo);
      }
    } catch (err) {
      console.error('Failed loading published cloud data:', err);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);

      if (user && user.emailVerified) {
        let pendingMeta: { displayName?: string; school?: string; batchPeriod?: string } | undefined;
        try {
          const raw = window.sessionStorage.getItem(`clasnet_pending_profile_${user.uid}`);
          if (raw) pendingMeta = JSON.parse(raw);
        } catch {
          // ignore
        }
        try {
          const [profile, publicProfile, adminFlag] = await Promise.all([
            ensureUserProfile(user, pendingMeta),
            loadMyParticipantProfile(user.uid),
            checkIsAdminUser(user),
          ]);
          setUserProfile(profile);
          setMyParticipantProfile(publicProfile);
          setIsFirebaseAdmin(adminFlag);
          if (pendingMeta) {
            window.sessionStorage.removeItem(`clasnet_pending_profile_${user.uid}`);
          }
        } catch (err) {
          console.error('Error loading user profile:', err);
        }
      } else {
        setUserProfile(null);
        setMyParticipantProfile(null);
        setIsFirebaseAdmin(false);
      }

      void loadCloudData();
    });
    return () => unsub();
  }, [loadCloudData]);

  // Live subscription to user's own uploaded works (gated on authReady + verified user)
  const verifiedUid = firebaseUser?.emailVerified ? firebaseUser.uid : null;
  useEffect(() => {
    if (!authReady || !verifiedUid) {
      setMyCloudWorks([]);
      return;
    }
    const unsub = subscribeMyCloudWorks(verifiedUid, (items) => {
      setMyCloudWorks(items);
    });
    return () => unsub();
  }, [authReady, verifiedUid]);

  const isDemoActive = Boolean(demoSession && !firebaseUser);
  const isDemoAdmin = Boolean(isDemoActive && demoSession?.role === 'admin');
  const isAdmin = Boolean(isFirebaseAdmin || isDemoAdmin);

  useEffect(() => {
    recordVisitLocallyAndRemote(normalizedPath);
  }, [normalizedPath]);

  const activeUserProfile = useMemo<UserProfile | null>(() => {
    if (firebaseUser) return userProfile;
    if (demoSession) return demoSessionToUserProfile(demoSession);
    return null;
  }, [firebaseUser, userProfile, demoSession]);

  const activeParticipantProfile = useMemo<ParticipantProfile | null>(() => {
    if (firebaseUser) return myParticipantProfile;
    if (demoSession) {
      return demoProfiles.find((p) => p.uid === demoSession.uid) || null;
    }
    return null;
  }, [firebaseUser, myParticipantProfile, demoSession, demoProfiles]);

  const myActiveWorks = useMemo(() => {
    if (isDemoActive && demoSession) {
      return demoWorks.filter((w) => w.submittedByUserId === demoSession.uid);
    }
    return myCloudWorks;
  }, [isDemoActive, demoSession, demoWorks, myCloudWorks]);

  const publicWorks = useMemo(
    () => mergeWorksLists(demoWorks, cloudPublishedWorks, sampleWorks),
    [demoWorks, cloudPublishedWorks, sampleWorks]
  );

  const detailWorks = useMemo(
    () => mergeWorksLists(demoWorks, myCloudWorks, cloudPublishedWorks, sampleWorks),
    [demoWorks, myCloudWorks, cloudPublishedWorks, sampleWorks]
  );

  const publicProfiles = useMemo(
    () =>
      mergeProfilesLists(
        demoProfiles.filter((p) => p.isPublic),
        cloudParticipantProfiles,
        MOCK_PARTICIPANT_PROFILES
      ),
    [demoProfiles, cloudParticipantProfiles]
  );

  const detailProfiles = useMemo(
    () =>
      mergeProfilesLists(
        activeParticipantProfile ? [activeParticipantProfile] : [],
        demoProfiles,
        cloudParticipantProfiles,
        MOCK_PARTICIPANT_PROFILES
      ),
    [activeParticipantProfile, demoProfiles, cloudParticipantProfiles]
  );

  const renderPage = () => {
    if (normalizedPath === '/') {
      return <HomePage works={publicWorks} profiles={publicProfiles} />;
    }
    if (normalizedPath === '/karya') {
      return <CatalogPage works={publicWorks} />;
    }
    if (normalizedPath.startsWith('/karya/')) {
      const slug = safeDecodeUriComponent(normalizedPath.slice('/karya/'.length));
      return <WorkDetailPage slug={slug} works={detailWorks} profiles={publicProfiles} />;
    }
    if (normalizedPath === '/peserta') {
      return (
        <PesertaHubLayout activeTab="peserta">
          <ParticipantsPage
            profiles={publicProfiles}
            works={publicWorks}
            isSignedIn={Boolean(firebaseUser?.emailVerified || demoSession)}
          />
        </PesertaHubLayout>
      );
    }
    if (normalizedPath.startsWith('/peserta/')) {
      const slug = safeDecodeUriComponent(normalizedPath.slice('/peserta/'.length));
      return (
        <ParticipantDetailPage
          slug={slug}
          profiles={detailProfiles}
          works={detailWorks}
          currentUserUid={firebaseUser?.uid || demoSession?.uid}
          programInfo={programInfo}
        />
      );
    }
    if (normalizedPath === '/tahun' || normalizedPath === '/batch') {
      return (
        <PesertaHubLayout activeTab="tahun">
          <BatchDirectoryPage works={publicWorks} profiles={publicProfiles} />
        </PesertaHubLayout>
      );
    }
    if (normalizedPath.startsWith('/tahun/')) {
      const period = safeDecodeUriComponent(normalizedPath.slice('/tahun/'.length));
      return (
        <PesertaHubLayout activeTab="tahun">
          <BatchDirectoryPage period={period} works={publicWorks} profiles={publicProfiles} />
        </PesertaHubLayout>
      );
    }
    if (normalizedPath.startsWith('/batch/')) {
      const period = safeDecodeUriComponent(normalizedPath.slice('/batch/'.length));
      return (
        <PesertaHubLayout activeTab="tahun">
          <BatchDirectoryPage period={period} works={publicWorks} profiles={publicProfiles} />
        </PesertaHubLayout>
      );
    }
    if (normalizedPath === '/info-prakerin') {
      return (
        <PesertaHubLayout activeTab="info-prakerin">
          <InfoPrakerinPage programInfo={programInfo} isAdmin={isAdmin} />
        </PesertaHubLayout>
      );
    }
    if (normalizedPath === '/admin') {
      return (
        <AdminDashboardPage
          isAdmin={isAdmin}
          isDemoAdmin={isDemoAdmin}
          firebaseUser={firebaseUser}
          programInfo={programInfo}
          onProgramInfoUpdated={(next) => setProgramInfo(next)}
        />
      );
    }
    if (normalizedPath === '/submit') {
      return (
        <SubmitWorkPage
          authReady={authReady}
          firebaseUser={firebaseUser}
          demoSession={isDemoActive ? demoSession : null}
          userProfile={activeUserProfile}
          myParticipantProfile={activeParticipantProfile}
          myWorks={myActiveWorks}
          programInfo={programInfo}
          onDemoSignedIn={(session) => {
            setDemoSession(session);
          }}
          onProfileUpdated={(prof) => {
            if (isDemoActive && prof) {
              setDemoSession({
                uid: prof.uid,
                displayName: prof.displayName,
                email: prof.email,
                school: prof.school,
                batchPeriod: prof.batchPeriod,
                avatarUrl: prof.avatarUrl,
                role: demoSession?.role || prof.role,
              });
            } else {
              setUserProfile(prof);
            }
          }}
          onParticipantProfileUpdated={(saved) => {
            if (isDemoActive) {
              setDemoProfiles(loadDemoProfiles());
              return;
            }
            setMyParticipantProfile(saved);
            if (saved.isPublic) {
              setCloudParticipantProfiles((prev) =>
                mergeProfilesLists([saved], prev.filter((p) => p.uid !== saved.uid))
              );
            } else {
              setCloudParticipantProfiles((prev) => prev.filter((p) => p.uid !== saved.uid));
            }
          }}
          onWorkCreated={(created) => {
            if (isDemoActive) {
              setDemoWorks(loadDemoWorks());
              return;
            }
            setMyCloudWorks((prev) => mergeWorksLists([created], prev));
            setCloudPublishedWorks((prev) => mergeWorksLists([created], prev));
          }}
          onWorkUpdated={() => {
            if (isDemoActive) {
              setDemoWorks(loadDemoWorks());
              return;
            }
            void loadCloudData();
          }}
          onWorkDeleted={(workId) => {
            if (isDemoActive) {
              setDemoWorks(loadDemoWorks());
              return;
            }
            setMyCloudWorks((prev) => prev.filter((w) => w.id !== workId));
            setCloudPublishedWorks((prev) => prev.filter((w) => w.id !== workId));
          }}
        />
      );
    }
    if (normalizedPath === '/login' || normalizedPath === '/register' || normalizedPath === '/akun') {
      return (
        <LoginPage
          firebaseUser={firebaseUser}
          demoSession={isDemoActive ? demoSession : null}
          userProfile={activeUserProfile}
          myParticipantProfile={activeParticipantProfile}
          myWorks={myActiveWorks}
          myWorksCount={myActiveWorks.length}
          isAdmin={isAdmin}
          programInfo={programInfo}
          onProfileUpdated={(prof) => {
            if (isDemoActive && prof) {
              setDemoSession({
                uid: prof.uid,
                displayName: prof.displayName,
                email: prof.email,
                school: prof.school,
                batchPeriod: prof.batchPeriod,
                avatarUrl: prof.avatarUrl,
                role: demoSession?.role || prof.role,
              });
            } else {
              setUserProfile(prof);
            }
          }}
          onParticipantProfileUpdated={(saved) => {
            if (isDemoActive) {
              setDemoProfiles(loadDemoProfiles());
              return;
            }
            setMyParticipantProfile(saved);
            if (saved.isPublic) {
              setCloudParticipantProfiles((prev) =>
                mergeProfilesLists([saved], prev.filter((p) => p.uid !== saved.uid))
              );
            } else {
              setCloudParticipantProfiles((prev) => prev.filter((p) => p.uid !== saved.uid));
            }
          }}
          onDemoSignedIn={(session) => {
            setDemoSession(session);
          }}
          onDemoSignedOut={() => {
            clearDemoSession();
            setDemoSession(null);
          }}
        />
      );
    }
    return <HomePage works={publicWorks} profiles={publicProfiles} />;
  };

  return (
    <>
      <LoadingSplash ready={authReady} />
      <Layout
        firebaseUser={firebaseUser}
        demoSession={isDemoActive ? demoSession : null}
        userProfile={activeUserProfile}
        myParticipantProfile={activeParticipantProfile}
        isAdmin={isAdmin}
        programInfo={programInfo}
        onSignedOut={() => {
          clearDemoSession();
          setDemoSession(null);
          setUserProfile(null);
          setMyParticipantProfile(null);
          setIsFirebaseAdmin(false);
          setMyCloudWorks([]);
        }}
      >
        {renderPage()}
      </Layout>
    </>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <ErrorBoundary>
        <RouterProvider>
          <ToastProvider>
            <PortalRoutes />
          </ToastProvider>
        </RouterProvider>
      </ErrorBoundary>
    </ThemeProvider>
  );
}

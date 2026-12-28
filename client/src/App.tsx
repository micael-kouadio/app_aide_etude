import React, { useState, useEffect, useMemo } from 'react';
import { Navbar } from './components/Navbar.tsx';
import { Sidebar, type TabType } from './components/Sidebar.tsx';
import { DashboardView } from './components/DashboardView.tsx';
import { UEDetailView } from './components/UEDetailView.tsx';
import { SimulatorView } from './components/SimulatorView.tsx';
import { GoalsView } from './components/GoalsView.tsx';
import { DiagnosticView } from './components/DiagnosticView.tsx';
import { ProfileView } from './components/ProfileView.tsx';
import { AddGradeModal } from './components/AddGradeModal.tsx';
import { AuthModal } from './components/AuthModal.tsx';
import {
  IS_STATIC_MODE,
  getCurrentUser,
  loadUserSemesters,
  saveEvaluationOfflineFirst,
  deleteEvaluationOfflineFirst,
  updateECUESettingsOfflineFirst,
  flushSyncQueue,
  removeAuthToken,
  resetSemesterToOfficial,
  createLocalProfile,
  updateLocalProfile,
} from './api/clientApi.ts';
import { localDb } from './db/indexedDb.ts';
import { computeSemesterStats, generateDiagnosticAlerts } from '../../shared/src/academicEngine.ts';
import type { Semester, User } from '../../shared/src/types.ts';
import { fireConfetti } from './utils/confetti.ts';

export const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isAddGradeOpen, setIsAddGradeOpen] = useState(false);
  const [preselectedEcueId, setPreselectedEcueId] = useState<string | undefined>(undefined);
  const [currentTab, setCurrentTab] = useState<TabType>('dashboard');
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [activeSemesterId, setActiveSemesterId] = useState<string>('');
  const [selectedUEId, setSelectedUEId] = useState<string | null>(null);

  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [pendingSyncCount, setPendingSyncCount] = useState<number>(0);
  const [syncToast, setSyncToast] = useState<string | null>(null);

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('notepilot_theme');
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem('notepilot_theme', isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage error
    }
  }, [isDark]);

  const toggleTheme = () => setIsDark((prev) => !prev);

  const refreshPendingSyncCount = async () => {
    try {
      const count = await localDb.syncQueue.count();
      setPendingSyncCount(count);
    } catch {
      setPendingSyncCount(0);
    }
  };

  useEffect(() => {
    async function init() {
      const currentUser = await getCurrentUser();
      if (currentUser) {
        setUser(currentUser);
        const sems = await loadUserSemesters();
        if (sems.length > 0) {
          setSemesters(sems);
          setActiveSemesterId(sems[0].id);
        }
      } else {
        const localSems = await localDb.semesters.toArray();
        if (localSems.length > 0) {
          setSemesters(localSems);
          setActiveSemesterId(localSems[0].id);
          setUser({
            id: localSems[0].userId,
            email: 'etudiant@notepilot.local',
            fullName: 'Étudiant TS STIC',
            filiere: 'TS STIC',
            classe: 'TS STIC 1 A&B',
            createdAt: new Date().toISOString(),
          });
        } else {
          setIsAuthOpen(true);
        }
      }
      refreshPendingSyncCount();
    }
    init();

    const handleOnline = async () => {
      setIsOnline(true);
      if (IS_STATIC_MODE) {
        return;
      }
      const res = await flushSyncQueue(activeSemesterId);
      if (res.synced > 0) {
        setSyncToast(`Connexion rétablie : ${res.synced} note(s) synchronisée(s) !`);
        fireConfetti();
        setTimeout(() => setSyncToast(null), 4000);
      }
      refreshPendingSyncCount();
      const updatedSems = await loadUserSemesters();
      if (updatedSems.length > 0) {
        setSemesters(updatedSems);
      }
    };

    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [activeSemesterId]);

  const activeSemester = useMemo(() => {
    return semesters.find((s) => s.id === activeSemesterId) || semesters[0] || null;
  }, [semesters, activeSemesterId]);

  const semesterStats = useMemo(() => {
    if (!activeSemester) return null;
    return computeSemesterStats(activeSemester);
  }, [activeSemester]);

  const diagnosticAlerts = useMemo(() => {
    if (!semesterStats) return [];
    return generateDiagnosticAlerts(semesterStats);
  }, [semesterStats]);

  const handleManualSync = async () => {
    const res = await flushSyncQueue(activeSemesterId);
    if (res.synced > 0) {
      setSyncToast(`Synchronisation réussie : ${res.synced} action(s) appliquées.`);
      fireConfetti();
      setTimeout(() => setSyncToast(null), 3000);
      const sems = await loadUserSemesters();
      setSemesters(sems);
    } else {
      setSyncToast('Tout est déjà à jour !');
      setTimeout(() => setSyncToast(null), 2500);
    }
    refreshPendingSyncCount();
  };

  const handleLogout = async () => {
    removeAuthToken();
    if (!IS_STATIC_MODE) {
      await localDb.transaction('rw', localDb.user, localDb.semesters, localDb.syncQueue, async () => {
        await localDb.user.clear();
        await localDb.semesters.clear();
        await localDb.syncQueue.clear();
      });
      setSemesters([]);
      setActiveSemesterId('');
      setSelectedUEId(null);
      setPendingSyncCount(0);
    }
    setUser(null);
    setIsAuthOpen(true);
  };

  const handleAuthSuccess = (authenticatedUser: User, initialSem?: Semester) => {
    setUser(authenticatedUser);
    setIsAuthOpen(false);
    fireConfetti();
    if (initialSem) {
      setSemesters([initialSem]);
      setActiveSemesterId(initialSem.id);
    } else {
      loadUserSemesters().then((sems) => {
        setSemesters(sems);
        if (sems.length > 0) setActiveSemesterId(sems[0].id);
      });
    }
  };

  const handleContinueOffline = async () => {
    const { user: localUser, initialSemester } = await createLocalProfile({
      fullName: 'Étudiant TS STIC',
      email: 'etudiant@notepilot.local',
      filiere: 'TS STIC',
      classe: 'TS STIC 1 A&B',
    });
    const allSems = await localDb.semesters.toArray();
    const semsToUse = allSems.length > 0 ? allSems : [initialSemester];
    setUser(localUser);
    setSemesters(semsToUse);
    setActiveSemesterId(semsToUse[0].id);
    setIsAuthOpen(false);
    fireConfetti();
  };

  const handleSaveProfile = async (updates: {
    fullName: string;
    email: string;
    filiere: string;
    classe: string;
  }) => {
    const updatedUser = await updateLocalProfile(updates);
    if (updatedUser) {
      setUser(updatedUser);
    }
  };

  const handleRestoreBackup = async (restoredUser: User | null, restoredSemesters: Semester[]) => {
    let activeUser = restoredUser;
    if (!activeUser) {
      activeUser = await updateLocalProfile({});
    }
    setUser(activeUser);
    setSemesters(restoredSemesters);
    if (restoredSemesters.length > 0) {
      setActiveSemesterId(restoredSemesters[0].id);
    }
    setSelectedUEId(null);
    setIsAuthOpen(false);
    refreshPendingSyncCount();
    fireConfetti();
    setSyncToast('Sauvegarde restaurée avec succès !');
    setTimeout(() => setSyncToast(null), 3500);
  };

  const handleSaveEvaluation = async (evalData: any) => {
    if (!activeSemester) return;
    const updated = await saveEvaluationOfflineFirst(evalData, activeSemester.id);
    setSemesters((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
    refreshPendingSyncCount();
  };

  const handleDeleteEvaluation = async (evalId: string, ecueId: string) => {
    if (!activeSemester) return;
    const updated = await deleteEvaluationOfflineFirst(evalId, ecueId, activeSemester.id);
    setSemesters((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
    refreshPendingSyncCount();
  };

  const handleUpdateECUESettings = async (ecueId: string, data: any) => {
    if (!activeSemester) return;
    const updated = await updateECUESettingsOfflineFirst(ecueId, activeSemester.id, data);
    setSemesters((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
    refreshPendingSyncCount();
  };

  const handleResetSemester = async () => {
    if (!user) return;
    if (!window.confirm('Réinitialiser le semestre avec la maquette officielle S1 (MAG 11, TBO 12, CIN 13, BAE 14, PRO 15, LSH 16) ? Vos notes saisies seront effacées.')) {
      return;
    }
    const freshSem = await resetSemesterToOfficial(user.id);
    setSemesters([freshSem]);
    setActiveSemesterId(freshSem.id);
    setSelectedUEId(null);
    refreshPendingSyncCount();
    setSyncToast('Maquette officielle S1 appliquée !');
    setTimeout(() => setSyncToast(null), 3000);
  };

  const handleOpenAddGradeForECUE = (ecueId: string, ueId: string) => {
    setPreselectedEcueId(ecueId);
    setSelectedUEId(ueId);
    setIsAddGradeOpen(true);
  };

  const handleOpenGeneralAddGrade = () => {
    setPreselectedEcueId(undefined);
    setIsAddGradeOpen(true);
  };

  const semesterOptions = useMemo(() => {
    return semesters.map((s) => ({
      id: s.id,
      label: `${s.name} · ${s.academicYear}`,
    }));
  }, [semesters]);

  return (
    <div className="min-h-screen bg-surface text-on-surface font-body flex flex-col selection:bg-surface-elevated selection:text-primary">
      {/* Toast Notification */}
      {syncToast && (
        <div
          role="status"
          className="fixed top-4 right-4 z-50 nb-card bg-surface-elevated text-on-surface px-gutter-md py-gutter-sm rounded-md animate-surface-enter"
        >
          <p className="font-title text-body-md font-bold">{syncToast}</p>
        </div>
      )}

      {/* Desktop Sidebar */}
      <Sidebar
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        isOnline={isOnline}
        isDark={isDark}
        onToggleTheme={toggleTheme}
      />

      {/* Main Wrapper with desktop padding */}
      <div className="md:pl-60 min-h-screen flex flex-col pb-24 md:pb-8">
        {/* Topbar & Mobile Bottom Navigation */}
        <Navbar
          user={user}
          currentTab={currentTab}
          onSelectTab={setCurrentTab}
          isOnline={isOnline}
          pendingSyncCount={pendingSyncCount}
          onSyncNow={handleManualSync}
          onOpenAddGrade={handleOpenGeneralAddGrade}
          isDark={isDark}
          onToggleTheme={toggleTheme}
          semesterName={activeSemester ? `${activeSemester.name} · ${activeSemester.academicYear}` : undefined}
          semesterOptions={semesterOptions}
          activeSemesterId={activeSemesterId}
          onSelectSemester={setActiveSemesterId}
        />

        {/* Dynamic Content Views */}
        <main className="flex-1 w-full">
          {currentTab === 'dashboard' && (
            <DashboardView
              user={user}
              semester={activeSemester}
              stats={semesterStats}
              alerts={diagnosticAlerts}
              onOpenAddGrade={handleOpenGeneralAddGrade}
              onOpenSimulator={() => setCurrentTab('simulator')}
              onSelectUE={(ueId) => {
                setSelectedUEId(ueId);
                setCurrentTab('courses');
              }}
              onNavigateToGoals={() => setCurrentTab('goals')}
            />
          )}

          {currentTab === 'courses' && activeSemester && (
            <UEDetailView
              semester={activeSemester}
              selectedUEId={selectedUEId}
              onBackToDashboard={() => setCurrentTab('dashboard')}
              onOpenAddGradeForECUE={handleOpenAddGradeForECUE}
              onSaveEvaluation={handleSaveEvaluation}
              onDeleteEvaluation={handleDeleteEvaluation}
              onUpdateECUESettings={handleUpdateECUESettings}
            />
          )}

          {currentTab === 'simulator' && activeSemester && (
            <SimulatorView semester={activeSemester} />
          )}

          {currentTab === 'goals' && activeSemester && (
            <GoalsView
              semester={activeSemester}
              onUpdateECUESettings={handleUpdateECUESettings}
            />
          )}

          {currentTab === 'diagnosis' && (
            <DiagnosticView
              stats={semesterStats}
              alerts={diagnosticAlerts}
              onBackToDashboard={() => setCurrentTab('dashboard')}
              onOpenSimulator={() => setCurrentTab('simulator')}
            />
          )}

          {currentTab === 'settings' && (
            <ProfileView
              user={user}
              semesters={semesters}
              isOnline={isOnline}
              pendingSyncCount={pendingSyncCount}
              onSyncNow={handleManualSync}
              onLogout={handleLogout}
              onSaveProfile={handleSaveProfile}
              onRestoreBackup={handleRestoreBackup}
              onResetSemester={handleResetSemester}
              onBackToDashboard={() => setCurrentTab('dashboard')}
              isDark={isDark}
              onToggleTheme={toggleTheme}
            />
          )}
        </main>
      </div>

      {/* Add Grade Modal */}
      {activeSemester && (
        <AddGradeModal
          isOpen={isAddGradeOpen}
          onClose={() => setIsAddGradeOpen(false)}
          semester={activeSemester}
          defaultEcueId={preselectedEcueId}
          onSaveEvaluation={handleSaveEvaluation}
        />
      )}

      {/* Auth Modal */}
      <AuthModal
        isOpen={isAuthOpen}
        onSuccess={handleAuthSuccess}
        onContinueOffline={handleContinueOffline}
        onRestoreBackup={handleRestoreBackup}
      />
    </div>
  );
};
export default App;

import React, { useState, useEffect, useMemo } from 'react';
import { Navbar } from './components/Navbar.tsx';
import { Sidebar, type TabType } from './components/Sidebar.tsx';
import { DashboardView } from './components/DashboardView.tsx';
import { UEDetailView } from './components/UEDetailView.tsx';
import { SimulatorView } from './components/SimulatorView.tsx';
import { AuthModal } from './components/AuthModal.tsx';
import {
  getCurrentUser,
  loadUserSemesters,
  saveEvaluationOfflineFirst,
  deleteEvaluationOfflineFirst,
  updateECUESettingsOfflineFirst,
  flushSyncQueue,
  removeAuthToken,
} from './api/clientApi.ts';
import { localDb } from './db/indexedDb.ts';
import { createInitialTSSTIC1Semester } from '../../shared/src/seedData.ts';
import { computeSemesterStats, generateDiagnosticAlerts } from '../../shared/src/academicEngine.ts';
import type { Semester, User } from '../../shared/src/types.ts';
import { fireConfetti } from './utils/confetti.ts';
import { LayoutDashboard, BookOpen, Calculator, Activity } from 'lucide-react';

export const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [currentTab, setCurrentTab] = useState<TabType>('dashboard');
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [activeSemesterId, setActiveSemesterId] = useState<string>('');
  const [selectedUEId, setSelectedUEId] = useState<string | null>(null);

  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [pendingSyncCount, setPendingSyncCount] = useState<number>(0);
  const [syncToast, setSyncToast] = useState<string | null>(null);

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
        setIsAuthOpen(true);
      }
      refreshPendingSyncCount();
    }
    init();

    const handleOnline = async () => {
      setIsOnline(true);
      const res = await flushSyncQueue(activeSemesterId);
      if (res.synced > 0) {
        setSyncToast(`Connexion rétablie : ${res.synced} note(s) synchronisée(s) !`);
        fireConfetti();
        setTimeout(() => setSyncToast(null), 4000);
      }
      refreshPendingSyncCount();
      const updatedSems = await loadUserSemesters();
      setSemesters(updatedSems);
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
    }
    refreshPendingSyncCount();
  };

  const handleLogout = () => {
    removeAuthToken();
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
    const demoUser: User = {
      id: 'local-offline-user',
      email: 'offline@notepilot.local',
      fullName: 'Étudiant TS STIC',
      filiere: 'TS STIC',
      classe: 'TS STIC 1 A&B',
      createdAt: new Date().toISOString(),
    };
    const demoSem = createInitialTSSTIC1Semester(demoUser.id);
    await localDb.semesters.put(demoSem);
    setUser(demoUser);
    setSemesters([demoSem]);
    setActiveSemesterId(demoSem.id);
    setIsAuthOpen(false);
    fireConfetti();
  };

  const handleSaveEvaluation = async (evaluation: any) => {
    if (!activeSemester) return;
    const updatedSem = await saveEvaluationOfflineFirst(evaluation, activeSemester.id);
    setSemesters((prev) => prev.map((s) => (s.id === updatedSem.id ? updatedSem : s)));
    refreshPendingSyncCount();
  };

  const handleDeleteEvaluation = async (evalId: string, ecueId: string) => {
    if (!activeSemester) return;
    const updatedSem = await deleteEvaluationOfflineFirst(evalId, ecueId, activeSemester.id);
    setSemesters((prev) => prev.map((s) => (s.id === updatedSem.id ? updatedSem : s)));
    refreshPendingSyncCount();
  };

  const handleUpdateECUESettings = async (ecueId: string, data: any) => {
    if (!activeSemester) return;
    const updatedSem = await updateECUESettingsOfflineFirst(ecueId, activeSemester.id, data);
    setSemesters((prev) => prev.map((s) => (s.id === updatedSem.id ? updatedSem : s)));
    refreshPendingSyncCount();
  };

  const handleSelectUEFromDashboard = (ueId: string) => {
    setSelectedUEId(ueId);
    setCurrentTab('courses');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 font-sans selection:bg-indigo-500 selection:text-white">
      <Navbar
        user={user}
        isOnline={isOnline}
        pendingSyncCount={pendingSyncCount}
        onSyncNow={handleManualSync}
        onLogout={handleLogout}
      />

      {/* Toast Notification Sync avec animation */}
      {syncToast && (
        <div className="fixed top-16 right-4 z-50 bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-xl border border-slate-700/60 font-semibold text-xs flex items-center gap-2 animate-slide-in-right">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
          <span>{syncToast}</span>
        </div>
      )}

      <div className="flex flex-1">
        {/* Sidebar Desktop */}
        <div className="hidden md:block">
          <Sidebar currentTab={currentTab} onSelectTab={setCurrentTab} />
        </div>

        {/* Contenu Principal avec animation de transition */}
        <main className="flex-1 p-4 sm:p-6 md:p-8 overflow-y-auto pb-24 md:pb-8">
          <div key={currentTab} className="animate-fade-in-up">
            {currentTab === 'dashboard' && (
              <DashboardView
                user={user}
                semester={activeSemester}
                stats={semesterStats}
                alerts={diagnosticAlerts}
                onOpenAddGrade={() => {
                  setSelectedUEId(activeSemester?.ues[0]?.id || null);
                  setCurrentTab('courses');
                }}
                onOpenSimulator={() => setCurrentTab('simulator')}
                onSelectUE={handleSelectUEFromDashboard}
              />
            )}

            {currentTab === 'courses' && activeSemester && (
              <UEDetailView
                semester={activeSemester}
                selectedUEId={selectedUEId}
                onBackToDashboard={() => setCurrentTab('dashboard')}
                onSaveEvaluation={handleSaveEvaluation}
                onDeleteEvaluation={handleDeleteEvaluation}
                onUpdateECUESettings={handleUpdateECUESettings}
              />
            )}

            {currentTab === 'simulator' && activeSemester && (
              <SimulatorView semester={activeSemester} />
            )}

            {currentTab === 'goals' && (
              <div className="max-w-4xl mx-auto card-neo flex flex-col gap-4 animate-fade-in-up">
                <h1 className="text-xl font-bold text-slate-900">Objectifs Personnels & Cibles</h1>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Fixez vos moyennes cibles dans l'onglet <strong>UE & Matières</strong>. Vos barres de progression s'actualisent automatiquement sur le tableau de bord avec des jauges dynamiques.
                </p>
                <button
                  onClick={() => setCurrentTab('courses')}
                  className="btn-neo-primary self-start text-xs font-semibold px-4 py-2"
                >
                  Gérer mes matières et objectifs
                </button>
              </div>
            )}

            {currentTab === 'diagnosis' && (
              <div className="max-w-4xl mx-auto card-neo flex flex-col gap-4 animate-fade-in-up">
                <h1 className="text-xl font-bold text-slate-900">Diagnostic & Alertes Pédagogiques</h1>
                <div className="flex flex-col gap-3">
                  {diagnosticAlerts.length > 0 ? (
                    diagnosticAlerts.map((a, i) => (
                      <div
                        key={i}
                        className="p-4 border border-slate-200/80 rounded-xl bg-slate-50/60 hover:scale-[1.01] transition-transform duration-200"
                      >
                        <p className="font-bold text-sm text-slate-800">{a.title}</p>
                        <p className="text-xs text-slate-500 mt-1 leading-relaxed">{a.message}</p>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-slate-500">Aucune alerte à signaler pour l'instant.</p>
                  )}
                </div>
              </div>
            )}

            {currentTab === 'settings' && (
              <div className="max-w-2xl mx-auto card-neo flex flex-col gap-4 animate-fade-in-up">
                <h1 className="text-xl font-bold text-slate-900">Paramètres & Profil</h1>
                <div className="text-xs font-medium text-slate-600 flex flex-col gap-2 p-4 bg-slate-50 rounded-xl border border-slate-200/60">
                  <p><span className="text-slate-400">Nom :</span> <strong className="text-slate-900">{user?.fullName}</strong></p>
                  <p><span className="text-slate-400">Email :</span> <strong className="text-slate-900">{user?.email}</strong></p>
                  <p><span className="text-slate-400">Filière :</span> <strong className="text-slate-900">{user?.filiere}</strong></p>
                  <p><span className="text-slate-400">Promotion :</span> <strong className="text-slate-900">{user?.classe}</strong></p>
                </div>
                <button
                  onClick={handleLogout}
                  className="btn-neo bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 self-start text-xs font-semibold"
                >
                  Se déconnecter
                </button>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Barre de navigation Mobile épurée */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-slate-200/80 p-2 flex justify-around z-40">
        {[
          { id: 'dashboard', label: 'Bord', icon: LayoutDashboard },
          { id: 'courses', label: 'Matières', icon: BookOpen },
          { id: 'simulator', label: 'Simulateur', icon: Calculator },
          { id: 'diagnosis', label: 'Alertes', icon: Activity },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = currentTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setCurrentTab(tab.id as TabType)}
              className={`flex flex-col items-center gap-1 py-1.5 px-3 rounded-xl font-semibold text-[11px] transition-all duration-200 active:scale-95 ${
                isActive ? 'text-indigo-600 bg-indigo-50/80 font-bold scale-105' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Modal d'authentification */}
      <AuthModal
        isOpen={isAuthOpen}
        onSuccess={handleAuthSuccess}
        onContinueOffline={handleContinueOffline}
      />
    </div>
  );
};

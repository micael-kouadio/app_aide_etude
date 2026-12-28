import React, { useEffect, useRef, useState } from 'react';
import type { Semester, User } from '../../../shared/src/types.ts';
import { IS_STATIC_MODE } from '../api/clientApi.ts';
import { downloadBackupFile, importBackupFile } from '../utils/backup.ts';
import { Icon } from './Icon.tsx';

interface ProfileViewProps {
  user: User | null;
  semesters: Semester[];
  isOnline: boolean;
  pendingSyncCount: number;
  onSyncNow: () => void;
  onLogout: () => void;
  onSaveProfile?: (updates: {
    fullName: string;
    email: string;
    filiere: string;
    classe: string;
  }) => Promise<void> | void;
  onRestoreBackup?: (user: User | null, semesters: Semester[]) => void;
  onResetSemester?: () => void;
  onBackToDashboard: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  user,
  semesters,
  isOnline,
  pendingSyncCount,
  onSyncNow,
  onLogout,
  onSaveProfile,
  onRestoreBackup,
  onResetSemester,
  isDark,
  onToggleTheme,
}) => {
  const [fullName, setFullName] = useState(user?.fullName || 'Étudiant TS STIC');
  const [email, setEmail] = useState(user?.email || 'etudiant@notepilot.local');
  const [filiere, setFiliere] = useState(user?.filiere || 'TS STIC');
  const [classe, setClasse] = useState(user?.classe || 'TS STIC 1 A&B');
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (user) {
      setFullName(user.fullName || 'Étudiant TS STIC');
      setEmail(user.email || 'etudiant@notepilot.local');
      setFiliere(user.filiere || 'TS STIC');
      setClasse(user.classe || 'TS STIC 1 A&B');
    }
  }, [user]);

  const initials = fullName
    ? fullName
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'ET';

  const showStatus = (type: 'success' | 'error', text: string) => {
    setStatusMessage({ type, text });
    setTimeout(() => setStatusMessage(null), 3500);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await onSaveProfile?.({ fullName, email, filiere, classe });
      showStatus('success', 'Informations enregistrées avec succès.');
    } catch (err: any) {
      showStatus('error', err.message || 'Impossible de sauvegarder le profil.');
    }
  };

  const handleExport = () => {
    try {
      downloadBackupFile(user, semesters);
      showStatus('success', 'Sauvegarde JSON téléchargée !');
    } catch (err: any) {
      showStatus('error', err.message || 'Erreur lors de l’export.');
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (
      semesters.length > 0 &&
      !window.confirm(
        'Importer cette sauvegarde remplacera tes données locales actuelles. Continuer ?'
      )
    ) {
      return;
    }

    try {
      const restored = await importBackupFile(file);
      onRestoreBackup?.(restored.user, restored.semesters);
      showStatus(
        'success',
        `Sauvegarde restaurée (${restored.semesters.length} semestre(s)).`
      );
    } catch (err: any) {
      showStatus('error', err.message || 'Fichier de sauvegarde invalide.');
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto px-gutter-md md:px-gutter-xl py-gutter-lg grid grid-cols-1 md:grid-cols-2 gap-gutter-lg items-start">
      {statusMessage && (
        <div
          role={statusMessage.type === 'error' ? 'alert' : 'status'}
          className={`md:col-span-2 nb-card bg-surface-elevated px-gutter-md py-gutter-sm rounded-md animate-surface-enter ${
            statusMessage.type === 'error'
              ? 'border-danger text-danger'
              : 'text-on-surface'
          }`}
        >
          <p className="font-title text-title-md">{statusMessage.text}</p>
        </div>
      )}

      {/* Card 1: Identity */}
      <section
        aria-label="Identité de l'élève"
        className="md:col-span-2 nb-card bg-surface-elevated text-on-surface rounded-md p-gutter-lg flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-lg"
      >
        <div className="flex items-center gap-gutter-lg">
          <div className="nb-avatar rounded-full w-16 h-16 inline-flex items-center justify-center shrink-0">
            <span className="font-headline text-headline-md">{initials}</span>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-lg text-on-surface">{fullName}</h2>
            <p className="font-body text-body-lg text-on-surface">
              Filière : {filiere} {classe ? `· ${classe}` : ''}
            </p>
          </div>
        </div>

        <button
          onClick={onLogout}
          type="button"
          className="nb-btn-secondary font-title text-title-md rounded-md px-gutter-md py-gutter-xs min-h-11 inline-flex items-center justify-center gap-gutter-xs shrink-0 cursor-pointer"
        >
          <Icon name="logout" size={20} className="text-on-surface" />
          <span>{IS_STATIC_MODE ? 'Changer de profil' : 'Déconnexion'}</span>
        </button>
      </section>

      {/* Card 2: Personal Info */}
      <section
        aria-label="Informations personnelles"
        className="nb-card bg-surface-elevated text-on-surface rounded-md p-gutter-lg flex flex-col gap-gutter-md h-full"
      >
        <header className="flex items-center gap-gutter-sm">
          <Icon name="person" size={22} className="text-on-surface" />
          <h2 className="font-headline text-headline-md text-on-surface">
            Informations personnelles
          </h2>
        </header>

        <form className="flex flex-col gap-gutter-md flex-1 justify-between" onSubmit={handleSaveProfile}>
          <div className="flex flex-col gap-gutter-sm">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-title text-body-md font-bold text-on-surface">Nom complet</span>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                maxLength={120}
                className="nb-input bg-surface text-on-surface font-body text-body-lg px-gutter-md py-gutter-sm min-h-11"
              />
            </label>

            {!IS_STATIC_MODE && (
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-title text-body-md font-bold text-on-surface">E-mail</span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  maxLength={160}
                  className="nb-input bg-surface text-on-surface font-body text-body-lg px-gutter-md py-gutter-sm min-h-11"
                />
              </label>
            )}

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-title text-body-md font-bold text-on-surface">Filière</span>
              <input
                type="text"
                value={filiere}
                onChange={(e) => setFiliere(e.target.value)}
                maxLength={80}
                className="nb-input bg-surface text-on-surface font-body text-body-lg px-gutter-md py-gutter-sm min-h-11"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-title text-body-md font-bold text-on-surface">Classe</span>
              <input
                type="text"
                value={classe}
                onChange={(e) => setClasse(e.target.value)}
                maxLength={80}
                className="nb-input bg-surface text-on-surface font-body text-body-lg px-gutter-md py-gutter-sm min-h-11"
              />
            </label>
          </div>

          <div className="flex justify-end pt-gutter-xs">
            <button
              type="submit"
              className="nb-btn-primary font-title text-title-md rounded-md px-gutter-lg py-gutter-xs min-h-11 inline-flex items-center justify-center cursor-pointer"
            >
              <span>Enregistrer</span>
            </button>
          </div>
        </form>
      </section>

      {/* Card 3: Appearance, Storage / Backup & Official S1 Reset */}
      <section
        aria-label="Apparence et sauvegarde"
        className="nb-card bg-surface-elevated text-on-surface rounded-md p-gutter-lg flex flex-col gap-gutter-md h-full justify-between"
      >
        <div className="flex flex-col gap-gutter-md">
          <header className="flex items-center gap-gutter-sm">
            <Icon name={isDark ? 'moon' : 'sun'} size={22} className="text-on-surface" />
            <h2 className="font-headline text-headline-md text-on-surface">
              Apparence & Données
            </h2>
          </header>

          {/* Theme switcher */}
          <div className="nb-card bg-surface rounded-md p-gutter-md flex items-center justify-between gap-gutter-md">
            <div className="flex flex-col">
              <span className="font-title text-body-md font-bold">Thème de l'interface</span>
              <span className="font-body text-body-md text-on-surface-muted">
                {isDark ? 'Prussian Night (Sombre)' : 'Honeydew & Prussian (Clair)'}
              </span>
            </div>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-pressed={isDark}
              className="nb-btn-primary font-title text-body-md rounded-md px-gutter-md py-2 min-h-[44px] inline-flex items-center gap-2 cursor-pointer"
            >
              <Icon name={isDark ? 'sun' : 'moon'} size={18} className="text-on-primary" />
              <span>{isDark ? 'Mode Clair' : 'Mode Sombre'}</span>
            </button>
          </div>

          {/* Local Storage / Sync Status */}
          <div className="nb-card bg-surface rounded-md p-gutter-md flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between">
              <span className="font-title text-body-md font-bold">
                {IS_STATIC_MODE ? 'Stockage local' : 'Connectivité'}
              </span>
              <span
                className={`rounded-full px-gutter-sm py-0.5 font-label text-label-sm inline-flex items-center gap-1 ${
                  IS_STATIC_MODE || isOnline ? 'nb-pill-validated' : 'nb-pill-at-risk'
                }`}
              >
                <Icon
                  name={IS_STATIC_MODE ? 'check' : isOnline ? 'wifi' : 'cloud_off'}
                  size={14}
                  className={IS_STATIC_MODE || isOnline ? 'text-on-primary' : 'text-on-danger'}
                />
                <span>
                  {IS_STATIC_MODE
                    ? '100 % sur cet appareil'
                    : isOnline
                    ? 'En ligne'
                    : 'Hors-ligne'}
                </span>
              </span>
            </div>

            {IS_STATIC_MODE ? (
              <p className="font-body text-body-md text-on-surface-muted">
                Tes notes sont enregistrées dans ton navigateur (IndexedDB). Pense à exporter une sauvegarde JSON avant de changer d'appareil ou d'effacer tes données.
              </p>
            ) : (
              <>
                <p className="font-body text-body-md text-on-surface-muted">
                  {pendingSyncCount > 0
                    ? `${pendingSyncCount} action(s) en attente de synchronisation dans IndexedDB.`
                    : 'Toutes tes données locales sont synchronisées.'}
                </p>
                {pendingSyncCount > 0 && (
                  <button
                    type="button"
                    onClick={onSyncNow}
                    className="nb-btn-secondary font-title text-body-md rounded-md px-gutter-md py-2 min-h-[44px] inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Icon name="sync" size={18} className="text-on-surface" />
                    <span>Synchroniser maintenant</span>
                  </button>
                )}
              </>
            )}
          </div>

          {/* Export / Import JSON */}
          <div className="nb-card bg-surface rounded-md p-gutter-md flex flex-col gap-gutter-sm">
            <span className="font-title text-body-md font-bold">
              Sauvegarde & Transfert (.json)
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
              <button
                type="button"
                onClick={handleExport}
                disabled={semesters.length === 0}
                className="nb-btn-primary font-title text-body-md rounded-md px-gutter-md py-2 min-h-[44px] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Icon name="arrow_forward" size={16} className="text-on-primary" />
                <span>Exporter JSON</span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImport}
                className="hidden"
                aria-label="Importer un fichier de sauvegarde JSON"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="nb-btn-secondary font-title text-body-md rounded-md px-gutter-md py-2 min-h-[44px] inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Icon name="sync" size={16} className="text-on-surface" />
                <span>Importer JSON</span>
              </button>
            </div>
          </div>

          {/* Official S1 Maquette Reset */}
          {onResetSemester && (
            <button
              type="button"
              onClick={onResetSemester}
              className="nb-btn-secondary font-title text-body-md font-bold rounded-md px-gutter-md py-2.5 min-h-[44px] inline-flex items-center justify-center gap-2 w-full cursor-pointer"
            >
              <Icon name="restart_alt" size={20} className="text-on-surface" />
              <span>Réinitialiser la maquette officielle S1</span>
            </button>
          )}
        </div>
      </section>
    </div>
  );
};

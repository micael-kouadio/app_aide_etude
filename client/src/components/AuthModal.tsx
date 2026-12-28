import React, { useRef, useState } from 'react';
import {
  IS_STATIC_MODE,
  createLocalProfile,
  loginUser,
  registerUser,
} from '../api/clientApi.ts';
import type { User as UserType, Semester } from '../../../shared/src/types.ts';
import { Icon } from './Icon.tsx';
import { useModalFocusTrap } from '../utils/useModalFocusTrap.ts';
import { importBackupFile } from '../utils/backup.ts';

interface AuthModalProps {
  isOpen: boolean;
  onSuccess: (user: UserType, initialSemester?: Semester) => void;
  onContinueOffline: () => void;
  onRestoreBackup?: (user: UserType | null, semesters: Semester[]) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onSuccess,
  onContinueOffline,
  onRestoreBackup,
}) => {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [filiere, setFiliere] = useState('TS STIC');
  const [classe, setClasse] = useState('TS STIC 1 A&B');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const modalRef = useModalFocusTrap(isOpen, () => {});

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (IS_STATIC_MODE) {
        const res = await createLocalProfile({
          fullName,
          filiere,
          classe,
        });
        onSuccess(res.user, res.initialSemester);
        return;
      }

      if (isRegister) {
        const res = await registerUser({
          email,
          password,
          fullName,
          filiere: 'TS STIC',
          classe: 'TS STIC 1 A&B',
        });
        onSuccess(res.user, res.initialSemester);
      } else {
        const res = await loginUser(email, password);
        onSuccess(res.user);
      }
    } catch (err: any) {
      setError(err.message || 'Une erreur est survenue.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setError(null);
    setLoading(true);
    const demoEmail = `etudiant.demo.${Date.now()}@inphb.ci`;
    try {
      if (IS_STATIC_MODE) {
        onContinueOffline();
        return;
      }
      const randomBytes = new Uint8Array(12);
      crypto.getRandomValues(randomBytes);
      const demoPassword = Array.from(randomBytes, (b) => b.toString(16).padStart(2, '0')).join('');
      const res = await registerUser({
        email: demoEmail,
        password: demoPassword,
        fullName: 'Étudiant Démo',
        filiere: 'TS STIC',
        classe: 'TS STIC 1 A&B',
      });
      onSuccess(res.user, res.initialSemester);
    } catch {
      onContinueOffline();
    } finally {
      setLoading(false);
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setError(null);
    setLoading(true);
    try {
      const restored = await importBackupFile(file);
      if (onRestoreBackup) {
        onRestoreBackup(restored.user, restored.semesters);
      }
    } catch (err: any) {
      setError(err.message || 'Impossible de restaurer la sauvegarde.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 nb-backdrop flex items-center justify-center p-gutter-md z-50">
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        tabIndex={-1}
        className="nb-card bg-surface text-on-surface w-full max-w-md p-gutter-lg sm:p-gutter-xl rounded-md flex flex-col gap-gutter-lg animate-surface-enter"
      >
        <header className="flex flex-col gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm">
            <span className="nb-logo-mark rounded-md w-10 h-10 inline-flex items-center justify-center shrink-0">
              <Icon name="school" size={22} className="text-on-surface" />
            </span>
            <h1 id="auth-modal-title" className="font-headline text-headline-lg text-on-surface">
              NotePilot
            </h1>
          </div>
          <p className="font-body text-body-lg text-on-surface-muted text-pretty">
            {IS_STATIC_MODE
              ? 'Suis ta moyenne en toute confidentialité : tes notes restent stockées localement sur cet appareil.'
              : "Suis ta moyenne et garde le cap en un coup d'œil."}
          </p>
        </header>

        {error && (
          <div role="alert" className="nb-card bg-surface border-danger text-danger rounded-md p-gutter-sm font-title text-body-md font-bold">
            {error}
          </div>
        )}

        {IS_STATIC_MODE ? (
          <form className="flex flex-col gap-gutter-md" onSubmit={handleSubmit}>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-title text-body-md font-bold text-on-surface">Ton nom complet</span>
              <input
                type="text"
                autoComplete="name"
                placeholder="Ex. Kouassi Jean-Marc"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                maxLength={120}
                className="nb-input bg-surface-elevated text-on-surface font-body text-body-lg px-gutter-md py-gutter-sm min-h-12"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-title text-body-md font-bold text-on-surface">Filière</span>
                <input
                  type="text"
                  value={filiere}
                  onChange={(e) => setFiliere(e.target.value)}
                  maxLength={80}
                  className="nb-input bg-surface-elevated text-on-surface font-body text-body-lg px-gutter-md py-gutter-sm min-h-12"
                />
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-title text-body-md font-bold text-on-surface">Classe</span>
                <input
                  type="text"
                  value={classe}
                  onChange={(e) => setClasse(e.target.value)}
                  maxLength={80}
                  className="nb-input bg-surface-elevated text-on-surface font-body text-body-lg px-gutter-md py-gutter-sm min-h-12"
                />
              </label>
            </div>

            <div className="pt-gutter-xs">
              <button
                type="submit"
                disabled={loading}
                className="nb-btn-primary w-full font-title text-title-md rounded-md px-gutter-lg py-gutter-md min-h-12 inline-flex items-center justify-center cursor-pointer disabled:opacity-50"
              >
                {loading ? 'Initialisation...' : 'Commencer sur cet appareil'}
              </button>
            </div>
          </form>
        ) : (
          <form className="flex flex-col gap-gutter-md" onSubmit={handleSubmit}>
            {isRegister && (
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-title text-body-md font-bold text-on-surface">Nom complet</span>
                <input
                  type="text"
                  autoComplete="name"
                  placeholder="Ex. Kouassi Jean-Marc"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  className="nb-input bg-surface-elevated text-on-surface font-body text-body-lg px-gutter-md py-gutter-sm min-h-12"
                />
              </label>
            )}

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-title text-body-md font-bold text-on-surface">E-mail</span>
              <input
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="prenom.nom@inphb.ci"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="nb-input bg-surface-elevated text-on-surface font-body text-body-lg px-gutter-md py-gutter-sm min-h-12"
              />
            </label>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="auth-password" className="font-title text-body-md font-bold text-on-surface">
                Mot de passe
              </label>
              <div className="nb-input bg-surface-elevated text-on-surface px-gutter-md py-gutter-xs min-h-12 flex items-center gap-gutter-sm">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={isRegister ? 'new-password' : 'current-password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="bg-transparent border-0 p-0 w-full font-body text-body-lg text-on-surface focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-pressed={showPassword}
                  aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                  className="text-on-surface inline-flex items-center justify-center shrink-0 cursor-pointer w-10 h-10 rounded-md"
                >
                  <Icon
                    name={showPassword ? 'visibility_off' : 'visibility'}
                    size={20}
                    className="text-on-surface"
                  />
                </button>
              </div>
            </div>

            <div className="pt-gutter-xs">
              <button
                type="submit"
                disabled={loading}
                className="nb-btn-primary w-full font-title text-title-md rounded-md px-gutter-lg py-gutter-md min-h-12 inline-flex items-center justify-center cursor-pointer disabled:opacity-50"
              >
                {loading
                  ? 'Chargement...'
                  : isRegister
                  ? 'Créer mon compte'
                  : 'Se connecter'}
              </button>
            </div>
          </form>
        )}

        <footer className="flex flex-col gap-gutter-sm pt-gutter-xs">
          {!IS_STATIC_MODE && (
            <div className="flex items-center justify-between gap-gutter-md flex-wrap">
              <button
                type="button"
                onClick={() => {
                  setIsRegister(!isRegister);
                  setError(null);
                }}
                className="font-body text-body-md font-bold text-on-surface underline cursor-pointer min-h-[44px]"
              >
                {isRegister ? 'Déjà un compte ? Se connecter' : 'Créer un compte'}
              </button>

              <button
                type="button"
                onClick={handleDemoLogin}
                className="font-body text-body-md font-bold text-on-surface-muted underline cursor-pointer min-h-[44px]"
              >
                Compte démo rapide
              </button>
            </div>
          )}

          {onRestoreBackup && (
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImportFile}
                className="hidden"
                aria-label="Importer un fichier de sauvegarde JSON"
              />
              <button
                type="button"
                disabled={loading}
                onClick={() => fileInputRef.current?.click()}
                className="nb-btn-secondary w-full font-title text-body-md font-bold rounded-md py-gutter-xs min-h-[44px] inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Icon name="sync" size={18} className="text-on-surface" />
                <span>Restaurer une sauvegarde (.json)</span>
              </button>
            </div>
          )}

          <div className="pt-gutter-sm nb-divider">
            <button
              type="button"
              onClick={onContinueOffline}
              className="nb-btn-secondary w-full font-title text-body-md font-bold rounded-md py-gutter-xs min-h-[44px] inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Icon name="arrow_forward" size={18} className="text-on-surface" />
              <span>
                {IS_STATIC_MODE
                  ? 'Démarrer directement (profil démo)'
                  : 'Continuer hors-ligne (stockage local)'}
              </span>
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { Lock, Mail, User, ArrowRight, Zap, Sparkles } from 'lucide-react';
import { loginUser, registerUser } from '../api/clientApi.ts';
import type { User as UserType, Semester } from '../../../shared/src/types.ts';

interface AuthModalProps {
  isOpen: boolean;
  onSuccess: (user: UserType, initialSemester?: Semester) => void;
  onContinueOffline: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onSuccess,
  onContinueOffline,
}) => {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [filiere, setFiliere] = useState('TS STIC');
  const [classe, setClasse] = useState('TS STIC 1 A&B');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (isRegister) {
        const res = await registerUser({
          email,
          password,
          fullName,
          filiere,
          classe,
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
      const res = await registerUser({
        email: demoEmail,
        password: 'Password123!',
        fullName: 'Kouassi Jean-Philippe',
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

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
      <div className="card-neo bg-white w-full max-w-md p-6 sm:p-8 shadow-modal border-0 animate-in fade-in zoom-in-95">
        {/* En-tête de marque épuré */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-indigo-600 text-white font-black text-xl shadow-sm mb-3">
            NP
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            NotePilot
          </h1>
          <p className="text-xs text-slate-500 font-medium mt-1">
            Plateforme de pilotage académique · TS STIC INP-HB
          </p>
        </div>

        {/* Sélecteur d'onglet Connexion / Inscription */}
        <div className="flex p-1 bg-slate-100 rounded-xl mb-5 font-semibold text-xs">
          <button
            type="button"
            onClick={() => {
              setIsRegister(false);
              setError(null);
            }}
            className={`flex-1 py-2 text-center rounded-lg transition-all ${
              !isRegister ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Se connecter
          </button>
          <button
            type="button"
            onClick={() => {
              setIsRegister(true);
              setError(null);
            }}
            className={`flex-1 py-2 text-center rounded-lg transition-all ${
              isRegister ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Créer un compte
          </button>
        </div>

        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-medium mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-3 text-xs font-medium">
          {isRegister && (
            <div>
              <label className="block mb-1 text-slate-700 font-semibold">Nom complet *</label>
              <div className="relative">
                <input
                  type="text"
                  required
                  placeholder="Ex: Kouamé N'Guessan Yann"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="input-neo pl-9"
                />
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              </div>
            </div>
          )}

          <div>
            <label className="block mb-1 text-slate-700 font-semibold">Adresse email *</label>
            <div className="relative">
              <input
                type="email"
                required
                placeholder="Ex: etudiant@inphb.ci"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-neo pl-9"
              />
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            </div>
          </div>

          <div>
            <label className="block mb-1 text-slate-700 font-semibold">Mot de passe *</label>
            <div className="relative">
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-neo pl-9"
              />
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            </div>
          </div>

          {isRegister && (
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block mb-1 text-slate-700 font-semibold">Filière</label>
                <input
                  type="text"
                  disabled
                  value={filiere}
                  className="input-neo bg-slate-50 text-slate-500 cursor-not-allowed text-xs"
                />
              </div>
              <div>
                <label className="block mb-1 text-slate-700 font-semibold">Classe</label>
                <input
                  type="text"
                  disabled
                  value={classe}
                  className="input-neo bg-slate-50 text-slate-500 cursor-not-allowed text-xs"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-neo-primary w-full mt-2 py-2.5 text-xs flex items-center justify-center gap-2"
          >
            <span>{loading ? 'Chargement...' : isRegister ? 'Créer mon compte' : 'Se connecter'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="relative my-5">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-200"></div>
          </div>
          <div className="relative flex justify-center text-[10px] uppercase font-semibold text-slate-400">
            <span className="bg-white px-2">Ou sans inscription</span>
          </div>
        </div>

        {/* Bouton Démo 1 Clic */}
        <button
          type="button"
          onClick={handleDemoLogin}
          disabled={loading}
          className="w-full py-2.5 px-4 rounded-xl font-semibold text-xs bg-slate-100 hover:bg-slate-200 text-slate-800 transition-all flex items-center justify-center gap-2"
        >
          <Zap className="w-4 h-4 text-indigo-600" />
          <span>Accès Démo Immédiat (TS STIC 1 A&B)</span>
        </button>

        <p className="text-[11px] text-slate-400 text-center font-medium mt-4">
          Vos données scolaires restent strictement privées et sécurisées.
        </p>
      </div>
    </div>
  );
};

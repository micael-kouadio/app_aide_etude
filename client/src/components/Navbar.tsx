import React from 'react';
import { Wifi, WifiOff, RefreshCw, LogOut } from 'lucide-react';
import type { User } from '../../../shared/src/types.ts';

interface NavbarProps {
  user: User | null;
  isOnline: boolean;
  pendingSyncCount: number;
  onSyncNow: () => void;
  onLogout: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  user,
  isOnline,
  pendingSyncCount,
  onSyncNow,
  onLogout,
}) => {
  const initials = user?.fullName
    ? user.fullName
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'ET';

  return (
    <header className="bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 py-3 flex items-center justify-between sticky top-0 z-30">
      {/* Promo & Institution */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-xl bg-indigo-600 flex items-center justify-center text-white font-bold text-sm shadow-sm">
            NP
          </span>
          <span className="font-bold text-base tracking-tight text-slate-900 hidden sm:inline">
            NotePilot
          </span>
        </div>

        <span className="text-slate-300">|</span>

        <span className="inline-flex items-center text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
          TS STIC 1 A&B
        </span>

        <span className="text-xs text-slate-500 font-medium hidden md:inline">
          INP-HB Yamoussoukro · S1
        </span>
      </div>

      {/* Status & Profil */}
      <div className="flex items-center gap-3">
        {/* Status Réseau */}
        {isOnline ? (
          <div className="flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/60">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="hidden sm:inline">En ligne</span>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200/60">
            <span className="w-2 h-2 rounded-full bg-amber-500" />
            <span>Hors-ligne</span>
          </div>
        )}

        {/* Bouton de synchronisation si actions en attente */}
        {pendingSyncCount > 0 && (
          <button
            onClick={onSyncNow}
            title="Cliquez pour synchroniser immédiatement vos notes avec le serveur"
            className="flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 transition-colors"
          >
            <RefreshCw className="w-3 h-3 animate-spin text-indigo-600" />
            <span>{pendingSyncCount} à synchroniser</span>
          </button>
        )}

        {/* User profile & Déconnexion */}
        {user ? (
          <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center font-bold text-xs text-slate-700">
                {initials}
              </div>
              <div className="hidden lg:flex flex-col text-left">
                <span className="text-xs font-bold text-slate-900 leading-tight">
                  {user.fullName}
                </span>
                <span className="text-[11px] text-slate-500 leading-tight">
                  {user.email}
                </span>
              </div>
            </div>

            <button
              onClick={onLogout}
              title="Se déconnecter"
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors ml-1"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : null}
      </div>
    </header>
  );
};

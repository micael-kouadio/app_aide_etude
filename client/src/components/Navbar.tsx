import React from 'react';
import type { User } from '../../../shared/src/types.ts';
import type { TabType } from './Sidebar.tsx';
import { Icon, type IconName } from './Icon.tsx';

interface NavbarProps {
  user: User | null;
  currentTab: TabType;
  onSelectTab: (tab: TabType) => void;
  isOnline: boolean;
  pendingSyncCount: number;
  onSyncNow: () => void;
  onOpenAddGrade: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
  semesterName?: string;
  semesterOptions?: { id: string; label: string }[];
  activeSemesterId?: string;
  onSelectSemester?: (id: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  user,
  currentTab,
  onSelectTab,
  isOnline,
  pendingSyncCount,
  onSyncNow,
  onOpenAddGrade,
  isDark,
  onToggleTheme,
  semesterName = 'Semestre 1 · 2026–2027',
  semesterOptions = [],
  activeSemesterId,
  onSelectSemester,
}) => {
  const initials = user?.fullName
    ? user.fullName
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'CL';

  const tabTitles: Record<TabType, string> = {
    dashboard: 'Tableau de bord',
    courses: 'Matières',
    simulator: 'Simuler',
    goals: 'Objectifs',
    diagnosis: 'Diagnostic',
    settings: 'Profil',
  };

  const mobileNavItems: { id: TabType; label: string; icon: IconName }[] = [
    { id: 'dashboard', label: 'Accueil', icon: 'dashboard' },
    { id: 'courses', label: 'Matières', icon: 'menu_book' },
    { id: 'simulator', label: 'Simuler', icon: 'calculate' },
    { id: 'goals', label: 'Objectifs', icon: 'flag' },
    { id: 'diagnosis', label: 'Bilan', icon: 'monitoring' },
    { id: 'settings', label: 'Profil', icon: 'person' },
  ];

  return (
    <>
      {/* Topbar Desktop & Mobile Header */}
      <header className="nb-topbar bg-surface w-full px-gutter-md md:px-gutter-xl py-gutter-sm sticky top-0 z-20">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-gutter-sm md:gap-gutter-md">
          {/* Headline on left */}
          <div className="flex items-center gap-gutter-sm min-w-0">
            <button
              type="button"
              onClick={() => onSelectTab('dashboard')}
              aria-label="Accueil NotePilot"
              className="md:hidden flex items-center gap-gutter-xs cursor-pointer shrink-0 min-w-[44px] min-h-[44px] justify-center"
            >
              <span className="nb-logo-mark rounded-md w-9 h-9 inline-flex items-center justify-center shrink-0">
                <Icon name="school" size={18} className="text-on-surface" />
              </span>
            </button>
            <h1 className="font-headline text-headline-md text-on-surface truncate">
              {tabTitles[currentTab] || 'Tableau de bord'}
            </h1>
          </div>

          {/* Controls on right */}
          <div className="flex items-center gap-gutter-sm md:gap-gutter-md shrink-0">
            {/* Offline badge / Pending sync button */}
            {!isOnline && (
              <span
                role="status"
                className="nb-pill-at-risk rounded-full px-gutter-sm py-1 inline-flex items-center gap-1 font-label text-label-sm"
              >
                <Icon name="cloud_off" size={14} className="text-on-danger" />
                <span className="hidden sm:inline">Hors-ligne</span>
              </span>
            )}

            {pendingSyncCount > 0 && (
              <button
                type="button"
                onClick={onSyncNow}
                className="nb-pill-validated rounded-full px-gutter-sm py-1 inline-flex items-center gap-1 font-label text-label-sm cursor-pointer min-h-[36px]"
                title="Synchroniser les notes en attente"
              >
                <Icon name="sync" size={14} className="text-on-primary" />
                <span>{pendingSyncCount}</span>
              </button>
            )}

            {/* Semester selector */}
            <div className="hidden sm:block">
              {semesterOptions.length > 0 ? (
                <select
                  aria-label="Sélectionner le semestre"
                  value={activeSemesterId}
                  onChange={(e) => onSelectSemester?.(e.target.value)}
                  className="nb-input bg-surface-elevated text-on-surface font-title text-body-md px-gutter-md py-gutter-xs min-h-11 cursor-pointer"
                >
                  {semesterOptions.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              ) : (
                <select
                  aria-label="Sélectionner le semestre"
                  defaultValue="s1"
                  className="nb-input bg-surface-elevated text-on-surface font-title text-body-md px-gutter-md py-gutter-xs min-h-11 cursor-pointer"
                >
                  <option value="s1">{semesterName}</option>
                </select>
              )}
            </div>

            {/* Mobile Theme Toggle */}
            <button
              type="button"
              onClick={onToggleTheme}
              aria-pressed={isDark}
              aria-label={isDark ? 'Passer au thème clair' : 'Passer au thème sombre'}
              className="md:hidden nb-btn-secondary rounded-md w-11 h-11 inline-flex items-center justify-center cursor-pointer"
            >
              <Icon name={isDark ? 'sun' : 'moon'} size={18} className="text-on-surface" />
            </button>

            {/* Primary CTA: Ajouter une note */}
            <button
              onClick={onOpenAddGrade}
              type="button"
              className="hidden sm:inline-flex nb-btn-primary font-title text-body-md rounded-md px-gutter-md py-gutter-xs min-h-11 items-center gap-gutter-xs cursor-pointer"
            >
              <Icon name="add" size={18} className="text-on-primary" />
              <span>Ajouter une note</span>
            </button>

            {/* User Avatar */}
            <button
              type="button"
              onClick={() => onSelectTab('settings')}
              aria-label="Ton profil"
              className="nb-avatar rounded-full w-11 h-11 inline-flex items-center justify-center shrink-0 cursor-pointer transition-transform hover:scale-105"
            >
              <span className="font-title text-body-md font-bold">{initials}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Floating Action Button (FAB) */}
      <button
        onClick={onOpenAddGrade}
        type="button"
        aria-label="Ajouter une note"
        className="sm:hidden nb-fab fixed right-gutter-lg z-30 w-14 h-14 rounded-full inline-flex items-center justify-center cursor-pointer"
      >
        <Icon name="add" size={24} className="text-on-primary" />
      </button>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Navigation principale mobile"
        className="md:hidden nb-nav fixed bottom-0 left-0 right-0 z-20 bg-surface w-full px-gutter-xs pt-gutter-xs"
      >
        <div className="max-w-md mx-auto flex items-center justify-around gap-1">
          {mobileNavItems.map((item) => {
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                aria-label={item.label}
                className={`${
                  isActive
                    ? 'nb-tab-active px-gutter-sm py-1.5 rounded-full inline-flex items-center justify-center gap-1'
                    : 'nb-tab-inactive px-gutter-xs py-1.5 rounded-md flex flex-col items-center justify-center gap-0.5'
                } min-w-[44px] min-h-[44px] cursor-pointer transition-colors`}
              >
                <Icon
                  name={item.icon}
                  size={18}
                  className={isActive ? 'text-on-primary' : 'text-progression'}
                />
                <span className="font-label text-[11px] leading-tight">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};

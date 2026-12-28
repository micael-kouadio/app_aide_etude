import React from 'react';
import { Icon, type IconName } from './Icon.tsx';

export type TabType = 'dashboard' | 'courses' | 'simulator' | 'goals' | 'diagnosis' | 'settings';

interface SidebarProps {
  currentTab: TabType;
  onSelectTab: (tab: TabType) => void;
  isOnline: boolean;
  isDark: boolean;
  onToggleTheme: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onSelectTab,
  isOnline,
  isDark,
  onToggleTheme,
}) => {
  const navItems: { id: TabType; label: string; icon: IconName }[] = [
    { id: 'dashboard', label: 'Tableau de bord', icon: 'dashboard' },
    { id: 'courses', label: 'Matières', icon: 'menu_book' },
    { id: 'simulator', label: 'Simuler', icon: 'calculate' },
    { id: 'goals', label: 'Objectifs', icon: 'flag' },
    { id: 'diagnosis', label: 'Diagnostic', icon: 'monitoring' },
    { id: 'settings', label: 'Profil', icon: 'person' },
  ];

  return (
    <aside
      aria-label="Barre latérale"
      className="nb-sidebar fixed top-0 left-0 bottom-0 w-60 bg-surface px-gutter-md py-gutter-lg hidden md:flex flex-col justify-between gap-gutter-lg z-30 select-none"
    >
      <div className="flex flex-col gap-gutter-lg">
        {/* Brand logo mark */}
        <button
          type="button"
          onClick={() => onSelectTab('dashboard')}
          className="flex items-center gap-gutter-sm px-gutter-sm text-left shrink-0 cursor-pointer min-h-11 rounded-md"
        >
          <span className="nb-logo-mark rounded-md w-10 h-10 inline-flex items-center justify-center shrink-0">
            <Icon name="school" size={22} className="text-on-surface" />
          </span>
          <span className="font-headline text-headline-md text-on-surface">NotePilot</span>
        </button>

        {/* Main navigation links */}
        <nav aria-label="Navigation principale" className="flex flex-col gap-gutter-xs">
          {navItems.map((item) => {
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onSelectTab(item.id)}
                className={`${
                  isActive ? 'nb-tab-active' : 'nb-tab-inactive'
                } rounded-full px-gutter-md py-gutter-xs inline-flex items-center gap-gutter-sm text-left min-h-11 transition-colors duration-press cursor-pointer`}
              >
                <Icon
                  name={item.icon}
                  size={20}
                  className={isActive ? 'text-on-primary' : 'text-progression'}
                />
                <span className="font-title text-title-md">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Status & Theme Controls */}
      <div className="flex flex-col gap-gutter-sm">
        <div className="nb-card bg-surface-elevated rounded-md px-gutter-md py-gutter-sm flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Icon
              name={isOnline ? 'wifi' : 'cloud_off'}
              size={16}
              className="text-on-surface"
            />
            <span className="font-label text-label-sm">
              {isOnline ? 'En ligne' : 'Hors-ligne'}
            </span>
          </div>
          <span className="text-xs font-body text-on-surface-muted">TS STIC</span>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-pressed={isDark}
          aria-label={isDark ? 'Passer au thème clair' : 'Passer au thème sombre'}
          className="nb-btn-secondary rounded-md px-gutter-md py-gutter-xs min-h-11 flex items-center justify-between gap-2 cursor-pointer"
        >
          <span className="font-title text-body-md">
            {isDark ? 'Prussian Night' : 'Honeydew Clair'}
          </span>
          <Icon name={isDark ? 'sun' : 'moon'} size={18} className="text-on-surface" />
        </button>
      </div>
    </aside>
  );
};

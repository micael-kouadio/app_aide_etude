import React from 'react';
import { LayoutDashboard, BookOpen, Calculator, Target, Activity, Settings } from 'lucide-react';

export type TabType = 'dashboard' | 'courses' | 'simulator' | 'goals' | 'diagnosis' | 'settings';

interface SidebarProps {
  currentTab: TabType;
  onSelectTab: (tab: TabType) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentTab, onSelectTab }) => {
  const navItems = [
    { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
    { id: 'courses', label: 'UE & Matières', icon: BookOpen },
    { id: 'simulator', label: 'Simulateur', icon: Calculator },
    { id: 'goals', label: 'Objectifs', icon: Target },
    { id: 'diagnosis', label: 'Diagnostic', icon: Activity },
    { id: 'settings', label: 'Paramètres', icon: Settings },
  ] as const;

  return (
    <aside className="w-60 flex-none border-r border-slate-200/80 bg-white p-4 flex flex-col gap-2 min-h-screen">
      {/* Navigation Buttons */}
      <nav className="flex flex-col gap-1 flex-1">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 px-3 py-2">
          Navigation
        </p>

        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className={`flex items-center gap-3 w-full text-left rounded-xl px-3.5 py-2.5 transition-all text-sm ${
                isActive
                  ? 'bg-indigo-50 text-indigo-700 font-bold shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50 font-medium'
              }`}
            >
              <Icon
                className={`w-4 h-4 flex-shrink-0 transition-colors ${
                  isActive ? 'text-indigo-600' : 'text-slate-400'
                }`}
              />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Footer Info Box */}
      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/60 text-xs">
        <p className="font-bold text-slate-800">TS STIC 1 A&B</p>
        <p className="text-slate-500 text-[11px] mt-0.5">Semestre 1 · 2026-2027</p>
        <div className="mt-2 pt-2 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500 font-medium">
          <span>Total crédits</span>
          <span className="font-bold text-slate-900">30 ECTS</span>
        </div>
      </div>
    </aside>
  );
};

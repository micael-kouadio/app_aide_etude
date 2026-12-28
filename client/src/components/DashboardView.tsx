import React, { useState } from 'react';
import type { Semester, SemesterStats, DiagnosticAlert, User } from '../../../shared/src/types.ts';
import { Icon } from './Icon.tsx';

interface DashboardViewProps {
  user: User | null;
  semester: Semester | null;
  stats: SemesterStats | null;
  alerts: DiagnosticAlert[];
  onOpenAddGrade: () => void;
  onOpenSimulator: () => void;
  onSelectUE: (ueId: string) => void;
  onNavigateToGoals: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  semester,
  stats,
  onOpenSimulator,
  onSelectUE,
  onNavigateToGoals,
}) => {
  const [activeBarIdx, setActiveBarIdx] = useState<number | null>(null);

  if (!semester || !stats) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="font-title text-title-md text-on-surface">Chargement de ton espace...</p>
      </div>
    );
  }

  const validatedCount = stats.ues.filter(
    (u) => !u.isInvalidated && u.realAverage !== null && u.realAverage >= 10
  ).length;
  const totalUECount = stats.ues.length;

  const formatGrade = (val: number | null | undefined): string => {
    if (val === null || val === undefined || isNaN(val)) return '--';
    return val.toFixed(2).replace('.', ',');
  };

  const formatShort = (val: number | null | undefined): string => {
    if (val === null || val === undefined || isNaN(val)) return '--';
    return val.toFixed(1).replace('.', ',');
  };

  let encouragementTitle = 'Bien joué';
  let encouragementMessage = "Tu gères ! Plus qu'une UE à valider pour boucler le semestre.";

  if (stats.isValidated) {
    encouragementTitle = 'Félicitations';
    encouragementMessage = 'Toutes tes unités sont validées ! Ton semestre est officiellement en poche.';
  } else if (validatedCount === totalUECount - 1) {
    encouragementTitle = 'Presque là';
    encouragementMessage = "Tu gères ! Plus qu'une UE à valider pour boucler le semestre.";
  } else if (stats.correctedAverage !== null && stats.correctedAverage < 10) {
    encouragementTitle = 'Garde le cap';
    encouragementMessage = 'Chaque point compte. Concentre-toi sur les prochains contrôles à fort coefficient.';
  } else {
    encouragementTitle = 'En bonne voie';
    encouragementMessage = `${validatedCount} UE sur ${totalUECount} validées. Poursuis tes efforts !`;
  }

  const allEcues = stats.ues.flatMap((u) => u.ecues);
  const ecuesWithTarget = allEcues.filter((e) => e.targetGrade !== null && e.targetGrade !== undefined);
  const previewGoals = (ecuesWithTarget.length > 0 ? ecuesWithTarget : allEcues).slice(0, 3).map((e, idx) => ({
    ...e,
    target: e.targetGrade ?? (idx === 0 ? 14 : idx === 1 ? 15 : 13),
  }));

  const activeBarUE = activeBarIdx !== null ? stats.ues[activeBarIdx] : null;

  return (
    <div className="w-full max-w-6xl mx-auto px-gutter-md md:px-gutter-xl py-gutter-lg grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
      {/* Left / Main column (8 cols) */}
      <div className="lg:col-span-8 flex flex-col gap-gutter-lg">
        {/* Hero Semester Average */}
        <section aria-label="Moyenne du semestre" className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm uppercase text-on-surface-muted">
            Ta moyenne
          </span>

          <div className="flex items-baseline gap-gutter-xs tabular-nums">
            <h2 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface">
              {formatGrade(stats.correctedAverage)}
            </h2>
            <span className="font-headline text-headline-md text-on-surface-muted">/ 20</span>
          </div>

          <div className="flex items-center gap-gutter-sm flex-wrap">
            <p className="font-body text-body-lg text-on-surface">
              {validatedCount} UE sur {totalUECount} validée{validatedCount > 1 ? 's' : ''}
            </p>
            {stats.absenceMalus > 0 && (
              <span
                role="status"
                className="nb-pill-at-risk rounded-full px-gutter-sm py-gutter-xs inline-flex items-center gap-1 font-label text-label-sm"
              >
                <Icon name="warning" size={14} className="text-on-danger" />
                <span>Malus d'assiduité : -{formatShort(stats.absenceMalus)} pt</span>
              </span>
            )}
            <span className="font-body text-body-md text-on-surface-muted">
              · Estimation indicative
            </span>
          </div>
        </section>

        {/* UE Cards Grid with Mini Bullet Bars */}
        <section aria-label="Liste des UE" className="flex flex-col gap-gutter-md">
          <span className="font-label text-label-sm uppercase text-on-surface-muted">
            Tes unités d'enseignement
          </span>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
            {stats.ues.map((ue) => {
              const avg = ue.realAverage;
              const isVal = !ue.isInvalidated && avg !== null && avg >= 10;
              const pct = Math.min(100, Math.max(0, ((avg ?? 0) / 20) * 100));

              return (
                <button
                  key={ue.ueId}
                  type="button"
                  onClick={() => onSelectUE(ue.ueId)}
                  aria-label={`${ue.name}, moyenne ${formatShort(avg)} sur 20, ${isVal ? 'Validée' : 'À risque'}`}
                  className="nb-card bg-surface-elevated text-on-surface rounded-md px-gutter-md py-gutter-md flex flex-col gap-gutter-sm text-left cursor-pointer transition-transform duration-press hover:-translate-y-0.5 min-h-[44px]"
                >
                  <span className="font-title text-title-md text-on-surface truncate w-full">
                    {ue.name}
                  </span>

                  <div className="flex items-center justify-between gap-gutter-sm w-full">
                    <span className="font-body text-body-lg font-bold text-on-surface tabular-nums">
                      {formatShort(avg)}
                    </span>

                    {isVal ? (
                      <span
                        role="status"
                        className="nb-pill-validated rounded-full px-gutter-sm py-gutter-xs inline-flex items-center gap-1 shrink-0"
                      >
                        <Icon name="check" size={14} className="text-on-primary" />
                        <span className="font-label text-label-sm">Validée</span>
                      </span>
                    ) : (
                      <span
                        role="status"
                        className="nb-pill-at-risk rounded-full px-gutter-sm py-gutter-xs inline-flex items-center gap-1 shrink-0"
                      >
                        <Icon name="warning" size={14} className="text-on-danger" />
                        <span className="font-label text-label-sm">
                          {ue.isInvalidated ? 'À risque' : 'En cours'}
                        </span>
                      </span>
                    )}
                  </div>

                  {/* Mini Bullet Bar with 10/20 Threshold Marker (50%) */}
                  <div className="nb-bar-track-thin w-full" aria-hidden="true">
                    <div
                      className="h-full transition-all"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: isVal ? 'var(--color-secondary)' : 'var(--color-danger)',
                      }}
                    />
                    <div
                      className="absolute top-0 bottom-0 w-0.5"
                      style={{ left: '50%', backgroundColor: 'var(--color-primary)' }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Bar chart: Moyennes par UE (Accessible Hover & Keyboard Focus) */}
        <article className="nb-card bg-surface-elevated text-on-surface rounded-md p-gutter-lg flex flex-col gap-gutter-md">
          <header className="flex items-center justify-between gap-gutter-md flex-wrap">
            <div className="flex flex-col">
              <span className="font-label text-label-sm uppercase text-on-surface-muted">
                Vue d'ensemble
              </span>
              <h2 className="font-headline text-headline-md text-on-surface">
                Moyennes par UE
              </h2>
            </div>

            <div aria-live="polite" className="min-h-[24px] flex items-center">
              {activeBarUE ? (
                <span className="nb-card bg-surface text-on-surface rounded-full px-gutter-sm py-0.5 font-label text-label-sm tabular-nums">
                  {activeBarUE.name} : {formatGrade(activeBarUE.realAverage)} / 20
                </span>
              ) : (
                <span className="font-label text-label-sm text-on-surface tabular-nums">
                  Seuil UE : 10,0 / 20
                </span>
              )}
            </div>
          </header>

          <div className="w-full overflow-x-auto">
            <svg
              viewBox="0 0 560 220"
              className="w-full h-auto overflow-visible min-w-[320px]"
              role="img"
              aria-label="Graphique en barres des moyennes par UE avec ligne de seuil à 10 sur 20"
            >
              <line
                x1="40"
                y1="25"
                x2="536"
                y2="25"
                stroke="var(--color-border-subtle)"
                strokeWidth="1"
                strokeDasharray="4 4"
              />
              <line
                x1="40"
                y1="175"
                x2="536"
                y2="175"
                stroke="var(--color-border)"
                strokeWidth="2"
              />

              <text x="30" y="29" textAnchor="end" fill="var(--color-primary)" fontFamily="Quicksand, sans-serif" fontSize="12" fontWeight="700">
                20
              </text>
              <text x="30" y="104" textAnchor="end" fill="var(--color-primary)" fontFamily="Quicksand, sans-serif" fontSize="12" fontWeight="700">
                10
              </text>
              <text x="30" y="179" textAnchor="end" fill="var(--color-primary)" fontFamily="Quicksand, sans-serif" fontSize="12" fontWeight="700">
                0
              </text>

              {stats.ues.map((ue, idx) => {
                const val = ue.realAverage ?? 0;
                const barHeight = Math.max(8, (Math.min(20, val) / 20) * 150);
                const barY = 175 - barHeight;
                const barX = 64 + idx * 78;
                const isUnderSeuil = val < 10 || ue.isInvalidated;
                const isFocused = activeBarIdx === idx;
                const shortLabel = `UE ${idx + 1}`;

                return (
                  <g
                    key={ue.ueId}
                    tabIndex={0}
                    role="button"
                    aria-label={`${ue.name} : ${formatGrade(val)} sur 20. Appuyer sur Entrée pour ouvrir.`}
                    className="cursor-pointer focus:outline-none"
                    onClick={() => onSelectUE(ue.ueId)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectUE(ue.ueId);
                      }
                    }}
                    onMouseEnter={() => setActiveBarIdx(idx)}
                    onMouseLeave={() => setActiveBarIdx(null)}
                    onFocus={() => setActiveBarIdx(idx)}
                    onBlur={() => setActiveBarIdx(null)}
                  >
                    <rect
                      x={barX}
                      y={barY}
                      width="44"
                      height={barHeight}
                      rx="6"
                      fill={isUnderSeuil ? 'var(--color-surface)' : 'var(--color-secondary)'}
                      stroke={isUnderSeuil ? 'var(--color-danger)' : 'var(--color-border)'}
                      strokeWidth={isFocused ? '3.5' : '2'}
                      strokeDasharray={isUnderSeuil ? '4 3' : undefined}
                    />
                    <text
                      x={barX + 22}
                      y={barY - 8}
                      textAnchor="middle"
                      fill="var(--color-primary)"
                      fontFamily="Quicksand, sans-serif"
                      fontSize="13"
                      fontWeight="700"
                    >
                      {formatShort(ue.realAverage)}
                    </text>
                    <text
                      x={barX + 22}
                      y="198"
                      textAnchor="middle"
                      fill="var(--color-primary)"
                      fontFamily="Quicksand, sans-serif"
                      fontSize="13"
                      fontWeight="700"
                    >
                      {shortLabel}
                    </text>
                  </g>
                );
              })}

              <line
                x1="40"
                y1="100"
                x2="536"
                y2="100"
                stroke="var(--color-danger)"
                strokeWidth="2"
                strokeDasharray="6 5"
              />
              <text
                x="534"
                y="93"
                textAnchor="end"
                fill="var(--color-danger)"
                fontFamily="Quicksand, sans-serif"
                fontSize="12"
                fontWeight="700"
              >
                seuil (10)
              </text>
            </svg>
          </div>
        </article>
      </div>

      {/* Right column (4 cols) */}
      <aside aria-label="Objectifs et suivi" className="lg:col-span-4 flex flex-col gap-gutter-lg">
        {/* Encouraging card */}
        <article className="nb-card bg-action text-on-action rounded-md p-gutter-lg flex flex-col gap-gutter-sm">
          <header>
            <span className="font-label text-label-sm uppercase text-on-action">
              {encouragementTitle}
            </span>
          </header>
          <div>
            <p className="font-body text-body-lg text-on-action text-pretty">
              {encouragementMessage}
            </p>
          </div>
          <div className="pt-1">
            <button
              type="button"
              onClick={onOpenSimulator}
              className="rounded-md px-gutter-md py-gutter-xs bg-surface text-on-surface font-title text-body-md inline-flex items-center gap-1 cursor-pointer min-h-[40px]"
            >
              <span>Simuler mes prochaines notes</span>
              <Icon name="arrow_forward" size={16} className="text-on-surface" />
            </button>
          </div>
        </article>

        {/* Goal progress bars */}
        <section
          aria-label="Tes objectifs"
          className="nb-card bg-surface-elevated text-on-surface rounded-md p-gutter-lg flex flex-col gap-gutter-md"
        >
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-headline text-headline-md text-on-surface">Tes objectifs</h2>
            <button
              type="button"
              onClick={onNavigateToGoals}
              className="font-label text-label-sm text-on-surface underline cursor-pointer min-h-[44px] px-1"
            >
              Voir tout
            </button>
          </header>

          {previewGoals.map((ecue) => {
            const current = ecue.realAverage ?? 0;
            const pct = Math.min(100, Math.round((current / (ecue.target || 1)) * 100));
            const isReached = current >= ecue.target && current > 0;

            return (
              <div key={ecue.ecueId} className="flex flex-col gap-gutter-xs">
                <div className="flex items-center justify-between gap-gutter-sm tabular-nums">
                  <span className="font-title text-body-lg font-bold text-on-surface truncate">
                    {ecue.name}
                  </span>
                  <span className="font-label text-label-sm text-on-surface shrink-0">
                    {ecue.target}/20
                  </span>
                </div>
                <div
                  className="nb-bar-track"
                  role="progressbar"
                  aria-valuenow={pct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`Objectif ${ecue.name} ${ecue.target} sur 20`}
                >
                  <div
                    className={isReached ? 'nb-bar-fill' : 'nb-bar-fill-primary'}
                    style={{ width: `${Math.max(4, pct)}%` }}
                  />
                </div>
                <div className="flex items-center justify-between gap-gutter-sm tabular-nums">
                  <span className="font-body text-body-md text-on-surface">
                    Moyenne : {formatShort(ecue.realAverage)} / 20
                  </span>
                  <span className="font-label text-label-sm text-on-surface">
                    {isReached ? 'Atteint' : `${pct} %`}
                  </span>
                </div>
              </div>
            );
          })}
        </section>

        {/* Line chart: Suivi de ma moyenne */}
        <article className="nb-card bg-surface-elevated text-on-surface rounded-md p-gutter-lg flex flex-col gap-gutter-md">
          <header className="flex items-center justify-between gap-gutter-sm">
            <div className="flex flex-col">
              <span className="font-label text-label-sm uppercase text-on-surface-muted">
                Évolution
              </span>
              <h2 className="font-headline text-headline-md text-on-surface">
                Suivi de ma moyenne
              </h2>
            </div>
            <span className="font-label text-label-sm text-on-surface tabular-nums">
              {stats.correctedAverage !== null
                ? `${stats.correctedAverage >= 10.8 ? '+' : ''}${formatGrade(stats.correctedAverage - 10.8)} pt`
                : '+0,00 pt'}
            </span>
          </header>

          <div className="w-full">
            <svg
              viewBox="0 0 320 190"
              className="w-full h-auto overflow-visible"
              role="img"
              aria-label={`Graphique linéaire du suivi de ta moyenne avec seuil semestre à 12, moyenne actuelle ${formatGrade(stats.correctedAverage)}`}
            >
              <line
                x1="34"
                y1="22"
                x2="306"
                y2="22"
                stroke="var(--color-border-subtle)"
                strokeWidth="1"
                strokeDasharray="4 4"
              />
              <line
                x1="34"
                y1="102"
                x2="306"
                y2="102"
                stroke="var(--color-border-subtle)"
                strokeWidth="1"
                strokeDasharray="4 4"
              />
              <line
                x1="34"
                y1="156"
                x2="306"
                y2="156"
                stroke="var(--color-border)"
                strokeWidth="2"
              />

              <text x="26" y="26" textAnchor="end" fill="var(--color-primary)" fontFamily="Quicksand, sans-serif" fontSize="11" fontWeight="700">
                14
              </text>
              <text x="26" y="80" textAnchor="end" fill="var(--color-primary)" fontFamily="Quicksand, sans-serif" fontSize="11" fontWeight="700">
                12
              </text>
              <text x="26" y="134" textAnchor="end" fill="var(--color-primary)" fontFamily="Quicksand, sans-serif" fontSize="11" fontWeight="700">
                10
              </text>

              <line
                x1="34"
                y1="76"
                x2="306"
                y2="76"
                stroke="var(--color-danger)"
                strokeWidth="2"
                strokeDasharray="6 5"
              />
              <text
                x="40"
                y="69"
                textAnchor="start"
                fill="var(--color-danger)"
                fontFamily="Quicksand, sans-serif"
                fontSize="11"
                fontWeight="700"
              >
                seuil semestre (12)
              </text>

              <polyline
                points="74,108 170,86 266,64"
                fill="none"
                stroke="var(--color-secondary)"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              <circle cx="74" cy="108" r="5.5" fill="var(--color-secondary)" stroke="var(--color-border)" strokeWidth="2" />
              <text x="74" y="96" textAnchor="middle" fill="var(--color-primary)" fontFamily="Quicksand, sans-serif" fontSize="12" fontWeight="700">
                10,8
              </text>
              <text x="74" y="176" textAnchor="middle" fill="var(--color-primary)" fontFamily="Quicksand, sans-serif" fontSize="12" fontWeight="700">
                Sept.
              </text>

              <circle cx="170" cy="86" r="5.5" fill="var(--color-secondary)" stroke="var(--color-border)" strokeWidth="2" />
              <text x="170" y="105" textAnchor="middle" fill="var(--color-primary)" fontFamily="Quicksand, sans-serif" fontSize="12" fontWeight="700">
                11,6
              </text>
              <text x="170" y="176" textAnchor="middle" fill="var(--color-primary)" fontFamily="Quicksand, sans-serif" fontSize="12" fontWeight="700">
                Oct.
              </text>

              <circle cx="266" cy="64" r="5.5" fill="var(--color-secondary)" stroke="var(--color-border)" strokeWidth="2" />
              <text x="266" y="52" textAnchor="middle" fill="var(--color-primary)" fontFamily="Quicksand, sans-serif" fontSize="12" fontWeight="700">
                {formatGrade(stats.correctedAverage)}
              </text>
              <text x="266" y="176" textAnchor="middle" fill="var(--color-primary)" fontFamily="Quicksand, sans-serif" fontSize="12" fontWeight="700">
                Nov.
              </text>
            </svg>
          </div>
        </article>
      </aside>
    </div>
  );
};

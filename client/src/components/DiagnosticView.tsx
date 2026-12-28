import React from 'react';
import type { SemesterStats, DiagnosticAlert } from '../../../shared/src/types.ts';
import { Icon } from './Icon.tsx';

interface DiagnosticViewProps {
  stats: SemesterStats | null;
  alerts: DiagnosticAlert[];
  onBackToDashboard: () => void;
  onOpenSimulator: () => void;
}

export const DiagnosticView: React.FC<DiagnosticViewProps> = ({
  stats,
  alerts,
  onBackToDashboard,
  onOpenSimulator,
}) => {
  if (!stats) {
    return (
      <div className="flex items-center justify-center p-8">
        <p className="font-title text-title-md">Aucune donnée disponible</p>
      </div>
    );
  }

  const formatGrade = (val: number | null | undefined): string => {
    if (val === null || val === undefined || isNaN(val)) return '--';
    return val.toFixed(2).replace('.', ',');
  };

  const formatShort = (val: number | null | undefined): string => {
    if (val === null || val === undefined || isNaN(val)) return '--';
    return val.toFixed(1).replace('.', ',');
  };

  const allEcues = stats.ues.flatMap((u) => u.ecues);
  const weakSubjects = allEcues
    .filter((e) => e.realAverage !== null && e.realAverage < 12)
    .sort((a, b) => (a.realAverage ?? 0) - (b.realAverage ?? 0));

  const weakSubject = weakSubjects[0] || null;
  const strongSubjects = allEcues
    .filter((e) => e.realAverage !== null && e.realAverage >= 13)
    .sort((a, b) => (b.realAverage ?? 0) - (a.realAverage ?? 0))
    .slice(0, 2);

  const atRiskUEs = stats.ues.filter(
    (u) => u.isInvalidated || (u.realAverage !== null && u.realAverage < 10)
  );
  const atRiskUE = atRiskUEs[0] || null;

  const briefText = stats.isValidated
    ? 'Superbe parcours ! Toutes les unités sont validées et ta moyenne dépasse 12/20.'
    : weakSubject
    ? `Tu avances bien ! Concentre tes prochains efforts sur ${weakSubject.name} pour sécuriser le semestre.`
    : "Tu es sur la bonne voie ! Continue d'enregistrer tes évaluations pour affiner le diagnostic.";

  return (
    <div className="w-full max-w-6xl mx-auto px-gutter-md md:px-gutter-xl py-gutter-lg flex flex-col gap-gutter-lg">
      {/* Mobile back button */}
      <div className="md:hidden flex items-center gap-gutter-md">
        <button
          type="button"
          onClick={onBackToDashboard}
          aria-label="Retour à l'accueil"
          className="nb-btn-back bg-surface-elevated text-on-surface rounded-md w-11 h-11 inline-flex items-center justify-center shrink-0 cursor-pointer"
        >
          <Icon name="arrow_back" size={20} className="text-on-surface" />
        </button>
        <div className="flex flex-col">
          <span className="font-label text-label-sm uppercase text-on-surface-muted">
            Ton bilan du semestre
          </span>
          <h2 className="font-headline text-headline-lg text-on-surface">Diagnostic</h2>
        </div>
      </div>

      {/* Encouraging message banner */}
      <article className="nb-card bg-action text-on-action rounded-md p-gutter-lg flex flex-col gap-gutter-xs">
        <span className="font-label text-label-sm uppercase text-on-action">En bref</span>
        <p className="font-body text-body-lg text-on-action text-pretty">{briefText}</p>
      </article>

      {/* 2x2 Bento grid */}
      <section aria-label="Bilan détaillé" className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg items-stretch">
        {/* Card 1: Matières à renforcer */}
        <article className="nb-card bg-surface-elevated text-on-surface rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-md h-full">
          <header className="flex items-center justify-between gap-gutter-md">
            <h2 className="font-headline text-headline-md text-on-surface">
              Matières à renforcer
            </h2>
            {weakSubject && (
              <span className="font-title text-title-md text-on-surface tabular-nums shrink-0">
                {formatGrade(weakSubject.realAverage)} / 20
              </span>
            )}
          </header>
          <div className="flex flex-col gap-gutter-xs">
            {weakSubject ? (
              <>
                <span className="font-title text-title-md text-on-surface">
                  {weakSubject.name}
                </span>
                <p className="font-body text-body-md text-on-surface text-pretty">
                  {weakSubject.isInvalidated
                    ? 'Attention : note inférieure à 6/20 (éliminatoire).'
                    : 'Utilise le simulateur pour viser 12+ au prochain contrôle.'}
                </p>
              </>
            ) : (
              <p className="font-body text-body-md text-on-surface">
                Aucune matière en dessous de 12/20 pour le moment. Bravo !
              </p>
            )}
          </div>
          <div>
            <button
              type="button"
              onClick={onOpenSimulator}
              className="nb-btn-primary font-title text-body-md rounded-md px-gutter-md py-1.5 min-h-[40px] inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Ouvrir le simulateur</span>
              <Icon name="arrow_forward" size={16} className="text-on-primary" />
            </button>
          </div>
        </article>

        {/* Card 2: UE à risque */}
        <article className="nb-card bg-surface-elevated text-on-surface rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-md h-full">
          <header className="flex items-center justify-between gap-gutter-md">
            <h2 className="font-headline text-headline-md text-on-surface">UE à risque</h2>
            {atRiskUE ? (
              <span
                role="status"
                className="nb-pill-at-risk rounded-full px-gutter-sm py-gutter-xs inline-flex items-center gap-1 shrink-0"
              >
                <Icon name="warning" size={14} className="text-on-danger" />
                <span className="font-label text-label-sm">À risque</span>
              </span>
            ) : (
              <span
                role="status"
                className="nb-pill-validated rounded-full px-gutter-sm py-gutter-xs inline-flex items-center gap-1 shrink-0"
              >
                <Icon name="check" size={14} className="text-on-primary" />
                <span className="font-label text-label-sm">Sain</span>
              </span>
            )}
          </header>
          <div className="flex flex-col gap-gutter-xs">
            {atRiskUE ? (
              <>
                <span className="font-title text-title-md text-on-surface">{atRiskUE.name}</span>
                <p className="font-body text-body-md text-on-surface tabular-nums">
                  {formatShort(atRiskUE.realAverage)} / 20 ·{' '}
                  {atRiskUE.invalidationReason ||
                    `Plus que ${formatShort(Math.max(0, 10 - (atRiskUE.realAverage ?? 0)))} pt pour valider`}
                </p>
              </>
            ) : (
              <p className="font-body text-body-md text-on-surface">
                Toutes tes UE sont actuellement au-dessus du seuil de validation.
              </p>
            )}
          </div>
        </article>

        {/* Card 3: Alertes réglementaires INP-HB */}
        <article className="nb-card bg-surface-elevated text-on-surface rounded-md p-gutter-lg flex flex-col gap-gutter-md h-full">
          <header className="flex items-center justify-between gap-gutter-md">
            <h2 className="font-headline text-headline-md text-on-surface">
              Alertes académiques
            </h2>
            <span className="font-label text-label-sm text-on-surface tabular-nums shrink-0">
              {alerts.length} point{alerts.length > 1 ? 's' : ''}
            </span>
          </header>
          <div className="flex flex-col gap-gutter-sm">
            {alerts.length === 0 ? (
              <p className="font-body text-body-md text-on-surface">
                Aucune alerte critique détectée.
              </p>
            ) : (
              alerts.slice(0, 3).map((alert, idx) => (
                <div key={`${alert.title}-${idx}`} className="flex items-start gap-2">
                  <Icon
                    name={alert.type === 'danger' ? 'warning' : 'info'}
                    size={18}
                    className={alert.type === 'danger' ? 'text-danger mt-0.5' : 'text-on-surface mt-0.5'}
                  />
                  <div className="flex flex-col">
                    <span className="font-title text-body-md font-bold">{alert.title}</span>
                    <span className="font-body text-body-md text-on-surface-muted">{alert.message}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </article>

        {/* Card 4: Points forts & Améliorations */}
        <article className="nb-card bg-surface-elevated text-on-surface rounded-md p-gutter-lg flex flex-col gap-gutter-md h-full">
          <header>
            <h2 className="font-headline text-headline-md text-on-surface">
              Points forts récents
            </h2>
          </header>

          <div className="flex flex-col gap-gutter-sm">
            {strongSubjects.length > 0 ? (
              strongSubjects.map((sub, idx) => (
                <div
                  key={sub.ecueId}
                  className={`${idx > 0 ? 'nb-divider pt-gutter-sm' : ''} flex items-center justify-between gap-gutter-md`}
                >
                  <div className="flex flex-col gap-gutter-xs">
                    <span className="font-title text-title-md text-on-surface">{sub.name}</span>
                    <span className="font-body text-body-md text-on-surface tabular-nums">
                      {formatShort(sub.realAverage)} / 20 · Tu assures !
                    </span>
                  </div>
                  <span
                    role="status"
                    className="nb-pill-reached rounded-full px-gutter-sm py-gutter-xs inline-flex items-center gap-1 shrink-0 tabular-nums"
                  >
                    <Icon name="check" size={14} className="text-on-primary" />
                    <span className="font-label text-label-sm">Solide</span>
                  </span>
                </div>
              ))
            ) : (
              <p className="font-body text-body-md text-on-surface">
                Ajoute davantage de notes pour afficher tes matières moteurs.
              </p>
            )}
          </div>
        </article>
      </section>
    </div>
  );
};

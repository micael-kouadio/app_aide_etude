import React, { useState } from 'react';
import type { Semester } from '../../../shared/src/types.ts';
import { calculateECUEAverage } from '../../../shared/src/academicEngine.ts';
import { Icon } from './Icon.tsx';

interface GoalsViewProps {
  semester: Semester;
  onUpdateECUESettings: (ecueId: string, data: any) => Promise<void>;
}

export const GoalsView: React.FC<GoalsViewProps> = ({ semester, onUpdateECUESettings }) => {
  const [editingECUEId, setEditingECUEId] = useState<string | null>(null);
  const [newTarget, setNewTarget] = useState<string>('14');
  const [targetError, setTargetError] = useState<string | null>(null);

  const allECUEs = semester.ues.flatMap((u) =>
    u.ecues.map((e) => ({
      ...e,
      ueName: u.name,
      ueId: u.id,
      average: calculateECUEAverage(e),
    }))
  );

  const formatGrade = (val: number | null | undefined): string => {
    if (val === null || val === undefined || isNaN(val)) return '--';
    return val.toFixed(1).replace('.', ',');
  };

  const handleSaveGoal = async (ecueId: string) => {
    const parsed = parseFloat(newTarget);
    if (isNaN(parsed) || parsed < 0 || parsed > 20) {
      setTargetError('Indique une cible entre 0 et 20.');
      return;
    }
    setTargetError(null);
    await onUpdateECUESettings(ecueId, { targetGrade: parsed });
    setEditingECUEId(null);
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-gutter-md md:px-gutter-xl py-gutter-lg flex flex-col gap-gutter-lg">
      {/* Header */}
      <div className="flex items-end justify-between gap-gutter-md flex-wrap">
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm uppercase text-on-surface-muted">
            Tes objectifs du semestre
          </span>
          <h2 className="font-headline text-headline-lg text-on-surface">Tes objectifs</h2>
        </div>

        <button
          type="button"
          onClick={() => {
            if (allECUEs.length > 0) {
              setEditingECUEId(allECUEs[0].id);
              setNewTarget(String(allECUEs[0].targetGrade || 14));
              setTargetError(null);
            }
          }}
          className="nb-btn-primary font-title text-title-md rounded-md px-gutter-md py-gutter-xs min-h-11 inline-flex items-center gap-gutter-xs cursor-pointer shrink-0"
        >
          <Icon name="add" size={20} className="text-on-primary" />
          <span>Ajuster un objectif</span>
        </button>
      </div>

      {/* Grid of goals */}
      <section
        aria-label="Liste des objectifs"
        className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch"
      >
        {allECUEs.map((ecue) => {
          const target = ecue.targetGrade ?? 14;
          const current = ecue.average ?? 0;
          const pct = Math.min(100, Math.round((current / (target || 1)) * 100));
          const isReached = current >= target && current > 0;
          const diff = current - target;
          const remaining = target - current;
          const isEditing = editingECUEId === ecue.id;

          return (
            <article
              key={ecue.id}
              className="nb-card bg-surface-elevated text-on-surface rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-md h-full"
            >
              <div className="flex items-start justify-between gap-gutter-sm">
                <div className="flex flex-col gap-gutter-xs min-w-0">
                  <h3 className="font-title text-title-md text-on-surface truncate">
                    {ecue.name}
                  </h3>
                  <span className="font-body text-body-md text-on-surface tabular-nums">
                    Objectif : {target} / 20
                  </span>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {isReached ? (
                    <span
                      role="status"
                      className="nb-pill-reached rounded-full px-gutter-sm py-gutter-xs inline-flex items-center gap-1"
                    >
                      <Icon name="check" size={14} className="text-on-primary" />
                      <span className="font-label text-label-sm">Atteint</span>
                    </span>
                  ) : (
                    <span className="font-label text-label-sm text-on-surface tabular-nums">
                      {pct} %
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setEditingECUEId(isEditing ? null : ecue.id);
                      setNewTarget(String(target));
                      setTargetError(null);
                    }}
                    aria-label={`Modifier l'objectif pour ${ecue.name}`}
                    className="w-10 h-10 rounded-md inline-flex items-center justify-center hover:bg-surface-muted cursor-pointer"
                    title="Modifier l'objectif"
                  >
                    <Icon name="edit" size={18} className="text-on-surface" />
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-gutter-sm">
                <div
                  className="nb-bar-track"
                  role="progressbar"
                  aria-valuenow={pct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`Progression ${ecue.name}`}
                >
                  <div
                    className={isReached ? 'nb-bar-fill' : 'nb-bar-fill-primary'}
                    style={{ width: `${Math.max(4, pct)}%` }}
                  />
                </div>

                <div className="flex items-center justify-between gap-gutter-sm tabular-nums">
                  <span className="font-body text-body-md text-on-surface">
                    Moyenne : {formatGrade(ecue.average)} / 20
                  </span>
                  <span className="font-label text-label-sm text-on-surface">
                    {isReached
                      ? `+${formatGrade(diff)} pt`
                      : `Reste ${formatGrade(remaining)} pts`}
                  </span>
                </div>
              </div>

              {/* Accessible Inline Edit */}
              {isEditing && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSaveGoal(ecue.id);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      setEditingECUEId(null);
                      setTargetError(null);
                    }
                  }}
                  className="mt-2 pt-3 nb-divider flex flex-col gap-2"
                >
                  <div className="flex items-center gap-2">
                    <label className="sr-only" htmlFor={`goal-input-${ecue.id}`}>
                      Nouvel objectif sur 20 pour {ecue.name}
                    </label>
                    <input
                      id={`goal-input-${ecue.id}`}
                      type="number"
                      min="0"
                      max="20"
                      step="0.5"
                      value={newTarget}
                      onChange={(e) => setNewTarget(e.target.value)}
                      className="nb-input bg-surface text-on-surface px-3 py-1.5 font-body text-body-md w-24 tabular-nums min-h-[40px]"
                    />
                    <button
                      type="submit"
                      className="nb-btn-primary font-title text-body-md px-3 py-1.5 rounded-md cursor-pointer min-h-[40px]"
                    >
                      Valider
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingECUEId(null)}
                      className="font-body text-body-md underline cursor-pointer px-2 min-h-[40px]"
                    >
                      Annuler
                    </button>
                  </div>
                  {targetError && (
                    <p role="alert" className="font-body text-body-md text-danger font-bold">
                      {targetError}
                    </p>
                  )}
                </form>
              )}
            </article>
          );
        })}
      </section>
    </div>
  );
};

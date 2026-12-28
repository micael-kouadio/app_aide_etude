import React, { useState, useCallback } from 'react';
import type { Semester, Evaluation } from '../../../shared/src/types.ts';
import { calculateECUEAverage, computeUEStats } from '../../../shared/src/academicEngine.ts';
import { Icon } from './Icon.tsx';
import { useModalFocusTrap } from '../utils/useModalFocusTrap.ts';

interface UEDetailViewProps {
  semester: Semester;
  selectedUEId: string | null;
  onBackToDashboard: () => void;
  onOpenAddGradeForECUE: (ecueId: string, ueId: string) => void;
  onSaveEvaluation: (evaluation: any) => Promise<void>;
  onDeleteEvaluation: (evalId: string, ecueId: string) => Promise<void>;
  onUpdateECUESettings: (ecueId: string, data: any) => Promise<void>;
}

export const UEDetailView: React.FC<UEDetailViewProps> = ({
  semester,
  selectedUEId,
  onBackToDashboard,
  onOpenAddGradeForECUE,
  onSaveEvaluation,
  onDeleteEvaluation,
}) => {
  const [activeUEId, setActiveUEId] = useState<string>(
    selectedUEId || semester.ues[0]?.id || ''
  );
  const [mobileExpandedUE, setMobileExpandedUE] = useState<string | null>(activeUEId);
  const [editingEval, setEditingEval] = useState<{ ecueId: string; evaluation: Evaluation } | null>(
    null
  );

  const [editError, setEditError] = useState<string | null>(null);

  const closeEditModal = useCallback(() => {
    setEditError(null);
    setEditingEval(null);
  }, []);
  const editModalRef = useModalFocusTrap(Boolean(editingEval), closeEditModal);

  const currentUE = semester.ues.find((u) => u.id === activeUEId) || semester.ues[0];

  const formatGrade = (val: number | null | undefined): string => {
    if (val === null || val === undefined || isNaN(val)) return '--';
    return val.toFixed(1).replace('.', ',');
  };

  const formatScoreValue = (val: number): string =>
    Number.isInteger(val) ? String(val) : val.toFixed(2).replace(/\.?0+$/, '').replace('.', ',');

  const formatTableGrade = (ev: Evaluation): React.ReactNode => {
    if (ev.grade === null || ev.grade === undefined || isNaN(ev.grade)) return '— / 20';
    const max = ev.maxGrade && ev.maxGrade > 0 ? ev.maxGrade : 20;
    if (max === 20) {
      return `${ev.grade.toFixed(1).replace('.', ',')} / 20`;
    }
    const on20 = (ev.grade / max) * 20;
    return (
      <div className="flex flex-col leading-tight">
        <span>
          {formatScoreValue(ev.grade)}/{formatScoreValue(max)}
        </span>
        <span className="text-xs font-normal text-on-surface-muted">
          ({on20.toFixed(2).replace(/\.00$/, '').replace('.', ',')}/20)
        </span>
      </div>
    );
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEval) return;

    const max = editingEval.evaluation.maxGrade || 20;
    const g = editingEval.evaluation.grade;
    if (!Number.isFinite(max) || max <= 0) {
      setEditError('Le barème maximal doit être supérieur à 0.');
      return;
    }
    if (g !== null && g !== undefined && (!Number.isFinite(g) || g < 0 || g > max)) {
      setEditError(`La note obtenue ne peut pas dépasser le barème maximal (${max}).`);
      return;
    }
    setEditError(null);

    await onSaveEvaluation({
      id: editingEval.evaluation.id,
      ecueId: editingEval.ecueId,
      title: editingEval.evaluation.title,
      grade: editingEval.evaluation.grade,
      maxGrade: max,
      coefficient: editingEval.evaluation.coefficient || 1,
      date: editingEval.evaluation.date,
      isSimulated: editingEval.evaluation.isSimulated,
    });

    setEditingEval(null);
  };

  if (!currentUE) {
    return (
      <div className="flex items-center justify-center p-8">
        <p className="font-title text-title-md">Aucune UE disponible</p>
      </div>
    );
  }

  const ueStats = computeUEStats(currentUE);
  const totalUECredits = currentUE.ecues.reduce((sum, e) => sum + e.credits, 0);

  return (
    <div className="w-full max-w-6xl mx-auto px-gutter-md md:px-gutter-xl py-gutter-lg flex flex-col gap-gutter-lg">
      {/* Mobile Back Header */}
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
            Ton semestre · {semester.ues.length} UE
          </span>
          <h2 className="font-headline text-headline-lg text-on-surface">Tes matières</h2>
        </div>
      </div>

      {/* Main Grid: Left = 5 cols (list of UEs), Right = 7 cols (Selected UE subjects) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Left column */}
        <section aria-label="Unités d'enseignement" className="lg:col-span-5 flex flex-col gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm uppercase text-on-surface-muted">
              Ton semestre · {semester.ues.length} UE
            </span>
            <h2 className="font-headline text-headline-md text-on-surface">
              Tes unités d'enseignement
            </h2>
          </div>

          <div id="ue-list" className="flex flex-col gap-gutter-sm">
            {semester.ues.map((ue) => {
              const isActive = ue.id === activeUEId;
              const isExpanded = mobileExpandedUE === ue.id;
              const stats = computeUEStats(ue);
              const avg = stats.realAverage;

              return (
                <div key={ue.id} className="flex flex-col">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveUEId(ue.id);
                      setMobileExpandedUE(isExpanded ? null : ue.id);
                    }}
                    aria-pressed={isActive}
                    aria-expanded={isExpanded}
                    className={`nb-card ${
                      isActive ? 'nb-ue-active' : 'nb-ue-inactive'
                    } rounded-md px-gutter-md py-gutter-md flex items-center justify-between gap-gutter-md text-left cursor-pointer transition-colors duration-press min-h-[48px]`}
                  >
                    <span className="font-title text-title-md">{ue.name}</span>
                    <div className="flex items-center gap-gutter-sm shrink-0">
                      <span className="font-title text-title-md tabular-nums">
                        {formatGrade(avg)} / 20
                      </span>
                      <Icon
                        name="chevron_right"
                        size={20}
                        className={isActive ? 'text-on-primary' : 'text-on-surface'}
                      />
                    </div>
                  </button>

                  {/* Mobile inline accordion content */}
                  {isExpanded && (
                    <div className="lg:hidden mt-2 p-gutter-sm nb-card bg-surface rounded-md flex flex-col gap-gutter-md">
                      {ue.ecues.map((ecue) => {
                        const ecueAvg = calculateECUEAverage(ecue);
                        return (
                          <div
                            key={ecue.id}
                            className="nb-card bg-surface-elevated rounded-md p-gutter-md flex flex-col gap-gutter-sm"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-title text-title-md">{ecue.name}</span>
                              <span className="font-title text-title-md tabular-nums shrink-0">
                                {formatGrade(ecueAvg)} / 20
                              </span>
                            </div>
                            <div className="nb-bar-track-thin">
                              <div
                                className="nb-bar-fill-primary"
                                style={{
                                  width: `${Math.min(100, ((ecueAvg ?? 0) / 20) * 100)}%`,
                                }}
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() => onOpenAddGradeForECUE(ecue.id, ue.id)}
                              className="nb-btn-primary font-title text-body-md rounded-md py-2 px-4 mt-1 inline-flex items-center justify-center gap-1 self-start cursor-pointer min-h-[44px]"
                            >
                              <Icon name="add" size={18} className="text-on-primary" />
                              <span>Ajouter note</span>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Right column: Desktop Detail Panel */}
        <section
          aria-label="Matières de l'UE sélectionnée"
          className="hidden lg:flex lg:col-span-7 flex-col gap-gutter-md"
        >
          <header className="flex items-end justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm uppercase text-on-surface-muted">
                Matières de l'UE · {totalUECredits} ECTS
              </span>
              <h2 className="font-headline text-headline-lg text-on-surface">
                {currentUE.name}
              </h2>
            </div>
            <span className="font-headline text-headline-md text-on-surface tabular-nums shrink-0">
              {formatGrade(ueStats.realAverage)} / 20
            </span>
          </header>

          <div id="subjects-container" className="flex flex-col gap-gutter-md">
            {currentUE.ecues.map((ecue) => {
              const ecueAverage = calculateECUEAverage(ecue);
              const pct = Math.min(100, Math.max(0, ((ecueAverage ?? 0) / 20) * 100));
              const isElim = ecueAverage !== null && ecueAverage < 6;

              return (
                <article
                  key={ecue.id}
                  className="nb-card bg-surface-elevated text-on-surface rounded-md p-gutter-lg flex flex-col gap-gutter-sm"
                >
                  <div className="flex items-center justify-between gap-gutter-md">
                    <h3 className="font-title text-title-md text-on-surface">{ecue.name}</h3>
                    <div className="flex items-center gap-gutter-md shrink-0">
                      <span className="font-headline text-headline-md text-on-surface tabular-nums">
                        {formatGrade(ecueAverage)} / 20
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenAddGradeForECUE(ecue.id, currentUE.id)}
                        className="nb-btn-primary font-title text-body-md rounded-md px-gutter-md py-1.5 inline-flex items-center gap-1 cursor-pointer min-h-[40px]"
                      >
                        <Icon name="add" size={16} className="text-on-primary" />
                        <span>Évaluation</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-gutter-lg">
                    <div className="flex items-center gap-gutter-xs">
                      <Icon name="schedule" size={18} className="text-on-surface" />
                      <span className="font-body text-body-md text-on-surface tabular-nums">
                        {ecue.hours || 36} h
                      </span>
                    </div>
                    <div className="flex items-center gap-gutter-xs">
                      <Icon name="workspace_premium" size={18} className="text-on-surface" />
                      <span className="font-body text-body-md text-on-surface tabular-nums">
                        {ecue.credits} ECTS
                      </span>
                    </div>
                  </div>

                  {/* Bullet bar with 10/20 threshold marker */}
                  <div
                    className="nb-bar-track-thin"
                    role="progressbar"
                    aria-valuenow={ecueAverage ?? 0}
                    aria-valuemin={0}
                    aria-valuemax={20}
                    aria-label={`Moyenne ${ecue.name} : ${formatGrade(ecueAverage)} sur 20`}
                  >
                    <div
                      className="h-full"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: isElim ? 'var(--color-danger)' : 'var(--color-primary)',
                      }}
                    />
                    <div
                      className="absolute top-0 bottom-0 w-0.5"
                      style={{ left: '50%', backgroundColor: 'var(--color-danger)' }}
                    />
                  </div>

                  {/* Evaluations Table */}
                  {ecue.evaluations.length > 0 && (
                    <div className="nb-card bg-surface-card text-on-surface rounded-md overflow-hidden mt-2">
                      <table className="w-full border-collapse text-left text-sm">
                        <thead className="nb-table-head">
                          <tr>
                            <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-sm uppercase text-on-surface">
                              Intitulé
                            </th>
                            <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-sm uppercase text-on-surface">
                              Note
                            </th>
                            <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-sm uppercase text-on-surface">
                              Coef.
                            </th>
                            <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-sm uppercase text-on-surface">
                              Date
                            </th>
                            <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-sm uppercase text-on-surface text-right">
                              Statut
                            </th>
                            <th scope="col" className="px-gutter-sm py-gutter-sm text-right">
                              <span className="sr-only">Actions</span>
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {ecue.evaluations.map((ev) => (
                            <tr
                              key={ev.id}
                              className={ev.isSimulated || ev.grade === null ? 'nb-row-dashed' : 'nb-row-solid'}
                            >
                              <td className="px-gutter-md py-gutter-sm font-title text-body-md font-bold">
                                {ev.title}
                              </td>
                              <td className="px-gutter-md py-gutter-sm font-body text-body-md font-bold tabular-nums">
                                {formatTableGrade(ev)}
                              </td>
                              <td className="px-gutter-md py-gutter-sm font-body text-body-md tabular-nums">
                                {ev.coefficient}
                              </td>
                              <td className="px-gutter-md py-gutter-sm font-body text-body-md text-on-surface-muted">
                                {ev.date || '—'}
                              </td>
                              <td className="px-gutter-md py-gutter-sm text-right">
                                {ev.grade === null ? (
                                  <span className="nb-pill-upcoming rounded-full px-gutter-sm py-0.5 font-label text-[11px] inline-block">
                                    non notée
                                  </span>
                                ) : ev.isSimulated ? (
                                  <span className="nb-tag-sim rounded-full px-gutter-sm py-0.5 font-label text-[11px] inline-block">
                                    simulée
                                  </span>
                                ) : (
                                  <span className="nb-pill-validated rounded-full px-gutter-sm py-0.5 font-label text-[11px] inline-block">
                                    notée
                                  </span>
                                )}
                              </td>
                              <td className="px-gutter-sm py-gutter-sm text-right whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => setEditingEval({ ecueId: ecue.id, evaluation: ev })}
                                  className="text-on-surface hover:opacity-75 p-2 rounded-md cursor-pointer inline-flex items-center justify-center min-w-[36px] min-h-[36px]"
                                  aria-label={`Modifier ${ev.title}`}
                                  title="Modifier"
                                >
                                  <Icon name="edit" size={16} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDeleteEvaluation(ev.id, ecue.id)}
                                  className="text-danger hover:opacity-75 p-2 rounded-md cursor-pointer inline-flex items-center justify-center min-w-[36px] min-h-[36px]"
                                  aria-label={`Supprimer ${ev.title}`}
                                  title="Supprimer"
                                >
                                  <Icon name="delete" size={16} />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      </div>

      {/* Accessible Focus-Trapped Edit Evaluation Modal */}
      {editingEval && (
        <div
          className="fixed inset-0 nb-backdrop flex items-center justify-center p-gutter-md z-50"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeEditModal();
          }}
        >
          <div
            ref={editModalRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-eval-title"
            tabIndex={-1}
            className="nb-card bg-surface text-on-surface w-full max-w-md p-gutter-lg rounded-md flex flex-col gap-gutter-md animate-surface-enter"
          >
            <header className="flex items-center justify-between">
              <h3 id="edit-eval-title" className="font-headline text-headline-md">
                Modifier la note
              </h3>
              <button
                type="button"
                onClick={closeEditModal}
                aria-label="Fermer la modale"
                className="nb-btn-close bg-surface-elevated text-on-surface rounded-md w-11 h-11 inline-flex items-center justify-center cursor-pointer"
              >
                <Icon name="close" size={20} />
              </button>
            </header>

            <form onSubmit={handleEditSubmit} className="flex flex-col gap-gutter-md">
              {editError && (
                <div role="alert" className="nb-card bg-surface border-danger text-danger rounded-md p-gutter-sm font-title text-body-md font-bold">
                  {editError}
                </div>
              )}

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-title text-body-md font-bold">Titre</span>
                <input
                  type="text"
                  value={editingEval.evaluation.title}
                  onChange={(e) =>
                    setEditingEval({
                      ...editingEval,
                      evaluation: { ...editingEval.evaluation, title: e.target.value },
                    })
                  }
                  required
                  className="nb-input bg-surface-elevated text-on-surface px-gutter-md py-gutter-sm font-body text-body-lg min-h-11"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-title text-body-md font-bold">Note obtenue</span>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    max={editingEval.evaluation.maxGrade || 20}
                    value={editingEval.evaluation.grade ?? ''}
                    onChange={(e) =>
                      setEditingEval({
                        ...editingEval,
                        evaluation: {
                          ...editingEval.evaluation,
                          grade: e.target.value !== '' ? parseFloat(e.target.value) : null,
                        },
                      })
                    }
                    placeholder="Ex: 15"
                    className="nb-input bg-surface-elevated text-on-surface px-gutter-md py-gutter-sm font-body text-body-lg tabular-nums min-h-11"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-title text-body-md font-bold">Note maximale</span>
                  <input
                    type="number"
                    step="any"
                    min="0.01"
                    value={editingEval.evaluation.maxGrade ?? 20}
                    onChange={(e) =>
                      setEditingEval({
                        ...editingEval,
                        evaluation: {
                          ...editingEval.evaluation,
                          maxGrade: e.target.value !== '' ? parseFloat(e.target.value) : 20,
                        },
                      })
                    }
                    className="nb-input bg-surface-elevated text-on-surface px-gutter-md py-gutter-sm font-body text-body-lg tabular-nums min-h-11"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-title text-body-md font-bold">Coefficient</span>
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    value={editingEval.evaluation.coefficient}
                    onChange={(e) =>
                      setEditingEval({
                        ...editingEval,
                        evaluation: {
                          ...editingEval.evaluation,
                          coefficient: parseFloat(e.target.value) || 1,
                        },
                      })
                    }
                    className="nb-input bg-surface-elevated text-on-surface px-gutter-md py-gutter-sm font-body text-body-lg tabular-nums min-h-11"
                  />
                </label>
              </div>

              {editingEval.evaluation.grade !== null &&
                editingEval.evaluation.grade !== undefined &&
                (editingEval.evaluation.maxGrade || 20) > 0 &&
                editingEval.evaluation.grade >= 0 &&
                editingEval.evaluation.grade <= (editingEval.evaluation.maxGrade || 20) && (
                  <div className="nb-card bg-surface-elevated rounded-md px-gutter-md py-gutter-sm flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="font-title font-bold tabular-nums">
                      Résultat : {formatScoreValue(editingEval.evaluation.grade)}/
                      {formatScoreValue(editingEval.evaluation.maxGrade || 20)}
                    </span>
                    <span className="font-title font-bold text-primary tabular-nums">
                      Équivalent sur 20 :{' '}
                      {(
                        (editingEval.evaluation.grade / (editingEval.evaluation.maxGrade || 20)) *
                        20
                      )
                        .toFixed(2)
                        .replace(/\.00$/, '')
                        .replace('.', ',')}
                      /20
                    </span>
                  </div>
                )}

              <div className="flex items-center gap-gutter-sm min-h-[44px]">
                <input
                  type="checkbox"
                  id="edit-simulated"
                  checked={Boolean(editingEval.evaluation.isSimulated)}
                  onChange={(e) =>
                    setEditingEval({
                      ...editingEval,
                      evaluation: {
                        ...editingEval.evaluation,
                        isSimulated: e.target.checked,
                      },
                    })
                  }
                  className="w-5 h-5 accent-primary cursor-pointer"
                />
                <label htmlFor="edit-simulated" className="font-title text-body-md cursor-pointer">
                  Note simulée (indicative)
                </label>
              </div>

              <div className="flex gap-gutter-sm pt-gutter-xs">
                <button
                  type="submit"
                  className="nb-btn-primary font-title text-body-lg font-bold rounded-md px-gutter-lg py-gutter-sm min-h-12 flex-1 cursor-pointer"
                >
                  Enregistrer les modifications
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

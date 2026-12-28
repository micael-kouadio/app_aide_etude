import React, { useState, useEffect, useRef } from 'react';
import type { Semester } from '../../../shared/src/types.ts';
import { fireConfetti } from '../utils/confetti.ts';
import { Icon } from './Icon.tsx';
import { useModalFocusTrap } from '../utils/useModalFocusTrap.ts';

interface AddGradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  semester: Semester;
  defaultEcueId?: string;
  onSaveEvaluation: (evaluation: any) => Promise<void>;
}

interface FieldErrors {
  title?: string;
  grade?: string;
  maxGrade?: string;
  coeff?: string;
}

export const AddGradeModal: React.FC<AddGradeModalProps> = ({
  isOpen,
  onClose,
  semester,
  defaultEcueId,
  onSaveEvaluation,
}) => {
  const allECUEs = semester.ues.flatMap((u) =>
    u.ecues.map((e) => ({
      ...e,
      ueName: u.name,
      ueId: u.id,
    }))
  );

  const [selectedECUEId, setSelectedECUEId] = useState<string>(
    defaultEcueId || allECUEs[0]?.id || ''
  );
  const [title, setTitle] = useState('');
  const [grade, setGrade] = useState('');
  const [maxGrade, setMaxGrade] = useState('20');
  const [coeff, setCoeff] = useState('1');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [isSimulated, setIsSimulated] = useState(false);

  const [errors, setErrors] = useState<FieldErrors>({});
  const [showErrorSummary, setShowErrorSummary] = useState(false);
  const errorSummaryRef = useRef<HTMLDivElement | null>(null);
  const modalRef = useModalFocusTrap(isOpen, onClose);

  useEffect(() => {
    if (isOpen) {
      setSelectedECUEId(defaultEcueId || allECUEs[0]?.id || '');
      setErrors({});
      setShowErrorSummary(false);
    }
  }, [isOpen, defaultEcueId]);

  if (!isOpen) return null;

  const currentECUE = allECUEs.find((e) => e.id === selectedECUEId) || allECUEs[0];

  const validateField = (field: keyof FieldErrors): string | undefined => {
    if (field === 'title') {
      if (!title.trim()) return "Saisis l'intitulé de l'épreuve (ex : Contrôle d'Algèbre).";
    }
    if (field === 'maxGrade') {
      const max = parseFloat(maxGrade);
      if (maxGrade.trim() === '' || isNaN(max) || max <= 0) {
        return 'Le barème maximal doit être supérieur à 0.';
      }
      if (max > 1000) {
        return 'Le barème maximal ne peut pas dépasser 1000.';
      }
    }
    if (field === 'grade') {
      const parsed = parseFloat(grade);
      const max = parseFloat(maxGrade);
      if (grade.trim() === '' || isNaN(parsed)) return 'Indique une note numérique valide.';
      if (parsed < 0) return 'La note doit être supérieure ou égale à 0.';
      if (!isNaN(max) && max > 0 && parsed > max) {
        return `La note obtenue ne peut pas dépasser le barème maximal (${max}).`;
      }
    }
    if (field === 'coeff') {
      const c = parseFloat(coeff);
      if (isNaN(c) || c <= 0) return 'Le coefficient doit être supérieur à 0.';
    }
    return undefined;
  };

  const handleBlur = (field: keyof FieldErrors) => {
    const err = validateField(field);
    setErrors((prev) => {
      const next = { ...prev };
      if (err) next[field] = err;
      else delete next[field];
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const nextErrors: FieldErrors = {};
    const titleErr = validateField('title');
    const maxErr = validateField('maxGrade');
    const gradeErr = validateField('grade');
    const coeffErr = validateField('coeff');
    if (titleErr) nextErrors.title = titleErr;
    if (maxErr) nextErrors.maxGrade = maxErr;
    if (gradeErr) nextErrors.grade = gradeErr;
    if (coeffErr) nextErrors.coeff = coeffErr;

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setShowErrorSummary(true);
      setTimeout(() => errorSummaryRef.current?.focus(), 0);
      return;
    }

    const parsedMax = parseFloat(maxGrade);
    const parsedGrade = parseFloat(grade);
    const normalizedOn20 = (parsedGrade / parsedMax) * 20;

    await onSaveEvaluation({
      ecueId: selectedECUEId,
      title: title.trim(),
      grade: parsedGrade,
      maxGrade: parsedMax,
      coefficient: parseFloat(coeff) || 1,
      date: date || undefined,
      isSimulated,
    });

    if (normalizedOn20 >= 14 && !isSimulated) {
      fireConfetti();
    }

    setTitle('');
    setGrade('');
    setMaxGrade('20');
    onClose();
  };

  const parsedGradePreview = parseFloat(grade);
  const parsedMaxPreview = parseFloat(maxGrade);
  const hasValidPreview =
    !isNaN(parsedGradePreview) &&
    !isNaN(parsedMaxPreview) &&
    parsedMaxPreview > 0 &&
    parsedGradePreview >= 0 &&
    parsedGradePreview <= parsedMaxPreview;
  const equivalentOn20 = hasValidPreview
    ? Math.round(((parsedGradePreview / parsedMaxPreview) * 20 + Number.EPSILON) * 100) / 100
    : null;

  const errorEntries = Object.entries(errors) as [keyof FieldErrors, string][];

  return (
    <div
      className="fixed inset-0 nb-backdrop flex flex-col justify-end sm:justify-center sm:items-center p-0 sm:p-gutter-md z-50"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-grade-title"
        tabIndex={-1}
        className="nb-card bg-surface text-on-surface w-full max-w-md mx-auto rounded-t-md sm:rounded-md px-gutter-lg pt-gutter-md pb-gutter-xl flex flex-col gap-gutter-md animate-surface-enter max-h-[92vh] overflow-y-auto"
      >
        <div className="flex justify-center sm:hidden">
          <span className="w-11 h-1 rounded-full bg-progression" aria-hidden="true" />
        </div>

        <header className="flex items-center justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm uppercase text-on-surface-muted">
              {currentECUE?.ueName.split('—')[0].trim() || 'Semestre'}
            </span>
            <h2 id="add-grade-title" className="font-headline text-headline-md text-on-surface">
              Ajoute ta note
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la fenêtre d'ajout"
            className="nb-btn-close bg-surface-elevated text-on-surface rounded-md w-11 h-11 inline-flex items-center justify-center shrink-0 cursor-pointer"
          >
            <Icon name="close" size={20} className="text-on-surface" />
          </button>
        </header>

        {showErrorSummary && errorEntries.length > 0 && (
          <div
            ref={errorSummaryRef}
            role="alert"
            tabIndex={-1}
            aria-labelledby="add-grade-error-summary"
            className="nb-card bg-surface border-danger rounded-md p-gutter-md flex flex-col gap-1"
          >
            <h3 id="add-grade-error-summary" className="font-title text-body-md font-bold text-danger">
              Vérifie les champs suivants :
            </h3>
            <ul className="list-disc pl-5 font-body text-body-md text-on-surface">
              {errorEntries.map(([field, msg]) => (
                <li key={field}>
                  <a href={`#add-${field}`} className="underline">
                    {msg}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-title text-body-md font-bold text-on-surface">
              Statut de l'évaluation
            </span>
            <div
              role="radiogroup"
              aria-label="Statut de l'évaluation"
              className="nb-toggle rounded-md p-gutter-xs grid grid-cols-2 gap-gutter-xs bg-surface-elevated"
            >
              <button
                type="button"
                role="radio"
                aria-checked={!isSimulated}
                onClick={() => setIsSimulated(false)}
                className={`${
                  !isSimulated ? 'nb-toggle-active' : 'nb-toggle-idle'
                } rounded-sm py-gutter-sm px-gutter-md font-title text-body-md font-bold text-center cursor-pointer transition-colors duration-press min-h-[44px]`}
              >
                Notée
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={isSimulated}
                onClick={() => setIsSimulated(true)}
                className={`${
                  isSimulated ? 'nb-toggle-active' : 'nb-toggle-idle'
                } rounded-sm py-gutter-sm px-gutter-md font-title text-body-md font-bold text-center cursor-pointer transition-colors duration-press min-h-[44px]`}
              >
                Simulation
              </button>
            </div>
          </div>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-title text-body-md font-bold text-on-surface">Matière</span>
            <select
              value={selectedECUEId}
              onChange={(e) => setSelectedECUEId(e.target.value)}
              className="nb-input bg-surface-elevated text-on-surface font-body text-body-lg px-gutter-md py-gutter-sm min-h-12 cursor-pointer"
            >
              {allECUEs.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name} ({e.ueName.split('—')[0].trim()})
                </option>
              ))}
            </select>
          </label>

          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="add-title" className="font-title text-body-md font-bold text-on-surface">
              Titre de l'épreuve
            </label>
            <input
              id="add-title"
              type="text"
              placeholder="Ex : Contrôle d'Algèbre"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onBlur={() => handleBlur('title')}
              aria-invalid={Boolean(errors.title)}
              aria-describedby={errors.title ? 'add-title-error' : undefined}
              className={`nb-input bg-surface-elevated text-on-surface font-body text-body-lg rounded-md px-gutter-md py-gutter-sm min-h-12 ${
                errors.title ? 'border-danger' : ''
              }`}
            />
            {errors.title && (
              <p id="add-title-error" className="font-body text-body-md text-danger">
                {errors.title}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="add-grade" className="font-title text-body-md font-bold text-on-surface">
                Note obtenue
              </label>
              <input
                id="add-grade"
                type="number"
                step="any"
                min="0"
                max={!isNaN(parsedMaxPreview) && parsedMaxPreview > 0 ? parsedMaxPreview : undefined}
                placeholder="Ex : 15"
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                onBlur={() => handleBlur('grade')}
                aria-invalid={Boolean(errors.grade)}
                aria-describedby={errors.grade ? 'add-grade-error' : undefined}
                className={`nb-input bg-surface-elevated text-on-surface font-body text-body-lg tabular-nums rounded-md px-gutter-md py-gutter-sm min-h-12 ${
                  errors.grade ? 'border-danger' : ''
                }`}
              />
              {errors.grade && (
                <p id="add-grade-error" className="font-body text-body-md text-danger">
                  {errors.grade}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="add-maxGrade" className="font-title text-body-md font-bold text-on-surface">
                Note maximale
              </label>
              <input
                id="add-maxGrade"
                type="number"
                step="any"
                min="0.01"
                placeholder="20"
                value={maxGrade}
                onChange={(e) => setMaxGrade(e.target.value)}
                onBlur={() => {
                  handleBlur('maxGrade');
                  if (grade.trim() !== '') handleBlur('grade');
                }}
                aria-invalid={Boolean(errors.maxGrade)}
                aria-describedby={errors.maxGrade ? 'add-maxGrade-error' : undefined}
                className={`nb-input bg-surface-elevated text-on-surface font-body text-body-lg tabular-nums rounded-md px-gutter-md py-gutter-sm min-h-12 ${
                  errors.maxGrade ? 'border-danger' : ''
                }`}
              />
              {errors.maxGrade && (
                <p id="add-maxGrade-error" className="font-body text-body-md text-danger">
                  {errors.maxGrade}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="add-coeff" className="font-title text-body-md font-bold text-on-surface">
                Coefficient
              </label>
              <input
                id="add-coeff"
                type="number"
                step="0.5"
                min="0.5"
                value={coeff}
                onChange={(e) => setCoeff(e.target.value)}
                onBlur={() => handleBlur('coeff')}
                aria-invalid={Boolean(errors.coeff)}
                aria-describedby={errors.coeff ? 'add-coeff-error' : undefined}
                className={`nb-input bg-surface-elevated text-on-surface font-body text-body-lg tabular-nums rounded-md px-gutter-md py-gutter-sm min-h-12 ${
                  errors.coeff ? 'border-danger' : ''
                }`}
              />
              {errors.coeff && (
                <p id="add-coeff-error" className="font-body text-body-md text-danger">
                  {errors.coeff}
                </p>
              )}
            </div>
          </div>

          {equivalentOn20 !== null && (
            <div className="nb-card bg-surface-elevated rounded-md px-gutter-md py-gutter-sm flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="font-title font-bold text-on-surface tabular-nums">
                Résultat : {parsedGradePreview}/{parsedMaxPreview}
              </span>
              <span className="font-title font-bold text-primary tabular-nums">
                Équivalent sur 20 : {equivalentOn20.toFixed(2).replace(/\.00$/, '').replace('.', ',')}/20
              </span>
            </div>
          )}

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-title text-body-md font-bold text-on-surface">Date</span>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="nb-input bg-surface-elevated text-on-surface font-body text-body-lg rounded-md px-gutter-md py-gutter-sm min-h-12"
            />
          </label>

          <div className="pt-gutter-xs">
            <button
              type="submit"
              className="nb-btn-primary w-full font-title text-title-md rounded-md px-gutter-lg py-gutter-md min-h-12 inline-flex items-center justify-center cursor-pointer"
            >
              Enregistrer l'évaluation
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

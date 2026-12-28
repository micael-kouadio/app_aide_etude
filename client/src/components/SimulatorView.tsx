import React, { useState } from 'react';
import type { Semester } from '../../../shared/src/types.ts';
import { solveRequiredGrade } from '../../../shared/src/academicEngine.ts';
import { Icon } from './Icon.tsx';

interface SimulatorViewProps {
  semester: Semester;
}

export const SimulatorView: React.FC<SimulatorViewProps> = ({ semester }) => {
  const allECUEs = semester.ues.flatMap((u) =>
    u.ecues.map((e) => ({
      ...e,
      ueName: u.name,
      ueId: u.id,
    }))
  );

  const [selectedECUEId, setSelectedECUEId] = useState<string>(allECUEs[0]?.id || '');
  const [simulatedNotes, setSimulatedNotes] = useState<Array<{ id: string; grade: number; coeff: number }>>([
    { id: 'sim-init', grade: 14.0, coeff: 2 },
  ]);
  const [inputVal, setInputVal] = useState<string>('15,5 (coeff. 2)');
  const [inputError, setInputError] = useState<string | null>(null);

  // Interactive solver controls
  const [targetGrade, setTargetGrade] = useState<number>(10);
  const [targetCoeff, setTargetCoeff] = useState<number>(2);

  const selectedECUE = allECUEs.find((e) => e.id === selectedECUEId) || allECUEs[0];

  const formatGrade = (val: number | null | undefined): string => {
    if (val === null || val === undefined || isNaN(val)) return '--';
    return val.toFixed(2).replace('.', ',');
  };

  const formatShort = (val: number | null | undefined): string => {
    if (val === null || val === undefined || isNaN(val)) return '--';
    return val.toFixed(1).replace('.', ',');
  };

  const realEvaluations = selectedECUE
    ? selectedECUE.evaluations.filter((ev) => ev.grade !== null && !ev.isSimulated)
    : [];

  let realSum = 0;
  let realCoeff = 0;
  realEvaluations.forEach((ev) => {
    const g = ev.grade ?? 0;
    const c = ev.coefficient > 0 ? ev.coefficient : 1;
    realSum += g * c;
    realCoeff += c;
  });
  const baseAvg = realCoeff > 0 ? realSum / realCoeff : null;

  let totalSum = realSum;
  let totalCoeff = realCoeff;
  simulatedNotes.forEach((sn) => {
    totalSum += sn.grade * sn.coeff;
    totalCoeff += sn.coeff;
  });
  const forecastAvg = totalCoeff > 0 ? totalSum / totalCoeff : null;
  const diff = forecastAvg !== null && baseAvg !== null ? forecastAvg - baseAvg : null;

  const handleTestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = inputVal.replace(',', '.');
    const matches = cleaned.match(/([0-9]+(?:\.[0-9]+)?)/g);
    if (!matches || matches.length === 0) {
      setInputError('Entre une note valide (ex : 15,5 (coeff. 2)).');
      return;
    }

    const g = parseFloat(matches[0]);
    const c = matches.length > 1 ? parseFloat(matches[1]) : 2;

    if (isNaN(g) || g < 0 || g > 20) {
      setInputError('La note doit être comprise entre 0 et 20.');
      return;
    }
    if (isNaN(c) || c <= 0) {
      setInputError('Le coefficient doit être supérieur à 0.');
      return;
    }

    setInputError(null);
    setSimulatedNotes((prev) => [
      ...prev,
      { id: `sim-${Date.now()}`, grade: g, coeff: c },
    ]);
  };

  const handleRemoveSim = (id: string) => {
    setSimulatedNotes((prev) => prev.filter((sn) => sn.id !== id));
  };

  const solverResult = selectedECUE
    ? solveRequiredGrade(selectedECUE.evaluations, targetGrade, targetCoeff, 20)
    : null;

  return (
    <div className="w-full max-w-6xl mx-auto px-gutter-md md:px-gutter-xl py-gutter-lg grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
      {/* Left card (7 cols): Simulator */}
      <section
        aria-label="Simulateur de moyenne"
        className="lg:col-span-7 nb-card bg-surface-elevated text-on-surface rounded-md p-gutter-lg flex flex-col gap-gutter-lg"
      >
        <header className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm uppercase text-on-surface-muted">
            Teste tes futures notes
          </span>
          <h2 className="font-headline text-headline-md text-on-surface">
            Simulateur de notes
          </h2>
        </header>

        {/* Subject select */}
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="subject-select" className="font-title text-title-md text-on-surface">
            Matière
          </label>
          <select
            id="subject-select"
            value={selectedECUEId}
            onChange={(e) => {
              setSelectedECUEId(e.target.value);
              setSimulatedNotes([]);
            }}
            className="nb-input bg-surface text-on-surface font-body text-body-lg px-gutter-md py-gutter-sm min-h-11 cursor-pointer"
          >
            {allECUEs.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name} ({e.ueName.split('—')[0].trim()})
              </option>
            ))}
          </select>
        </div>

        {/* Real & Simulated Chips */}
        <div className="flex flex-col gap-gutter-sm">
          <span className="font-label text-label-sm uppercase text-on-surface-muted">
            Notes réelles
          </span>
          <div id="real-chips" className="flex flex-wrap items-center gap-gutter-sm min-h-[38px]">
            {realEvaluations.length > 0 ? (
              realEvaluations.map((ev) => (
                <span
                  key={ev.id}
                  className="nb-chip-real rounded-full px-gutter-md py-gutter-xs inline-flex items-center gap-gutter-xs tabular-nums"
                >
                  <span className="font-title text-body-md font-bold">{formatShort(ev.grade)}</span>
                  <span className="font-body text-body-md text-on-surface">
                    coeff. {ev.coefficient}
                  </span>
                </span>
              ))
            ) : (
              <span className="font-body text-body-md text-on-surface-muted italic">
                Aucune note réelle enregistrée
              </span>
            )}
          </div>

          <span className="font-label text-label-sm uppercase text-on-surface-muted pt-gutter-xs">
            Notes simulées
          </span>
          <div id="sim-chips" className="flex flex-wrap items-center gap-gutter-sm min-h-[40px]">
            {simulatedNotes.length === 0 ? (
              <span className="font-body text-body-md text-on-surface-muted italic">
                Ajoute une note test ci-dessous pour voir l'impact.
              </span>
            ) : (
              simulatedNotes.map((sn) => (
                <span
                  key={sn.id}
                  className="nb-chip-sim rounded-full px-gutter-md py-1 inline-flex items-center gap-gutter-sm tabular-nums"
                >
                  <span className="font-title text-body-md font-bold">{formatShort(sn.grade)}</span>
                  <span className="font-body text-body-md text-on-surface">
                    coeff. {sn.coeff}
                  </span>
                  <span className="nb-tag-sim rounded-full px-gutter-sm font-label text-[11px]">
                    simulée
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveSim(sn.id)}
                    aria-label={`Supprimer la note simulée ${formatShort(sn.grade)}`}
                    className="w-7 h-7 rounded-full inline-flex items-center justify-center hover:bg-surface-muted cursor-pointer"
                  >
                    <Icon name="close" size={14} className="text-on-surface" />
                  </button>
                </span>
              ))
            )}
          </div>
        </div>

        {/* Input form */}
        <form id="sim-form" className="flex flex-col gap-gutter-xs" onSubmit={handleTestSubmit} noValidate>
          <div className="flex items-end gap-gutter-sm">
            <label className="flex flex-col gap-gutter-xs flex-1 min-w-0">
              <span className="font-title text-title-md text-on-surface">Ajoute une note test</span>
              <input
                id="sim-grade-input"
                type="text"
                inputMode="decimal"
                placeholder="Ex : 15,5 (coeff. 2)"
                value={inputVal}
                onChange={(e) => {
                  setInputVal(e.target.value);
                  if (inputError) setInputError(null);
                }}
                aria-invalid={Boolean(inputError)}
                aria-describedby={inputError ? 'sim-input-error' : undefined}
                className="nb-input bg-surface text-on-surface font-body text-body-lg tabular-nums px-gutter-md py-gutter-sm min-h-11 w-full"
              />
            </label>
            <button
              type="submit"
              className="nb-btn-primary font-title text-title-md rounded-md px-gutter-md py-gutter-sm min-h-11 inline-flex items-center justify-center shrink-0 cursor-pointer"
            >
              <span>Tester</span>
            </button>
          </div>
          {inputError && (
            <p id="sim-input-error" role="alert" className="font-body text-body-md text-danger font-bold">
              {inputError}
            </p>
          )}
        </form>

        {/* Forecast Average card */}
        <article className="nb-card bg-action text-on-action rounded-md p-gutter-lg flex flex-col gap-gutter-sm">
          <header>
            <span className="font-label text-label-sm uppercase text-on-action">
              Ta moyenne prévue (indicative)
            </span>
          </header>
          <div className="flex items-baseline gap-gutter-xs tabular-nums">
            <span className="font-display text-display-lg text-on-action">
              {formatGrade(forecastAvg)}
            </span>
            <span className="font-headline text-headline-md text-on-action">/ 20</span>
          </div>
          <p className="font-body text-body-lg text-on-action tabular-nums">
            {diff !== null
              ? `${diff >= 0 ? `+${formatGrade(diff)}` : formatGrade(diff)} pts · `
              : ''}
            {forecastAvg !== null && forecastAvg >= 10
              ? 'Tu passes au-dessus de 10 !'
              : 'Continue d’explorer tes options pour franchir 10 !'}
          </p>
        </article>
      </section>

      {/* Right card (5 cols): Interactive Solver */}
      <section
        aria-label="Quelle note me faut-il ?"
        className="lg:col-span-5 nb-card bg-surface-elevated text-on-surface rounded-md p-gutter-lg flex flex-col gap-gutter-lg"
      >
        <header className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm uppercase text-on-surface-muted">
            Objectif du semestre
          </span>
          <h2 className="font-headline text-headline-md text-on-surface">
            Quelle note me faut-il ?
          </h2>
        </header>

        <div className="grid grid-cols-3 gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm uppercase text-on-surface-muted">
              Actuelle
            </span>
            <span className="font-title text-title-md text-on-surface tabular-nums">
              {formatGrade(baseAvg)}
            </span>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm uppercase text-on-surface-muted">
              Objectif
            </span>
            <span className="font-title text-title-md text-on-surface tabular-nums">
              {targetGrade} / 20
            </span>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm uppercase text-on-surface-muted">
              Coeff.
            </span>
            <span className="font-title text-title-md text-on-surface tabular-nums">
              {targetCoeff}
            </span>
          </div>
        </div>

        {/* Interactive sliders/controls */}
        <div className="flex flex-col gap-gutter-md pt-2 nb-divider">
          <label className="flex flex-col gap-1">
            <div className="flex justify-between font-title text-body-md font-bold">
              <span>Moyenne visée</span>
              <span className="tabular-nums">{targetGrade} / 20</span>
            </div>
            <input
              type="range"
              min="8"
              max="18"
              step="0.5"
              value={targetGrade}
              onChange={(e) => setTargetGrade(parseFloat(e.target.value))}
              className="w-full accent-primary cursor-pointer min-h-[32px]"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-title text-body-md font-bold">Coefficient de la prochaine épreuve</span>
            <input
              type="number"
              min="0.5"
              max="6"
              step="0.5"
              value={targetCoeff}
              onChange={(e) => setTargetCoeff(Math.max(0.5, parseFloat(e.target.value) || 1))}
              className="nb-input bg-surface text-on-surface px-gutter-md py-gutter-xs font-body text-body-lg tabular-nums min-h-11"
            />
          </label>
        </div>

        {/* Computed Result */}
        {solverResult && (
          <div className="flex items-center justify-between gap-gutter-md pt-gutter-sm nb-divider">
            <div className="flex items-baseline gap-gutter-xs tabular-nums">
              <span className="font-display text-display-lg text-on-surface">
                {solverResult.isAchievable ? formatGrade(solverResult.requiredGrade) : '> 20'}
              </span>
              <span className="font-headline text-headline-md text-on-surface-muted">/ 20</span>
            </div>
            <span
              role="status"
              className={`rounded-full px-gutter-md py-gutter-xs inline-flex items-center gap-1 shrink-0 font-label text-label-sm ${
                solverResult.isAchievable ? 'nb-pill-validated' : 'nb-pill-at-risk'
              }`}
            >
              <Icon
                name={solverResult.isAchievable ? 'check' : 'warning'}
                size={14}
                className={solverResult.isAchievable ? 'text-on-primary' : 'text-on-danger'}
              />
              <span>
                {!solverResult.isAchievable
                  ? 'Hors de portée'
                  : solverResult.requiredGrade <= 13
                  ? 'Atteignable'
                  : 'Ambitieux'}
              </span>
            </span>
          </div>
        )}
      </section>
    </div>
  );
};

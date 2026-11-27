import React, { useState } from 'react';
import { Calculator, Target, Sparkles, CheckCircle2, AlertTriangle, ArrowRight } from 'lucide-react';
import type { Semester } from '../../../shared/src/types.ts';
import { solveRequiredGrade, calculateECUEAverage } from '../../../shared/src/academicEngine.ts';
import { fireConfetti } from '../utils/confetti.ts';

interface SimulatorViewProps {
  semester: Semester;
}

export const SimulatorView: React.FC<SimulatorViewProps> = ({ semester }) => {
  const allECUEs = semester.ues.flatMap((u) =>
    u.ecues.map((e) => ({
      ...e,
      ueName: u.name,
      ueColor: u.color,
    }))
  );

  const [selectedECUEId, setSelectedECUEId] = useState<string>(allECUEs[0]?.id || '');
  const [targetGrade, setTargetGrade] = useState<number>(14);
  const [upcomingCoeff, setUpcomingCoeff] = useState<number>(2);

  const selectedECUE = allECUEs.find((e) => e.id === selectedECUEId) || allECUEs[0];
  const currentAverage = selectedECUE ? calculateECUEAverage(selectedECUE) : null;

  const solverResult = selectedECUE
    ? solveRequiredGrade(selectedECUE.evaluations, targetGrade, upcomingCoeff, 20)
    : null;

  return (
    <div className="flex flex-col gap-6 max-w-6xl mx-auto animate-fade-in-up">
      {/* En-tête épuré avec animation */}
      <div className="bg-white border border-slate-200/80 p-6 rounded-2xl shadow-card transition-all duration-300 hover:shadow-card-hover">
        <div className="flex items-center gap-2.5 mb-1.5">
          <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center transition-transform hover:rotate-12 duration-300">
            <Calculator className="w-5 h-5" />
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Simulateur & Calculateur d'Objectifs
          </h1>
        </div>
        <p className="text-xs sm:text-sm text-slate-500">
          Anticipez vos résultats : calculez précisément la note minimale requise sur vos prochains contrôles ou examens pour atteindre votre moyenne cible.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Simulateur Inversé : Solveur de Note */}
        <div className="card-neo flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-2">
                <Target className="w-4 h-4 text-indigo-600" />
                <h2 className="font-bold text-sm text-slate-900">
                  Calculateur : « Quelle note me faut-il ? »
                </h2>
              </div>
              <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">
                Temps Réel
              </span>
            </div>

            <div className="flex flex-col gap-4 text-xs font-semibold">
              {/* Choix de la matière */}
              <div>
                <label className="block mb-1.5 text-slate-600">Sélectionnez la matière (ECUE)</label>
                <select
                  value={selectedECUEId}
                  onChange={(e) => setSelectedECUEId(e.target.value)}
                  className="input-neo cursor-pointer"
                >
                  {allECUEs.map((ecue) => (
                    <option key={ecue.id} value={ecue.id}>
                      {ecue.name} ({ecue.ueName.split('—')[0].trim()})
                    </option>
                  ))}
                </select>
              </div>

              {/* État actuel de la matière */}
              <div className="p-3.5 bg-slate-50 border border-slate-200/60 rounded-xl flex justify-between items-center transition-all hover:bg-slate-100/70">
                <div>
                  <p className="text-[11px] text-slate-400 uppercase tracking-wider">Moyenne actuelle</p>
                  <p className="text-lg font-bold font-mono text-slate-900">
                    {currentAverage !== null ? `${currentAverage.toFixed(2)} / 20` : 'Aucune note'}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] text-slate-400 uppercase tracking-wider">Évaluations passées</p>
                  <p className="text-sm font-bold text-slate-700">
                    {selectedECUE?.evaluations.filter((e) => e.grade !== null).length} note(s)
                  </p>
                </div>
              </div>

              {/* Objectif de moyenne visé avec Slider fluide */}
              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className="text-slate-600">Moyenne visée sur cette matière :</label>
                  <span className="font-mono text-sm font-extrabold text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-full transition-transform hover:scale-105">
                    {targetGrade.toFixed(1)} / 20
                  </span>
                </div>
                <input
                  type="range"
                  min="6"
                  max="20"
                  step="0.5"
                  value={targetGrade}
                  onChange={(e) => setTargetGrade(parseFloat(e.target.value))}
                  className="w-full accent-indigo-600 cursor-pointer h-2 bg-slate-200 rounded-lg"
                />
                <div className="flex justify-between text-[10px] text-slate-400 font-medium mt-1">
                  <span>6 (Élimination)</span>
                  <span>10 (Validation UE)</span>
                  <span>12 (Validation Semestre)</span>
                  <span>16 (Mention TB)</span>
                </div>
              </div>

              {/* Coefficient de la prochaine épreuve */}
              <div>
                <label className="block mb-1.5 text-slate-600">
                  Coefficient de la prochaine épreuve / Examen
                </label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setUpcomingCoeff(c)}
                      className={`flex-1 py-2 font-bold rounded-xl text-xs transition-all duration-200 hover:scale-105 active:scale-95 ${
                        upcomingCoeff === c
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      Coeff {c}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Résultat du solveur avec animation */}
          {solverResult && (
            <div
              className={`p-4 rounded-xl border mt-6 transition-all duration-300 animate-fade-in-scale ${
                solverResult.isAchievable
                  ? 'bg-emerald-50/90 border-emerald-200 text-emerald-900 shadow-sm'
                  : 'bg-rose-50/90 border-rose-200 text-rose-900 shadow-sm'
              }`}
            >
              <div className="flex items-center gap-2 mb-1.5 font-bold text-xs">
                {solverResult.isAchievable ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Note minimale requise</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-4 h-4 text-rose-600" />
                    <span>Objectif impossible dans ces conditions</span>
                  </>
                )}
              </div>

              <div className="my-1">
                <span className="text-3xl font-extrabold font-mono tracking-tight">
                  {solverResult.requiredGrade.toFixed(2)}
                </span>
                <span className="text-sm font-semibold opacity-70"> / 20</span>
              </div>

              <p className="text-xs font-medium mt-1.5 leading-relaxed">
                {solverResult.message}
              </p>
            </div>
          )}
        </div>

        {/* Rappel des règles clés */}
        <div className="card-neo flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100 mb-4">
              <Sparkles className="w-4 h-4 text-indigo-600" />
              <h2 className="font-bold text-sm text-slate-900">Règlement Académique TS STIC 1</h2>
            </div>

            <div className="flex flex-col gap-3 text-xs leading-relaxed">
              <div className="p-3.5 bg-slate-50 border border-slate-200/60 rounded-xl hover:bg-slate-100/60 transition-colors">
                <p className="font-bold text-slate-900 mb-0.5">1. Note éliminatoire (&lt; 6/20)</p>
                <p className="text-slate-500">
                  Une moyenne inférieure à 6/20 sur un ECUE invalide automatiquement l'UE entière et oblige au rattrapage.
                </p>
              </div>

              <div className="p-3.5 bg-slate-50 border border-slate-200/60 rounded-xl hover:bg-slate-100/60 transition-colors">
                <p className="font-bold text-slate-900 mb-0.5">2. Validation de l'UE (&ge; 10/20)</p>
                <p className="text-slate-500">
                  L'UE est validée si sa moyenne est supérieure ou égale à 10/20 et qu'aucun ECUE n'a de note éliminatoire.
                </p>
              </div>

              <div className="p-3.5 bg-slate-50 border border-slate-200/60 rounded-xl hover:bg-slate-100/60 transition-colors">
                <p className="font-bold text-slate-900 mb-0.5">3. Validation du Semestre (&ge; 12/20)</p>
                <p className="text-slate-500">
                  Toutes les UE doivent être validées et la moyenne semestrielle corrigée des absences doit atteindre au moins 12/20.
                </p>
              </div>

              <div className="p-3.5 bg-slate-50 border border-slate-200/60 rounded-xl hover:bg-slate-100/60 transition-colors">
                <p className="font-bold text-slate-900 mb-0.5">4. Déduction pour absences (-0,1 pt/h)</p>
                <p className="text-slate-500">
                  Chaque heure d'absence non justifiée retire 0,1 point sur votre moyenne semestrielle brute.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 text-center text-[11px] text-slate-400 font-medium">
            NotePilot · TS STIC 1 A&B (S1 2026-2027)
          </div>
        </div>
      </div>
    </div>
  );
};

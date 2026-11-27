import React, { useState } from 'react';
import { Plus, Trash2, Edit2, Clock, Target, ArrowLeft, HelpCircle } from 'lucide-react';
import type { Semester, UE, ECUE, Evaluation, CatchupPolicy } from '../../../shared/src/types.ts';
import { calculateECUEAverage } from '../../../shared/src/academicEngine.ts';
import { fireConfetti } from '../utils/confetti.ts';

interface UEDetailViewProps {
  semester: Semester;
  selectedUEId: string | null;
  onBackToDashboard: () => void;
  onSaveEvaluation: (evaluation: any) => Promise<void>;
  onDeleteEvaluation: (evalId: string, ecueId: string) => Promise<void>;
  onUpdateECUESettings: (ecueId: string, data: any) => Promise<void>;
}

export const UEDetailView: React.FC<UEDetailViewProps> = ({
  semester,
  selectedUEId,
  onBackToDashboard,
  onSaveEvaluation,
  onDeleteEvaluation,
  onUpdateECUESettings,
}) => {
  const [activeUEId, setActiveUEId] = useState<string>(selectedUEId || semester.ues[0]?.id || '');
  const [modalEvaluation, setModalEvaluation] = useState<{
    isOpen: boolean;
    ecueId: string;
    evaluation?: Evaluation;
  }>({ isOpen: false, ecueId: '' });

  const [evalForm, setEvalForm] = useState({
    title: '',
    grade: '',
    maxGrade: '20',
    coefficient: '1',
    date: '',
    isSimulated: false,
  });

  const currentUE = semester.ues.find((u) => u.id === activeUEId) || semester.ues[0];

  const handleOpenAddEval = (ecueId: string, existing?: Evaluation) => {
    if (existing) {
      setEvalForm({
        title: existing.title,
        grade: existing.grade !== null ? String(existing.grade) : '',
        maxGrade: String(existing.maxGrade || 20),
        coefficient: String(existing.coefficient || 1),
        date: existing.date || '',
        isSimulated: Boolean(existing.isSimulated),
      });
    } else {
      setEvalForm({
        title: '',
        grade: '',
        maxGrade: '20',
        coefficient: '1',
        date: new Date().toISOString().split('T')[0],
        isSimulated: false,
      });
    }
    setModalEvaluation({ isOpen: true, ecueId, evaluation: existing });
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!evalForm.title.trim()) return;

    const parsedGrade = evalForm.grade !== '' ? parseFloat(evalForm.grade) : null;
    const payload = {
      id: modalEvaluation.evaluation?.id,
      ecueId: modalEvaluation.ecueId,
      title: evalForm.title.trim(),
      grade: parsedGrade,
      maxGrade: parseFloat(evalForm.maxGrade) || 20,
      coefficient: parseFloat(evalForm.coefficient) || 1,
      date: evalForm.date || undefined,
      isSimulated: evalForm.isSimulated,
    };

    await onSaveEvaluation(payload);

    // Lance des confettis si la note est bonne (>= 14/20) !
    if (parsedGrade !== null && parsedGrade >= 14 && !evalForm.isSimulated) {
      fireConfetti();
    }

    setModalEvaluation({ isOpen: false, ecueId: '' });
  };

  if (!currentUE) {
    return <div>Aucune UE disponible</div>;
  }

  return (
    <div className="flex flex-col gap-6 max-w-6xl mx-auto animate-fade-in-up">
      {/* Navigation et Sélecteur d'UE épuré */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white border border-slate-200/80 p-5 rounded-2xl shadow-card transition-all duration-300 hover:shadow-card-hover">
        <div className="flex items-center gap-3">
          <button
            onClick={onBackToDashboard}
            className="p-2.5 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-all duration-200 hover:scale-105 active:scale-95"
            title="Retour au tableau de bord"
          >
            <ArrowLeft className="w-5 h-5 stroke-[2]" />
          </button>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              {currentUE.name}
            </h1>
            <p className="text-xs text-slate-500 font-medium">
              {currentUE.ecues.length} matière(s) · Total :{' '}
              {currentUE.ecues.reduce((sum, e) => sum + e.credits, 0)} crédits ECTS
            </p>
          </div>
        </div>

        {/* Onglets des UEs */}
        <div className="flex flex-wrap gap-1.5 w-full sm:w-auto">
          {semester.ues.map((ue) => (
            <button
              key={ue.id}
              onClick={() => setActiveUEId(ue.id)}
              className={`text-xs font-semibold px-3 py-1.5 rounded-xl transition-all duration-200 hover:scale-105 active:scale-95 ${
                activeUEId === ue.id
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {ue.code || ue.name.split('—')[0].trim()}
            </button>
          ))}
        </div>
      </div>

      {/* Liste des ECUEs de l'UE active */}
      <div className="flex flex-col gap-5">
        {currentUE.ecues.map((ecue) => {
          const avg = calculateECUEAverage(ecue);
          const isElim = avg !== null && avg < 6;

          return (
            <div
              key={ecue.id}
              className={`card-neo flex flex-col gap-4 border transition-all duration-300 ${
                isElim ? 'border-rose-200 bg-rose-50/20' : 'border-slate-200/80 hover:border-slate-300'
              }`}
            >
              {/* En-tête ECUE */}
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-3 border-b border-slate-100">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base sm:text-lg font-bold text-slate-900">{ecue.name}</h2>
                    {isElim && (
                      <span className="badge-neo bg-rose-50 text-rose-700 border border-rose-200 animate-pulse">
                        Éliminatoire (&lt; 6)
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-xs text-slate-500 font-medium mt-1">
                    <span>{ecue.hours} h d'enseignement</span>
                    <span>•</span>
                    <span>{ecue.credits} crédits ECTS</span>
                    {ecue.unexcusedAbsenceHours > 0 && (
                      <>
                        <span>•</span>
                        <span className="text-rose-600 font-semibold">
                          {ecue.unexcusedAbsenceHours} h d'absence (-{(ecue.unexcusedAbsenceHours * 0.1).toFixed(1)} pt malus)
                        </span>
                      </>
                    )}
                  </div>
                </div>

                {/* Moyenne ECUE */}
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-[11px] font-semibold uppercase text-slate-400">Moyenne</p>
                    <p className="text-2xl font-extrabold font-mono text-slate-900">
                      {avg !== null ? avg.toFixed(2) : '--'}
                      <span className="text-xs font-medium text-slate-400"> / 20</span>
                    </p>
                  </div>
                  <button
                    onClick={() => handleOpenAddEval(ecue.id)}
                    className="btn-neo-primary text-xs flex items-center gap-1.5 py-2 px-3.5 shadow-sm hover:scale-105 active:scale-95 transition-all duration-150"
                  >
                    <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                    <span>Évaluation</span>
                  </button>
                </div>
              </div>

              {/* Paramètres rapides (Absences, Objectif, Mode Rattrapage) */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-slate-50/80 p-3.5 rounded-xl border border-slate-200/60 text-xs">
                {/* 1. Saisie des absences */}
                <div>
                  <label className="flex items-center gap-1 text-slate-600 font-semibold mb-1">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span>Absences non justifiées (heures)</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={ecue.unexcusedAbsenceHours || 0}
                    onChange={(e) =>
                      onUpdateECUESettings(ecue.id, {
                        unexcusedAbsenceHours: Math.max(0, parseInt(e.target.value) || 0),
                      })
                    }
                    className="input-neo py-1.5 text-xs font-mono"
                    placeholder="0"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Malus semestriel : -{(ecue.unexcusedAbsenceHours * 0.1).toFixed(1)} pt
                  </p>
                </div>

                {/* 2. Objectif personnel */}
                <div>
                  <label className="flex items-center gap-1 text-slate-600 font-semibold mb-1">
                    <Target className="w-3.5 h-3.5 text-slate-400" />
                    <span>Moyenne cible visée (/20)</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="20"
                    step="0.5"
                    value={ecue.targetGrade ?? ''}
                    onChange={(e) =>
                      onUpdateECUESettings(ecue.id, {
                        targetGrade: e.target.value !== '' ? parseFloat(e.target.value) : null,
                      })
                    }
                    className="input-neo py-1.5 text-xs font-mono"
                    placeholder="Ex: 14"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Pour suivre votre avancement personnel.
                  </p>
                </div>

                {/* 3. Modalité de calcul rattrapage */}
                <div>
                  <label className="flex items-center gap-1 text-slate-600 font-semibold mb-1">
                    <HelpCircle className="w-3.5 h-3.5 text-slate-400" />
                    <span>Politique en rattrapage</span>
                  </label>
                  <select
                    value={ecue.catchupPolicy}
                    onChange={(e) =>
                      onUpdateECUESettings(ecue.id, {
                        catchupPolicy: e.target.value as CatchupPolicy,
                      })
                    }
                    className="input-neo py-1.5 text-xs bg-white cursor-pointer"
                  >
                    <option value="REPLACE_EXAM">Option A : Remplace l'examen final</option>
                    <option value="REPLACE_ECUE_AVERAGE">Option B : Remplace la moyenne matière</option>
                  </select>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Selon les consignes de l'enseignant.
                  </p>
                </div>
              </div>

              {/* Table des évaluations */}
              {ecue.evaluations.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-400 font-semibold uppercase tracking-wider text-[11px]">
                        <th className="py-2.5">Intitulé</th>
                        <th className="py-2.5">Coeff</th>
                        <th className="py-2.5">Date</th>
                        <th className="py-2.5">Note obtenue</th>
                        <th className="py-2.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {ecue.evaluations.map((ev) => (
                        <tr key={ev.id} className="hover:bg-slate-50/70 transition-colors group">
                          <td className="py-3 font-semibold text-slate-800 flex items-center gap-2">
                            <span>{ev.title}</span>
                            {ev.isSimulated && (
                              <span className="badge-neo bg-indigo-50 text-indigo-700 text-[10px]">
                                Simulée
                              </span>
                            )}
                          </td>
                          <td className="py-3 font-medium text-slate-600">{ev.coefficient}</td>
                          <td className="py-3 text-slate-400">{ev.date || '--'}</td>
                          <td className="py-3">
                            {ev.grade !== null ? (
                              <span
                                className={`badge-neo font-mono text-xs ${
                                  ev.grade < 10
                                    ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                    : ev.grade >= 14
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-sm'
                                    : 'bg-amber-50 text-amber-700 border border-amber-200'
                                }`}
                              >
                                {ev.grade} / {ev.maxGrade || 20}
                              </span>
                            ) : (
                              <span className="text-slate-400 italic">À venir</span>
                            )}
                          </td>
                          <td className="py-3 text-right">
                            <div className="flex items-center justify-end gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                              <button
                                onClick={() => handleOpenAddEval(ecue.id, ev)}
                                className="p-1.5 text-slate-400 hover:text-slate-800 rounded-lg hover:bg-slate-100 transition-all hover:scale-110 active:scale-95"
                                title="Modifier"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => onDeleteEvaluation(ev.id, ecue.id)}
                                className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-all hover:scale-110 active:scale-95"
                                title="Supprimer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-4 text-xs font-medium text-slate-400 bg-slate-50/50 border border-dashed border-slate-200 rounded-xl">
                  Aucune évaluation saisie. Cliquez sur "+ Évaluation" pour en ajouter une.
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Modal d'ajout / modification d'évaluation avec animation */}
      {modalEvaluation.isOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in-scale">
          <div className="card-neo bg-white w-full max-w-md p-6 shadow-modal border-0">
            <h2 className="text-lg font-bold text-slate-900 mb-4">
              {modalEvaluation.evaluation ? 'Modifier l’évaluation' : 'Nouvelle évaluation'}
            </h2>
            <form onSubmit={handleSaveModal} className="flex flex-col gap-4 text-xs font-semibold">
              <div>
                <label className="block mb-1 text-slate-700">Intitulé de l'épreuve *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Devoir surveillé 1, TP noté, Examen partiel"
                  value={evalForm.title}
                  onChange={(e) => setEvalForm({ ...evalForm, title: e.target.value })}
                  className="input-neo"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1 text-slate-700">Note obtenue (/20)</label>
                  <input
                    type="number"
                    min="0"
                    max="20"
                    step="0.25"
                    placeholder="Optionnel"
                    value={evalForm.grade}
                    onChange={(e) => setEvalForm({ ...evalForm, grade: e.target.value })}
                    className="input-neo font-mono"
                  />
                </div>
                <div>
                  <label className="block mb-1 text-slate-700">Coefficient *</label>
                  <input
                    type="number"
                    min="0.5"
                    step="0.5"
                    required
                    value={evalForm.coefficient}
                    onChange={(e) => setEvalForm({ ...evalForm, coefficient: e.target.value })}
                    className="input-neo font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block mb-1 text-slate-700">Date de l'épreuve</label>
                <input
                  type="date"
                  value={evalForm.date}
                  onChange={(e) => setEvalForm({ ...evalForm, date: e.target.value })}
                  className="input-neo"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="isSim"
                  checked={evalForm.isSimulated}
                  onChange={(e) => setEvalForm({ ...evalForm, isSimulated: e.target.checked })}
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300"
                />
                <label htmlFor="isSim" className="cursor-pointer text-xs font-medium text-slate-600">
                  Marquer comme note simulée / prévisionnelle
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalEvaluation({ isOpen: false, ecueId: '' })}
                  className="btn-neo-white text-xs"
                >
                  Annuler
                </button>
                <button type="submit" className="btn-neo-primary text-xs shadow-sm hover:scale-105 active:scale-95 transition-all">
                  Enregistrer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

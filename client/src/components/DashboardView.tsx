import React, { useState, useEffect } from 'react';
import { Plus, CheckCircle2, TrendingUp, Sparkles, Award, Clock, ArrowRight } from 'lucide-react';
import type { Semester, SemesterStats, DiagnosticAlert, User } from '../../../shared/src/types.ts';

interface DashboardViewProps {
  user: User | null;
  semester: Semester | null;
  stats: SemesterStats | null;
  alerts: DiagnosticAlert[];
  onOpenAddGrade: () => void;
  onOpenSimulator: () => void;
  onSelectUE: (ueId: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  user,
  semester,
  stats,
  alerts,
  onOpenAddGrade,
  onOpenSimulator,
  onSelectUE,
}) => {
  const [animated, setAnimated] = useState(false);
  const [hoveredUE, setHoveredUE] = useState<string | null>(null);

  useEffect(() => {
    // Déclenche l'animation d'entrée des barres
    const timer = setTimeout(() => setAnimated(true), 100);
    return () => clearTimeout(timer);
  }, []);

  if (!semester || !stats) {
    return (
      <div className="flex items-center justify-center h-64 animate-pulse">
        <p className="font-medium text-slate-500">Chargement de votre tableau de bord...</p>
      </div>
    );
  }

  const validatedUECount = stats.ues.filter(
    (u) => !u.isInvalidated && u.realAverage !== null && u.realAverage >= 10
  ).length;
  const atRiskUECount = stats.ues.filter((u) => u.isInvalidated).length;

  const weakECUEs = stats.ues
    .flatMap((u) => u.ecues.map((e) => ({ ...e, ueName: u.name, ueId: u.ueId })))
    .filter((e) => e.realAverage !== null && e.realAverage < 12)
    .sort((a, b) => (a.realAverage ?? 0) - (b.realAverage ?? 0))
    .slice(0, 4);

  const ecuesWithTarget = stats.ues
    .flatMap((u) => u.ecues)
    .filter((e) => e.targetGrade !== null && e.targetGrade !== undefined);

  const modernColors: Record<string, { bar: string; glow: string; tag: string; text: string }> = {
    UE1: { bar: 'bg-amber-400', glow: 'hover:shadow-amber-300/60', tag: 'bg-amber-50 text-amber-800 border-amber-200', text: 'text-amber-700' },
    UE2: { bar: 'bg-sky-500', glow: 'hover:shadow-sky-300/60', tag: 'bg-sky-50 text-sky-800 border-sky-200', text: 'text-sky-700' },
    UE3: { bar: 'bg-indigo-500', glow: 'hover:shadow-indigo-300/60', tag: 'bg-indigo-50 text-indigo-800 border-indigo-200', text: 'text-indigo-700' },
    UE4: { bar: 'bg-violet-500', glow: 'hover:shadow-violet-300/60', tag: 'bg-violet-50 text-violet-800 border-violet-200', text: 'text-violet-700' },
    UE5: { bar: 'bg-teal-500', glow: 'hover:shadow-teal-300/60', tag: 'bg-teal-50 text-teal-800 border-teal-200', text: 'text-teal-700' },
    UE6: { bar: 'bg-emerald-500', glow: 'hover:shadow-emerald-300/60', tag: 'bg-emerald-50 text-emerald-800 border-emerald-200', text: 'text-emerald-700' },
  };

  return (
    <div className="flex flex-col gap-6 max-w-6xl mx-auto animate-fade-in-up">
      {/* Header Banner avec animation */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white border border-slate-200/80 p-6 rounded-2xl shadow-card transition-all duration-300 hover:shadow-card-hover">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
            <span>{semester.name}</span>
            <span>•</span>
            <span>{semester.academicYear}</span>
            <span>•</span>
            <span className="text-indigo-600 font-bold bg-indigo-50 px-2 py-0.5 rounded-full">
              {semester.classe}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Bonjour, {user?.fullName?.split(' ')[0] || 'Étudiant'} 👋
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {stats.isValidated
              ? 'Toutes vos unités sont validées. Excellent travail !'
              : 'Pilotez votre progression et anticipez vos résultats en temps réel.'}
          </p>
        </div>

        <button
          onClick={onOpenAddGrade}
          className="btn-neo-primary flex items-center gap-2 text-sm px-5 py-2.5 shadow-sm hover:shadow-md hover:shadow-indigo-500/20 active:scale-95 transition-all duration-200"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>Ajouter une note</span>
        </button>
      </div>

      {/* Rangée des 4 KPI Cards avec animation progressive */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Moyenne du Semestre */}
        <div className="card-neo flex flex-col justify-between group cursor-default">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider">
            <span>Moyenne générale</span>
            <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center transition-transform group-hover:scale-110">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <div className="my-3 flex items-baseline gap-2">
            <span className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight font-mono group-hover:text-indigo-600 transition-colors">
              {stats.correctedAverage !== null ? stats.correctedAverage.toFixed(2) : '--'}
            </span>
            <span className="text-sm font-semibold text-slate-400">/ 20</span>
          </div>
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
            {stats.absenceMalus > 0 ? (
              <span className="font-semibold text-rose-600">
                Malus : -{stats.absenceMalus} pt
              </span>
            ) : (
              <span className="text-slate-500">Seuil : 12,00 / 20</span>
            )}
            <span
              className={`badge-neo ${
                stats.isValidated
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : stats.correctedAverage !== null && stats.correctedAverage >= 12
                  ? 'bg-amber-50 text-amber-700 border border-amber-200'
                  : 'bg-slate-100 text-slate-700'
              }`}
            >
              {stats.isValidated ? 'Validé' : stats.correctedAverage ? 'En cours' : 'Non noté'}
            </span>
          </div>
        </div>

        {/* Crédits ECTS */}
        <div className="card-neo flex flex-col justify-between group cursor-default">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider">
            <span>Crédits ECTS</span>
            <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">
              S1
            </span>
          </div>
          <div className="my-3 flex items-baseline gap-2">
            <span className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight font-mono group-hover:text-indigo-600 transition-colors">
              {stats.totalCredits}
            </span>
            <span className="text-sm font-semibold text-slate-400">ECTS</span>
          </div>
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Volume horaire</span>
            <span className="font-semibold text-slate-800">{stats.totalHours} heures</span>
          </div>
        </div>

        {/* UE Validées */}
        <div className="card-neo flex flex-col justify-between group cursor-default">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider">
            <span>UE Validées</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center transition-transform group-hover:scale-110">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="my-3 flex items-baseline gap-2">
            <span className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight font-mono group-hover:text-emerald-600 transition-colors">
              {validatedUECount}
            </span>
            <span className="text-sm font-semibold text-slate-400">/ {stats.ues.length}</span>
          </div>
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Critères</span>
            <span className="font-medium text-slate-700">&ge; 10 & note &ge; 6</span>
          </div>
        </div>

        {/* Absences non justifiées & Malus */}
        <div className="card-neo flex flex-col justify-between group cursor-default">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider">
            <span>Absences & Malus</span>
            <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center transition-transform group-hover:scale-110">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="my-3 flex items-baseline gap-2">
            <span
              className={`text-3xl sm:text-4xl font-extrabold tracking-tight font-mono transition-colors ${
                stats.totalAbsenceHours > 0 ? 'text-rose-600' : 'text-slate-900 group-hover:text-indigo-600'
              }`}
            >
              {stats.totalAbsenceHours}
            </span>
            <span className="text-sm font-semibold text-slate-400">heures</span>
          </div>
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">Impact semestriel</span>
            <span
              className={`font-semibold ${
                stats.absenceMalus > 0 ? 'text-rose-600' : 'text-emerald-600'
              }`}
            >
              {stats.absenceMalus > 0 ? `-${stats.absenceMalus} pt` : 'Aucun malus'}
            </span>
          </div>
        </div>
      </div>

      {/* Rangée Centrale : Histogramme dynamique + Diagnostic */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Graphique épuré des UE */}
        <div className="card-neo lg:col-span-2 flex flex-col justify-between">
          <div className="flex justify-between items-center pb-2 border-b border-slate-100">
            <div>
              <h2 className="font-bold text-base text-slate-900 flex items-center gap-2">
                <span>Moyennes par Unité d'Enseignement</span>
                <span className="text-[11px] font-normal text-slate-400 hidden sm:inline">(Cliquez sur une barre pour voir les détails)</span>
              </h2>
              <p className="text-xs text-slate-500">Ligne en tirets : seuil de validation requis (10/20)</p>
            </div>
            <span className="text-xs font-semibold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-full">
              6 Unités
            </span>
          </div>

          {/* Graphique à barres animé */}
          <div className="relative h-60 flex items-end gap-3 sm:gap-6 mt-6 pt-4 border-b border-slate-200">
            {/* Ligne pointillée Seuil 10/20 */}
            <div
              className="absolute left-0 right-0 border-t border-dashed border-slate-300 z-10 pointer-events-none"
              style={{ bottom: '50%' }}
            >
              <span className="absolute -top-3 right-0 bg-slate-800 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm animate-pulse-subtle">
                Seuil 10/20
              </span>
            </div>

            {/* Barres par UE avec transition de hauteur et hover glow */}
            {stats.ues.map((ue) => {
              const code = ue.code || ue.name.split('—')[0].replace('UE ', 'UE');
              const avg = ue.realAverage ?? 0;
              const targetHeight = Math.min(100, Math.max(8, (avg / 20) * 100));
              const currentHeight = animated ? targetHeight : 0;
              const colors = modernColors[code] || {
                bar: 'bg-indigo-500',
                glow: 'hover:shadow-indigo-300/60',
                tag: 'bg-slate-100 text-slate-700',
                text: 'text-slate-800',
              };
              const isElim = ue.isInvalidated;
              const isHovered = hoveredUE === ue.ueId;

              return (
                <div
                  key={ue.ueId}
                  onClick={() => onSelectUE(ue.ueId)}
                  onMouseEnter={() => setHoveredUE(ue.ueId)}
                  onMouseLeave={() => setHoveredUE(null)}
                  className="flex-1 flex flex-col items-center justify-end h-full group cursor-pointer"
                  title={`${ue.name} : ${ue.realAverage !== null ? `${ue.realAverage}/20` : 'Pas encore de note'}`}
                >
                  <span
                    className={`text-xs font-bold font-mono mb-1.5 transition-all duration-200 ${
                      isHovered ? 'text-indigo-600 scale-110 -translate-y-1' : 'text-slate-700'
                    }`}
                  >
                    {ue.realAverage !== null ? ue.realAverage.toFixed(1) : '-'}
                  </span>

                  <div
                    className={`w-full rounded-t-xl transition-all duration-700 ease-out hover:shadow-lg ${
                      isElim ? 'bg-rose-400 hover:shadow-rose-300/60' : `${colors.bar} ${colors.glow}`
                    } ${isHovered ? 'scale-x-105' : ''}`}
                    style={{ height: `${currentHeight}%` }}
                  />

                  <span
                    className={`text-xs font-bold mt-2 transition-all duration-200 ${
                      isHovered ? 'text-indigo-600 scale-105 font-extrabold' : 'text-slate-600'
                    }`}
                  >
                    {code}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Légende cliquable avec micro-animations */}
          <div className="flex flex-wrap gap-2 mt-4">
            {stats.ues.map((ue) => {
              const code = ue.code || ue.name.split('—')[0].replace('UE ', 'UE');
              const colors = modernColors[code] || {
                tag: 'bg-slate-50 text-slate-700 border-slate-200',
              };
              return (
                <button
                  key={ue.ueId}
                  onClick={() => onSelectUE(ue.ueId)}
                  onMouseEnter={() => setHoveredUE(ue.ueId)}
                  onMouseLeave={() => setHoveredUE(null)}
                  className={`text-xs font-semibold px-2.5 py-1 rounded-lg border transition-all duration-200 hover:scale-105 hover:shadow-sm flex items-center gap-1.5 ${colors.tag}`}
                >
                  <span className="font-bold">{code}</span>
                  <span className="font-normal truncate max-w-[120px]">
                    {ue.name.split('—')[1]?.trim() || ue.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bloc Diagnostic & Motivation */}
        <div className="card-neo flex flex-col justify-between bg-gradient-to-br from-slate-900 to-indigo-950 text-white border-0 shadow-lg relative overflow-hidden group">
          {/* Lueur d'ambiance */}
          <div className="absolute -right-12 -top-12 w-40 h-40 bg-indigo-500/10 rounded-full blur-2xl group-hover:bg-indigo-500/20 transition-all duration-500" />

          <div className="relative z-10">
            <div className="flex items-center justify-between pb-3 border-b border-white/10 mb-4">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-indigo-400 animate-pulse" />
                <h2 className="font-bold text-base text-white">Diagnostic & Conseils</h2>
              </div>
              <span className="text-[10px] bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-2 py-0.5 rounded-full font-bold">
                IA INP-HB
              </span>
            </div>

            {alerts.length > 0 ? (
              <div className="flex flex-col gap-2.5">
                {alerts.slice(0, 3).map((alert, idx) => (
                  <div
                    key={idx}
                    className={`p-3 rounded-xl border text-xs leading-relaxed transition-all duration-200 hover:scale-[1.01] ${
                      alert.type === 'danger'
                        ? 'bg-rose-500/10 border-rose-500/30 text-rose-200'
                        : alert.type === 'warning'
                        ? 'bg-amber-500/10 border-amber-500/30 text-amber-200'
                        : alert.type === 'success'
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                        : 'bg-white/5 border-white/10 text-slate-300'
                    }`}
                  >
                    <p className="font-bold text-sm text-white mb-0.5">{alert.title}</p>
                    <p>{alert.message}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-300 leading-relaxed">
                Ajoutez vos premières évaluations pour que l'algorithme génère des analyses prédictives personnalisées.
              </p>
            )}
          </div>

          <button
            onClick={onOpenSimulator}
            className="w-full mt-4 py-2.5 px-4 rounded-xl font-semibold text-xs bg-indigo-500 hover:bg-indigo-600 text-white transition-all duration-200 flex items-center justify-center gap-2 shadow-sm hover:shadow-indigo-500/40 hover:scale-[1.02] active:scale-95 relative z-10"
          >
            <TrendingUp className="w-4 h-4" />
            <span>Lancer une simulation</span>
            <ArrowRight className="w-3.5 h-3.5 ml-1 transition-transform group-hover:translate-x-1" />
          </button>
        </div>
      </div>

      {/* Rangée Inférieure : Objectifs + Matières à renforcer */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Objectifs personnels */}
        <div className="card-neo flex flex-col gap-4">
          <div className="flex justify-between items-center pb-2 border-b border-slate-100">
            <h2 className="font-bold text-base text-slate-900">Objectifs personnels</h2>
            <span className="text-xs text-slate-500 font-medium">Progression</span>
          </div>

          {ecuesWithTarget.length > 0 ? (
            <div className="flex flex-col gap-3.5">
              {ecuesWithTarget.map((ecue) => {
                const target = ecue.targetGrade ?? 12;
                const current = ecue.realAverage ?? 0;
                const percent = Math.min(100, Math.round((current / target) * 100));
                const isReached = current >= target;

                return (
                  <div key={ecue.ecueId} className="flex flex-col gap-1.5 group">
                    <div className="flex justify-between items-center text-xs font-semibold">
                      <span className="text-slate-800 group-hover:text-indigo-600 transition-colors">
                        {ecue.name}
                      </span>
                      <span className="font-mono text-slate-500">
                        <strong className="text-slate-900">{current > 0 ? current.toFixed(1) : '--'}</strong> / {target}
                        {isReached && (
                          <span className="ml-1.5 text-emerald-600 font-bold animate-pulse">✓ Atteint</span>
                        )}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-1000 ease-out ${
                          isReached
                            ? 'bg-emerald-500'
                            : percent > 70
                            ? 'bg-indigo-500'
                            : 'bg-amber-500'
                        }`}
                        style={{ width: animated ? `${percent}%` : '0%' }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-xs text-slate-500 py-3">
              Aucun objectif fixé pour le moment. Vous pouvez en définir dans l'onglet <strong>UE & Matières</strong>.
            </div>
          )}
        </div>

        {/* Matières à renforcer */}
        <div className="card-neo flex flex-col gap-4">
          <div className="flex justify-between items-center pb-2 border-b border-slate-100">
            <h2 className="font-bold text-base text-slate-900">Matières à surveiller</h2>
            <span className="text-xs text-slate-500 font-medium">&lt; 12/20</span>
          </div>

          {weakECUEs.length > 0 ? (
            <div className="flex flex-col gap-2">
              {weakECUEs.map((ecue) => {
                const isElim = (ecue.realAverage ?? 0) < 6;
                return (
                  <div
                    key={ecue.ecueId}
                    onClick={() => onSelectUE(ecue.ueId)}
                    className="flex justify-between items-center p-2.5 rounded-xl border border-slate-100 hover:border-indigo-200 hover:bg-indigo-50/30 cursor-pointer transition-all duration-200 hover:scale-[1.01]"
                  >
                    <div>
                      <p className="font-semibold text-xs text-slate-900">{ecue.name}</p>
                      <p className="text-[11px] text-slate-400">{ecue.ueName.split('—')[0]}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`badge-neo font-mono ${
                          isElim
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {ecue.realAverage !== null ? `${ecue.realAverage.toFixed(1)} / 20` : '--'}
                      </span>
                      {isElim && (
                        <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded">
                          Rattrapage
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs text-emerald-700 font-medium p-3 bg-emerald-50 rounded-xl">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Toutes les matières notées ont une moyenne supérieure à 12/20 !</span>
            </div>
          )}

          <p className="text-[11px] text-slate-400 mt-auto">
            * Les résultats affichés sont des estimations prévisionnelles indicatives.
          </p>
        </div>
      </div>
    </div>
  );
};

import type {
  Evaluation,
  ECUE,
  UE,
  Semester,
  ECUEStats,
  UEStats,
  SemesterStats,
  DiagnosticAlert,
  CatchupPolicy,
} from './types.ts';

/**
 * Arrondit un nombre à 2 décimales.
 */
export function round2(num: number): number {
  return Math.round((num + Number.EPSILON) * 100) / 100;
}

/**
 * Calcule la moyenne pondérée d'un ECUE à partir de ses évaluations.
 */
export function calculateECUEAverage(
  ecue: ECUE,
  includeSimulated: boolean = false
): number | null {
  // Gestion du rattrapage en mode remplacement global de moyenne
  if (
    ecue.catchupPolicy === 'REPLACE_ECUE_AVERAGE' &&
    ecue.catchupGrade !== null &&
    ecue.catchupGrade !== undefined
  ) {
    const baseAvg = calculateRawEvalsAverage(ecue.evaluations, includeSimulated);
    if (baseAvg === null) return round2(ecue.catchupGrade);
    return round2(Math.max(baseAvg, ecue.catchupGrade));
  }

  return calculateRawEvalsAverage(ecue.evaluations, includeSimulated, ecue.catchupPolicy, ecue.catchupGrade);
}

function calculateRawEvalsAverage(
  evaluations: Evaluation[],
  includeSimulated: boolean = false,
  catchupPolicy?: CatchupPolicy,
  catchupGrade?: number | null
): number | null {
  const eligibleEvals = evaluations.filter((ev) => {
    if (ev.grade === null || ev.grade === undefined) return false;
    if (!includeSimulated && ev.isSimulated) return false;
    return true;
  });

  if (eligibleEvals.length === 0) return null;

  let processedEvals = [...eligibleEvals];
  if (
    catchupPolicy === 'REPLACE_EXAM' &&
    catchupGrade !== null &&
    catchupGrade !== undefined
  ) {
    const normalize = (ev: Evaluation) =>
      ev.maxGrade && ev.maxGrade !== 20 ? (ev.grade! / ev.maxGrade) * 20 : ev.grade!;

    let lowestIndex = 0;
    for (let i = 1; i < processedEvals.length; i++) {
      if (normalize(processedEvals[i]) < normalize(processedEvals[lowestIndex])) {
        lowestIndex = i;
      }
    }
    if (catchupGrade > normalize(processedEvals[lowestIndex])) {
      processedEvals[lowestIndex] = {
        ...processedEvals[lowestIndex],
        grade: catchupGrade,
        maxGrade: 20,
      };
    }
  }

  let totalWeighted = 0;
  let totalCoeffs = 0;

  for (const ev of processedEvals) {
    const grade = ev.grade!;
    const normalizedGrade = ev.maxGrade && ev.maxGrade !== 20 ? (grade / ev.maxGrade) * 20 : grade;
    const coeff = ev.coefficient > 0 ? ev.coefficient : 1;
    totalWeighted += normalizedGrade * coeff;
    totalCoeffs += coeff;
  }

  if (totalCoeffs === 0) return null;
  return round2(totalWeighted / totalCoeffs);
}

/**
 * Calcule les statistiques d'un ECUE
 */
export function computeECUEStats(ecue: ECUE, ueInvalidatedContext: boolean = false): ECUEStats {
  const realAverage = calculateECUEAverage(ecue, false);
  const simulatedAverage = calculateECUEAverage(ecue, true);

  const isInvalidated = realAverage !== null && realAverage < 6.0;

  let rattrapageStatus: ECUEStats['rattrapageStatus'] = 'NONE';
  if (realAverage !== null) {
    if (realAverage < 6.0) {
      rattrapageStatus = 'MANDATORY';
    } else if (realAverage >= 12.0) {
      rattrapageStatus = 'VALIDATED';
    } else if (ueInvalidatedContext) {
      rattrapageStatus = 'OPTIONAL';
    }
  }

  const targetGap =
    realAverage !== null && ecue.targetGrade !== null && ecue.targetGrade !== undefined
      ? round2(realAverage - ecue.targetGrade)
      : null;

  return {
    ecueId: ecue.id,
    name: ecue.name,
    credits: ecue.credits,
    hours: ecue.hours,
    absenceHours: ecue.unexcusedAbsenceHours || 0,
    absenceMalus: round2((ecue.unexcusedAbsenceHours || 0) * 0.1),
    realAverage,
    simulatedAverage,
    isInvalidated,
    rattrapageStatus,
    targetGrade: ecue.targetGrade,
    targetGap,
  };
}

/**
 * Calcule les statistiques d'une UE
 */
export function computeUEStats(ue: UE): UEStats {
  const initialECUEStats = ue.ecues.map((ecue) => computeECUEStats(ecue, false));

  let weightedReal = 0;
  let creditsRealCount = 0;
  let weightedSimulated = 0;
  let creditsSimCount = 0;

  let totalCredits = 0;
  let totalHours = 0;

  for (let i = 0; i < ue.ecues.length; i++) {
    const ecue = ue.ecues[i];
    const stats = initialECUEStats[i];
    const credits = ecue.credits > 0 ? ecue.credits : 1;

    totalCredits += credits;
    totalHours += ecue.hours || 0;

    if (stats.realAverage !== null) {
      weightedReal += stats.realAverage * credits;
      creditsRealCount += credits;
    }

    if (stats.simulatedAverage !== null) {
      weightedSimulated += stats.simulatedAverage * credits;
      creditsSimCount += credits;
    }
  }

  const realAverage = creditsRealCount > 0 ? round2(weightedReal / creditsRealCount) : null;
  const simulatedAverage = creditsSimCount > 0 ? round2(weightedSimulated / creditsSimCount) : null;

  const hasEliminatoryECUE = initialECUEStats.some((s) => s.isInvalidated);
  const isAverageBelow10 = realAverage !== null && realAverage < 10.0;
  const isInvalidated = hasEliminatoryECUE || isAverageBelow10;

  let invalidationReason: string | undefined;
  if (hasEliminatoryECUE) {
    invalidationReason = 'Au moins un ECUE a une moyenne strictement inférieure à 6/20 (éliminatoire)';
  } else if (isAverageBelow10) {
    invalidationReason = 'Moyenne générale de l’UE strictement inférieure à 10/20';
  }

  const finalECUEStats = ue.ecues.map((ecue) => computeECUEStats(ecue, isInvalidated));

  return {
    ueId: ue.id,
    name: ue.name,
    color: ue.color,
    totalCredits,
    totalHours,
    realAverage,
    simulatedAverage,
    isInvalidated,
    invalidationReason,
    ecues: finalECUEStats,
  };
}

/**
 * Calcule l'ensemble des statistiques et indicateurs académiques d'un Semestre
 */
export function computeSemesterStats(semester: Semester): SemesterStats {
  const ueStatsList = semester.ues.map(computeUEStats);

  let totalCredits = 0;
  let totalHours = 0;
  let totalAbsenceHours = 0;

  let weightedSemesterReal = 0;
  let semesterCreditsRealCount = 0;
  let weightedSemesterSim = 0;
  let semesterCreditsSimCount = 0;

  const rattrapageECUEs: SemesterStats['rattrapageECUEs'] = [];

  for (const ueStat of ueStatsList) {
    totalCredits += ueStat.totalCredits;
    totalHours += ueStat.totalHours;

    if (ueStat.realAverage !== null) {
      weightedSemesterReal += ueStat.realAverage * ueStat.totalCredits;
      semesterCreditsRealCount += ueStat.totalCredits;
    }

    if (ueStat.simulatedAverage !== null) {
      weightedSemesterSim += ueStat.simulatedAverage * ueStat.totalCredits;
      semesterCreditsSimCount += ueStat.totalCredits;
    }

    for (const ecueStat of ueStat.ecues) {
      totalAbsenceHours += ecueStat.absenceHours;

      if (ecueStat.rattrapageStatus === 'MANDATORY') {
        rattrapageECUEs.push({
          ecueId: ecueStat.ecueId,
          ecueName: ecueStat.name,
          ueName: ueStat.name,
          average: ecueStat.realAverage ?? 0,
          type: 'MANDATORY',
        });
      } else if (ecueStat.rattrapageStatus === 'OPTIONAL' && ueStat.isInvalidated) {
        rattrapageECUEs.push({
          ecueId: ecueStat.ecueId,
          ecueName: ecueStat.name,
          ueName: ueStat.name,
          average: ecueStat.realAverage ?? 0,
          type: 'OPTIONAL',
        });
      }
    }
  }

  const absenceMalus = round2(totalAbsenceHours * 0.1);

  const rawAverage =
    semesterCreditsRealCount > 0 ? round2(weightedSemesterReal / semesterCreditsRealCount) : null;
  const correctedAverage = rawAverage !== null ? round2(Math.max(0, rawAverage - absenceMalus)) : null;

  const simulatedRawAverage =
    semesterCreditsSimCount > 0 ? round2(weightedSemesterSim / semesterCreditsSimCount) : null;
  const simulatedCorrectedAverage =
    simulatedRawAverage !== null ? round2(Math.max(0, simulatedRawAverage - absenceMalus)) : null;

  const anyUEInvalidated = ueStatsList.some((u) => u.isInvalidated);

  const isValidated =
    correctedAverage !== null && !anyUEInvalidated && correctedAverage >= 12.0;

  let status: SemesterStats['status'] = 'A_RISQUE';
  if (isValidated) {
    status = 'VALIDE';
  } else if (anyUEInvalidated || (correctedAverage !== null && correctedAverage < 10.0)) {
    status = 'INVALIDE';
  } else {
    status = 'A_RISQUE';
  }

  return {
    semesterId: semester.id,
    totalCredits,
    totalHours,
    totalAbsenceHours,
    absenceMalus,
    rawAverage,
    correctedAverage,
    simulatedRawAverage,
    simulatedCorrectedAverage,
    isValidated,
    status,
    rattrapageECUEs,
    ues: ueStatsList,
  };
}

/**
 * Solveur de note requise pour atteindre une moyenne cible sur un ECUE (Simulateur Inversé)
 */
export function solveRequiredGrade(
  evaluations: Evaluation[],
  targetGrade: number,
  upcomingCoefficient: number = 1,
  maxGrade: number = 20
): {
  requiredGrade: number;
  isAchievable: boolean;
  message: string;
} {
  const completed = evaluations.filter(
    (ev) => ev.grade !== null && ev.grade !== undefined && !ev.isSimulated
  );

  let currentWeightedSum = 0;
  let currentCoeffSum = 0;

  for (const ev of completed) {
    const g = (ev.grade! / (ev.maxGrade || 20)) * 20;
    const c = ev.coefficient > 0 ? ev.coefficient : 1;
    currentWeightedSum += g * c;
    currentCoeffSum += c;
  }

  const targetCoeffSum = currentCoeffSum + upcomingCoefficient;
  const targetWeightedTotal = targetGrade * targetCoeffSum;
  const neededWeighted = targetWeightedTotal - currentWeightedSum;
  const rawRequired = neededWeighted / upcomingCoefficient;
  const requiredGrade = round2(rawRequired);

  if (requiredGrade > maxGrade) {
    return {
      requiredGrade,
      isAchievable: false,
      message: `Objectif inatteignable : il te faudrait ${requiredGrade}/${maxGrade} sur la prochaine épreuve (coeff ${upcomingCoefficient}).`,
    };
  }

  if (requiredGrade <= 0) {
    return {
      requiredGrade: 0,
      isAchievable: true,
      message: `Objectif déjà sécurisé ! Même avec 0/${maxGrade}, ta moyenne restera supérieure ou égale à ${targetGrade}/20.`,
    };
  }

  return {
    requiredGrade,
    isAchievable: true,
    message: `Il te faut au moins ${requiredGrade}/${maxGrade} sur la prochaine épreuve (coeff ${upcomingCoefficient}) pour atteindre ${targetGrade}/20.`,
  };
}

/**
 * Générateur de messages de diagnostic et de motivation contextuelle
 */
export function generateDiagnosticAlerts(stats: SemesterStats): DiagnosticAlert[] {
  const alerts: DiagnosticAlert[] = [];

  if (stats.totalAbsenceHours > 0) {
    alerts.push({
      type: stats.absenceMalus >= 0.5 ? 'danger' : 'warning',
      title: `Absences non justifiées : ${stats.totalAbsenceHours} h`,
      message: `Un malus de ${stats.absenceMalus} point(s) est actuellement déduit de ta moyenne semestrielle (${stats.rawAverage ?? 0} → ${stats.correctedAverage ?? 0}).`,
    });
  }

  for (const ue of stats.ues) {
    if (ue.isInvalidated) {
      alerts.push({
        type: 'danger',
        title: `UE menacée : ${ue.name}`,
        message: ue.invalidationReason || 'Cette UE présente un risque critique d’invalidation.',
        ueId: ue.ueId,
      });
    }
  }

  for (const ue of stats.ues) {
    for (const ecue of ue.ecues) {
      if (ecue.isInvalidated && ecue.realAverage !== null) {
        alerts.push({
          type: 'danger',
          title: `Note éliminatoire en ${ecue.name}`,
          message: `Moyenne actuelle : ${ecue.realAverage}/20 (< 6/20). Le rattrapage est obligatoire sur cette matière.`,
          ecueId: ecue.ecueId,
          ueId: ue.ueId,
        });
      } else if (ecue.targetGap !== null && ecue.targetGap !== undefined && ecue.targetGap < 0) {
        alerts.push({
          type: 'info',
          title: `Objectif en cours : ${ecue.name}`,
          message: `Tu es à ${Math.abs(ecue.targetGap)} point(s) de ton objectif de ${ecue.targetGrade}/20.`,
          ecueId: ecue.ecueId,
        });
      }
    }
  }

  if (stats.isValidated) {
    alerts.push({
      type: 'success',
      title: 'Semestre en excellente voie !',
      message: `Toutes tes UE sont validées avec une moyenne de ${stats.correctedAverage}/20 (seuil requis : 12/20). Continue ainsi !`,
    });
  } else if (stats.correctedAverage !== null && stats.correctedAverage >= 12 && stats.ues.some((u) => u.isInvalidated)) {
    alerts.push({
      type: 'warning',
      title: 'Attention aux UE non compensables',
      message: `Ta moyenne générale (${stats.correctedAverage}/20) est au-dessus de 12, mais certaines UE doivent obligatoirement être validées pour valider le semestre.`,
    });
  }

  return alerts;
}

/**
 * Helpers deals Career — utilitaires purs pour :
 *   - Stage history (traçabilité des transitions)
 *   - Archivage (won/lost)
 *   - Due dates + détection d'overdue
 *   - Journal d'interactions par deal
 *
 * Tous les helpers sont pure functions → testables, réutilisables partout.
 */

// ─────────────────────────────────────────────────────────────────────────────
// MIGRATION : ajoute les champs manquants aux deals legacy
// Appelé au read (via useLocalStorage map) pour garantir une structure uniforme.
// ─────────────────────────────────────────────────────────────────────────────
export const migrateDeal = (deal) => {
  if (!deal) return deal;
  const stage = deal.stage || 'col1';
  return {
    ...deal,
    stage,
    stageHistory: Array.isArray(deal.stageHistory) && deal.stageHistory.length > 0
      ? deal.stageHistory
      : [{ stage, enteredAt: Date.now() }],
    archived:    deal.archived    ?? false,
    archivedAs:  deal.archivedAs  ?? null,
    archivedAt:  deal.archivedAt  ?? null,
    dueDate:     deal.dueDate     ?? null,
    interactions: Array.isArray(deal.interactions) ? deal.interactions : [],
  };
};

// ─────────────────────────────────────────────────────────────────────────────
// STAGE HISTORY
// ─────────────────────────────────────────────────────────────────────────────
export const recordStageTransition = (deal, newStage) => {
  if (!deal || deal.stage === newStage) return deal;
  // Si pas d'historique existant, on injecte une entrée initiale pour le stage
  // courant AVANT d'ajouter la transition, sinon le stage d'origine est perdu.
  const now = Date.now();
  const history = Array.isArray(deal.stageHistory) && deal.stageHistory.length > 0
    ? deal.stageHistory
    : [{ stage: deal.stage || 'col1', enteredAt: now - 1 }];
  return {
    ...deal,
    stage: newStage,
    stageHistory: [...history, { stage: newStage, enteredAt: now }],
  };
};

// Durée passée dans chaque stage (ms). Le stage courant continue de tourner
// jusqu'à Date.now(). Utile pour statistiques de cycle commercial.
export const stageDurations = (deal) => {
  const history = deal?.stageHistory;
  if (!Array.isArray(history) || history.length === 0) return {};
  const durations = {};
  for (let i = 0; i < history.length; i++) {
    const entry = history[i];
    const next  = history[i + 1];
    const end   = next ? next.enteredAt : Date.now();
    durations[entry.stage] = (durations[entry.stage] || 0) + (end - entry.enteredAt);
  }
  return durations;
};

// ─────────────────────────────────────────────────────────────────────────────
// ARCHIVAGE
// ─────────────────────────────────────────────────────────────────────────────
const VALID_ARCHIVE_STATES = ['won', 'lost'];

export const archiveDeal = (deal, archivedAs = 'won') => ({
  ...deal,
  archived:   true,
  archivedAs: VALID_ARCHIVE_STATES.includes(archivedAs) ? archivedAs : 'lost',
  archivedAt: Date.now(),
});

export const unarchiveDeal = (deal) => ({
  ...deal,
  archived:   false,
  archivedAs: null,
  archivedAt: null,
});

// ─────────────────────────────────────────────────────────────────────────────
// DUE DATE
// ─────────────────────────────────────────────────────────────────────────────
// Note : on compare au jour calendaire local (pas d'heure) pour éviter qu'un
// deal dû « aujourd'hui » soit marqué overdue avant la fin de la journée.
const toDayTimestamp = (dateStr) => {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return null;
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

export const isOverdue = (dueDate) => {
  const target = toDayTimestamp(dueDate);
  if (target === null) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return target < today.getTime();
};

export const formatDueDate = (dueDate) => {
  const target = toDayTimestamp(dueDate);
  if (target === null) return '';
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.round((target - today.getTime()) / (24 * 60 * 60 * 1000));
  if (diffDays === 0) return "Aujourd'hui";
  if (diffDays === 1) return 'Demain';
  if (diffDays === -1) return 'Hier';
  return new Date(target).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
};

// ─────────────────────────────────────────────────────────────────────────────
// INTERACTIONS (journal par deal)
// ─────────────────────────────────────────────────────────────────────────────
const genInteractionId = () =>
  `int_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

export const addInteraction = (deal, { note, type = 'note' }) => {
  if (!note || !note.trim()) return deal;
  const current = Array.isArray(deal.interactions) ? deal.interactions : [];
  return {
    ...deal,
    interactions: [
      { id: genInteractionId(), date: new Date().toISOString(), note: note.trim(), type },
      ...current,
    ],
  };
};

export const deleteInteraction = (deal, interactionId) => ({
  ...deal,
  interactions: (deal.interactions || []).filter(i => i.id !== interactionId),
});

// ─────────────────────────────────────────────────────────────────────────────
// STATISTIQUES
// ─────────────────────────────────────────────────────────────────────────────
export const countActiveDeals = (deals) =>
  (deals || []).filter(d => !d.archived).length;

export const countOverdueDeals = (deals) =>
  (deals || []).filter(d => !d.archived && isOverdue(d.dueDate)).length;

// ─────────────────────────────────────────────────────────────────────────────
// PARSE PRICE — "450k€" / "1.2M€" / "1 200" → number (euros)
// ─────────────────────────────────────────────────────────────────────────────
export const parseDealPrice = (price) => {
  if (typeof price === 'number') return isFinite(price) ? price : 0;
  if (!price || typeof price !== 'string') return 0;
  const raw = price.replace(/[^\d.,MkK]/g, '');
  const num = parseFloat(raw.replace(',', '.')) || 0;
  if (/M/i.test(price)) return num * 1_000_000;
  if (/k/i.test(price)) return num * 1_000;
  return num;
};

// ─────────────────────────────────────────────────────────────────────────────
// FOLLOW-UP — détection des deals à relancer
// Référence : date de la dernière interaction, ou date d'entrée dans le stage
// courant si aucune interaction (un deal fraîchement créé n'est pas à relancer
// instantanément).
// ─────────────────────────────────────────────────────────────────────────────
const DAY_MS = 24 * 60 * 60 * 1000;
const ACTIVE_FOLLOWUP_STAGES = new Set(['col1', 'col2']);

export const daysSinceLastTouch = (deal) => {
  if (!deal) return 0;
  const interactions = Array.isArray(deal.interactions) ? deal.interactions : [];
  const lastInteractionTs = interactions.length > 0
    ? Math.max(...interactions.map(i => new Date(i.date).getTime()).filter(t => !isNaN(t)))
    : null;
  if (lastInteractionTs) {
    return Math.floor((Date.now() - lastInteractionTs) / DAY_MS);
  }
  // Fallback : date d'entrée dans le stage courant
  const history = Array.isArray(deal.stageHistory) ? deal.stageHistory : [];
  const lastStageTs = history.length > 0 ? history[history.length - 1].enteredAt : null;
  if (lastStageTs) {
    return Math.floor((Date.now() - lastStageTs) / DAY_MS);
  }
  return 0;
};

export const needsFollowUp = (deal, thresholdDays = 7) => {
  if (!deal || deal.archived) return false;
  if (!ACTIVE_FOLLOWUP_STAGES.has(deal.stage)) return false;
  return daysSinceLastTouch(deal) >= thresholdDays;
};

// Le deal le plus prioritaire à relancer : stage actif, non archivé,
// trié par "plus vieux sans touch" DESC. Retourne null si rien.
export const nextFollowUp = (deals, thresholdDays = 7) => {
  const candidates = (deals || [])
    .filter(d => needsFollowUp(d, thresholdDays))
    .map(d => ({ deal: d, days: daysSinceLastTouch(d) }))
    .sort((a, b) => b.days - a.days);
  return candidates[0] || null;
};

// ─────────────────────────────────────────────────────────────────────────────
// ANALYTICS — funnel + durées moyennes + win rate
// ─────────────────────────────────────────────────────────────────────────────
export const conversionFunnel = (deals) => {
  const list = deals || [];
  const active = list.filter(d => !d.archived);
  const archived = list.filter(d => d.archived);
  const col1 = active.filter(d => d.stage === 'col1').length;
  const col2 = active.filter(d => d.stage === 'col2').length;
  const col3 = active.filter(d => d.stage === 'col3').length;
  const won  = archived.filter(d => d.archivedAs === 'won').length;
  const lost = archived.filter(d => d.archivedAs === 'lost').length;
  const closed = won + lost;
  const winRate = closed > 0 ? Math.round((won / closed) * 100) : null;
  // Taux de conversion = proportion qui a quitté le stage précédent vers un plus avancé.
  // Approximation : on regarde combien ont visité chaque stage dans stageHistory.
  const visited = (stage) => list.filter(d =>
    (d.stageHistory || []).some(h => h.stage === stage)
  ).length;
  const visitedCol1 = visited('col1');
  const visitedCol2 = visited('col2');
  const visitedCol3 = visited('col3');
  return {
    active: { col1, col2, col3, total: col1 + col2 + col3 },
    archived: { won, lost, total: archived.length },
    winRate, // % ou null si aucun deal clôturé
    conversion: {
      col1to2: visitedCol1 > 0 ? Math.round((visitedCol2 / visitedCol1) * 100) : null,
      col2to3: visitedCol2 > 0 ? Math.round((visitedCol3 / visitedCol2) * 100) : null,
    },
  };
};

// ─────────────────────────────────────────────────────────────────────────────
// HEALTH SCORE — 0 (critique) à 100 (sain). Combine 3 pénalités :
//   1. dueDate dépassée (le plus fort — un deal en retard est un deal qui claque)
//   2. jours sans interaction (progressif selon stage)
//   3. temps passé dans le stage courant vs moyenne du stage (si contexte fourni)
// Utilisation : tri "par urgence" en vue liste, pastille couleur sur chaque carte.
// Un deal archivé retourne null (pas pertinent de scorer ce qui est clos).
// ─────────────────────────────────────────────────────────────────────────────
export const dealHealthScore = (deal, context = {}) => {
  if (!deal || deal.archived) return null;
  let score = 100;

  // Pénalité 1 : dueDate dépassée
  if (deal.dueDate) {
    const target = toDayTimestamp(deal.dueDate);
    if (target !== null) {
      const today = new Date(); today.setHours(0, 0, 0, 0);
      const daysOverdue = Math.floor((today.getTime() - target) / DAY_MS);
      if (daysOverdue > 0) {
        // -10 immédiat + -2 par jour supplémentaire, plafond -40
        score -= Math.min(40, 10 + daysOverdue * 2);
      }
    }
  }

  // Pénalité 2 : jours sans interaction (uniquement pour stages actifs col1/col2,
  // col3 = sécurisé donc on ne sanctionne pas un silence temporaire)
  if (ACTIVE_FOLLOWUP_STAGES.has(deal.stage)) {
    const days = daysSinceLastTouch(deal);
    if (days >= 21)      score -= 30;
    else if (days >= 14) score -= 20;
    else if (days >= 7)  score -= 10;
    else if (days >= 3)  score -= 3;
  }

  // Pénalité 3 : deal qui stagne dans son stage vs moyenne observée
  const avgStages = context.avgStageDurations || {};
  const avgForStage = avgStages[deal.stage];
  const history = Array.isArray(deal.stageHistory) ? deal.stageHistory : [];
  const lastStageTs = history.length > 0 ? history[history.length - 1].enteredAt : null;
  if (avgForStage > 0 && lastStageTs) {
    const daysInStage = Math.floor((Date.now() - lastStageTs) / DAY_MS);
    if (daysInStage > avgForStage * 2)       score -= 20;
    else if (daysInStage > avgForStage * 1.5) score -= 10;
  }

  return Math.max(0, Math.round(score));
};

// 'good' ≥ 75, 'warn' ≥ 50, 'danger' sinon. null si deal archivé/inconnu.
export const healthScoreCategory = (score) => {
  if (score === null || score === undefined) return null;
  if (score >= 75) return 'good';
  if (score >= 50) return 'warn';
  return 'danger';
};

// Durée moyenne (jours) passée dans chaque stage, sur tous les deals qui ont
// quitté ce stage (durée du stage courant ouvert ignorée pour ne pas biaiser).
export const avgStageDurationsDays = (deals) => {
  const totals = {}; // { stage: { sumMs, count } }
  for (const deal of deals || []) {
    const history = Array.isArray(deal.stageHistory) ? deal.stageHistory : [];
    for (let i = 0; i < history.length - 1; i++) {
      const { stage, enteredAt } = history[i];
      const nextTs = history[i + 1].enteredAt;
      if (!stage || !Number.isFinite(enteredAt) || !Number.isFinite(nextTs)) continue;
      const dur = nextTs - enteredAt;
      if (dur < 0) continue;
      if (!totals[stage]) totals[stage] = { sum: 0, count: 0 };
      totals[stage].sum += dur;
      totals[stage].count += 1;
    }
  }
  const result = {};
  for (const [stage, { sum, count }] of Object.entries(totals)) {
    result[stage] = count > 0 ? Math.round(sum / count / DAY_MS) : 0;
  }
  return result;
};

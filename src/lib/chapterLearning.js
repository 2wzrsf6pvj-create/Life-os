/**
 * État d'apprentissage au niveau chapitre :
 *  - `understandingHistory` : log des auto-évaluations pour détecter la décroissance
 *  - `productions` : traces d'apprentissage actif (résumés, exercices, projets)
 *
 * Ces deux champs vivent dans `chapter.notes` et s'ajoutent aux existants
 * (`keyPoints`, `questions`, `code`, `understanding`).
 */

const DAY_MS = 86400000;

export const PRODUCTION_TYPES = [
  { id: 'summary',    label: 'Résumé',      emoji: '📝' },
  { id: 'exercise',   label: 'Exercice',    emoji: '🎯' },
  { id: 'project',    label: 'Projet',      emoji: '🚀' },
  { id: 'teach-back', label: 'Explication', emoji: '🗣️' },
];

export const getProductionMeta = (typeId) =>
  PRODUCTION_TYPES.find(t => t.id === typeId) ?? PRODUCTION_TYPES[0];

export const lastAssessedAt = (notes) => {
  const h = notes?.understandingHistory;
  if (!Array.isArray(h) || h.length === 0) return null;
  return h[h.length - 1].at ?? null;
};

export const daysSinceAssessment = (notes, now = Date.now()) => {
  const last = lastAssessedAt(notes);
  if (last == null) return null;
  return Math.floor((now - last) / DAY_MS);
};

export const isUnderstandingStale = (notes, staleDays = 14, now = Date.now()) => {
  const last = lastAssessedAt(notes);
  if (last == null) return false;
  if ((notes?.understanding ?? 0) === 0) return false;
  return now - last > staleDays * DAY_MS;
};

export const appendUnderstanding = (notes, value, at = Date.now()) => {
  const history = Array.isArray(notes?.understandingHistory) ? notes.understandingHistory : [];
  const last = history[history.length - 1];
  if (last && last.value === value) {
    return { ...notes, understanding: value, understandingHistory: history };
  }
  return {
    ...notes,
    understanding: value,
    understandingHistory: [...history, { value, at }],
  };
};

const genProductionId = (at) =>
  `prod-${at}-${Math.random().toString(36).slice(2, 8)}`;

export const addProduction = (notes, { type, content }, at = Date.now()) => {
  if (!content?.trim()) return notes;
  const productions = Array.isArray(notes?.productions) ? notes.productions : [];
  return {
    ...notes,
    productions: [
      ...productions,
      { id: genProductionId(at), type, content: content.trim(), at },
    ],
  };
};

export const removeProduction = (notes, productionId) => ({
  ...notes,
  productions: (Array.isArray(notes?.productions) ? notes.productions : [])
    .filter(p => p.id !== productionId),
});

/**
 * Génère automatiquement des flashcards Dojo à partir des keyPoints d'un chapitre.
 *
 * Règles :
 *  - Chaque keyPoint NON déjà envoyé au Dojo produit une carte
 *  - `notes.dojoizedKeyPoints` (list de strings) track les keyPoints déjà "dojo'd"
 *  - **Grandfathering** : si `dojoizedKeyPoints` est absent (ancien chapitre pré-feature),
 *    on considère tous les keyPoints existants comme déjà dojo'd pour éviter de flooder.
 *    Seuls les nouveaux keyPoints suivants créent des cartes.
 *  - Si l'utilisateur supprime une carte dans le Dojo puis ressauve, elle n'est pas recréée
 *    (car le keyPoint est toujours dans dojoizedKeyPoints).
 *
 * @param {object} notes   notes du chapitre (avec keyPoints + dojoizedKeyPoints)
 * @param {object} ctx     { courseTitle, chapterTitle }
 * @param {() => string} idGen  générateur d'id (ex: genLearningId)
 * @param {number} [now]   timestamp injecté (pour tests)
 * @returns {{ updatedNotes: object, newCards: object[] }}
 */
export const generateDojoCardsFromKeyPoints = (notes, ctx, idGen, now = Date.now()) => {
  const points = Array.isArray(notes?.keyPoints) ? notes.keyPoints : [];

  // Grandfathering : ancien chapitre sans dojoizedKeyPoints → on marque tout comme déjà dojo'd
  if (notes?.dojoizedKeyPoints === undefined) {
    return {
      updatedNotes: { ...(notes || {}), dojoizedKeyPoints: [...points] },
      newCards: [],
    };
  }

  const dojoized = notes.dojoizedKeyPoints;
  const toCreate = points.filter(p => !dojoized.includes(p));

  if (toCreate.length === 0) {
    return { updatedNotes: notes, newCards: [] };
  }

  const courseTitle  = ctx?.courseTitle  || '';
  const chapterTitle = ctx?.chapterTitle || '';

  const newCards = toCreate.map(point => ({
    id:           idGen(),
    front:        `Point clé — ${chapterTitle}`,
    back:         point,
    tags:         [courseTitle],
    category:     courseTitle,
    nextReview:   now,
    level:        1,
    repetitions:  0,
    easeFactor:   2.5,
    interval:     1,
    suspended:    false,
    source: {
      type:          'chapter',
      title:         courseTitle,
      subtitle:      chapterTitle,
      keyPointText:  point,
    },
  }));

  return {
    updatedNotes: { ...notes, dojoizedKeyPoints: [...dojoized, ...toCreate] },
    newCards,
  };
};

export const isKeyPointDojoized = (notes, point) =>
  Array.isArray(notes?.dojoizedKeyPoints) && notes.dojoizedKeyPoints.includes(point);

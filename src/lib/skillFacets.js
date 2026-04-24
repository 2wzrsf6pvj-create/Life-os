/**
 * skillFacets — logique pure du modèle "facette" (remplace "étape").
 *
 * ── Rationale ────────────────────────────────────────────────────────────────
 * Les facettes d'une compétence ne sont pas séquentielles : "Empathie" n'est
 * pas une étape vers "Négociation". Ce sont des aspects indépendants qu'on
 * développe en parallèle, chacun à son propre rythme.
 *
 * Ancien modèle (binaire) : { done: bool }
 * Nouveau modèle (tri-state) : { status: 'non-abordé' | 'en-cours' | 'acquis' }
 *
 * XP partielle :
 *   - 'non-abordé'  → 0 XP
 *   - 'en-cours'    → 50 % du max (arrondi entier)
 *   - 'acquis'      → 100 % du max
 *
 * Cycle single-click (compatible avec l'UX actuelle) :
 *   non-abordé → en-cours → acquis → non-abordé → …
 */

export const STATUS = {
  UNTOUCHED: 'non-abordé',
  IN_PROGRESS: 'en-cours',
  MASTERED: 'acquis',
};

const VALID_STATUSES = new Set(Object.values(STATUS));

/**
 * Ordre de rotation pour le cycle de statut.
 * Single-click sur une facette fait avancer d'un cran.
 */
const CYCLE = [STATUS.UNTOUCHED, STATUS.IN_PROGRESS, STATUS.MASTERED];

export const nextStatus = (current) => {
  const idx = CYCLE.indexOf(current);
  if (idx === -1) return STATUS.IN_PROGRESS; // valeur inconnue → passe à "en cours"
  return CYCLE[(idx + 1) % CYCLE.length];
};

/**
 * XP gagné pour une facette selon son statut.
 * facetXp est le max (ce qu'on gagne quand acquis).
 */
export const xpForStatus = (status, facetXp) => {
  const xp = Number(facetXp) || 0;
  if (status === STATUS.MASTERED)   return xp;
  if (status === STATUS.IN_PROGRESS) return Math.round(xp * 0.5);
  return 0;
};

/**
 * Somme l'XP de toutes les facettes d'un skill.
 */
export const computeSkillXp = (subSkills) =>
  (subSkills || []).reduce((acc, s) => acc + xpForStatus(s.status, s.xp), 0);

/**
 * Nombre de facettes ayant atteint un statut donné.
 */
export const countByStatus = (subSkills, status) =>
  (subSkills || []).filter((s) => s.status === status).length;

/**
 * Migration d'une facette depuis l'ancien modèle { done: bool }.
 * Pure — n'écrit pas en localStorage, renvoie une copie migrée.
 *
 * Règles :
 *   - status déjà présent et valide → conservé tel quel
 *   - done: true  → 'acquis'
 *   - done: false → 'non-abordé'
 *   - ni status ni done (catalogue) → 'non-abordé'
 */
export const migrateFacet = (facet) => {
  if (!facet || typeof facet !== 'object') return facet;

  // Assure la présence de linkedHabitIds (ajout post-v1 du tri-state)
  const withLinks = Array.isArray(facet.linkedHabitIds)
    ? facet
    : { ...facet, linkedHabitIds: [] };

  if (VALID_STATUSES.has(withLinks.status)) {
    // Déjà au format status — on retire le champ `done` résiduel s'il traîne
    // eslint-disable-next-line no-unused-vars
    const { done, ...rest } = withLinks;
    return rest;
  }

  const status = withLinks.done === true ? STATUS.MASTERED : STATUS.UNTOUCHED;
  // eslint-disable-next-line no-unused-vars
  const { done, ...rest } = withLinks;
  return { ...rest, status };
};

export const migrateSubSkills = (subSkills) =>
  Array.isArray(subSkills) ? subSkills.map(migrateFacet) : [];

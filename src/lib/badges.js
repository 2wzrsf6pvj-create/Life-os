/**
 * badges.js — système de badges pour le module Skills.
 *
 * Philosophie : gamification narrative. Chaque badge raconte une étape
 * symbolique de la progression. Ils sont **purs** — toute la logique est
 * calculable depuis un snapshot d'état, sans side-effects.
 *
 * Format d'un badge :
 *   { id, name, description, icon, color, check(state) }
 *
 * `state` est un objet { skills, xpHistory } injecté par l'appelant.
 *
 * Pour vérifier les nouveautés :
 *   findNewlyUnlocked(state, previouslyUnlockedIds) → Array<BadgeDef>
 */

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────────────────

import { STATUS as FACET_STATUS } from './skillFacets';

// Migration des données legacy dans les checks : les badges peuvent être
// évalués sur des skills non encore passées par migrateSubSkills (tests,
// snapshots…). On accepte à la fois `status === 'acquis'` et `done === true`.
const isMastered = (facet) =>
  facet?.status === FACET_STATUS.MASTERED || facet?.done === true;

const isTouched = (facet) =>
  facet?.status === FACET_STATUS.MASTERED
  || facet?.status === FACET_STATUS.IN_PROGRESS
  || facet?.done === true;

/** Nombre de facettes acquises toutes skills confondues */
const facetsMastered = (skills) =>
  skills.reduce((acc, s) => acc + (s.subSkills || []).filter(isMastered).length, 0);

/** Au moins une facette a été "touchée" (en-cours ou acquis) */
const hasAnyFacetTouched = (skills) =>
  skills.some((s) => (s.subSkills || []).some(isTouched));

/** Nombre de compétences atteignant au moins `target` */
const skillsAtLevel = (skills, target) =>
  skills.filter((s) => (s.level || 1) >= target).length;

/** Compétences dont TOUTES les facettes sont acquises (≥1 facette requise) */
const masteredSkills = (skills) =>
  skills.filter((s) => {
    const subs = s.subSkills || [];
    return subs.length > 0 && subs.every(isMastered);
  }).length;

/**
 * Nombre de jours consécutifs terminant aujourd'hui avec XP > 0 dans l'historique.
 * Accepte un `now` optionnel pour les tests.
 */
export const currentStreak = (xpHistory, now = new Date()) => {
  if (!Array.isArray(xpHistory) || xpHistory.length === 0) return 0;

  // Index O(1) par date
  const byDate = new Map();
  xpHistory.forEach((e) => byDate.set(e.date, (byDate.get(e.date) || 0) + (e.xp || 0)));

  let streak = 0;
  const cursor = new Date(now);
  cursor.setHours(0, 0, 0, 0);

  while (true) {
    const iso = cursor.toLocaleDateString('en-CA');
    const xp = byDate.get(iso) || 0;
    if (xp <= 0) break;
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
};

/** Somme totale des XP positifs dans l'historique (ignore les decays) */
const totalXpGained = (xpHistory) =>
  (xpHistory || []).reduce((acc, e) => acc + Math.max(0, e.xp || 0), 0);

// ─────────────────────────────────────────────────────────────────────────────
// DÉFINITIONS
// ─────────────────────────────────────────────────────────────────────────────
export const BADGES = [
  {
    id: 'first-skill',
    name: 'Premier pas',
    description: 'Ta première compétence ajoutée',
    icon: 'Sparkles',
    color: 'amber',
    check: ({ skills }) => skills.length >= 1,
  },
  {
    id: 'first-step',
    name: 'Mise en mouvement',
    description: 'Première facette explorée',
    icon: 'Footprints',
    color: 'emerald',
    check: ({ skills }) => hasAnyFacetTouched(skills),
  },
  {
    id: 'explorer',
    name: 'Explorateur',
    description: '5 compétences différentes',
    icon: 'Compass',
    color: 'blue',
    check: ({ skills }) => skills.length >= 5,
  },
  {
    id: 'collector',
    name: 'Collectionneur',
    description: '10 compétences différentes',
    icon: 'Library',
    color: 'indigo',
    check: ({ skills }) => skills.length >= 10,
  },
  {
    id: 'level-5',
    name: 'Apogée',
    description: 'Atteindre le niveau 5 sur une compétence',
    icon: 'Trophy',
    color: 'amber',
    check: ({ skills }) => skillsAtLevel(skills, 5) >= 1,
  },
  {
    id: 'pentalevel',
    name: 'Pentaculaire',
    description: '5 compétences au niveau 5',
    icon: 'Crown',
    color: 'purple',
    check: ({ skills }) => skillsAtLevel(skills, 5) >= 5,
  },
  {
    id: 'master',
    name: 'Maîtrise',
    description: 'Toutes les facettes d\'une compétence acquises',
    icon: 'Award',
    color: 'rose',
    check: ({ skills }) => masteredSkills(skills) >= 1,
  },
  {
    id: 'century',
    name: 'Centurion',
    description: '100 facettes acquises au total',
    icon: 'Medal',
    color: 'orange',
    check: ({ skills }) => facetsMastered(skills) >= 100,
  },
  {
    id: 'weekly-warrior',
    name: 'Guerrier hebdo',
    description: '500 XP gagnés au total',
    icon: 'Flame',
    color: 'red',
    check: ({ xpHistory }) => totalXpGained(xpHistory) >= 500,
  },
  {
    id: 'streaker-7',
    name: 'Feu sacré',
    description: '7 jours consécutifs avec progression',
    icon: 'Zap',
    color: 'yellow',
    check: ({ xpHistory }, now) => currentStreak(xpHistory, now) >= 7,
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// API PUBLIQUE
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Retourne les IDs de tous les badges actuellement débloqués pour un état donné.
 */
export const checkAllBadges = (state, now = new Date()) =>
  BADGES.filter((b) => {
    try { return b.check(state, now); }
    catch { return false; }
  }).map((b) => b.id);

/**
 * Retourne les badges NOUVELLEMENT débloqués par rapport à la liste précédente.
 * L'appelant persistera l'union dans localStorage et émettra un toast pour
 * chaque nouveauté.
 */
export const findNewlyUnlocked = (state, previouslyUnlockedIds = [], now = new Date()) => {
  const prev = new Set(previouslyUnlockedIds);
  return BADGES.filter((b) => {
    if (prev.has(b.id)) return false;
    try { return b.check(state, now); }
    catch { return false; }
  });
};

/** Retrouve la définition d'un badge par son id */
export const getBadge = (id) => BADGES.find((b) => b.id === id);

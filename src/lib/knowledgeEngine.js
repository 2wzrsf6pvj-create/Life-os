/**
 * knowledgeEngine — logique pure du module Connaissances.
 *
 * ── Rationale ────────────────────────────────────────────────────────────────
 * Les compétences (savoir-faire) et les connaissances (savoir) sont deux
 * dimensions distinctes :
 *   - Compétence : capacité d'action (Empathie, Négociation) → pratique
 *   - Connaissance : domaine de contenu (Rust, droit fiscal) → étude
 *
 * Les **chapitres** d'un domaine réutilisent le même tri-state que les
 * **facettes** d'une compétence (non-abordé / en-cours / maîtrisé). Seul le
 * vocabulaire change, pas la mécanique — donc on réutilise `skillFacets`.
 *
 * Pas de XP ni de niveaux ici volontairement : le tracking de connaissances
 * est pragmatique, centré sur "j'ai compris / pas compris", pas gamifié.
 */

import { STATUS as CHAPTER_STATUS, nextStatus } from './skillFacets';

export { CHAPTER_STATUS };

// ─────────────────────────────────────────────────────────────────────────────
// LIMITES
// ─────────────────────────────────────────────────────────────────────────────
export const MAX_DOMAINS    = 30;
export const MAX_CHAPTERS   = 30; // chapitres par domaine

// ─────────────────────────────────────────────────────────────────────────────
// FACTORIES (pure — rien n'écrit en localStorage)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Crée un nouveau domaine avec les valeurs par défaut.
 * @param {{title, description?, icon?, color?}} input
 * @param {{genId?: () => string, now?: () => number}} [deps]
 */
export const createDomain = (input, deps = {}) => {
  const genId = deps.genId ?? (() => `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`);
  const now   = deps.now   ?? (() => Date.now());

  const title = (input?.title ?? '').trim();
  if (!title) throw new Error('createDomain: title requis');

  return {
    id: genId(),
    title,
    description: input?.description?.trim() ?? '',
    icon: input?.icon ?? 'book-open',
    color: input?.color ?? 'bg-blue-600',
    chapters: [],
    createdAt: now(),
  };
};

/**
 * Crée un nouveau chapitre. status initial = non-abordé.
 */
export const createChapter = (label, deps = {}) => {
  const genId = deps.genId ?? (() => `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`);
  const trimmed = (label ?? '').trim();
  if (!trimmed) throw new Error('createChapter: label requis');

  return {
    id: genId(),
    label: trimmed,
    status: CHAPTER_STATUS.UNTOUCHED,
    resources: [],
    flashcardCount: 0,  // compteur de flashcards créées depuis ce chapitre
    notes: '',          // notes longues (texte libre markdown-ready)
    linkedHabitIds: [], // habitudes Discipline qui soutiennent ce chapitre
  };
};

/**
 * Met à jour la liste d'habitudes liées à un chapitre.
 */
export const updateChapterLinkedHabits = (domain, chapterId, linkedHabitIds) => ({
  ...domain,
  chapters: (domain.chapters || []).map((c) =>
    c.id !== chapterId ? c
      : { ...c, linkedHabitIds: Array.isArray(linkedHabitIds) ? [...linkedHabitIds] : [] }
  ),
});

/** Max ressources par chapitre — aligné sur les facettes Skills */
export const MAX_CHAPTER_RESOURCES = 8;

/**
 * Ajoute une ressource à un chapitre. Respecte MAX_CHAPTER_RESOURCES.
 * Retour : { domain, added: boolean }
 */
export const addResourceToChapter = (domain, chapterId, resource, deps = {}) => {
  const genId = deps.genId ?? (() => `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`);
  let added = false;
  const next = {
    ...domain,
    chapters: (domain.chapters || []).map((c) => {
      if (c.id !== chapterId) return c;
      const list = c.resources || [];
      if (list.length >= MAX_CHAPTER_RESOURCES) return c;
      added = true;
      return {
        ...c,
        resources: [...list, { id: genId(), url: '', ...resource }],
      };
    }),
  };
  return { domain: next, added };
};

/**
 * Supprime une ressource d'un chapitre par son id.
 */
export const removeResourceFromChapter = (domain, chapterId, resourceId) => ({
  ...domain,
  chapters: (domain.chapters || []).map((c) =>
    c.id !== chapterId
      ? c
      : { ...c, resources: (c.resources || []).filter((r) => r.id !== resourceId) }
  ),
});

/**
 * Met à jour les notes d'un chapitre.
 */
export const updateChapterNotes = (domain, chapterId, notes) => ({
  ...domain,
  chapters: (domain.chapters || []).map((c) =>
    c.id !== chapterId ? c : { ...c, notes: String(notes ?? '') }
  ),
});

/**
 * Met à jour la liste des livres liés (IDs issus de la Bibliothèque Mental).
 */
export const updateDomainLinkedBooks = (domain, linkedBookIds) => ({
  ...domain,
  linkedBookIds: Array.isArray(linkedBookIds) ? [...linkedBookIds] : [],
});

// ─────────────────────────────────────────────────────────────────────────────
// MUTATIONS (pure — renvoient une nouvelle valeur)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Ajoute un chapitre dans un domaine. Respecte maxChapters.
 * @returns {{domain, added: boolean}}
 */
export const addChapterToDomain = (domain, label, deps = {}) => {
  const max = deps.maxChapters ?? MAX_CHAPTERS;
  if ((domain.chapters?.length ?? 0) >= max) {
    return { domain, added: false };
  }
  const chapter = createChapter(label, deps);
  return {
    domain: { ...domain, chapters: [...(domain.chapters || []), chapter] },
    added: true,
  };
};

/**
 * Retire un chapitre par son id.
 */
export const removeChapterFromDomain = (domain, chapterId) => ({
  ...domain,
  chapters: (domain.chapters || []).filter((c) => c.id !== chapterId),
});

/**
 * Avance le statut d'un chapitre d'un cran (single-click cycle).
 */
export const cycleChapterStatus = (domain, chapterId) => ({
  ...domain,
  chapters: (domain.chapters || []).map((c) =>
    c.id !== chapterId ? c : { ...c, status: nextStatus(c.status ?? CHAPTER_STATUS.UNTOUCHED) }
  ),
});

/**
 * Incrémente le compteur de flashcards créées pour un chapitre.
 * Appelé quand l'utilisateur crée une flashcard depuis le Dojo.
 */
export const incrementFlashcardCount = (domain, chapterId, by = 1) => ({
  ...domain,
  chapters: (domain.chapters || []).map((c) =>
    c.id !== chapterId
      ? c
      : { ...c, flashcardCount: (c.flashcardCount || 0) + by }
  ),
});

// ─────────────────────────────────────────────────────────────────────────────
// AGRÉGATS / LECTURE
// ─────────────────────────────────────────────────────────────────────────────

/**
 * État global d'un domaine :
 *   - 'pristine' : aucun chapitre touché
 *   - 'active'   : progression en cours
 *   - 'mastered' : tous les chapitres maîtrisés (≥1 chapitre requis)
 */
export const computeDomainProgress = (domain) => {
  const chapters = domain?.chapters ?? [];
  const total = chapters.length;
  const mastered = chapters.filter((c) => c.status === CHAPTER_STATUS.MASTERED).length;
  const inProgress = chapters.filter((c) => c.status === CHAPTER_STATUS.IN_PROGRESS).length;
  const untouched = total - mastered - inProgress;
  const percentage = total > 0 ? Math.round((mastered / total) * 100) : 0;

  let state = 'pristine';
  if (total > 0 && mastered === total) state = 'mastered';
  else if (mastered + inProgress > 0) state = 'active';

  return { total, mastered, inProgress, untouched, percentage, state };
};

/**
 * Agrégats pour tout l'arbre des domaines — utilisé par le widget Dashboard.
 */
export const computeKnowledgeStats = (domains) => {
  const list = Array.isArray(domains) ? domains : [];
  const totalDomains = list.length;
  const totalChapters = list.reduce((acc, d) => acc + (d.chapters?.length ?? 0), 0);
  const masteredChapters = list.reduce(
    (acc, d) => acc + (d.chapters ?? []).filter((c) => c.status === CHAPTER_STATUS.MASTERED).length,
    0,
  );
  const inProgressChapters = list.reduce(
    (acc, d) => acc + (d.chapters ?? []).filter((c) => c.status === CHAPTER_STATUS.IN_PROGRESS).length,
    0,
  );
  const activeDomains = list.filter((d) => {
    const p = computeDomainProgress(d);
    return p.state === 'active';
  }).length;
  const masteredDomains = list.filter((d) => computeDomainProgress(d).state === 'mastered').length;

  return {
    totalDomains,
    totalChapters,
    masteredChapters,
    inProgressChapters,
    activeDomains,
    masteredDomains,
  };
};

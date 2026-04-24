/**
 * Badges du module Connaissances.
 * Logique pure — identique en esprit à badges.js (Skills), mais sur les
 * domaines et chapitres au lieu des compétences et facettes.
 *
 * Un badge :
 *   { id, name, description, icon, color, check(state) }
 *
 * state :
 *   {
 *     domains:  Domain[],
 *     activity: Array<{ date: 'YYYY-MM-DD', xp: number }>,
 *   }
 */

import { CHAPTER_STATUS } from './knowledgeEngine';
import { currentStreak } from './badges'; // réutilise le calcul streak (pure, même format)

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────────────────

const masteredChapters = (domains) =>
  domains.reduce(
    (acc, d) => acc + (d.chapters || []).filter((c) => c.status === CHAPTER_STATUS.MASTERED).length,
    0,
  );

const totalFlashcards = (domains) =>
  domains.reduce(
    (acc, d) => acc + (d.chapters || []).reduce((a, c) => a + (c.flashcardCount || 0), 0),
    0,
  );

const fullyMasteredDomains = (domains) =>
  domains.filter((d) => {
    const chapters = d.chapters || [];
    return chapters.length > 0 && chapters.every((c) => c.status === CHAPTER_STATUS.MASTERED);
  }).length;

// ─────────────────────────────────────────────────────────────────────────────
// DÉFINITIONS
// ─────────────────────────────────────────────────────────────────────────────
export const KNOWLEDGE_BADGES = [
  {
    id: 'first-domain',
    name: 'Curieux',
    description: 'Premier domaine créé',
    icon: 'BookOpen',
    color: 'blue',
    check: ({ domains }) => domains.length >= 1,
  },
  {
    id: 'first-mastered',
    name: 'Première maîtrise',
    description: 'Premier chapitre maîtrisé',
    icon: 'Award',
    color: 'emerald',
    check: ({ domains }) => masteredChapters(domains) >= 1,
  },
  {
    id: 'polymath',
    name: 'Polymathe',
    description: '5 domaines différents',
    icon: 'Compass',
    color: 'indigo',
    check: ({ domains }) => domains.length >= 5,
  },
  {
    id: 'scholar',
    name: 'Érudit',
    description: '10 domaines différents',
    icon: 'Library',
    color: 'purple',
    check: ({ domains }) => domains.length >= 10,
  },
  {
    id: 'deep-diver',
    name: 'Plongée profonde',
    description: 'Un domaine complètement maîtrisé',
    icon: 'Crown',
    color: 'amber',
    check: ({ domains }) => fullyMasteredDomains(domains) >= 1,
  },
  {
    id: 'chapter-century',
    name: 'Encyclopédiste',
    description: '100 chapitres maîtrisés au total',
    icon: 'Medal',
    color: 'orange',
    check: ({ domains }) => masteredChapters(domains) >= 100,
  },
  {
    id: 'flashcard-master',
    name: 'Grand mémorisateur',
    description: '50 flashcards créées depuis des chapitres',
    icon: 'Sparkles',
    color: 'rose',
    check: ({ domains }) => totalFlashcards(domains) >= 50,
  },
  {
    id: 'study-streak-7',
    name: 'Études continues',
    description: '7 jours consécutifs d\'activité',
    icon: 'Flame',
    color: 'red',
    check: ({ activity }, now) => currentStreak(activity, now) >= 7,
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// API
// ─────────────────────────────────────────────────────────────────────────────

export const findNewlyUnlockedKnowledge = (state, previouslyUnlockedIds = [], now = new Date()) => {
  const prev = new Set(previouslyUnlockedIds);
  return KNOWLEDGE_BADGES.filter((b) => {
    if (prev.has(b.id)) return false;
    try { return b.check(state, now); }
    catch { return false; }
  });
};

export const getKnowledgeBadge = (id) => KNOWLEDGE_BADGES.find((b) => b.id === id);

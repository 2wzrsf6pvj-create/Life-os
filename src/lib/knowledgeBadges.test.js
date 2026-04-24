import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  KNOWLEDGE_BADGES,
  findNewlyUnlockedKnowledge,
  getKnowledgeBadge,
} from './knowledgeBadges';
import { CHAPTER_STATUS } from './knowledgeEngine';

const domain = (overrides = {}) => ({
  id: 'd' + Math.random(),
  title: 'T',
  chapters: [],
  ...overrides,
});

const chapter = (overrides = {}) => ({
  id: 'c' + Math.random(),
  label: 'Ch',
  status: CHAPTER_STATUS.UNTOUCHED,
  flashcardCount: 0,
  ...overrides,
});

describe('KNOWLEDGE_BADGES — conditions', () => {
  describe('first-domain', () => {
    const b = getKnowledgeBadge('first-domain');
    it('locked si 0 domaine', () => {
      expect(b.check({ domains: [], activity: [] })).toBe(false);
    });
    it('unlocked au premier domaine', () => {
      expect(b.check({ domains: [domain()], activity: [] })).toBe(true);
    });
  });

  describe('first-mastered', () => {
    const b = getKnowledgeBadge('first-mastered');
    it('locked si aucun chapitre maîtrisé', () => {
      const d = domain({ chapters: [chapter({ status: CHAPTER_STATUS.IN_PROGRESS })] });
      expect(b.check({ domains: [d], activity: [] })).toBe(false);
    });
    it('unlocked dès un chapitre maîtrisé', () => {
      const d = domain({ chapters: [chapter({ status: CHAPTER_STATUS.MASTERED })] });
      expect(b.check({ domains: [d], activity: [] })).toBe(true);
    });
  });

  describe('polymath (5 domaines)', () => {
    const b = getKnowledgeBadge('polymath');
    it('locked avec 4', () => {
      expect(b.check({ domains: Array.from({ length: 4 }, () => domain()), activity: [] })).toBe(false);
    });
    it('unlocked avec 5', () => {
      expect(b.check({ domains: Array.from({ length: 5 }, () => domain()), activity: [] })).toBe(true);
    });
  });

  describe('deep-diver (domaine entièrement maîtrisé)', () => {
    const b = getKnowledgeBadge('deep-diver');
    it('locked si au moins un chapitre non maîtrisé', () => {
      const d = domain({ chapters: [
        chapter({ status: CHAPTER_STATUS.MASTERED }),
        chapter({ status: CHAPTER_STATUS.IN_PROGRESS }),
      ]});
      expect(b.check({ domains: [d], activity: [] })).toBe(false);
    });
    it('unlocked si tous les chapitres maîtrisés', () => {
      const d = domain({ chapters: [
        chapter({ status: CHAPTER_STATUS.MASTERED }),
        chapter({ status: CHAPTER_STATUS.MASTERED }),
      ]});
      expect(b.check({ domains: [d], activity: [] })).toBe(true);
    });
    it('locked si domaine sans chapitre', () => {
      expect(b.check({ domains: [domain({ chapters: [] })], activity: [] })).toBe(false);
    });
  });

  describe('chapter-century (100 chapitres maîtrisés)', () => {
    const b = getKnowledgeBadge('chapter-century');
    it('locked à 99', () => {
      const d = domain({ chapters: Array.from({ length: 99 }, () => chapter({ status: CHAPTER_STATUS.MASTERED })) });
      expect(b.check({ domains: [d], activity: [] })).toBe(false);
    });
    it('unlocked à 100', () => {
      const d = domain({ chapters: Array.from({ length: 100 }, () => chapter({ status: CHAPTER_STATUS.MASTERED })) });
      expect(b.check({ domains: [d], activity: [] })).toBe(true);
    });
  });

  describe('flashcard-master (50 flashcards)', () => {
    const b = getKnowledgeBadge('flashcard-master');
    it('locked à 49', () => {
      const d = domain({ chapters: [chapter({ flashcardCount: 49 })] });
      expect(b.check({ domains: [d], activity: [] })).toBe(false);
    });
    it('unlocked à 50 (somme sur plusieurs chapitres/domaines)', () => {
      const d1 = domain({ chapters: [chapter({ flashcardCount: 25 })] });
      const d2 = domain({ chapters: [chapter({ flashcardCount: 25 })] });
      expect(b.check({ domains: [d1, d2], activity: [] })).toBe(true);
    });
  });

  describe('study-streak-7', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('unlocked avec 7 jours consécutifs finissant aujourd\'hui', () => {
      const now = new Date('2026-04-18T12:00:00');
      const activity = Array.from({ length: 7 }, (_, i) => {
        const d = new Date(now);
        d.setDate(now.getDate() - i);
        return { date: d.toLocaleDateString('en-CA'), xp: 1 };
      });
      expect(getKnowledgeBadge('study-streak-7').check({ domains: [], activity }, now)).toBe(true);
    });

    it('locked avec seulement 6 jours', () => {
      const now = new Date('2026-04-18T12:00:00');
      const activity = Array.from({ length: 6 }, (_, i) => {
        const d = new Date(now);
        d.setDate(now.getDate() - i);
        return { date: d.toLocaleDateString('en-CA'), xp: 1 };
      });
      expect(getKnowledgeBadge('study-streak-7').check({ domains: [], activity }, now)).toBe(false);
    });
  });
});

describe('findNewlyUnlockedKnowledge', () => {
  it('exclut les badges déjà obtenus', () => {
    const state = { domains: [domain()], activity: [] };
    // first-domain est débloqué, mais on le marque déjà connu
    const newly = findNewlyUnlockedKnowledge(state, ['first-domain']);
    expect(newly.map(b => b.id)).not.toContain('first-domain');
  });

  it('renvoie les définitions complètes (pas juste les IDs)', () => {
    const state = { domains: [domain()], activity: [] };
    const [badge] = findNewlyUnlockedKnowledge(state, []);
    expect(badge).toMatchObject({ id: 'first-domain', name: 'Curieux' });
  });
});

describe('cohérence du catalogue', () => {
  it('tous les IDs sont uniques', () => {
    const ids = KNOWLEDGE_BADGES.map(b => b.id);
    expect(new Set(ids).size).toBe(KNOWLEDGE_BADGES.length);
  });

  it('tous les badges ont les champs requis', () => {
    KNOWLEDGE_BADGES.forEach(b => {
      expect(b.name).toBeTruthy();
      expect(b.description).toBeTruthy();
      expect(b.icon).toBeTruthy();
      expect(b.color).toBeTruthy();
      expect(typeof b.check).toBe('function');
    });
  });
});

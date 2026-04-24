import { describe, it, expect } from 'vitest';
import {
  FORMATION_TYPES,
  CEFR_LEVELS,
  getFormationTypeMeta,
  normalizeType,
  typeUsesChapters,
  deriveProgress,
  getPrimaryBadge,
  createDefaultFormation,
} from './formationTypes';

const DAY = 86400000;

describe('normalizeType', () => {
  it("défaut 'course' quand type absent", () => {
    expect(normalizeType({})).toBe('course');
    expect(normalizeType(null)).toBe('course');
  });
  it('préserve un type valide', () => {
    expect(normalizeType({ type: 'video' })).toBe('video');
  });
  it("retombe sur 'course' si type invalide", () => {
    expect(normalizeType({ type: 'bogus' })).toBe('course');
  });
});

describe('typeUsesChapters', () => {
  it('vrai pour course et project', () => {
    expect(typeUsesChapters('course')).toBe(true);
    expect(typeUsesChapters('project')).toBe(true);
  });
  it('faux pour les autres', () => {
    expect(typeUsesChapters('video')).toBe(false);
    expect(typeUsesChapters('language')).toBe(false);
    expect(typeUsesChapters('certification')).toBe(false);
    expect(typeUsesChapters('skill')).toBe(false);
  });
});

describe('deriveProgress — course', () => {
  it("sans chapitres → 0", () => {
    expect(deriveProgress({ type: 'course', chapters: [] })).toBe(0);
  });
  it('50% sur 1 sur 2 faits', () => {
    expect(deriveProgress({ type: 'course', chapters: [{ done: true }, { done: false }] })).toBe(50);
  });
  it('formations legacy sans type traitées comme course', () => {
    expect(deriveProgress({ chapters: [{ done: true }] })).toBe(100);
  });
});

describe('deriveProgress — video', () => {
  it('consumed=true → 100', () => {
    expect(deriveProgress({ type: 'video', consumed: true })).toBe(100);
  });
  it('consumed=false → 0', () => {
    expect(deriveProgress({ type: 'video', consumed: false })).toBe(0);
  });
});

describe('deriveProgress — project', () => {
  it('2/4 jalons → 50 (stocké dans `chapters` pour réutiliser la logique)', () => {
    expect(deriveProgress({ type: 'project', chapters: [
      { done: true }, { done: true }, { done: false }, { done: false },
    ]})).toBe(50);
  });
  it('aucun jalon → 0', () => {
    expect(deriveProgress({ type: 'project', chapters: [] })).toBe(0);
  });
});

describe('deriveProgress — certification', () => {
  it('moyenne de mastery sur les domaines', () => {
    expect(deriveProgress({ type: 'certification', domains: [
      { mastery: 80 }, { mastery: 40 }, { mastery: 60 },
    ]})).toBe(60);
  });
  it('sans domaines → 0', () => {
    expect(deriveProgress({ type: 'certification', domains: [] })).toBe(0);
  });
  it("domaine sans mastery compte comme 0", () => {
    expect(deriveProgress({ type: 'certification', domains: [
      { mastery: 100 }, { /* no mastery */ },
    ]})).toBe(50);
  });
});

describe('deriveProgress — language', () => {
  it('current=A1 target=B2 → 0% (point de départ)', () => {
    expect(deriveProgress({ type: 'language', currentLevel: 'A1', targetLevel: 'B2' })).toBe(0);
  });
  it('current=A2 target=B2 → 33% (1/3 chemin)', () => {
    expect(deriveProgress({ type: 'language', currentLevel: 'A2', targetLevel: 'B2' })).toBe(33);
  });
  it('current=target → 100', () => {
    expect(deriveProgress({ type: 'language', currentLevel: 'B2', targetLevel: 'B2' })).toBe(100);
  });
  it('dépassement du target → cap à 100', () => {
    expect(deriveProgress({ type: 'language', currentLevel: 'C1', targetLevel: 'A2' })).toBe(100);
  });
  it('niveaux invalides → 0', () => {
    expect(deriveProgress({ type: 'language', currentLevel: 'X', targetLevel: 'B2' })).toBe(0);
  });
  it('target=A1 (cible minimale) : current=A1 → 100% (évite NaN 0/0)', () => {
    expect(deriveProgress({ type: 'language', currentLevel: 'A1', targetLevel: 'A1' })).toBe(100);
  });
  it('target=A1 avec current plus haut → 100%', () => {
    expect(deriveProgress({ type: 'language', currentLevel: 'B2', targetLevel: 'A1' })).toBe(100);
  });
});

describe('deriveProgress — skill', () => {
  it("5 pratiques sur 10 cibles → 50", () => {
    expect(deriveProgress({
      type: 'skill', practices: Array(5).fill({}), practicesTarget: 10,
    })).toBe(50);
  });
  it('cap à 100', () => {
    expect(deriveProgress({
      type: 'skill', practices: Array(15).fill({}), practicesTarget: 10,
    })).toBe(100);
  });
  it('target 0 → 0 (évite div by zero)', () => {
    expect(deriveProgress({ type: 'skill', practices: [{}], practicesTarget: 0 })).toBe(0);
  });
  it("legacy 'soft-skill' traité comme 'skill' via normalizeType", () => {
    expect(deriveProgress({
      type: 'soft-skill', practices: Array(3).fill({}), practicesTarget: 10,
    })).toBe(30);
  });
});

describe('getPrimaryBadge', () => {
  it('course : ratio done/total', () => {
    expect(getPrimaryBadge({ type: 'course', chapters: [{ done: true }, { done: false }] })).toBe('1/2');
  });
  it('video consumed', () => {
    expect(getPrimaryBadge({ type: 'video', consumed: true })).toBe('✓ Vu');
    expect(getPrimaryBadge({ type: 'video', consumed: false })).toBe('À voir');
  });
  it('certification J-15 avant exam', () => {
    const now = 10 * DAY;
    expect(getPrimaryBadge({ type: 'certification', examDate: 25 * DAY }, now)).toBe('J-15');
  });
  it('certification jour J', () => {
    const now = 10 * DAY;
    expect(getPrimaryBadge({ type: 'certification', examDate: 10 * DAY }, now)).toBe('Jour J');
  });
  it('certification examen passé', () => {
    const now = 25 * DAY;
    expect(getPrimaryBadge({ type: 'certification', examDate: 10 * DAY }, now)).toBe('Examen passé');
  });
  it('language current → target', () => {
    expect(getPrimaryBadge({ type: 'language', currentLevel: 'A2', targetLevel: 'B2' })).toBe('A2 → B2');
  });
  it('skill singulier/pluriel', () => {
    expect(getPrimaryBadge({ type: 'skill', practices: [{}] })).toBe('1 pratique');
    expect(getPrimaryBadge({ type: 'skill', practices: [{}, {}] })).toBe('2 pratiques');
  });
});

describe('createDefaultFormation', () => {
  it('course → chapters vide', () => {
    expect(createDefaultFormation('course').chapters).toEqual([]);
  });
  it('video → consumed false + takeaways vide', () => {
    const f = createDefaultFormation('video');
    expect(f.consumed).toBe(false);
    expect(f.takeaways).toBe('');
  });
  it('project → chapters vide + repo vide', () => {
    const f = createDefaultFormation('project');
    expect(f.chapters).toEqual([]);
    expect(f.repositoryUrl).toBe('');
  });
  it('certification → domains vide + examDate null', () => {
    const f = createDefaultFormation('certification');
    expect(f.domains).toEqual([]);
    expect(f.examDate).toBeNull();
  });
  it('language → A1/B2 par défaut', () => {
    const f = createDefaultFormation('language');
    expect(f.currentLevel).toBe('A1');
    expect(f.targetLevel).toBe('B2');
  });
  it('skill → practices vide + target 10', () => {
    const f = createDefaultFormation('skill');
    expect(f.practices).toEqual([]);
    expect(f.practicesTarget).toBe(10);
  });
});

describe('constantes', () => {
  it('6 types définis', () => {
    expect(FORMATION_TYPES).toHaveLength(6);
  });
  it('6 niveaux CEFR dans l\'ordre', () => {
    expect(CEFR_LEVELS).toEqual(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']);
  });
  it('getFormationTypeMeta fallback au premier type', () => {
    expect(getFormationTypeMeta('zzz').id).toBe('course');
  });
});

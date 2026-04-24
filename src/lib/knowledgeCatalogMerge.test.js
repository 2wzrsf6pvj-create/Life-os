import { describe, it, expect, beforeEach } from 'vitest';
import {
  countKnowledgeSelection,
  toggleChapterInSelection,
  mergeChaptersIntoDomains,
} from './knowledgeCatalogMerge';
import { CHAPTER_STATUS } from './knowledgeEngine';

const CATALOG = [
  {
    title: 'Rust',
    description: 'Lang système',
    icon: 'shield-check',
    color: 'bg-orange-600',
    chapters: ['Ownership', 'Traits', 'Async'],
  },
  {
    title: 'JavaScript',
    description: 'ES moderne',
    icon: 'database',
    color: 'bg-amber-500',
    chapters: ['Closures', 'Async/await'],
  },
];

let counter = 0;
const stableGenId = () => `id-${++counter}`;
const fixedNow = () => 1700000000000;

describe('countKnowledgeSelection', () => {
  it('somme à travers les domaines', () => {
    expect(countKnowledgeSelection({ Rust: ['Ownership', 'Traits'], JS: ['Closures'] })).toBe(3);
  });

  it('0 pour sélection vide', () => {
    expect(countKnowledgeSelection({})).toBe(0);
    expect(countKnowledgeSelection(null)).toBe(0);
  });
});

describe('toggleChapterInSelection', () => {
  it('ajoute un chapitre dans un domaine absent', () => {
    expect(toggleChapterInSelection({}, 'Rust', 'Ownership')).toEqual({ Rust: ['Ownership'] });
  });

  it('retire un chapitre déjà présent', () => {
    expect(toggleChapterInSelection({ Rust: ['Ownership'] }, 'Rust', 'Ownership')).toEqual({});
  });

  it('préserve les autres domaines/chapitres', () => {
    const sel = { Rust: ['Ownership'], JS: ['Closures'] };
    expect(toggleChapterInSelection(sel, 'Rust', 'Traits')).toEqual({
      Rust: ['Ownership', 'Traits'],
      JS: ['Closures'],
    });
  });

  it('immutable', () => {
    const sel = { Rust: ['Ownership'] };
    toggleChapterInSelection(sel, 'Rust', 'Traits');
    expect(sel).toEqual({ Rust: ['Ownership'] });
  });
});

describe('mergeChaptersIntoDomains — création', () => {
  beforeEach(() => { counter = 0; });

  it('crée un nouveau domaine avec les chapitres choisis', () => {
    const { domains, stats } = mergeChaptersIntoDomains(
      [],
      CATALOG,
      { Rust: ['Ownership', 'Traits'] },
      { genId: stableGenId, now: fixedNow },
    );

    expect(domains).toHaveLength(1);
    expect(domains[0].title).toBe('Rust');
    expect(domains[0].color).toBe('bg-orange-600');
    expect(domains[0].description).toBe('Lang système');
    expect(domains[0].chapters).toHaveLength(2);
    expect(domains[0].chapters[0]).toMatchObject({
      label: 'Ownership',
      status: CHAPTER_STATUS.UNTOUCHED,
      resources: [],
      flashcardCount: 0,
    });
    expect(domains[0].createdAt).toBe(1700000000000);
    expect(stats).toMatchObject({ added: 2, createdDomains: 1 });
  });

  it('crée plusieurs domaines en parallèle', () => {
    const { domains, stats } = mergeChaptersIntoDomains(
      [],
      CATALOG,
      { Rust: ['Ownership'], JavaScript: ['Closures'] },
      { genId: stableGenId, now: fixedNow },
    );
    expect(domains).toHaveLength(2);
    expect(stats.createdDomains).toBe(2);
    expect(stats.added).toBe(2);
  });
});

describe('mergeChaptersIntoDomains — enrichissement', () => {
  beforeEach(() => { counter = 0; });

  const existing = [{
    id: 'rust-1', title: 'Rust', icon: 'shield-check', color: 'bg-orange-600',
    description: 'Lang système', createdAt: 1600000000000,
    chapters: [
      { id: 'c1', label: 'Ownership', status: CHAPTER_STATUS.MASTERED, resources: [], flashcardCount: 3 },
    ],
  }];

  it('ajoute les nouveaux chapitres au domaine existant', () => {
    const { domains, stats } = mergeChaptersIntoDomains(
      existing,
      CATALOG,
      { Rust: ['Traits', 'Async'] },
      { genId: stableGenId, now: fixedNow },
    );
    expect(domains).toHaveLength(1);
    expect(domains[0].id).toBe('rust-1');
    expect(domains[0].chapters).toHaveLength(3);
    expect(stats).toMatchObject({ added: 2, augmentedDomains: 1, createdDomains: 0 });
  });

  it('préserve le statut et flashcardCount des chapitres existants', () => {
    const { domains } = mergeChaptersIntoDomains(
      existing,
      CATALOG,
      { Rust: ['Traits'] },
      { genId: stableGenId },
    );
    const own = domains[0].chapters.find((c) => c.label === 'Ownership');
    expect(own.status).toBe(CHAPTER_STATUS.MASTERED);
    expect(own.flashcardCount).toBe(3);
  });

  it('ignore les doublons (même label présent)', () => {
    const { domains, stats } = mergeChaptersIntoDomains(
      existing,
      CATALOG,
      { Rust: ['Ownership', 'Traits'] },
      { genId: stableGenId },
    );
    expect(domains[0].chapters).toHaveLength(2); // 1 existant + 1 ajouté
    expect(stats).toMatchObject({ added: 1, skipped: 1 });
  });
});

describe('mergeChaptersIntoDomains — cas limites', () => {
  beforeEach(() => { counter = 0; });

  it('sélection vide → no-op', () => {
    const { domains, stats } = mergeChaptersIntoDomains([], CATALOG, {}, { genId: stableGenId });
    expect(domains).toEqual([]);
    expect(stats.added).toBe(0);
  });

  it('domaine catalogue introuvable → skip', () => {
    const { stats } = mergeChaptersIntoDomains(
      [],
      CATALOG,
      { 'Inconnu': ['X', 'Y'] },
      { genId: stableGenId },
    );
    expect(stats.skipped).toBe(2);
  });

  it('chapitre introuvable dans le domaine → skip', () => {
    const { stats } = mergeChaptersIntoDomains(
      [],
      CATALOG,
      { Rust: ['Ownership', 'NonExistant'] },
      { genId: stableGenId },
    );
    expect(stats).toMatchObject({ added: 1, skipped: 1 });
  });

  it('respecte maxDomains', () => {
    const existing = [{ id: 'x', title: 'X', chapters: [] }];
    const { domains, stats } = mergeChaptersIntoDomains(
      existing,
      CATALOG,
      { Rust: ['Ownership'] },
      { genId: stableGenId, maxDomains: 1 },
    );
    expect(domains).toHaveLength(1);
    expect(stats).toMatchObject({ added: 0, skipped: 1 });
  });

  it('respecte maxChapters lors de l\'augmentation', () => {
    const existing = [{
      id: 'rust-1', title: 'Rust',
      chapters: [{ id: 'c1', label: 'Ownership', status: CHAPTER_STATUS.UNTOUCHED, resources: [], flashcardCount: 0 }],
    }];
    const { domains, stats } = mergeChaptersIntoDomains(
      existing,
      CATALOG,
      { Rust: ['Traits', 'Async'] },
      { genId: stableGenId, maxChapters: 2 },
    );
    expect(domains[0].chapters).toHaveLength(2);
    expect(stats).toMatchObject({ added: 1, truncatedByLimit: 1 });
  });

  it('ne mute pas le tableau d\'entrée', () => {
    const input = [];
    mergeChaptersIntoDomains(input, CATALOG, { Rust: ['Ownership'] }, { genId: stableGenId });
    expect(input).toEqual([]);
  });
});

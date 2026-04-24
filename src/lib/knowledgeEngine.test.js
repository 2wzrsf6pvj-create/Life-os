import { describe, it, expect } from 'vitest';
import {
  CHAPTER_STATUS,
  MAX_CHAPTERS,
  createDomain,
  createChapter,
  addChapterToDomain,
  removeChapterFromDomain,
  cycleChapterStatus,
  incrementFlashcardCount,
  computeDomainProgress,
  computeKnowledgeStats,
} from './knowledgeEngine';

// Factories pour injection déterministe
let idCounter = 0;
const stableGenId = () => `id-${++idCounter}`;
const fixedNow = () => 1700000000000;
const resetId = () => { idCounter = 0; };

describe('createDomain', () => {
  it('crée un domaine minimal avec defaults', () => {
    resetId();
    const d = createDomain({ title: 'Rust' }, { genId: stableGenId, now: fixedNow });
    expect(d).toEqual({
      id: 'id-1',
      title: 'Rust',
      description: '',
      icon: 'book-open',
      color: 'bg-blue-600',
      chapters: [],
      createdAt: 1700000000000,
    });
  });

  it('respecte les valeurs personnalisées', () => {
    const d = createDomain(
      { title: 'Droit fiscal', description: 'Fiscalité des sociétés', icon: 'landmark', color: 'bg-emerald-600' },
      { genId: stableGenId, now: fixedNow },
    );
    expect(d.description).toBe('Fiscalité des sociétés');
    expect(d.icon).toBe('landmark');
    expect(d.color).toBe('bg-emerald-600');
  });

  it('trim le title et la description', () => {
    const d = createDomain({ title: '  Rust  ', description: '  A lang  ' }, { genId: stableGenId });
    expect(d.title).toBe('Rust');
    expect(d.description).toBe('A lang');
  });

  it('rejette un title vide', () => {
    expect(() => createDomain({ title: '' })).toThrow();
    expect(() => createDomain({ title: '   ' })).toThrow();
    expect(() => createDomain({})).toThrow();
  });
});

describe('createChapter', () => {
  it('crée un chapitre status non-abordé par défaut', () => {
    resetId();
    const c = createChapter('Ownership', { genId: stableGenId });
    expect(c).toEqual({
      id: 'id-1',
      label: 'Ownership',
      status: CHAPTER_STATUS.UNTOUCHED,
      resources: [],
      flashcardCount: 0,
      notes: '',
      linkedHabitIds: [],
    });
  });

  it('rejette un label vide', () => {
    expect(() => createChapter('')).toThrow();
    expect(() => createChapter('   ')).toThrow();
  });
});

describe('addChapterToDomain', () => {
  it('ajoute un chapitre dans un domaine vide', () => {
    resetId();
    const d = createDomain({ title: 'Rust' }, { genId: stableGenId });
    const { domain, added } = addChapterToDomain(d, 'Ownership', { genId: stableGenId });
    expect(added).toBe(true);
    expect(domain.chapters).toHaveLength(1);
    expect(domain.chapters[0].label).toBe('Ownership');
  });

  it('préserve les chapitres existants (ajout append)', () => {
    resetId();
    let d = createDomain({ title: 'Rust' }, { genId: stableGenId });
    ({ domain: d } = addChapterToDomain(d, 'A', { genId: stableGenId }));
    ({ domain: d } = addChapterToDomain(d, 'B', { genId: stableGenId }));
    expect(d.chapters.map(c => c.label)).toEqual(['A', 'B']);
  });

  it('respecte maxChapters (added=false quand plein)', () => {
    resetId();
    const d = {
      id: 'd1', title: 'T', chapters: Array.from({ length: MAX_CHAPTERS }, (_, i) => ({
        id: `c-${i}`, label: `c${i}`, status: CHAPTER_STATUS.UNTOUCHED, resources: [], flashcardCount: 0,
      })),
    };
    const { domain, added } = addChapterToDomain(d, 'Trop', { genId: stableGenId });
    expect(added).toBe(false);
    expect(domain.chapters).toHaveLength(MAX_CHAPTERS);
  });
});

describe('removeChapterFromDomain', () => {
  it('retire le chapitre par id, préserve les autres', () => {
    const d = {
      id: 'd', title: 'T', chapters: [
        { id: 'a', label: 'A' },
        { id: 'b', label: 'B' },
        { id: 'c', label: 'C' },
      ],
    };
    const next = removeChapterFromDomain(d, 'b');
    expect(next.chapters.map(c => c.id)).toEqual(['a', 'c']);
  });

  it('no-op si id inconnu', () => {
    const d = { id: 'd', title: 'T', chapters: [{ id: 'a' }] };
    expect(removeChapterFromDomain(d, 'zzz').chapters).toEqual([{ id: 'a' }]);
  });
});

describe('cycleChapterStatus', () => {
  const d = {
    id: 'd', title: 'T', chapters: [
      { id: 'a', label: 'A', status: CHAPTER_STATUS.UNTOUCHED },
      { id: 'b', label: 'B', status: CHAPTER_STATUS.IN_PROGRESS },
    ],
  };

  it('avance un chapitre non-abordé vers en-cours', () => {
    const next = cycleChapterStatus(d, 'a');
    expect(next.chapters.find(c => c.id === 'a').status).toBe(CHAPTER_STATUS.IN_PROGRESS);
    expect(next.chapters.find(c => c.id === 'b').status).toBe(CHAPTER_STATUS.IN_PROGRESS); // inchangé
  });

  it('avance en-cours → maîtrisé', () => {
    const next = cycleChapterStatus(d, 'b');
    expect(next.chapters.find(c => c.id === 'b').status).toBe(CHAPTER_STATUS.MASTERED);
  });

  it('boucle maîtrisé → non-abordé', () => {
    const local = { ...d, chapters: [{ id: 'a', status: CHAPTER_STATUS.MASTERED }] };
    const next = cycleChapterStatus(local, 'a');
    expect(next.chapters[0].status).toBe(CHAPTER_STATUS.UNTOUCHED);
  });
});

describe('incrementFlashcardCount', () => {
  it('incrémente le compteur d\'un chapitre', () => {
    const d = { id: 'd', chapters: [{ id: 'a', flashcardCount: 2 }] };
    const next = incrementFlashcardCount(d, 'a');
    expect(next.chapters[0].flashcardCount).toBe(3);
  });

  it('initialise à 0 si champ absent', () => {
    const d = { id: 'd', chapters: [{ id: 'a' }] };
    const next = incrementFlashcardCount(d, 'a', 2);
    expect(next.chapters[0].flashcardCount).toBe(2);
  });
});

describe('computeDomainProgress', () => {
  it('pristine si aucun chapitre touché', () => {
    const d = { chapters: [
      { status: CHAPTER_STATUS.UNTOUCHED },
      { status: CHAPTER_STATUS.UNTOUCHED },
    ]};
    expect(computeDomainProgress(d).state).toBe('pristine');
    expect(computeDomainProgress(d).percentage).toBe(0);
  });

  it('active si au moins un en-cours ou maîtrisé', () => {
    const d = { chapters: [
      { status: CHAPTER_STATUS.IN_PROGRESS },
      { status: CHAPTER_STATUS.UNTOUCHED },
    ]};
    expect(computeDomainProgress(d).state).toBe('active');
  });

  it('mastered si TOUS les chapitres maîtrisés (≥1 requis)', () => {
    const d = { chapters: [
      { status: CHAPTER_STATUS.MASTERED },
      { status: CHAPTER_STATUS.MASTERED },
    ]};
    expect(computeDomainProgress(d).state).toBe('mastered');
    expect(computeDomainProgress(d).percentage).toBe(100);
  });

  it('domaine sans chapitre = pristine', () => {
    const d = { chapters: [] };
    expect(computeDomainProgress(d).state).toBe('pristine');
    expect(computeDomainProgress(d).total).toBe(0);
  });

  it('pourcentage = maîtrisés / total', () => {
    const d = { chapters: [
      { status: CHAPTER_STATUS.MASTERED },
      { status: CHAPTER_STATUS.MASTERED },
      { status: CHAPTER_STATUS.IN_PROGRESS },
      { status: CHAPTER_STATUS.UNTOUCHED },
    ]};
    expect(computeDomainProgress(d).percentage).toBe(50);
  });
});

describe('computeKnowledgeStats', () => {
  const domains = [
    { title: 'Rust',    chapters: [
      { status: CHAPTER_STATUS.MASTERED },
      { status: CHAPTER_STATUS.IN_PROGRESS },
    ]},
    { title: 'Droit',   chapters: [
      { status: CHAPTER_STATUS.MASTERED },
      { status: CHAPTER_STATUS.MASTERED },
    ]},
    { title: 'Pristine', chapters: [
      { status: CHAPTER_STATUS.UNTOUCHED },
    ]},
  ];

  it('agrège totaux correctement', () => {
    const s = computeKnowledgeStats(domains);
    expect(s.totalDomains).toBe(3);
    expect(s.totalChapters).toBe(5);
    expect(s.masteredChapters).toBe(3);
    expect(s.inProgressChapters).toBe(1);
  });

  it('compte les domaines actifs/maîtrisés', () => {
    const s = computeKnowledgeStats(domains);
    expect(s.activeDomains).toBe(1);    // Rust
    expect(s.masteredDomains).toBe(1);  // Droit
  });

  it('tableau invalide → stats à 0', () => {
    const s = computeKnowledgeStats(null);
    expect(s).toMatchObject({ totalDomains: 0, totalChapters: 0 });
  });
});

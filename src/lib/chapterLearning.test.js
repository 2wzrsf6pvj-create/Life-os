import { describe, it, expect, beforeEach } from 'vitest';
import {
  appendUnderstanding,
  isUnderstandingStale,
  lastAssessedAt,
  daysSinceAssessment,
  addProduction,
  removeProduction,
  getProductionMeta,
  generateDojoCardsFromKeyPoints,
  isKeyPointDojoized,
} from './chapterLearning';

const DAY = 86400000;

describe('appendUnderstanding', () => {
  it('append une nouvelle entrée quand la valeur change', () => {
    const notes = { understanding: 40, understandingHistory: [{ value: 40, at: 1 }] };
    const next = appendUnderstanding(notes, 60, 1000);
    expect(next.understanding).toBe(60);
    expect(next.understandingHistory).toEqual([
      { value: 40, at: 1 },
      { value: 60, at: 1000 },
    ]);
  });

  it('n\'append pas si la valeur est identique à la dernière', () => {
    const notes = { understanding: 40, understandingHistory: [{ value: 40, at: 1 }] };
    const next = appendUnderstanding(notes, 40, 2000);
    expect(next.understandingHistory).toEqual([{ value: 40, at: 1 }]);
  });

  it('crée le tableau si absent', () => {
    const notes = {};
    const next = appendUnderstanding(notes, 50, 5000);
    expect(next.understandingHistory).toEqual([{ value: 50, at: 5000 }]);
    expect(next.understanding).toBe(50);
  });

  it('tolère notes null/undefined', () => {
    const next = appendUnderstanding(undefined, 30, 3000);
    expect(next.understandingHistory).toEqual([{ value: 30, at: 3000 }]);
  });
});

describe('lastAssessedAt + daysSinceAssessment', () => {
  it('null quand aucune éval', () => {
    expect(lastAssessedAt({})).toBeNull();
    expect(daysSinceAssessment({}, Date.now())).toBeNull();
  });

  it('renvoie le timestamp du dernier entry', () => {
    const notes = { understandingHistory: [{ value: 40, at: 100 }, { value: 60, at: 200 }] };
    expect(lastAssessedAt(notes)).toBe(200);
  });

  it('calcule les jours écoulés', () => {
    const now = 20 * DAY;
    const notes = { understandingHistory: [{ value: 40, at: 5 * DAY }] };
    expect(daysSinceAssessment(notes, now)).toBe(15);
  });
});

describe('isUnderstandingStale', () => {
  it('false quand jamais évalué', () => {
    expect(isUnderstandingStale({}, 14, Date.now())).toBe(false);
  });

  it('false quand understanding = 0 (rien appris à rafraîchir)', () => {
    const notes = { understanding: 0, understandingHistory: [{ value: 0, at: 0 }] };
    expect(isUnderstandingStale(notes, 14, 100 * DAY)).toBe(false);
  });

  it('true quand dernière éval > seuil', () => {
    const notes = { understanding: 80, understandingHistory: [{ value: 80, at: 0 }] };
    expect(isUnderstandingStale(notes, 14, 20 * DAY)).toBe(true);
  });

  it('false quand dernière éval < seuil', () => {
    const notes = { understanding: 80, understandingHistory: [{ value: 80, at: 10 * DAY }] };
    expect(isUnderstandingStale(notes, 14, 15 * DAY)).toBe(false);
  });

  it('seuil par défaut = 14 jours', () => {
    const notes = { understanding: 80, understandingHistory: [{ value: 80, at: 0 }] };
    expect(isUnderstandingStale(notes, undefined, 15 * DAY)).toBe(true);
    expect(isUnderstandingStale(notes, undefined, 13 * DAY)).toBe(false);
  });
});

describe('addProduction', () => {
  it('ajoute une production avec id généré', () => {
    const notes = { productions: [] };
    const next = addProduction(notes, { type: 'summary', content: 'Mon résumé' }, 1000);
    expect(next.productions).toHaveLength(1);
    expect(next.productions[0].type).toBe('summary');
    expect(next.productions[0].content).toBe('Mon résumé');
    expect(next.productions[0].at).toBe(1000);
    expect(next.productions[0].id).toMatch(/^prod-1000-/);
  });

  it('trim le contenu', () => {
    const next = addProduction({}, { type: 'exercise', content: '  hello  ' }, 1);
    expect(next.productions[0].content).toBe('hello');
  });

  it('no-op si contenu vide ou espaces', () => {
    const notes = { productions: [{ id: 'x', type: 'summary', content: 'y', at: 0 }] };
    expect(addProduction(notes, { type: 'summary', content: '' })).toBe(notes);
    expect(addProduction(notes, { type: 'summary', content: '   ' })).toBe(notes);
  });

  it('crée le tableau si absent', () => {
    const next = addProduction({}, { type: 'project', content: 'projet X' }, 1);
    expect(next.productions).toHaveLength(1);
  });
});

describe('removeProduction', () => {
  it('retire la production par id', () => {
    const notes = { productions: [
      { id: 'a', type: 'summary', content: 'x', at: 1 },
      { id: 'b', type: 'exercise', content: 'y', at: 2 },
    ]};
    const next = removeProduction(notes, 'a');
    expect(next.productions).toEqual([{ id: 'b', type: 'exercise', content: 'y', at: 2 }]);
  });

  it('tolère productions absentes', () => {
    expect(removeProduction({}, 'a').productions).toEqual([]);
  });
});

describe('getProductionMeta', () => {
  it('retourne le meta du type', () => {
    expect(getProductionMeta('exercise').label).toBe('Exercice');
  });

  it('fallback sur le premier type si inconnu', () => {
    expect(getProductionMeta('zzz').id).toBe('summary');
  });
});

describe('generateDojoCardsFromKeyPoints', () => {
  let counter = 0;
  const idGen = () => `card-${++counter}`;
  const ctx = { courseTitle: 'JS Avancé', chapterTitle: 'Closures' };

  beforeEach(() => { counter = 0; });

  it('grandfathering : dojoizedKeyPoints absent → marque tout, aucune carte créée', () => {
    const notes = { keyPoints: ['A', 'B', 'C'] };
    const { updatedNotes, newCards } = generateDojoCardsFromKeyPoints(notes, ctx, idGen, 1000);
    expect(newCards).toEqual([]);
    expect(updatedNotes.dojoizedKeyPoints).toEqual(['A', 'B', 'C']);
  });

  it('crée des cartes pour chaque nouveau keyPoint', () => {
    const notes = { keyPoints: ['A', 'B', 'C'], dojoizedKeyPoints: ['A'] };
    const { updatedNotes, newCards } = generateDojoCardsFromKeyPoints(notes, ctx, idGen, 1000);
    expect(newCards).toHaveLength(2);
    expect(newCards[0].back).toBe('B');
    expect(newCards[1].back).toBe('C');
    expect(updatedNotes.dojoizedKeyPoints).toEqual(['A', 'B', 'C']);
  });

  it('no-op si tous les keyPoints sont déjà dojo\'d', () => {
    const notes = { keyPoints: ['A', 'B'], dojoizedKeyPoints: ['A', 'B'] };
    const { updatedNotes, newCards } = generateDojoCardsFromKeyPoints(notes, ctx, idGen);
    expect(newCards).toEqual([]);
    expect(updatedNotes).toBe(notes);
  });

  it('ne re-crée PAS une carte pour un keyPoint supprimé puis ré-ajouté même texte', () => {
    // Scénario : user supprime "A" du Dojo, re-save la note → on ne re-crée pas car "A" reste dans dojoizedKeyPoints
    const notes = { keyPoints: ['A'], dojoizedKeyPoints: ['A'] };
    const { newCards } = generateDojoCardsFromKeyPoints(notes, ctx, idGen);
    expect(newCards).toEqual([]);
  });

  it('carte générée a la shape SM-2 attendue', () => {
    const notes = { keyPoints: ['idée X'], dojoizedKeyPoints: [] };
    const { newCards } = generateDojoCardsFromKeyPoints(notes, ctx, idGen, 5000);
    const c = newCards[0];
    expect(c.front).toBe('Point clé — Closures');
    expect(c.back).toBe('idée X');
    expect(c.category).toBe('JS Avancé');
    expect(c.tags).toEqual(['JS Avancé']);
    expect(c.nextReview).toBe(5000);
    expect(c.level).toBe(1);
    expect(c.easeFactor).toBe(2.5);
    expect(c.suspended).toBe(false);
    expect(c.source).toMatchObject({
      type: 'chapter',
      title: 'JS Avancé',
      subtitle: 'Closures',
      keyPointText: 'idée X',
    });
  });

  it('tolère context vide', () => {
    const notes = { keyPoints: ['A'], dojoizedKeyPoints: [] };
    const { newCards } = generateDojoCardsFromKeyPoints(notes, {}, idGen);
    expect(newCards[0].category).toBe('');
    expect(newCards[0].front).toBe('Point clé — ');
  });
});

describe('isKeyPointDojoized', () => {
  it('true si présent', () => {
    expect(isKeyPointDojoized({ dojoizedKeyPoints: ['A'] }, 'A')).toBe(true);
  });
  it('false si absent', () => {
    expect(isKeyPointDojoized({ dojoizedKeyPoints: ['A'] }, 'B')).toBe(false);
  });
  it('false si dojoizedKeyPoints absent', () => {
    expect(isKeyPointDojoized({}, 'A')).toBe(false);
  });
});

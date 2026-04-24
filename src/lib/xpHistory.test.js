import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  addXpToHistory,
  sumXpSince,
  weekStartISO,
  monthStartISO,
  pruneHistory,
  todayISO,
  HISTORY_MAX_DAYS,
} from './xpHistory';

describe('addXpToHistory', () => {
  it('ajoute une nouvelle entrée si la date est absente', () => {
    const h = addXpToHistory([], 20, '2026-04-18');
    expect(h).toEqual([{ date: '2026-04-18', xp: 20 }]);
  });

  it('agrège sur le même jour si une entrée existe déjà', () => {
    const h = addXpToHistory([{ date: '2026-04-18', xp: 20 }], 30, '2026-04-18');
    expect(h).toEqual([{ date: '2026-04-18', xp: 50 }]);
  });

  it('supporte un delta négatif (décoche d\'une étape)', () => {
    const h = addXpToHistory([{ date: '2026-04-18', xp: 50 }], -20, '2026-04-18');
    expect(h).toEqual([{ date: '2026-04-18', xp: 30 }]);
  });

  it('supprime l\'entrée si le total retombe à 0', () => {
    const h = addXpToHistory([{ date: '2026-04-18', xp: 20 }], -20, '2026-04-18');
    expect(h).toEqual([]);
  });

  it('ignore delta=0 ou non-numérique (pas de bruit)', () => {
    const before = [{ date: '2026-04-18', xp: 20 }];
    expect(addXpToHistory(before, 0, '2026-04-18')).toBe(before);
    expect(addXpToHistory(before, NaN, '2026-04-18')).toBe(before);
  });

  it('maintient le tri croissant par date', () => {
    let h = [];
    h = addXpToHistory(h, 10, '2026-04-18');
    h = addXpToHistory(h, 20, '2026-04-15');
    h = addXpToHistory(h, 30, '2026-04-20');
    expect(h.map((e) => e.date)).toEqual(['2026-04-15', '2026-04-18', '2026-04-20']);
  });

  it('accepte un history null/undefined comme point de départ', () => {
    expect(addXpToHistory(null, 20, '2026-04-18')).toEqual([{ date: '2026-04-18', xp: 20 }]);
    expect(addXpToHistory(undefined, 20, '2026-04-18')).toEqual([{ date: '2026-04-18', xp: 20 }]);
  });
});

describe('sumXpSince', () => {
  const sample = [
    { date: '2026-04-01', xp: 10 },
    { date: '2026-04-10', xp: 30 },
    { date: '2026-04-15', xp: 50 },
    { date: '2026-04-18', xp: 20 },
  ];

  it('somme depuis une date incluse', () => {
    expect(sumXpSince(sample, '2026-04-15')).toBe(70); // 50 + 20
  });

  it('retourne total complet si cutoff vide', () => {
    expect(sumXpSince(sample, null)).toBe(110);
    expect(sumXpSince(sample, '')).toBe(110);
  });

  it('retourne 0 si history vide ou invalide', () => {
    expect(sumXpSince([], '2026-04-15')).toBe(0);
    expect(sumXpSince(null, '2026-04-15')).toBe(0);
  });

  it('exclut strictement les dates antérieures au cutoff', () => {
    expect(sumXpSince(sample, '2026-04-16')).toBe(20); // seule la 18 passe
  });
});

describe('weekStartISO', () => {
  it('un mercredi → lundi de la même semaine', () => {
    // 2026-04-22 est un mercredi
    const start = weekStartISO(new Date('2026-04-22T14:00:00'));
    expect(start).toBe('2026-04-20'); // lundi 20
  });

  it('un lundi → lui-même', () => {
    // 2026-04-20 est un lundi
    const start = weekStartISO(new Date('2026-04-20T14:00:00'));
    expect(start).toBe('2026-04-20');
  });

  it('un dimanche → lundi précédent (pas le suivant)', () => {
    // 2026-04-26 est un dimanche
    const start = weekStartISO(new Date('2026-04-26T14:00:00'));
    expect(start).toBe('2026-04-20'); // lundi 20 (6 jours avant)
  });

  it('franchit correctement un changement de mois', () => {
    // 2026-05-02 = samedi, lundi précédent = 2026-04-27
    const start = weekStartISO(new Date('2026-05-02T14:00:00'));
    expect(start).toBe('2026-04-27');
  });
});

describe('monthStartISO', () => {
  it('retourne le 1er du mois en cours', () => {
    expect(monthStartISO(new Date('2026-04-18T14:00:00'))).toBe('2026-04-01');
    expect(monthStartISO(new Date('2026-12-31T23:59:59'))).toBe('2026-12-01');
  });
});

describe('pruneHistory', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('retire les entrées au-delà de maxDays', () => {
    const now = new Date('2026-04-18T12:00:00');
    const history = [
      { date: '2026-01-01', xp: 10 }, // > 90j
      { date: '2026-02-01', xp: 20 }, // ~77j, dans la fenêtre
      { date: '2026-04-18', xp: 30 }, // aujourd'hui
    ];
    const pruned = pruneHistory(history, 90, now);
    expect(pruned.map((e) => e.date)).toEqual(['2026-02-01', '2026-04-18']);
  });

  it('default maxDays = HISTORY_MAX_DAYS', () => {
    const now = new Date('2026-04-18T12:00:00');
    const old = new Date(now);
    old.setDate(old.getDate() - HISTORY_MAX_DAYS - 1);
    const history = [
      { date: todayISO(old), xp: 5 },
      { date: '2026-04-18', xp: 10 },
    ];
    const pruned = pruneHistory(history, undefined, now);
    expect(pruned).toEqual([{ date: '2026-04-18', xp: 10 }]);
  });

  it('retourne tableau vide si history invalide', () => {
    expect(pruneHistory(null)).toEqual([]);
    expect(pruneHistory(undefined)).toEqual([]);
  });
});

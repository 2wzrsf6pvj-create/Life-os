import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  FREQUENCIES,
  getFreq,
  subMonthly,
  revenuMonthly,
  chargeMonthly,
  monthKey,
  snapshotMonth,
  curMonthSnapshot,
  maskAmount,
} from './finance';

describe('getFreq', () => {
  it('retourne la fréquence correspondante à un id', () => {
    expect(getFreq('monthly').label).toBe('Mensuel');
    expect(getFreq('annual').label).toBe('Annuel');
    expect(getFreq('weekly').label).toBe('Hebdomadaire');
  });

  it('retombe sur monthly pour un id inconnu', () => {
    expect(getFreq('daily')).toBe(FREQUENCIES[0]);
    expect(getFreq(undefined)).toBe(FREQUENCIES[0]);
    expect(getFreq(null)).toBe(FREQUENCIES[0]);
  });
});

describe('subMonthly', () => {
  it('convertit un coût mensuel tel quel', () => {
    expect(subMonthly({ cost: 12, freq: 'monthly' })).toBe(12);
  });

  it('convertit un coût annuel en mensuel', () => {
    expect(subMonthly({ cost: 120, freq: 'annual' })).toBe(10);
  });

  it('convertit un coût hebdomadaire en mensuel', () => {
    // 10€/sem × 52 / 12 = 43.33...
    expect(subMonthly({ cost: 10, freq: 'weekly' })).toBeCloseTo((10 * 52) / 12);
  });

  it('défaut monthly si freq absent', () => {
    expect(subMonthly({ cost: 42 })).toBe(42);
  });

  it('tolère un cost string (toNum applique la conversion)', () => {
    expect(subMonthly({ cost: '15.50', freq: 'monthly' })).toBe(15.5);
  });

  it('retourne 0 pour un cost invalide', () => {
    expect(subMonthly({ cost: '', freq: 'monthly' })).toBe(0);
    expect(subMonthly({ cost: null, freq: 'monthly' })).toBe(0);
  });
});

describe('revenuMonthly', () => {
  it('utilise `amount` et non `cost`', () => {
    expect(revenuMonthly({ amount: 3000, freq: 'monthly' })).toBe(3000);
    expect(revenuMonthly({ amount: 36000, freq: 'annual' })).toBe(3000);
  });
});

describe('chargeMonthly', () => {
  it('calcule via taux × CA quand `rate` présent et ca > 0', () => {
    expect(chargeMonthly({ rate: 0.21, amount: 0 }, 5000)).toBe(1050);
  });

  it('retombe sur fréquence si pas de taux ou CA absent', () => {
    expect(chargeMonthly({ amount: 200, freq: 'monthly' })).toBe(200);
    expect(chargeMonthly({ rate: 0.21, amount: 200 }, 0)).toBe(200); // CA=0 → fallback
  });
});

describe('monthKey', () => {
  it('retourne "YYYY-MM" avec mois sur 2 chiffres', () => {
    const key = monthKey();
    expect(key).toMatch(/^\d{4}-\d{2}$/);
    const [y, m] = key.split('-');
    const now = new Date();
    expect(Number(y)).toBe(now.getFullYear());
    expect(Number(m)).toBe(now.getMonth() + 1);
  });
});

describe('snapshotMonth', () => {
  it('ne fait rien pour une valeur <= 0', () => {
    const setHistory = vi.fn();
    snapshotMonth(setHistory, 0);
    snapshotMonth(setHistory, -5);
    expect(setHistory).not.toHaveBeenCalled();
  });

  it('met à jour le mois courant avec la valeur arrondie', () => {
    const setHistory = vi.fn();
    snapshotMonth(setHistory, 123.456);
    expect(setHistory).toHaveBeenCalledOnce();
    const updater = setHistory.mock.calls[0][0];
    const result = updater({});
    const key = monthKey();
    expect(result[key]).toBe(123.46);
  });

  it('préserve la référence si la valeur arrondie est identique', () => {
    const setHistory = vi.fn();
    const key = monthKey();
    const prev = { [key]: 100.5 };
    snapshotMonth(setHistory, 100.5);
    const updater = setHistory.mock.calls[0][0];
    const result = updater(prev);
    expect(result).toBe(prev); // même référence → pas de re-render
  });

  it('préserve les mois passés en ne touchant que le mois courant', () => {
    const setHistory = vi.fn();
    const prev = { '2025-01': 500, '2025-02': 600 };
    snapshotMonth(setHistory, 700);
    const updater = setHistory.mock.calls[0][0];
    const result = updater(prev);
    expect(result['2025-01']).toBe(500);
    expect(result['2025-02']).toBe(600);
    expect(result[monthKey()]).toBe(700);
  });
});

describe('maskAmount', () => {
  const eurFormat = (v) => `${v} €`;

  it('retourne un placeholder quand hidden', () => {
    expect(maskAmount(1234, true, eurFormat)).toBe('•••• €');
  });

  it('formate la valeur quand non caché', () => {
    expect(maskAmount(1234, false, eurFormat)).toBe('1234 €');
  });

  it('fallback sur String(value) si pas de formatter', () => {
    expect(maskAmount(42, false)).toBe('42');
  });
});

describe('curMonthSnapshot', () => {
  const curKey = monthKey();

  it('utilise les snapshots quand les deux sont présents (pas estimé)', () => {
    const r = curMonthSnapshot({
      subsHistory:    { [curKey]: 200 },
      chargesHistory: { [curKey]: 500 },
      curKey,
      liveSubs:       [{ cost: 999, freq: 'monthly' }],
      liveCharges:    [{ amount: 999, freq: 'monthly' }],
    });
    expect(r.subsTotal).toBe(200);
    expect(r.chargesTotal).toBe(500);
    expect(r.total).toBe(700);
    expect(r.isEstimate).toBe(false);
  });

  it('retombe sur live si subs snapshot manque + flag isEstimate', () => {
    const r = curMonthSnapshot({
      subsHistory:    {},
      chargesHistory: { [curKey]: 500 },
      curKey,
      liveSubs:       [{ cost: 30, freq: 'monthly' }, { cost: 60, freq: 'annual' }],
      liveCharges:    [],
    });
    expect(r.subsTotal).toBe(35); // 30 + 60/12
    expect(r.chargesTotal).toBe(500);
    expect(r.isEstimate).toBe(true);
  });

  it('retombe sur live si charges snapshot manque', () => {
    const r = curMonthSnapshot({
      subsHistory:    { [curKey]: 0 },
      chargesHistory: {},
      curKey,
      liveSubs:       [],
      liveCharges:    [{ rate: 0.21, amount: 0 }],
      ca: 1000,
    });
    expect(r.chargesTotal).toBe(210);
    expect(r.isEstimate).toBe(true);
  });

  it('total = subsTotal + chargesTotal', () => {
    const r = curMonthSnapshot({
      subsHistory:    {},
      chargesHistory: {},
      curKey,
      liveSubs:       [],
      liveCharges:    [],
    });
    expect(r.total).toBe(0);
    expect(r.isEstimate).toBe(true);
  });
});

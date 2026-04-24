import { describe, it, expect, beforeEach } from 'vitest';
import { computeHealthScore, scoreColor, scoreBg, scoreLabel } from './financialHealth';

describe('computeHealthScore', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('retourne 0 sur tous les scores quand aucune donnée', () => {
    const r = computeHealthScore({ totalEngagements: 0, totalRevenus: 0 });
    expect(r.healthScore).toBe(0);
    expect(r.scoreCharges).toBe(0);
    expect(r.scoreSavings).toBe(0);
    expect(r.scoreDiversif).toBe(0);
  });

  it('protège contre la division par zéro (totalRevenus=0 → fallback 1)', () => {
    const r = computeHealthScore({ totalEngagements: 500, totalRevenus: 0 });
    // estimatedIncome = max(curIn=0, 500 * 1.5) || 1 = 750
    expect(Number.isFinite(r.chargesRatio)).toBe(true);
    expect(r.estimatedIncome).toBe(750);
  });

  it('score charges décroît quand le ratio augmente', () => {
    const low  = computeHealthScore({ totalEngagements: 500,  totalRevenus: 5000 }); // ratio 10 %
    const high = computeHealthScore({ totalEngagements: 3000, totalRevenus: 5000 }); // ratio 60 %
    expect(low.scoreCharges).toBeGreaterThan(high.scoreCharges);
  });

  it('score charges est borné dans [0, 40]', () => {
    const excess = computeHealthScore({ totalEngagements: 10000, totalRevenus: 1000 }); // ratio 10 → négatif → clamp 0
    expect(excess.scoreCharges).toBeGreaterThanOrEqual(0);
    expect(excess.scoreCharges).toBeLessThanOrEqual(40);

    const perfect = computeHealthScore({ totalEngagements: 0, totalRevenus: 5000 });
    expect(perfect.scoreCharges).toBeLessThanOrEqual(40);
  });

  it('scoreSavings borné dans [0, 35]', () => {
    const r = computeHealthScore({ totalEngagements: 100, totalRevenus: 5000 });
    expect(r.scoreSavings).toBeGreaterThanOrEqual(0);
    expect(r.scoreSavings).toBeLessThanOrEqual(35);
  });

  it('healthScore ne dépasse jamais 100', () => {
    // 5 types d'actifs → diversif = min(25, 40) = 25
    window.localStorage.setItem('life_os_assets_v21', JSON.stringify([
      { type: 'crypto' }, { type: 'stock' }, { type: 'real-estate' },
      { type: 'bond' }, { type: 'commodity' },
    ]));
    const now = new Date();
    const day = String(now.getDate()).padStart(2, '0');
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const year = now.getFullYear();
    const dateStr = `${day}/${month}/${year}`;
    // Transactions avec savingsRate proche de 100 %
    window.localStorage.setItem('life_os_transactions_v1', JSON.stringify([
      { date: dateStr, amount: 10000 }, { date: dateStr, amount: -100 },
    ]));
    const r = computeHealthScore({ totalEngagements: 0, totalRevenus: 10000 });
    expect(r.healthScore).toBeLessThanOrEqual(100);
    expect(r.scoreDiversif).toBe(25);
  });

  it('diversification = 0 si aucun actif', () => {
    const r = computeHealthScore({ totalEngagements: 0, totalRevenus: 1000 });
    expect(r.scoreDiversif).toBe(0);
  });

  it('tolère un localStorage corrompu sans crasher', () => {
    window.localStorage.setItem('life_os_assets_v21', '{{invalide');
    window.localStorage.setItem('life_os_transactions_v1', 'pas du json');
    const r = computeHealthScore({ totalEngagements: 100, totalRevenus: 1000 });
    expect(Number.isFinite(r.healthScore)).toBe(true);
  });

  it('toutes les propriétés du résultat sont des nombres finis', () => {
    const r = computeHealthScore({ totalEngagements: 0, totalRevenus: 0 });
    expect(Number.isFinite(r.healthScore)).toBe(true);
    expect(Number.isFinite(r.scoreCharges)).toBe(true);
    expect(Number.isFinite(r.scoreSavings)).toBe(true);
    expect(Number.isFinite(r.scoreDiversif)).toBe(true);
    expect(Number.isFinite(r.chargesRatio)).toBe(true);
    expect(Number.isFinite(r.savingsRate)).toBe(true);
  });
});

describe('style helpers', () => {
  it('scoreColor reflète les 3 paliers', () => {
    expect(scoreColor(80)).toContain('emerald');
    expect(scoreColor(50)).toContain('amber');
    expect(scoreColor(20)).toContain('rose');
  });

  it('scoreBg reflète les 3 paliers', () => {
    expect(scoreBg(70)).toContain('emerald');
    expect(scoreBg(45)).toContain('amber');
    expect(scoreBg(10)).toContain('rose');
  });

  it('scoreLabel reflète les 3 paliers', () => {
    expect(scoreLabel(80)).toBe('Bonne santé');
    expect(scoreLabel(50)).toBe('À surveiller');
    expect(scoreLabel(10)).toBe('Attention');
  });
});

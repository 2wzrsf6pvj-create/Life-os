import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { getDaysSince, getHealthScore, getHealthColor, getHealthLabel } from './networkUtils';

// 01/01/2000 en ms — seuil qui distingue un timestamp d'une durée legacy en jours
const MIN_TIMESTAMP_MS = 946684800000;
const DAY = 86400000;

describe('getDaysSince', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('retourne 9999 si pas de valeur (jamais contacté)', () => {
    expect(getDaysSince(null)).toBe(9999);
    expect(getDaysSince(undefined)).toBe(9999);
    expect(getDaysSince(0)).toBe(9999);
  });

  it('traite les valeurs < MIN_TIMESTAMP comme un nombre de jours legacy', () => {
    // 42 jours en format legacy → retourne 42 tel quel
    expect(getDaysSince(42)).toBe(42);
    expect(getDaysSince(365)).toBe(365);
  });

  it('calcule les jours depuis un timestamp Unix ms', () => {
    const now = new Date('2026-04-18T12:00:00Z').getTime();
    vi.setSystemTime(now);

    // 7 jours avant
    expect(getDaysSince(now - 7 * DAY)).toBe(7);
    // Aujourd'hui même
    expect(getDaysSince(now)).toBe(0);
    // 30 jours avant
    expect(getDaysSince(now - 30 * DAY)).toBe(30);
  });

  it('gère un timestamp exactement au seuil MIN_TIMESTAMP', () => {
    const now = new Date('2026-04-18T12:00:00Z').getTime();
    vi.setSystemTime(now);

    // Au seuil (01/01/2000) → considéré comme timestamp
    const daysSince2000 = Math.floor((now - MIN_TIMESTAMP_MS) / DAY);
    expect(getDaysSince(MIN_TIMESTAMP_MS)).toBe(daysSince2000);
  });
});

describe('getHealthScore', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('retourne 50 (neutre) si fréquence absente ou nulle', () => {
    expect(getHealthScore(Date.now(), null)).toBe(50);
    expect(getHealthScore(Date.now(), 0)).toBe(50);
    expect(getHealthScore(Date.now(), undefined)).toBe(50);
  });

  it('100 si le dernier contact est aujourd\'hui', () => {
    const now = new Date('2026-04-18T12:00:00Z').getTime();
    vi.setSystemTime(now);
    expect(getHealthScore(now, 7)).toBe(100);
  });

  it('décroît linéairement avec le temps écoulé relatif à la fréquence', () => {
    const now = new Date('2026-04-18T12:00:00Z').getTime();
    vi.setSystemTime(now);

    // Fréquence 10j, 5j écoulés → 50
    expect(getHealthScore(now - 5 * DAY, 10)).toBe(50);
    // Fréquence 10j, 3j écoulés → 70
    expect(getHealthScore(now - 3 * DAY, 10)).toBe(70);
  });

  it('clampe à 0 quand le temps écoulé dépasse la fréquence', () => {
    const now = new Date('2026-04-18T12:00:00Z').getTime();
    vi.setSystemTime(now);

    // Fréquence 7j, 30j écoulés → négatif théoriquement, clampé à 0
    expect(getHealthScore(now - 30 * DAY, 7)).toBe(0);
    // Fréquence 7j, exactement 7j écoulés → 0
    expect(getHealthScore(now - 7 * DAY, 7)).toBe(0);
  });

  it('jamais contacté (null) avec fréquence définie → 0 (daysSince = 9999)', () => {
    expect(getHealthScore(null, 30)).toBe(0);
  });
});

describe('getHealthColor', () => {
  it('emerald au-dessus de 66', () => {
    expect(getHealthColor(100)).toBe('bg-emerald-500');
    expect(getHealthColor(67)).toBe('bg-emerald-500');
  });

  it('amber entre 34 et 66 inclus', () => {
    expect(getHealthColor(66)).toBe('bg-amber-400');
    expect(getHealthColor(50)).toBe('bg-amber-400');
    expect(getHealthColor(34)).toBe('bg-amber-400');
  });

  it('rose à 33 et en dessous', () => {
    expect(getHealthColor(33)).toBe('bg-rose-500');
    expect(getHealthColor(0)).toBe('bg-rose-500');
  });
});

describe('getHealthLabel', () => {
  it('renvoie les bons labels selon les seuils', () => {
    expect(getHealthLabel(100)).toBe('Bon');
    expect(getHealthLabel(67)).toBe('Bon');
    expect(getHealthLabel(66)).toBe('À revoir');
    expect(getHealthLabel(34)).toBe('À revoir');
    expect(getHealthLabel(33)).toBe('Urgent');
    expect(getHealthLabel(0)).toBe('Urgent');
  });
});

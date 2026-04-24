import { describe, it, expect } from 'vitest';
import { initCardOrder } from './cardOrderInit';

const DEFAULTS = ['health', 'career', 'finance', 'logistics', 'network', 'mental'];

describe('initCardOrder', () => {
  it('renvoie les defaults si aucun stocké', () => {
    expect(initCardOrder(null, DEFAULTS)).toEqual(DEFAULTS);
    expect(initCardOrder(undefined, DEFAULTS)).toEqual(DEFAULTS);
  });

  it('renvoie les defaults si stored n\'est pas un array', () => {
    expect(initCardOrder('not-array', DEFAULTS)).toEqual(DEFAULTS);
    expect(initCardOrder({ oops: true }, DEFAULTS)).toEqual(DEFAULTS);
  });

  it('préserve l\'ordre utilisateur si tous les ids sont valides', () => {
    const stored = ['finance', 'health', 'mental', 'career', 'network', 'logistics'];
    expect(initCardOrder(stored, DEFAULTS)).toEqual(stored);
  });

  it('filtre les ids obsolètes (carte retirée de l\'app)', () => {
    // Cas réel : l'utilisateur avait 'software' dans son ordre stocké,
    // la carte a été retirée → 'software' doit disparaître.
    const stored = ['health', 'software', 'finance', 'career'];
    const result = initCardOrder(stored, DEFAULTS);
    expect(result).not.toContain('software');
  });

  it('ajoute en fin de liste les nouveaux ids defaults absents du stocké', () => {
    const stored = ['health', 'finance']; // ancien utilisateur avec seulement 2 cartes
    const result = initCardOrder(stored, DEFAULTS);
    // Les 2 existants en tête, les nouveaux en queue
    expect(result.slice(0, 2)).toEqual(['health', 'finance']);
    expect(result).toContain('career');
    expect(result).toContain('mental');
    expect(new Set(result)).toEqual(new Set(DEFAULTS));
  });

  it('combine filtrage et ajout (scénario migration typique)', () => {
    // L'utilisateur avait ['health', 'software', 'finance'] → software retiré,
    // et les nouvelles cartes (career, mental, etc.) ajoutées.
    const stored = ['health', 'software', 'finance'];
    const result = initCardOrder(stored, DEFAULTS);

    expect(result).not.toContain('software');
    expect(result[0]).toBe('health'); // ordre utilisateur préservé pour les valides
    expect(result[1]).toBe('finance');
    expect(new Set(result)).toEqual(new Set(DEFAULTS));
  });

  it('ne duplique pas si un id est déjà dans stored ET defaults', () => {
    const stored = ['health', 'career'];
    const result = initCardOrder(stored, DEFAULTS);
    const healthCount = result.filter((id) => id === 'health').length;
    expect(healthCount).toBe(1);
  });
});

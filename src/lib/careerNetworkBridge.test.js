import { describe, it, expect } from 'vitest';
import {
  resolveDealContactName,
  dealsLinkedToContact,
  findLinkedContact,
} from './careerNetworkBridge';

describe('resolveDealContactName', () => {
  it('retourne le nom du contact lié quand linkedContactId matche', () => {
    const deal = { linkedContactId: 'c1', name: 'Ancien nom' };
    const contacts = [{ id: 'c1', name: 'Alice Dupont' }];
    expect(resolveDealContactName(deal, contacts)).toBe('Alice Dupont');
  });

  it('retombe sur deal.name si le contact lié n\'existe plus', () => {
    const deal = { linkedContactId: 'c-deleted', name: 'Snapshot nom' };
    expect(resolveDealContactName(deal, [])).toBe('Snapshot nom');
  });

  it('retourne deal.name si aucun linkedContactId', () => {
    expect(resolveDealContactName({ name: 'Solo' }, [])).toBe('Solo');
  });

  it('retourne chaîne vide si aucun champ renseigné', () => {
    expect(resolveDealContactName({}, [])).toBe('');
  });
});

describe('findLinkedContact', () => {
  it('retourne le contact si lié', () => {
    const deal = { linkedContactId: 'c1' };
    const contacts = [{ id: 'c1', name: 'Alice' }, { id: 'c2', name: 'Bob' }];
    expect(findLinkedContact(deal, contacts)).toEqual({ id: 'c1', name: 'Alice' });
  });

  it('retourne null si le contact lié est supprimé', () => {
    expect(findLinkedContact({ linkedContactId: 'ghost' }, [])).toBeNull();
  });

  it('retourne null si pas de lien', () => {
    expect(findLinkedContact({}, [{ id: 'c1' }])).toBeNull();
  });
});

describe('dealsLinkedToContact', () => {
  const deals = [
    { id: 1, name: 'D1', linkedContactId: 'c1' },
    { id: 2, name: 'D2', linkedContactId: 'c2' },
    { id: 3, name: 'D3' }, // pas de lien
    { id: 4, name: 'D4', linkedContactId: 'c1' },
  ];

  it('filtre les deals dont linkedContactId matche', () => {
    expect(dealsLinkedToContact('c1', deals)).toEqual([
      { id: 1, name: 'D1', linkedContactId: 'c1' },
      { id: 4, name: 'D4', linkedContactId: 'c1' },
    ]);
  });

  it('retourne [] si contactId absent', () => {
    expect(dealsLinkedToContact('c99', deals)).toEqual([]);
  });

  it('tolère deals null/undefined', () => {
    expect(dealsLinkedToContact('c1', null)).toEqual([]);
    expect(dealsLinkedToContact('c1', undefined)).toEqual([]);
  });
});

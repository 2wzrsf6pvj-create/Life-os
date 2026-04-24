import { describe, it, expect } from 'vitest';
import {
  resolveItemTag,
  itemsLinkedToDomain,
  reconcileLinkedDomain,
  resolveItemState,
} from './learningTaxonomy';

describe('resolveItemTag', () => {
  it('retourne item.tag quand linkedDomainId est absent', () => {
    const item = { tag: 'CSS', linkedDomainId: null };
    expect(resolveItemTag(item, [])).toBe('CSS');
  });

  it('retourne le titre du domaine quand linkedDomainId pointe un domaine existant', () => {
    const item = { tag: 'ancien-tag', linkedDomainId: 42 };
    const domains = [{ id: 42, title: 'Informatique' }];
    expect(resolveItemTag(item, domains)).toBe('Informatique');
  });

  it('retombe sur item.tag si linkedDomainId pointe un domaine supprimé', () => {
    const item = { tag: 'fallback', linkedDomainId: 99 };
    expect(resolveItemTag(item, [{ id: 1, title: 'Autre' }])).toBe('fallback');
  });

  it('retourne chaîne vide si rien n\'est défini', () => {
    expect(resolveItemTag({}, [])).toBe('');
  });
});

describe('itemsLinkedToDomain', () => {
  it('retourne les livres et formations dont linkedDomainId === domainId', () => {
    const books = [
      { id: 1, title: 'B1', linkedDomainId: 10 },
      { id: 2, title: 'B2', linkedDomainId: 20 },
      { id: 3, title: 'B3' }, // pas de linkedDomainId
    ];
    const trainings = [
      { id: 100, title: 'T1', linkedDomainId: 10 },
      { id: 101, title: 'T2', linkedDomainId: 30 },
    ];

    const result = itemsLinkedToDomain(10, books, trainings);
    expect(result.books).toEqual([{ id: 1, title: 'B1', linkedDomainId: 10 }]);
    expect(result.trainings).toEqual([{ id: 100, title: 'T1', linkedDomainId: 10 }]);
  });

  it('retourne des tableaux vides si aucun item n\'est lié', () => {
    const result = itemsLinkedToDomain(999, [{ linkedDomainId: 1 }], [{ linkedDomainId: 2 }]);
    expect(result.books).toEqual([]);
    expect(result.trainings).toEqual([]);
  });

  it('tolère listes manquantes', () => {
    const result = itemsLinkedToDomain(1, undefined, undefined);
    expect(result.books).toEqual([]);
    expect(result.trainings).toEqual([]);
  });
});

describe('reconcileLinkedDomain', () => {
  it('quand on définit un domaine, tag prend la valeur du titre du domaine', () => {
    const item = { tag: 'ancien', linkedDomainId: null };
    const domain = { id: 5, title: 'Philosophie' };
    expect(reconcileLinkedDomain(item, domain)).toEqual({
      tag: 'Philosophie',
      linkedDomainId: 5,
    });
  });

  it('passer null efface le lien mais conserve tag comme libre', () => {
    const item = { tag: 'Philosophie', linkedDomainId: 5 };
    expect(reconcileLinkedDomain(item, null)).toEqual({
      tag: 'Philosophie',
      linkedDomainId: null,
    });
  });

  it('toggle même domaine = efface le lien', () => {
    const item = { tag: 'Philosophie', linkedDomainId: 5 };
    const domain = { id: 5, title: 'Philosophie' };
    // Simule un toggle : si déjà lié au même domaine, on désélectionne
    const result = reconcileLinkedDomain(item, domain, { toggle: true });
    expect(result.linkedDomainId).toBeNull();
  });
});

describe('resolveItemState', () => {
  it('book "À lire" → todo', () => {
    expect(resolveItemState({ status: 'À lire' })).toBe('todo');
  });
  it('book "En cours" → in-progress', () => {
    expect(resolveItemState({ status: 'En cours' })).toBe('in-progress');
  });
  it('book "Lu" → completed', () => {
    expect(resolveItemState({ status: 'Lu' })).toBe('completed');
  });
  it('book avec type explicite est détecté même sans status', () => {
    expect(resolveItemState({ type: 'book' })).toBe('todo');
  });

  it('training progress 0 → todo', () => {
    expect(resolveItemState({ progress: 0 })).toBe('todo');
  });
  it('training progress 50 → in-progress', () => {
    expect(resolveItemState({ progress: 50 })).toBe('in-progress');
  });
  it('training progress 100 → completed', () => {
    expect(resolveItemState({ progress: 100 })).toBe('completed');
  });
  it('training abandoned → abandoned (même si progress > 0)', () => {
    expect(resolveItemState({ progress: 40, abandoned: true })).toBe('abandoned');
  });
  it('training sans progress défini → todo', () => {
    expect(resolveItemState({})).toBe('todo');
  });

  it('item null/undefined → todo', () => {
    expect(resolveItemState(null)).toBe('todo');
    expect(resolveItemState(undefined)).toBe('todo');
  });
});

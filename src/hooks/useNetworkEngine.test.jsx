import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useNetworkEngine } from './useNetworkEngine';

const STORAGE_KEY = 'life_os_contacts_v2';
const DAY = 86400000;

// Helper : fabrique un contact minimal valide
const contact = (overrides = {}) => ({
  id: String(Math.random()),
  name: 'Jane Doe',
  category: 'clan',
  interactions: [],
  tags: [],
  ...overrides,
});

describe('useNetworkEngine', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('filteredContacts — tri par score de santé décroissant (urgents en haut)', () => {
    it('place les contacts sans interaction avant ceux fraîchement contactés', () => {
      const now = new Date('2026-04-18T12:00:00Z').getTime();
      vi.setSystemTime(now);

      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify([
          // Contact fraîchement contacté (haute santé)
          contact({ id: 'fresh', name: 'Fresh', frequency: 7, interactions: [{ date: now, note: '' }] }),
          // Contact jamais contacté (santé = 0)
          contact({ id: 'urgent', name: 'Urgent', frequency: 7, interactions: [] }),
        ]),
      );

      const { result } = renderHook(() => useNetworkEngine('clan'));
      // Le debounce de recherche n'affecte pas le 1er render (valeur initiale vide)
      const sorted = result.current.filteredContacts;
      expect(sorted[0].id).toBe('urgent');
      expect(sorted[1].id).toBe('fresh');
    });

    it('filtre sur la catégorie active uniquement', () => {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify([
          contact({ id: 'a', category: 'clan' }),
          contact({ id: 'b', category: 'business' }),
        ]),
      );
      const { result } = renderHook(() => useNetworkEngine('clan'));
      expect(result.current.filteredContacts.map(c => c.id)).toEqual(['a']);
    });
  });

  describe('handleAddContact', () => {
    it('refuse un nom vide ou whitespace', () => {
      const { result } = renderHook(() => useNetworkEngine('clan'));
      act(() => result.current.handleAddContact({ name: '  ' }));
      act(() => result.current.handleAddContact({ name: '' }));
      expect(result.current.filteredContacts).toHaveLength(0);
    });

    it('ajoute avec une interaction initiale et un avatar', () => {
      const { result } = renderHook(() => useNetworkEngine('clan'));

      act(() => result.current.handleAddContact({ name: 'Alice' }));

      const added = result.current.filteredContacts[0];
      expect(added.name).toBe('Alice');
      expect(added.category).toBe('clan');
      expect(added.interactions).toHaveLength(1);
      expect(added.interactions[0].note).toMatch(/ajouté/i);
      expect(added.avatar).toContain('dicebear');
    });

    it('trim le nom avant de le stocker', () => {
      const { result } = renderHook(() => useNetworkEngine('business'));
      act(() => result.current.handleAddContact({ name: '  Bob  ' }));
      expect(result.current.filteredContacts[0].name).toBe('Bob');
    });

    it('ferme le formulaire après ajout', () => {
      const { result } = renderHook(() => useNetworkEngine('clan'));
      act(() => result.current.setIsFormOpen(true));
      act(() => result.current.handleAddContact({ name: 'Carol' }));
      expect(result.current.isFormOpen).toBe(false);
    });
  });

  describe('handleUpdateContact & deleteContact', () => {
    it('met à jour un champ sur le contact ciblé uniquement', () => {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify([
          contact({ id: 'a', name: 'Alice', category: 'clan' }),
          contact({ id: 'b', name: 'Bob',   category: 'clan' }),
        ]),
      );
      const { result } = renderHook(() => useNetworkEngine('clan'));

      act(() => result.current.handleUpdateContact('a', { name: 'Alice Updated' }));

      const list = result.current.filteredContacts;
      expect(list.find(c => c.id === 'a').name).toBe('Alice Updated');
      expect(list.find(c => c.id === 'b').name).toBe('Bob');
    });

    it('deleteContact supprime et ferme la vue détail', () => {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify([contact({ id: 'a', category: 'clan' })]),
      );
      const { result } = renderHook(() => useNetworkEngine('clan'));
      act(() => result.current.setViewingId('a'));

      act(() => result.current.deleteContact('a'));

      expect(result.current.filteredContacts).toHaveLength(0);
      expect(result.current.viewingId).toBe(null);
    });
  });

  describe('handleLogInteraction — sécurité contre contact supprimé entre-temps', () => {
    it('ajoute une interaction avec la note fournie', () => {
      const now = new Date('2026-04-18T12:00:00Z').getTime();
      vi.setSystemTime(now);
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify([contact({ id: 'a', category: 'clan', interactions: [] })]),
      );

      const { result } = renderHook(() => useNetworkEngine('clan'));
      const target = result.current.filteredContacts[0];

      act(() => result.current.openLogModal(target));
      act(() => result.current.handleLogInteraction('Café ensemble'));

      const after = result.current.filteredContacts[0];
      expect(after.interactions).toHaveLength(1);
      expect(after.interactions[0]).toMatchObject({ date: now, note: 'Café ensemble' });
    });

    it('fallback à "Interaction rapide" si note vide', () => {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify([contact({ id: 'a', category: 'clan' })]),
      );

      const { result } = renderHook(() => useNetworkEngine('clan'));
      act(() => result.current.openLogModal(result.current.filteredContacts[0]));
      act(() => result.current.handleLogInteraction(''));
      act(() => result.current.openLogModal(result.current.filteredContacts[0]));
      act(() => result.current.handleLogInteraction('   '));

      const notes = result.current.filteredContacts[0].interactions.map(i => i.note);
      expect(notes).toEqual(['Interaction rapide', 'Interaction rapide']);
    });

    it('no-op silencieux si le contact a été supprimé entre openLog et confirm', () => {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify([contact({ id: 'a', category: 'clan' })]),
      );

      const { result } = renderHook(() => useNetworkEngine('clan'));
      const target = result.current.filteredContacts[0];
      act(() => result.current.openLogModal(target));

      // Supprime pendant que la modale est ouverte
      act(() => result.current.deleteContact('a'));
      // Confirm après suppression — ne doit rien logger, ne doit pas crash
      act(() => result.current.handleLogInteraction('trop tard'));

      expect(result.current.filteredContacts).toHaveLength(0);
    });
  });

  describe('migration des contacts legacy', () => {
    it('à l\'import initial, injecte les champs manquants (tags, milestone, etc.)', () => {
      // Contact legacy sans tags, milestone, location, etc.
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify([
          { id: 'legacy', name: 'Old Contact', category: 'clan' },
        ]),
      );

      const { result } = renderHook(() => useNetworkEngine('clan'));
      const c = result.current.filteredContacts[0];

      expect(c.tags).toEqual([]);
      expect(c.milestone).toEqual({ date: '', label: '' });
      expect(c.location).toBe('');
      expect(c.interactions).toEqual([]);
    });

    it('convertit lastContact legacy en interaction initiale', () => {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify([
          { id: 'legacy', name: 'Old', category: 'clan', lastContact: 1700000000000 },
        ]),
      );

      const { result } = renderHook(() => useNetworkEngine('clan'));
      const c = result.current.filteredContacts[0];
      expect(c.interactions).toHaveLength(1);
      expect(c.interactions[0].date).toBe(1700000000000);
    });
  });
});

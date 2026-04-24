import { describe, it, expect, afterEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useLocalStorage } from './useLocalStorage';
import { MIGRATION_ENVELOPE } from '../lib/storageMigrations';

// Helper : jsdom refuse `storageArea` si ce n'est pas une vraie instance Storage.
// Notre polyfill n'en est pas une → on construit l'événement à la main.
const dispatchStorageEvent = ({ key, newValue }) => {
  const event = new Event('storage');
  Object.defineProperties(event, {
    key:         { value: key },
    newValue:    { value: newValue },
    storageArea: { value: window.localStorage },
  });
  window.dispatchEvent(event);
};

describe('useLocalStorage', () => {
  afterEach(() => {
    window.localStorage.clear();
  });

  describe('lecture initiale', () => {
    it('retourne initialValue si la clé est absente', () => {
      const { result } = renderHook(() => useLocalStorage('ls_test_empty', 42));
      expect(result.current[0]).toBe(42);
    });

    it('lit la valeur existante du localStorage', () => {
      window.localStorage.setItem('ls_test_existing', JSON.stringify({ count: 7 }));
      const { result } = renderHook(() => useLocalStorage('ls_test_existing', null));
      expect(result.current[0]).toEqual({ count: 7 });
    });

    it('retourne initialValue si JSON corrompu', () => {
      window.localStorage.setItem('ls_test_corrupt', '{not valid');
      const { result } = renderHook(() => useLocalStorage('ls_test_corrupt', 'fallback'));
      expect(result.current[0]).toBe('fallback');
    });
  });

  describe('écriture', () => {
    it('persiste la valeur dans localStorage', () => {
      const { result } = renderHook(() => useLocalStorage('ls_test_write', 0));
      act(() => result.current[1](99));

      expect(result.current[0]).toBe(99);
      expect(JSON.parse(window.localStorage.getItem('ls_test_write'))).toBe(99);
    });

    it('supporte une fonction updater', () => {
      const { result } = renderHook(() => useLocalStorage('ls_test_updater', [1, 2]));
      act(() => result.current[1]((prev) => [...prev, 3]));

      expect(result.current[0]).toEqual([1, 2, 3]);
    });

    it('n\'écrit qu\'une seule fois même en StrictMode (fonction updater)', () => {
      // Simule StrictMode : on compte les appels à setItem
      const setItemSpy = vi.spyOn(window.localStorage, 'setItem');

      const { result } = renderHook(() => useLocalStorage('ls_test_strict', 0));
      act(() => result.current[1]((prev) => prev + 1));

      const writesForKey = setItemSpy.mock.calls.filter(([k]) => k === 'ls_test_strict');
      expect(writesForKey).toHaveLength(1);
      setItemSpy.mockRestore();
    });
  });

  describe('synchronisation inter-instances (même onglet)', () => {
    it('propage l\'écriture d\'une instance vers les autres', () => {
      const a = renderHook(() => useLocalStorage('ls_test_sync', 'init'));
      const b = renderHook(() => useLocalStorage('ls_test_sync', 'init'));

      act(() => a.result.current[1]('updated'));

      expect(a.result.current[0]).toBe('updated');
      expect(b.result.current[0]).toBe('updated');
    });

    it('instances sur des clés différentes restent isolées', () => {
      const a = renderHook(() => useLocalStorage('ls_test_keyA', 'A'));
      const b = renderHook(() => useLocalStorage('ls_test_keyB', 'B'));

      act(() => a.result.current[1]('A-new'));

      expect(a.result.current[0]).toBe('A-new');
      expect(b.result.current[0]).toBe('B');
    });
  });

  describe('synchronisation inter-onglets (event storage)', () => {
    it('met à jour la valeur quand un autre onglet écrit', () => {
      const { result } = renderHook(() => useLocalStorage('ls_test_xtab', 'original'));

      act(() => dispatchStorageEvent({
        key: 'ls_test_xtab',
        newValue: JSON.stringify('from-other-tab'),
      }));

      expect(result.current[0]).toBe('from-other-tab');
    });

    it('revient à initialValue si l\'autre onglet supprime la clé', () => {
      const { result } = renderHook(() => useLocalStorage('ls_test_xtab_del', 'default'));
      act(() => result.current[1]('set'));
      expect(result.current[0]).toBe('set');

      act(() => dispatchStorageEvent({ key: 'ls_test_xtab_del', newValue: null }));

      expect(result.current[0]).toBe('default');
    });

    it('ignore les events pour d\'autres clés', () => {
      const { result } = renderHook(() => useLocalStorage('ls_test_other', 'keep'));

      act(() => dispatchStorageEvent({
        key: 'different_key',
        newValue: JSON.stringify('should-not-apply'),
      }));

      expect(result.current[0]).toBe('keep');
    });
  });

  describe('migrations opt-in', () => {
    it('migre une donnée legacy à la lecture et persiste la version', () => {
      window.localStorage.setItem('ls_test_mig', JSON.stringify([{ id: 1 }]));

      const migrations = [(list) => list.map((x) => ({ ...x, tagged: true }))];
      const { result } = renderHook(() =>
        useLocalStorage('ls_test_mig', [], migrations),
      );

      expect(result.current[0]).toEqual([{ id: 1, tagged: true }]);

      // Enveloppe écrite avec la version courante
      const stored = JSON.parse(window.localStorage.getItem('ls_test_mig'));
      expect(stored[MIGRATION_ENVELOPE]).toBe(1);
      expect(stored.data).toEqual([{ id: 1, tagged: true }]);
    });

    it('n\'écrit pas d\'enveloppe si aucune migration', () => {
      const { result } = renderHook(() => useLocalStorage('ls_test_no_env', []));
      act(() => result.current[1]([{ id: 1 }]));

      const raw = JSON.parse(window.localStorage.getItem('ls_test_no_env'));
      expect(raw).toEqual([{ id: 1 }]);
      expect(raw[MIGRATION_ENVELOPE]).toBeUndefined();
    });

    it('écrit dans l\'enveloppe lors des setValue si migrations fournies', () => {
      const migrations = [(x) => x];
      const { result } = renderHook(() =>
        useLocalStorage('ls_test_write_env', { count: 0 }, migrations),
      );
      act(() => result.current[1]({ count: 5 }));

      const stored = JSON.parse(window.localStorage.getItem('ls_test_write_env'));
      expect(stored).toEqual({ [MIGRATION_ENVELOPE]: 1, data: { count: 5 } });
    });
  });
});

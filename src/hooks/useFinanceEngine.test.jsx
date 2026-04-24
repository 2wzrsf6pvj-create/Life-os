import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';

// Stub AppContext avant d'importer le hook — sinon useContext() renvoie undefined
// et la destructuration { userProfile, financeCaMensuel, ... } throw.
//
// financeCaMensuel est lu/écrit dans localStorage pour que les tests qui seedent
// STORAGE_KEYS.CA_MENSUEL continuent de fonctionner sans changer leur logique.
vi.mock('../context/AppContext', () => ({
  useAppContext: () => {
    let ca = '';
    try {
      const saved = window.localStorage.getItem('life_os_ca_mensuel');
      if (saved) {
        try { ca = JSON.parse(saved); } catch { ca = saved; }
      }
    } catch {}
    return {
      userProfile: null,
      financeCaMensuel: ca,
      setFinanceCaMensuel: (v) => {
        window.localStorage.setItem('life_os_ca_mensuel', JSON.stringify(v || ''));
      },
    };
  },
}));

import { useFinanceEngine, DEFAULT_ACCOUNTS, DEFAULT_ASSETS, DEFAULT_SUBS, DEFAULT_CHARGES } from './useFinanceEngine';
import { STORAGE_KEYS } from '../constants/storageKeys';

describe('useFinanceEngine', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  describe('agrégats', () => {
    it('totalCash = somme des balances', () => {
      window.localStorage.setItem(
        STORAGE_KEYS.ACCOUNTS,
        JSON.stringify([
          { id: 1, name: 'A', balance: 1000 },
          { id: 2, name: 'B', balance: 250.5 },
          { id: 3, name: 'C', balance: 0 },
        ]),
      );
      const { result } = renderHook(() => useFinanceEngine());
      expect(result.current.totalCash).toBe(1250.5);
    });

    it('totalInvest = somme de qty × price', () => {
      window.localStorage.setItem(
        STORAGE_KEYS.ASSETS,
        JSON.stringify([
          { id: 1, qty: 10,  price: 50 },    // 500
          { id: 2, qty: 2.5, price: 100 },   // 250
          { id: 3, qty: 0,   price: 9999 },  // 0
        ]),
      );
      const { result } = renderHook(() => useFinanceEngine());
      expect(result.current.totalInvest).toBe(750);
    });

    it('netWorth = totalCash + totalInvest', () => {
      window.localStorage.setItem(
        STORAGE_KEYS.ACCOUNTS,
        JSON.stringify([{ id: 1, name: 'A', balance: 500 }]),
      );
      window.localStorage.setItem(
        STORAGE_KEYS.ASSETS,
        JSON.stringify([{ id: 1, qty: 10, price: 100 }]),
      );
      const { result } = renderHook(() => useFinanceEngine());
      expect(result.current.netWorth).toBe(1500);
    });

    it('totalSubs convertit correctement les fréquences', () => {
      window.localStorage.setItem(
        STORAGE_KEYS.SUBS,
        JSON.stringify([
          { id: 1, cost: 10, freq: 'monthly' },          // 10
          { id: 2, cost: 120, freq: 'annual' },          // 10
          { id: 3, cost: 5, freq: 'weekly' },            // 5 * 52/12 = 21.666…
        ]),
      );
      const { result } = renderHook(() => useFinanceEngine());
      expect(result.current.totalSubs).toBeCloseTo(10 + 10 + (5 * 52) / 12, 5);
    });
  });

  describe('charges sociales — règle métier clé', () => {
    it('charge URSSAF à taux 22 % avec CA 3000 € → 660 €/mois (pas la provision fixe)', () => {
      window.localStorage.setItem(
        STORAGE_KEYS.CHARGES,
        JSON.stringify([
          { id: 'urssaf', label: 'URSSAF', amount: 540, freq: 'monthly', rate: 0.22 },
        ]),
      );
      window.localStorage.setItem(STORAGE_KEYS.CA_MENSUEL, JSON.stringify('3000'));

      const { result } = renderHook(() => useFinanceEngine());
      // 3000 × 0.22 = 660, pas 540
      expect(result.current.totalChargesSoc).toBe(660);
    });

    it('sans CA, charge à taux fallback sur amount avec sa fréquence', () => {
      window.localStorage.setItem(
        STORAGE_KEYS.CHARGES,
        JSON.stringify([
          { id: 'urssaf', label: 'URSSAF', amount: 540, freq: 'monthly', rate: 0.22 },
        ]),
      );
      window.localStorage.setItem(STORAGE_KEYS.CA_MENSUEL, JSON.stringify(''));

      const { result } = renderHook(() => useFinanceEngine());
      expect(result.current.totalChargesSoc).toBe(540);
    });

    it('charges annuelles divisées par 12', () => {
      window.localStorage.setItem(
        STORAGE_KEYS.CHARGES,
        JSON.stringify([
          { id: 'cfe', label: 'CFE', amount: 1200, freq: 'annual', rate: null },
        ]),
      );
      const { result } = renderHook(() => useFinanceEngine());
      expect(result.current.totalChargesSoc).toBe(100);
    });
  });

  describe('revenus et solde net', () => {
    it('totalRevenus applique les coefficients de fréquence', () => {
      window.localStorage.setItem(
        STORAGE_KEYS.REVENUS,
        JSON.stringify([
          { id: 1, amount: 3000, freq: 'monthly' },   // 3000
          { id: 2, amount: 1200, freq: 'annual' },    // 100
        ]),
      );
      const { result } = renderHook(() => useFinanceEngine());
      expect(result.current.totalRevenus).toBe(3100);
    });

    it('revenuNet = totalRevenus - totalEngagements', () => {
      window.localStorage.setItem(
        STORAGE_KEYS.REVENUS,
        JSON.stringify([{ id: 1, amount: 3000, freq: 'monthly' }]),
      );
      window.localStorage.setItem(
        STORAGE_KEYS.SUBS,
        JSON.stringify([{ id: 1, cost: 200, freq: 'monthly' }]),
      );
      window.localStorage.setItem(
        STORAGE_KEYS.CHARGES,
        JSON.stringify([{ id: 'urssaf', amount: 500, freq: 'monthly', rate: null }]),
      );
      const { result } = renderHook(() => useFinanceEngine());
      // 3000 - (200 + 500) = 2300
      expect(result.current.revenuNet).toBe(2300);
    });
  });

  describe('confirmReset', () => {
    it('restaure tous les defaults et masque la modale', () => {
      window.localStorage.setItem(
        STORAGE_KEYS.ACCOUNTS,
        JSON.stringify([{ id: 99, name: 'Custom', balance: 999 }]),
      );
      window.localStorage.setItem(STORAGE_KEYS.CA_MENSUEL, JSON.stringify('9999'));

      const { result } = renderHook(() => useFinanceEngine());
      expect(result.current.accounts).toHaveLength(1);
      expect(result.current.ca).toBe(9999);

      act(() => result.current.confirmReset());

      expect(result.current.accounts).toEqual(DEFAULT_ACCOUNTS);
      expect(result.current.assets).toEqual(DEFAULT_ASSETS);
      expect(result.current.subs).toEqual(DEFAULT_SUBS);
      expect(result.current.charges).toEqual(DEFAULT_CHARGES);
      expect(result.current.caMensuel).toBe('');
      expect(result.current.revenus).toEqual([]);
      expect(result.current.showResetModal).toBe(false);
    });
  });
});

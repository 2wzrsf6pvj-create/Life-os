import { useState, useCallback, useEffect, useMemo } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { toNum }           from '../utils/helpers';
import { useAppContext }   from '../context/AppContext';
import { STORAGE_KEYS }   from '../constants/storageKeys';
import { subMonthly, chargeMonthly } from '../utils/finance'; // revenuMonthly non utilisé ici — revenus calculés inline

// ─────────────────────────────────────────────────────────────────────────────
// VALEURS PAR DÉFAUT
// ─────────────────────────────────────────────────────────────────────────────
export const DEFAULT_ACCOUNTS = [
  { id: 1, name: 'Compte Pro (Négo)',    balance: 4500,  type: 'affaires',        color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20'              },
  { id: 2, name: 'Compte Perso',         balance: 1252,  type: 'vie personnelle',  color: 'text-blue-600 bg-blue-50 dark:bg-blue-900/20'                      },
  { id: 3, name: 'Livret de Sécurité',   balance: 10000, type: 'économies',        color: 'text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800' },
];

export const DEFAULT_ASSETS = [
  { id: 1, name: 'Polkadot (DOT)', short: 'DOT', qty: 966,  price: 6.85,  avgPrice: 8.50,  type: 'crypto', apiId: 'polkadot', platform: 'Kraken'    },
  { id: 2, name: 'Bitcoin (BTC)',   short: 'BTC', qty: 0.05, price: 42000, avgPrice: 35000, type: 'crypto', apiId: 'bitcoin',  platform: 'Binance'   },
  { id: 3, name: 'PEA (ETF World)', short: 'PEA', qty: 15,   price: 420,   avgPrice: 400,   type: 'stock',  apiId: null,       platform: 'Boursorama' },
];

export const DEFAULT_SUBS = [
  { id: 1, name: 'Spotify',          cost: 10.99, type: 'Plaisir' },
  { id: 2, name: 'Netflix',          cost: 14.99, type: 'Plaisir' },
  { id: 3, name: 'Assurance Hab.',   cost: 25.00, type: 'Fixe'    },
  { id: 4, name: 'Internet (fibre)', cost: 39.99, type: 'Fixe'    },
];

export const DEFAULT_REVENUS  = [];

export const DEFAULT_CHARGES = [
  { id: 'urssaf', label: 'URSSAF (22 %)', amount: 540, freq: 'monthly', rate: 0.22 },
  { id: 'cfe',    label: 'CFE',           amount: 250, freq: 'annual',  rate: null },
];

// Coefficients fréquence → mensuel (dupliqué localement pour éviter l'import
// circulaire avec finance.js qui importe lui-même depuis helpers.js)
const FREQ = { monthly: 1, annual: 1 / 12, weekly: 52 / 12 };

// ─────────────────────────────────────────────────────────────────────────────
// HOOK MOTEUR
// ─────────────────────────────────────────────────────────────────────────────
export const useFinanceEngine = () => {
  const { userProfile } = useAppContext();

  const [activeView,     setActiveView]     = useState('dashboard');
  const [isNavOpen,      setIsNavOpen]      = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') setIsNavOpen(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  // ── Données persistées ────────────────────────────────────────────────────
  // Toutes les clés passent désormais par STORAGE_KEYS (plus de strings en dur).
  const [accounts, setAccounts] = useLocalStorage(STORAGE_KEYS.ACCOUNTS, DEFAULT_ACCOUNTS);
  const [assets,   setAssets]   = useLocalStorage(STORAGE_KEYS.ASSETS,   DEFAULT_ASSETS);
  const [subs,     setSubs]     = useLocalStorage(STORAGE_KEYS.SUBS,      DEFAULT_SUBS);
  const [revenus,  setRevenus]  = useLocalStorage(STORAGE_KEYS.REVENUS,   DEFAULT_REVENUS);

  // Axe 4 — charges et CA remontés ici depuis leur dispersion dans Charges.jsx
  // et Revenus.jsx. Avantages :
  //   1. totalEngagements reflète les vraies charges sociales avec taux × CA
  //      (avant : userProfile.urssafProvision, estimation fixe ignorant le CA)
  //   2. Charges.jsx et Revenus.jsx reçoivent charges/caMensuel en props
  //      → fini les lectures localStorage indépendantes désynchronisées
  //   3. Le reset est complet (charges et caMensuel remis à zéro)
  const [charges,   setCharges]   = useLocalStorage(STORAGE_KEYS.CHARGES,   DEFAULT_CHARGES);
  const [caMensuel, setCaMensuel] = useLocalStorage(STORAGE_KEYS.CA_MENSUEL, '');

  // ── Calculs ───────────────────────────────────────────────────────────────
  const totalCash = useMemo(
    () => accounts.reduce((acc, a) => acc + toNum(a.balance), 0),
    [accounts],
  );

  const totalInvest = useMemo(
    () => assets.reduce((acc, a) => acc + toNum(a.qty) * toNum(a.price), 0),
    [assets],
  );

  const netWorth = useMemo(() => totalCash + totalInvest, [totalCash, totalInvest]);

  const ca = useMemo(() => toNum(caMensuel), [caMensuel]);

  const totalSubs = useMemo(
    () => subs.reduce((acc, s) => acc + subMonthly(s), 0),
    [subs],
  );

  // Axe 4 — calcul réel depuis `charges` + CA au lieu de la provision fixe.
  // Une charge URSSAF à taux 22% et CA = 3 000 € → 660 €/mois (pas 540 €).
  const totalChargesSoc = useMemo(
    () => charges.reduce((acc, c) => acc + chargeMonthly(c, ca), 0),
    [charges, ca],
  );

  const totalEngagements = useMemo(
    () => totalSubs + totalChargesSoc,
    [totalSubs, totalChargesSoc],
  );

  // Rétro-compatibilité dashboard : `provisionUrssaf` reste exposé pour le
  // hero "Provision URSSAF ≈ X €". On préfère la valeur userProfile si elle
  // existe (saisie manuelle dans les préférences), sinon on utilise le total
  // des charges sociales calculées.
  const provisionUrssaf = userProfile?.urssafProvision ?? totalChargesSoc;

  const totalRevenus = useMemo(() => {
    return revenus.reduce((acc, r) => {
      const coeff = FREQ[r.freq ?? 'monthly'] ?? 1;
      return acc + toNum(r.amount) * coeff;
    }, 0);
  }, [revenus]);

  const revenuNet = useMemo(
    () => totalRevenus - totalEngagements,
    [totalRevenus, totalEngagements],
  );

  // ── Reset ─────────────────────────────────────────────────────────────────
  const confirmReset = useCallback(() => {
    setAccounts(DEFAULT_ACCOUNTS);
    setAssets(DEFAULT_ASSETS);
    setSubs(DEFAULT_SUBS);
    setRevenus(DEFAULT_REVENUS);
    setCharges(DEFAULT_CHARGES);   // ← manquait dans la version précédente
    setCaMensuel('');              // ← manquait dans la version précédente
    setShowResetModal(false);
  }, [setAccounts, setAssets, setSubs, setRevenus, setCharges, setCaMensuel]);

  return {
    // Navigation
    activeView,     setActiveView,
    isNavOpen,      setIsNavOpen,
    showResetModal, setShowResetModal,
    confirmReset,

    // Données brutes
    accounts,  setAccounts,
    assets,    setAssets,
    subs,      setSubs,
    revenus,   setRevenus,

    // Axe 4 — exposés pour Charges.jsx, Revenus.jsx et les vues historique
    // afin qu'ils n'aient plus besoin de leur propre useLocalStorage.
    charges,   setCharges,
    caMensuel, setCaMensuel,
    ca,

    // Agrégats
    totalCash, totalInvest, netWorth,
    totalSubs, totalChargesSoc, totalEngagements,
    provisionUrssaf,
    totalRevenus, revenuNet,
  };
};
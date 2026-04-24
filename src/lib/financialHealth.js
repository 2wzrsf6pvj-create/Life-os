/**
 * financialHealth.js
 *
 * Source unique de vérité pour le calcul du score santé financière.
 *
 * Avant ce fichier :
 *  - Finance.jsx   calculait un score sur 100 pts (40 + 35 + 25)
 *  - FinanceCard.jsx calculait un score partiel sur 65 pts (40 + 25, sans épargne)
 *  → L'utilisateur voyait deux scores différents sans explication.
 *
 * Maintenant les deux composants appellent computeHealthScore() et obtiennent
 * exactement le même résultat.
 */

import { STORAGE_KEYS } from '../constants/storageKeys';

const parseDate = (d, curY) => {
  if (!d || d === "Aujourd'hui") return new Date();
  if (d === 'Hier') {
    const y = new Date();
    y.setDate(y.getDate() - 1);
    return y;
  }
  const [day, month, year] = d.split('/').map(Number);
  if (!day || !month) return null;
  return new Date(year || curY, month - 1, day);
};

/**
 * computeHealthScore({ totalEngagements, totalRevenus, transactions?, assets? })
 *
 * Lit les transactions/actifs depuis les arguments quand ils sont fournis ;
 * sinon fallback sur localStorage. Cette double signature permet aux pages de
 * passer leur état réactif (useLocalStorage), évitant le bug où le score reste
 * figé jusqu'au re-montage du composant.
 *
 * @param {object} params
 * @param {number} params.totalEngagements - total charges fixes mensuelles (€)
 * @param {number} params.totalRevenus     - revenus mensuels saisis (€)
 * @param {Array}  [params.transactions]   - transactions courantes (réactif)
 * @param {Array}  [params.assets]         - actifs courants (réactif)
 * @returns {object}
 */
export const computeHealthScore = ({
  totalEngagements = 0,
  totalRevenus = 0,
  transactions,
  assets,
}) => {
  // ── Transactions du mois courant ──────────────────────────────────────────
  let txs = Array.isArray(transactions) ? transactions : null;
  if (txs === null) {
    try {
      txs = JSON.parse(localStorage.getItem(STORAGE_KEYS.TRANSACTIONS) || '[]');
    } catch { txs = []; }
  }

  const now  = new Date();
  const curM = now.getMonth();
  const curY = now.getFullYear();

  const curTxs = txs.filter((tx) => {
    const d = parseDate(tx.date, curY);
    return d && d.getMonth() === curM && d.getFullYear() === curY;
  });

  const curIn  = curTxs.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0);
  const curOut = curTxs.filter((t) => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0);

  // Distingue "données manquantes" de "vrai zéro". Sans ce flag, l'absence de
  // données donnait un score charges de 40/40 (faux positif flatteur).
  const hasIncomeSignal = totalRevenus > 0 || curIn > 0 || totalEngagements > 0;

  // ── 1. Ratio charges fixes / revenus (40 pts) ────────────────────────────
  // Revenus réels si saisis dans le module Revenus, sinon estimation depuis les transactions
  const estimatedIncome = totalRevenus > 0
    ? totalRevenus
    : Math.max(curIn, totalEngagements * 1.5) || 1;
  const chargesRatio    = totalEngagements / estimatedIncome;
  const scoreCharges    = hasIncomeSignal
    ? Math.max(0, Math.min(40, Math.round((1 - chargesRatio / 0.6) * 40)))
    : 0;

  // ── 2. Taux d'épargne mensuel (35 pts) ───────────────────────────────────
  const savingsRate  = curIn > 0 ? Math.max(0, (curIn - curOut) / curIn) : 0;
  const scoreSavings = Math.round(Math.min(35, Math.max(0, savingsRate * 175)));

  // ── 3. Diversification patrimoine (25 pts) ───────────────────────────────
  const assetTypes = new Set();
  let rawAssets = Array.isArray(assets) ? assets : null;
  if (rawAssets === null) {
    try {
      rawAssets = JSON.parse(localStorage.getItem(STORAGE_KEYS.ASSETS) || '[]');
    } catch { rawAssets = []; }
  }
  rawAssets.forEach((a) => assetTypes.add(a.type));
  const scoreDiversif = Math.min(25, assetTypes.size * 8);

  return {
    healthScore: scoreCharges + scoreSavings + scoreDiversif,
    scoreCharges,
    scoreSavings,
    scoreDiversif,
    chargesRatio,
    savingsRate,
    curIn,
    curOut,
    estimatedIncome,
  };
};

// ── Helpers de style partagés ─────────────────────────────────────────────
export const scoreColor = (s) =>
  s >= 70
    ? 'text-emerald-500 dark:text-emerald-400'
    : s >= 45
    ? 'text-amber-500 dark:text-amber-400'
    : 'text-rose-500 dark:text-rose-400';

export const scoreBg = (s) =>
  s >= 70 ? 'bg-emerald-500' : s >= 45 ? 'bg-amber-400' : 'bg-rose-500';

export const scoreLabel = (s) =>
  s >= 70 ? 'Bonne santé' : s >= 45 ? 'À surveiller' : 'Attention';

export const scorePillCn = (s) =>
  s >= 70
    ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400'
    : s >= 45
    ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400'
    : 'bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400';
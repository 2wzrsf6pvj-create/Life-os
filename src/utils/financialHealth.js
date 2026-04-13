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
 * computeHealthScore({ totalEngagements })
 *
 * Lit les données nécessaires depuis localStorage et retourne un objet
 * contenant le score (0-100) et tous les sous-indicateurs.
 *
 * @param {object} params
 * @param {number} params.totalEngagements - total charges fixes mensuelles (€)
 * @returns {object}
 */
export const computeHealthScore = ({ totalEngagements = 0, totalRevenus = 0 }) => {
  // ── Transactions du mois courant ──────────────────────────────────────────
  let txs = [];
  try {
    txs = JSON.parse(localStorage.getItem('life_os_transactions_v1') || '[]');
  } catch {}

  const now  = new Date();
  const curM = now.getMonth();
  const curY = now.getFullYear();

  const curTxs = txs.filter((tx) => {
    const d = parseDate(tx.date, curY);
    return d && d.getMonth() === curM && d.getFullYear() === curY;
  });

  const curIn  = curTxs.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0);
  const curOut = curTxs.filter((t) => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0);

  // ── 1. Ratio charges fixes / revenus (40 pts) ────────────────────────────
  // Revenus réels si saisis dans le module Revenus, sinon estimation depuis les transactions
  const estimatedIncome = totalRevenus > 0
    ? totalRevenus
    : Math.max(curIn, totalEngagements * 1.5) || 1;
  const chargesRatio    = totalEngagements / estimatedIncome;
  const scoreCharges    = Math.max(0, Math.min(40, Math.round((1 - chargesRatio / 0.6) * 40)));

  // ── 2. Taux d'épargne mensuel (35 pts) ───────────────────────────────────
  const savingsRate  = curIn > 0 ? Math.max(0, (curIn - curOut) / curIn) : 0;
  const scoreSavings = Math.round(Math.min(35, savingsRate * 175));

  // ── 3. Diversification patrimoine (25 pts) ───────────────────────────────
  const assetTypes = new Set();
  try {
    const raw = JSON.parse(localStorage.getItem('life_os_assets_v21') || '[]');
    raw.forEach((a) => assetTypes.add(a.type));
  } catch {}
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
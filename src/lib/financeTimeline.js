/**
 * financeTimeline.js — Agrégation pure de toutes les sources historiques Finance
 * en une série chronologique unifiée.
 *
 * Sources fusionnées :
 *   1. life_os_patrimoine_snapshots       → [{ m: 'YYYY-MM', v }]     (net worth mensuel)
 *   2. life_os_patrimoine_daily_snapshots → [{ d: 'YYYY-MM-DD', v }]  (net worth journalier)
 *   3. life_os_subs_history_v1            → { 'YYYY-MM': number }     (abos mensuels)
 *   4. life_os_charges_history_v1         → { 'YYYY-MM': number }     (charges sociales)
 *   5. life_os_revenus_history_v1         → { 'YYYY-MM': number }     (revenus)
 *   6. life_os_transactions_v1            → [{ date: 'DD/MM/YYYY', amount, name, category, accountId }]
 *   7. life_os_asset_transactions_v1      → [{ assetName, type, date, total, ... }]
 *
 * Expose deux API principales :
 *   - buildTimeline()       → retourne { months: [...], daily: [...] }
 *   - buildActivityFeed()   → retourne une liste chronologique d'événements
 *                             (transactions + snapshots de fin de mois)
 *
 * Fonctions pures — aucune dépendance React, testables en isolation.
 */

import { STORAGE_KEYS } from '../constants/storageKeys';
import { toNum }         from './helpers';

// ─────────────────────────────────────────────────────────────────────────────
// LECTURE LOCAL STORAGE (tolérante aux clés manquantes ou JSON corrompus)
// ─────────────────────────────────────────────────────────────────────────────
const readJSON = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS DATE — tout en heure locale pour cohérence avec les snapshots
// ─────────────────────────────────────────────────────────────────────────────
const monthKeyFromDate = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

const dayKeyFromDate = (d) =>
  `${monthKeyFromDate(d)}-${String(d.getDate()).padStart(2, '0')}`;

const MONTH_NAMES_FR = [
  'Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin',
  'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc',
];

export const formatMonthLabel = (key) => {
  if (!key) return '';
  const [y, m] = key.split('-').map(Number);
  if (!y || !m) return key;
  // « avr. 2026 » plutôt que « Avr 26 » pour éviter l'ambiguïté (26 = année tronquée
  // ou jour du mois ?) et pour aligner sur les conventions françaises Intl.
  return `${MONTH_NAMES_FR[m - 1].toLowerCase()}. ${y}`;
};

export const formatMonthLabelFull = (key) => {
  if (!key) return '';
  const [y, m] = key.split('-').map(Number);
  if (!y || !m) return key;
  const date = new Date(y, m - 1, 1);
  return date.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
};

// Parse "DD/MM/YYYY" → Date
const parseFrDate = (s) => {
  if (!s || typeof s !== 'string') return null;
  if (s === "Aujourd'hui") return new Date();
  if (s === 'Hier') { const d = new Date(); d.setDate(d.getDate() - 1); return d; }
  const parts = s.split('/').map(Number);
  if (parts.length !== 3) return null;
  const [day, month, year] = parts;
  if (!day || !month || !year) return null;
  return new Date(year, month - 1, day);
};

// ─────────────────────────────────────────────────────────────────────────────
// AGRÉGATION PAR MOIS
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Construit la timeline mensuelle unifiée.
 *
 * @param {object} [opts]
 * @param {number} [opts.maxMonths=24] — nombre max de mois retournés (récents)
 * @returns {{ months: Array, daily: Array, metrics: object }}
 *
 * Chaque mois contient :
 *   {
 *     key:      'YYYY-MM',
 *     label:    'Mar 25',
 *     labelFull:'mars 2025',
 *     date:     Date (1er du mois),
 *     netWorth: number | null,
 *     subs:     number,
 *     charges:  number,
 *     revenus:  number,
 *     cashFlow: number | null,  // somme des transactions du mois
 *     totalEngagements: number, // subs + charges
 *     net:      number | null,  // revenus - engagements
 *     deltaNetWorth: number | null,
 *     isEstimate: boolean,      // true si données partielles
 *     isCurrent: boolean,
 *     txCount:  number,
 *   }
 */
export const buildTimeline = ({ maxMonths = 24 } = {}) => {
  // Lecture des sources
  const netWorthMonthly = readJSON(STORAGE_KEYS.SNAPSHOTS,          []);
  const netWorthDaily   = readJSON(STORAGE_KEYS.DAILY_SNAP,         []);
  const subsHistory     = readJSON(STORAGE_KEYS.SUBS_HISTORY,       {});
  const chargesHistory  = readJSON(STORAGE_KEYS.CHARGES_HISTORY,    {});
  const revenusHistory  = readJSON(STORAGE_KEYS.REVENUS_HISTORY,    {});
  const transactions    = readJSON(STORAGE_KEYS.TRANSACTIONS,       []);

  // Index net worth mensuel
  const netWorthMap = new Map();
  (Array.isArray(netWorthMonthly) ? netWorthMonthly : []).forEach((entry) => {
    if (entry?.m) netWorthMap.set(entry.m, toNum(entry.v));
  });

  // Cash flow par mois (somme des transactions)
  const cashFlowMap = new Map();
  const txCountMap  = new Map();
  (Array.isArray(transactions) ? transactions : []).forEach((tx) => {
    const date = parseFrDate(tx.date);
    if (!date) return;
    const key = monthKeyFromDate(date);
    cashFlowMap.set(key, (cashFlowMap.get(key) || 0) + toNum(tx.amount));
    txCountMap.set(key,  (txCountMap.get(key)  || 0) + 1);
  });

  // Union de toutes les clés mois rencontrées
  const allKeys = new Set([
    ...netWorthMap.keys(),
    ...Object.keys(subsHistory    || {}),
    ...Object.keys(chargesHistory || {}),
    ...Object.keys(revenusHistory || {}),
    ...cashFlowMap.keys(),
  ]);

  // Mois courant toujours inclus (vue "en cours" visible même sans snapshot)
  const now      = new Date();
  const curKey   = monthKeyFromDate(now);
  allKeys.add(curKey);

  // Tri chronologique (du plus ancien au plus récent)
  const sortedKeys = [...allKeys].sort();

  // Construction des mois
  const monthsRaw = sortedKeys.map((key) => {
    const [y, m] = key.split('-').map(Number);
    const date   = new Date(y, m - 1, 1);

    const subs     = toNum(subsHistory[key]);
    const charges  = toNum(chargesHistory[key]);
    const revenus  = toNum(revenusHistory[key]);
    const cashFlow = cashFlowMap.has(key) ? cashFlowMap.get(key) : null;
    const netWorth = netWorthMap.has(key) ? netWorthMap.get(key) : null;

    const totalEngagements = subs + charges;
    // Net est "—" UNIQUEMENT si aucune donnée financière pour ce mois.
    // Si patrimoine connu (netWorth !== null) ou transactions, on affiche 0
    // plutôt que "—" pour éviter l'incohérence NET=— alors que PATRIMOINE=X.
    const hasAnyData = revenus > 0 || totalEngagements > 0 || netWorth !== null || (cashFlow !== null);
    const net = hasAnyData ? (revenus - totalEngagements) : null;

    // Flag "estimation" si au moins un bloc manque pour le mois courant
    const isCurrent  = key === curKey;
    const isEstimate = isCurrent && (
      subsHistory[key]    === undefined ||
      chargesHistory[key] === undefined ||
      revenusHistory[key] === undefined
    );

    return {
      key,
      label:     formatMonthLabel(key),
      labelFull: formatMonthLabelFull(key),
      date,
      netWorth,
      subs,
      charges,
      revenus,
      cashFlow,
      totalEngagements,
      net,
      deltaNetWorth: null, // calculé après tri
      isCurrent,
      isEstimate,
      txCount: txCountMap.get(key) || 0,
    };
  });

  // Deltas net worth (point N vs point N-1)
  for (let i = 1; i < monthsRaw.length; i++) {
    const curr = monthsRaw[i];
    const prev = monthsRaw[i - 1];
    if (curr.netWorth !== null && prev.netWorth !== null) {
      curr.deltaNetWorth = curr.netWorth - prev.netWorth;
    }
  }

  // Ne garder que les `maxMonths` les plus récents
  const months = monthsRaw.slice(-maxMonths);

  // Daily net worth (pour le mini-chart détaillé)
  const daily = (Array.isArray(netWorthDaily) ? netWorthDaily : [])
    .filter((e) => e?.d)
    .map((e) => ({ d: e.d, v: toNum(e.v) }))
    .sort((a, b) => a.d.localeCompare(b.d));

  // Métriques agrégées sur la période retournée
  const withNet = months.filter((m) => m.net !== null);
  const avgNet  = withNet.length
    ? withNet.reduce((s, m) => s + m.net, 0) / withNet.length
    : 0;

  const withNw  = months.filter((m) => m.netWorth !== null);
  const firstNw = withNw[0]?.netWorth ?? null;
  const lastNw  = withNw[withNw.length - 1]?.netWorth ?? null;
  const deltaNw = firstNw !== null && lastNw !== null ? lastNw - firstNw : 0;

  return {
    months,
    daily,
    metrics: {
      count:    months.length,
      avgNet,
      deltaNw,
      firstNw,
      lastNw,
    },
  };
};

// ─────────────────────────────────────────────────────────────────────────────
// FLUX D'ACTIVITÉ CHRONOLOGIQUE
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Construit un flux d'événements horodatés (transactions + snapshots).
 *
 * Chaque événement :
 *   {
 *     id:       string,
 *     date:     Date,
 *     dateKey:  'YYYY-MM-DD',
 *     kind:     'transaction' | 'snapshot' | 'monthly-summary',
 *     title:    string,
 *     subtitle: string,
 *     amount:   number,
 *     category: string | null,
 *     domain:   'cash' | 'patrimoine' | 'charges' | 'revenus',
 *   }
 *
 * @param {object} [opts]
 * @param {number} [opts.limit=150]
 * @param {string[]} [opts.domains] — filtre les domaines (ex: ['cash', 'revenus'])
 */
export const buildActivityFeed = ({ limit = 150, domains } = {}) => {
  const transactions = readJSON(STORAGE_KEYS.TRANSACTIONS, []);
  const events = [];
  const domainFilter = domains && domains.length > 0 ? new Set(domains) : null;

  (Array.isArray(transactions) ? transactions : []).forEach((tx, i) => {
    const date = parseFrDate(tx.date);
    if (!date) return;
    const domain = tx.amount > 0 ? 'revenus' : 'cash';
    if (domainFilter && !domainFilter.has(domain) && !domainFilter.has('cash')) return;
    events.push({
      id:       `tx_${tx.id || i}`,
      date,
      dateKey:  dayKeyFromDate(date),
      kind:     'transaction',
      title:    tx.name || 'Transaction',
      subtitle: tx.category || 'non catégorisée',
      amount:   toNum(tx.amount),
      category: tx.category || null,
      domain,
    });
  });

  // Tri décroissant (plus récent en haut)
  events.sort((a, b) => b.date - a.date);
  return events.slice(0, limit);
};

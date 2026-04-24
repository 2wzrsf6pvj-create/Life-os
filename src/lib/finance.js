/**
 * utils/finance.js — utilitaires financiers partagés.
 *
 * Axe 3 : FREQUENCIES, getFreq, subMonthly, revenuMonthly, chargeMonthly et
 *          downloadCSV étaient dupliqués dans Charges, Revenus, ChargesHistory
 *          et RevenusHistory. Source unique désormais.
 *
 * Axe 5 : snapshotMonth — stratégie "toujours mettre à jour le mois courant"
 *          au lieu du "premier write gagne". Voir commentaire détaillé ci-dessous.
 *
 * Axe 6 : curMonthSnapshot — unifie données live et snapshotées pour la ligne
 *          "En cours" des vues historique, avec un flag `isEstimate`.
 */

import { toNum } from './helpers';

// ── Fréquences ─────────────────────────────────────────────────────────────────
export const FREQUENCIES = [
  { id: 'monthly', label: 'Mensuel',      short: '/mois', toMonthly: (v) => v             },
  { id: 'annual',  label: 'Annuel',       short: '/an',   toMonthly: (v) => v / 12        },
  { id: 'weekly',  label: 'Hebdomadaire', short: '/sem',  toMonthly: (v) => (v * 52) / 12 },
];

export const getFreq = (id) => FREQUENCIES.find((f) => f.id === id) ?? FREQUENCIES[0];

/**
 * Montant mensuel d'un abonnement (champ `cost`).
 * Utilisé dans Charges.jsx et ChargesHistory.jsx.
 */
export const subMonthly = (s) =>
  getFreq(s.freq ?? 'monthly').toMonthly(toNum(s.cost));

/**
 * Montant mensuel d'un revenu (champ `amount`).
 * Utilisé dans Revenus.jsx et RevenusHistory.jsx.
 *
 * Note : dans les versions précédentes, `monthlyAmt` existait dans les deux
 * fichiers avec le même nom mais des champs sources différents (`cost` vs
 * `amount`). Séparation explicite pour éliminer toute ambiguïté.
 */
export const revenuMonthly = (r) =>
  getFreq(r.freq ?? 'monthly').toMonthly(toNum(r.amount));

/**
 * Montant mensuel d'une charge sociale.
 * Si la charge a un taux (`rate`) et que le CA est fourni → calcul automatique.
 * Sinon → conversion fréquence standard sur `amount`.
 */
export const chargeMonthly = (c, ca = 0) => {
  if (c.rate && ca > 0) return ca * c.rate;
  return getFreq(c.freq ?? 'monthly').toMonthly(toNum(c.amount));
};

// ── Clé du mois courant ────────────────────────────────────────────────────────
/** Retourne la clé "YYYY-MM" du mois en cours. */
export const monthKey = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
};

// ── Snapshot mensuel ───────────────────────────────────────────────────────────
/**
 * Axe 5 — Stratégie "toujours mettre à jour le mois courant".
 *
 * Avant : `if (prev[key] == null) return prev`
 * → Premier write gagne : ajouter un abonnement en milieu de mois ne mettait
 *   pas à jour l'historique → le graphique reflétait l'état du tout début du mois.
 *
 * Maintenant : le mois courant est toujours réécrit avec la valeur la plus
 * récente. Les mois passés sont immuables car monthKey() pointe toujours vers
 * le mois en cours — un appel en novembre n'écrasera jamais octobre.
 *
 * Optimisation : si la valeur arrondie est identique au snapshot existant,
 * on retourne `prev` (même référence) → React ne déclenche pas de re-render.
 */
export const snapshotMonth = (setHistory, value) => {
  if (value <= 0) return;
  const key     = monthKey();
  const rounded = Math.round(value * 100) / 100;
  setHistory((prev) => {
    if (prev[key] === rounded) return prev;
    return { ...prev, [key]: rounded };
  });
};

// ── Masquage des soldes ────────────────────────────────────────────────────────
/**
 * Renvoie un placeholder `•••• €` quand `hidden` est true, sinon la chaîne
 * formatée via `formatter` (qui reçoit la valeur numérique brute).
 *
 * Utilisé par le mode "masquer les soldes" de Finance : la donnée reste
 * persistée telle quelle, seul l'affichage est obfusqué.
 */
export const maskAmount = (value, hidden, formatter) => {
  if (hidden) return '•••• €';
  if (typeof formatter === 'function') return formatter(value);
  return String(value);
};

// ── Export CSV ─────────────────────────────────────────────────────────────────
/**
 * Axe 3 — Téléchargement CSV centralisé (était dupliqué dans ChargesHistory
 * et RevenusHistory avec deux bugs identiques : <a> hors DOM + revokeObjectURL
 * prématuré).
 *
 * Corrections intégrées ici une seule fois :
 *  - appendChild/removeChild pour compatibilité Firefox
 *  - revokeObjectURL différé de 100 ms
 *  - BOM UTF-8 (\uFEFF) pour que Excel (Windows) ouvre le CSV sans encoding cassé
 *
 * @param {string}     filename  — nom du fichier sans chemin
 * @param {string[]}   header    — ligne d'en-tête
 * @param {string[][]} rows      — lignes de données
 */
export const downloadCSV = (filename, header, rows) => {
  const csv  = [header, ...rows].map((r) => r.join(';')).join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 100);
};

// ── Ligne "En cours" des vues historique ───────────────────────────────────────
/**
 * Axe 6 — Mélange live / snapshot dans la ligne "En cours".
 *
 * Problème : ChargesHistory et RevenusHistory affichaient curSubs depuis l'état
 * live MAIS getCharges(curKey) depuis les snapshots (pouvant être null si la
 * snapshot n'a pas encore été posée ce mois). La colonne Δ comparait donc des
 * données de natures différentes → chiffre incorrect ou trompeur.
 *
 * Solution : ce helper tente d'abord les snapshots du mois courant.
 *  - Si les deux existent → données cohérentes, pas d'estimation.
 *  - Si l'une manque → calcul live en fallback + flag `isEstimate = true`.
 * Les composants affichent "(estimé)" et masquent le Δ quand `isEstimate` est vrai.
 *
 * @param {object} opts
 * @param {object}   opts.subsHistory     — { 'YYYY-MM': number }
 * @param {object}   opts.chargesHistory  — { 'YYYY-MM': number }
 * @param {string}   opts.curKey          — clé du mois courant
 * @param {object[]} opts.liveSubs        — abonnements actuels (fallback)
 * @param {object[]} opts.liveCharges     — charges sociales actuelles (fallback)
 * @param {number}   [opts.ca]            — CA mensuel pour les charges à taux
 *
 * @returns {{ subsTotal: number, chargesTotal: number, total: number, isEstimate: boolean }}
 */
export const curMonthSnapshot = ({
  subsHistory,
  chargesHistory,
  curKey,
  liveSubs    = [],
  liveCharges = [],
  ca          = 0,
}) => {
  const snapSubs    = subsHistory[curKey]    ?? null;
  const snapCharges = chargesHistory[curKey] ?? null;
  const isEstimate  = snapSubs === null || snapCharges === null;

  const subsTotal    = snapSubs    ?? liveSubs.reduce((acc, s) => acc + subMonthly(s), 0);
  const chargesTotal = snapCharges ?? liveCharges.reduce((acc, c) => acc + chargeMonthly(c, ca), 0);

  return { subsTotal, chargesTotal, total: subsTotal + chargesTotal, isEstimate };
};
/**
 * formatters.js
 *
 * Utilitaires de formatage partagés entre tous les composants Finance.
 */

import { parseFR } from './helpers';

/**
 * formatSmart — affiche les grands nombres de façon lisible.
 *
 * Exemples :
 *   42 000  → "42 k€"
 *   1 250 000 → "1,2 M€"
 *   850     → "850 €"
 *   0.0045  → "0,0045 €"
 *
 * Utile pour les hero cards et gros chiffres où la précision
 * au centime n'est pas nécessaire d'un premier coup d'œil.
 */
export const formatSmart = (val) => {
  const num = parseFR(val);
  if (Math.abs(num) >= 1_000_000) {
    return (num / 1_000_000).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' M€';
  }
  if (Math.abs(num) >= 10_000) {
    return (num / 1_000).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' k€';
  }
  return num.toLocaleString('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: 0 }) + ' €';
};

/**
 * formatSmartWithSub — retourne { main, sub } pour afficher
 * le montant complet en petit sous le chiffre abrégé.
 *
 * Ex: { main: "42 k€", sub: "42 000,00 €" }
 */
export const formatSmartWithSub = (val) => {
  const num    = parseFR(val);
  const full   = num.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
  const needsSmart = Math.abs(num) >= 10_000;
  return {
    main: needsSmart ? formatSmart(val) : full,
    sub:  needsSmart ? full : null,
  };
};

/**
 * getRelativeTime — durée depuis une Date
 * Ex: "il y a 3 min", "il y a 1 h"
 */
export const getRelativeTime = (date) => {
  if (!date) return null;
  const diffMs  = Date.now() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  if (diffSec < 10)  return "à l'instant";
  if (diffSec < 60)  return `il y a ${diffSec} s`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60)  return `il y a ${diffMin} min`;
  const diffH   = Math.floor(diffMin / 60);
  return `il y a ${diffH} h`;
};

/**
 * getCurrentMonthKey — "2025-03"
 */
export const getCurrentMonthKey = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
};

/**
 * isCurrentMonth — vérifie si une date (string FR ou Date) est dans le mois courant
 */
export const isCurrentMonth = (dateStr) => {
  let d;
  if (!dateStr || dateStr === "Aujourd'hui") {
    d = new Date();
  } else if (dateStr === 'Hier') {
    d = new Date();
    d.setDate(d.getDate() - 1);
  } else {
    const [day, month, year] = dateStr.split('/').map(Number);
    const now = new Date();
    d = new Date(year || now.getFullYear(), month - 1, day);
  }
  const now = new Date();
  return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
};

/**
 * isPrevMonth — mois précédent
 */
export const isPrevMonth = (dateStr) => {
  let d;
  if (!dateStr || dateStr === "Aujourd'hui") { d = new Date(); }
  else if (dateStr === 'Hier') { d = new Date(); d.setDate(d.getDate() - 1); }
  else {
    const [day, month, year] = dateStr.split('/').map(Number);
    d = new Date(year || new Date().getFullYear(), month - 1, day);
  }
  const now  = new Date();
  const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  return d.getMonth() === prev.getMonth() && d.getFullYear() === prev.getFullYear();
};

/**
 * isLast3Months
 */
export const isLast3Months = (dateStr) => {
  let d;
  if (!dateStr || dateStr === "Aujourd'hui") { d = new Date(); }
  else if (dateStr === 'Hier') { d = new Date(); d.setDate(d.getDate() - 1); }
  else {
    const [day, month, year] = dateStr.split('/').map(Number);
    d = new Date(year || new Date().getFullYear(), month - 1, day);
  }
  const cutoff = new Date();
  cutoff.setMonth(cutoff.getMonth() - 3);
  return d >= cutoff;
};
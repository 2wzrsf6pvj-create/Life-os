/**
 * dueStatus.js
 * Calcul du statut d'échéance — partagé entre Admin.jsx et Maintenance.jsx.
 *
 * Usage :
 *   import { getAdminDueStatus, getMaintenanceDueStatus } from '../utils/dueStatus';
 *
 * Chaque fonction retourne :
 *   { label: string, color: string, icon: LucideIcon, urgent: boolean }
 *
 * Les icônes Lucide sont importées ici pour éviter la dépendance dans les
 * composants consommateurs — ils reçoivent directement le composant icon.
 */

import { AlertCircle, Clock, Calendar } from 'lucide-react';

// Couleurs communes
const COLORS = {
  overdue: 'bg-red-100    dark:bg-red-900/30    text-red-600    dark:text-red-400    border-red-200    dark:border-red-800/50',
  today:   'bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400 border-orange-200 dark:border-orange-800/50',
  near:    'bg-amber-100  dark:bg-amber-900/30  text-amber-700  dark:text-amber-400  border-amber-200  dark:border-amber-800/50',
  ok:      'bg-slate-100  dark:bg-slate-800      text-slate-500  dark:text-slate-400  border-slate-200  dark:border-slate-700',
};

/**
 * Noyau commun — paramétrable selon le contexte.
 *
 * @param {string|null} dateStr       — ISO date string (YYYY-MM-DD)
 * @param {object}      opts
 * @param {string}      opts.noDateLabel   — label si dateStr absent
 * @param {number}      opts.nearThreshold — seuil "bientôt" en jours
 * @param {function}    opts.nearLabel     — (days: number) => string
 * @param {boolean}     opts.nearUrgent    — urgent: true/false sous le seuil
 */
const _getDueStatus = (dateStr, { noDateLabel, nearThreshold, nearLabel, nearUrgent }) => {
  if (!dateStr) return { label: noDateLabel, color: COLORS.ok, icon: Clock, urgent: false };

  const today = new Date(); today.setHours(0, 0, 0, 0);
  const due   = new Date(dateStr); due.setHours(0, 0, 0, 0);
  const days  = Math.ceil((due - today) / (1000 * 60 * 60 * 24));

  if (days < 0)   return { label: `Retard ${Math.abs(days)}j`, color: COLORS.overdue, icon: AlertCircle, urgent: true  };
  if (days === 0) return { label: "Aujourd'hui",                color: COLORS.today,   icon: AlertCircle, urgent: true  };
  if (days <= nearThreshold) return { label: nearLabel(days),   color: COLORS.near,    icon: Clock,       urgent: nearUrgent };

  return {
    label:  new Date(dateStr).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }),
    color:  COLORS.ok,
    icon:   Calendar,
    urgent: false,
  };
};

/**
 * Variante Admin
 * — Seuil  : 7 jours
 * — Label  : "J-X" (compte à rebours style deadline)
 * — Urgent : false sous le seuil (proche mais pas bloquant)
 */
export const getAdminDueStatus = (dateStr) => _getDueStatus(dateStr, {
  noDateLabel:    'Pas de date',
  nearThreshold:  7,
  nearLabel:      (days) => `J-${days}`,
  nearUrgent:     false,
});

/**
 * Variante Maintenance
 * — Seuil  : 14 jours
 * — Label  : "Dans Xj" (durée restante)
 * — Urgent : true sous le seuil (entretien à planifier rapidement)
 */
export const getMaintenanceDueStatus = (dateStr) => _getDueStatus(dateStr, {
  noDateLabel:    'Date inconnue',
  nearThreshold:  14,
  nearLabel:      (days) => `Dans ${days}j`,
  nearUrgent:     true,
});
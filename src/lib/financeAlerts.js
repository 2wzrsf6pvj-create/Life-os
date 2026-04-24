/**
 * financeAlerts.js — Génération d'alertes proactives Finance.
 *
 * Règles pures fonctions → facilement testables. Pas d'effet de bord.
 * Retourne un tableau d'alertes classées par sévérité.
 *
 * Chaque alerte a la forme :
 *   { id, severity, icon, title, description, action?: { label, to } }
 */

const pct = (a, b) => (b > 0 ? (a / b) * 100 : 0);

/**
 * generateFinanceAlerts — produit la liste d'alertes en fonction de l'état.
 *
 * @param {object} s
 * @param {number} s.netWorth
 * @param {number} s.totalCash
 * @param {number} s.totalInvest
 * @param {number} s.totalRevenus
 * @param {number} s.totalEngagements
 * @param {number} s.totalChargesSoc
 * @param {number} s.financeGoal
 * @param {object[]} s.charges - charges brutes pour les dates de prélèvement
 * @param {object[]} s.subs    - abonnements
 */
export const generateFinanceAlerts = (s = {}) => {
  const alerts = [];
  const {
    netWorth        = 0,
    totalCash       = 0,
    totalRevenus    = 0,
    totalEngagements= 0,
    totalChargesSoc = 0,
    financeGoal     = 10000,
    charges         = [],
    subs            = [],
    prevMonthlyEngagements = null,
  } = s;

  // ── Objectif trésorerie atteint à 95%+ ─────────────────────────────────
  const goalPct = pct(totalCash, financeGoal);
  if (goalPct >= 95 && goalPct < 100) {
    alerts.push({
      id: 'goal-near',
      severity: 'info',
      icon: '🎯',
      title: `Objectif trésorerie à ${Math.round(goalPct)}%`,
      description: `Encore ${Math.round(financeGoal - totalCash)} € pour atteindre ${financeGoal} €.`,
    });
  } else if (goalPct >= 100) {
    alerts.push({
      id: 'goal-reached',
      severity: 'success',
      icon: '🏆',
      title: 'Objectif trésorerie atteint',
      description: `Tu as dépassé ton objectif de ${Math.round(totalCash - financeGoal)} €. Il est temps de penser à investir.`,
    });
  }

  // ── Charges trop élevées (>60% des revenus) ────────────────────────────
  const chargeRatio = pct(totalEngagements, totalRevenus);
  if (totalRevenus > 0 && chargeRatio > 60) {
    alerts.push({
      id: 'charge-ratio',
      severity: 'warning',
      icon: '⚠️',
      title: `Charges à ${Math.round(chargeRatio)}% des revenus`,
      description: 'Au-delà de 60 %, ta marge de manœuvre devient tendue. Audite tes abonnements.',
    });
  }

  // ── Augmentation des charges vs mois précédent ─────────────────────────
  if (prevMonthlyEngagements && totalEngagements > prevMonthlyEngagements * 1.1) {
    const delta = totalEngagements - prevMonthlyEngagements;
    alerts.push({
      id: 'charge-spike',
      severity: 'warning',
      icon: '📈',
      title: `Charges en hausse de ${Math.round(((delta) / prevMonthlyEngagements) * 100)}%`,
      description: `+${Math.round(delta)} € par rapport au mois précédent.`,
    });
  }

  // ── Prélèvement URSSAF imminent (dans <= 5 jours) ──────────────────────
  const today = new Date();
  const urssaf = charges.find((c) => /urssaf/i.test(c.label || c.id || ''));
  if (urssaf && totalChargesSoc > 0) {
    // Hypothèse : URSSAF prélevé le 15 du mois (défaut France)
    const dueDay = urssaf.dueDay || 15;
    const due    = new Date(today.getFullYear(), today.getMonth(), dueDay);
    if (due < today) due.setMonth(due.getMonth() + 1);
    const daysLeft = Math.ceil((due - today) / 86400000);
    if (daysLeft <= 5 && daysLeft >= 0) {
      alerts.push({
        id: 'urssaf-soon',
        severity: 'info',
        icon: '🏛️',
        title: `URSSAF dans ${daysLeft === 0 ? 'aujourd\'hui' : daysLeft + ' jour' + (daysLeft > 1 ? 's' : '')}`,
        description: `${Math.round(totalChargesSoc)} € seront prélevés. Assure-toi d'avoir la provision.`,
      });
    }
  }

  // ── Cash insuffisant vs engagements fixes ──────────────────────────────
  if (totalCash > 0 && totalCash < totalEngagements * 2 && totalEngagements > 0) {
    alerts.push({
      id: 'cash-low',
      severity: 'warning',
      icon: '💧',
      title: 'Trésorerie sous 2 mois de charges',
      description: `${Math.round(totalCash)} € disponibles contre ${Math.round(totalEngagements)} €/mois de charges. Fonds d'urgence recommandé : 3 à 6 mois.`,
    });
  }

  // ── Patrimoine sans liquidités → concentration extrême ─────────────────
  if (netWorth > 0 && pct(totalCash, netWorth) < 5) {
    alerts.push({
      id: 'liquidity-concentration',
      severity: 'info',
      icon: '🔒',
      title: 'Patrimoine majoritairement illiquide',
      description: 'Moins de 5% de ton patrimoine est en cash. Vérifie ton accès rapide aux fonds.',
    });
  }

  // Trier par sévérité décroissante : warning > info > success
  const order = { warning: 3, info: 2, success: 1 };
  alerts.sort((a, b) => (order[b.severity] || 0) - (order[a.severity] || 0));
  return alerts;
};

export const SEVERITY_STYLES = {
  warning: {
    bg:     'bg-amber-50 dark:bg-amber-950/40',
    border: 'border-amber-200 dark:border-amber-700/40',
    ring:   'ring-amber-500/10 dark:ring-amber-400/10',
    text:   'text-amber-700 dark:text-amber-300',
    icon:   'bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400',
  },
  info: {
    bg:     'bg-blue-50 dark:bg-blue-950/40',
    border: 'border-blue-200 dark:border-blue-700/40',
    ring:   'ring-blue-500/10 dark:ring-blue-400/10',
    text:   'text-blue-700 dark:text-blue-300',
    icon:   'bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400',
  },
  success: {
    bg:     'bg-emerald-50 dark:bg-emerald-950/40',
    border: 'border-emerald-200 dark:border-emerald-700/40',
    ring:   'ring-emerald-500/10 dark:ring-emerald-400/10',
    text:   'text-emerald-700 dark:text-emerald-300',
    icon:   'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400',
  },
};

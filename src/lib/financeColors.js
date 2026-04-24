/**
 * financeColors.js — Palette sémantique stricte pour le module Finance.
 *
 * Règle : chaque domaine a une couleur unique et cohérente partout
 *  (cartes, barres, lignes de graphique, badges, tooltips).
 *
 *  revenus    → emerald
 *  charges    → rose
 *  cash       → blue
 *  patrimoine → indigo
 *  neutre     → slate
 */

export const FINANCE_COLORS = {
  revenus: {
    name:   'emerald',
    hex:    '#10b981',
    hexDim: '#34d399',
    text:   'text-emerald-600 dark:text-emerald-400',
    bg:     'bg-emerald-50 dark:bg-emerald-900/20',
    bgFill: 'bg-emerald-500',
    border: 'border-emerald-200 dark:border-emerald-800/50',
    ring:   'ring-emerald-200 dark:ring-emerald-900/40',
  },
  charges: {
    name:   'rose',
    hex:    '#f43f5e',
    hexDim: '#fb7185',
    text:   'text-rose-600 dark:text-rose-400',
    bg:     'bg-rose-50 dark:bg-rose-900/20',
    bgFill: 'bg-rose-500',
    border: 'border-rose-200 dark:border-rose-800/50',
    ring:   'ring-rose-200 dark:ring-rose-900/40',
  },
  cash: {
    name:   'blue',
    hex:    '#3b82f6',
    hexDim: '#60a5fa',
    text:   'text-blue-600 dark:text-blue-400',
    bg:     'bg-blue-50 dark:bg-blue-900/20',
    bgFill: 'bg-blue-500',
    border: 'border-blue-200 dark:border-blue-800/50',
    ring:   'ring-blue-200 dark:ring-blue-900/40',
  },
  patrimoine: {
    name:   'indigo',
    hex:    '#6366f1',
    hexDim: '#818cf8',
    text:   'text-indigo-600 dark:text-indigo-400',
    bg:     'bg-indigo-50 dark:bg-indigo-900/20',
    bgFill: 'bg-indigo-500',
    border: 'border-indigo-200 dark:border-indigo-800/50',
    ring:   'ring-indigo-200 dark:ring-indigo-900/40',
  },
  neutral: {
    name:   'slate',
    hex:    '#64748b',
    hexDim: '#94a3b8',
    text:   'text-slate-500 dark:text-slate-400',
    bg:     'bg-slate-50 dark:bg-slate-800/50',
    bgFill: 'bg-slate-500',
    border: 'border-slate-200 dark:border-slate-700',
    ring:   'ring-slate-200 dark:ring-slate-700',
  },
};

export const getFinanceColor = (domain) =>
  FINANCE_COLORS[domain] || FINANCE_COLORS.neutral;

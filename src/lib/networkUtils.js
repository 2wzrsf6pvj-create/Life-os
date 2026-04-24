import { ICONS } from '../utils/icons';

const { Heart, Briefcase } = ICONS;

export const THEMES = {
  clan: {
    label:  'Clan',
    color:  'text-rose-600',
    bg:     'bg-rose-50',
    bgSoft: 'bg-rose-50/50',
    dot:    'bg-rose-500',
    border: 'border-rose-100',
    button: 'bg-rose-600 hover:bg-rose-700',
    ring:   'focus:ring-rose-200',
    Icon:   Heart,
  },
  business: {
    label:  'Affaires',
    color:  'text-slate-800',
    bg:     'bg-slate-100',
    bgSoft: 'bg-slate-50',
    dot:    'bg-slate-800',
    border: 'border-slate-200',
    button: 'bg-slate-900 hover:bg-slate-800 text-white',
    ring:   'focus:ring-slate-300',
    Icon:   Briefcase,
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────────────────

// Timestamps Unix (ms) valides à partir du 01/01/2000
// Les valeurs inférieures sont des durées en jours (données legacy)
const MIN_TIMESTAMP_MS = 946684800000;

export const getDaysSince = (lastContactValue) => {
  if (!lastContactValue) return 9999;
  if (lastContactValue < MIN_TIMESTAMP_MS) return lastContactValue;
  return Math.floor(Math.abs(Date.now() - lastContactValue) / 86400000);
};

export const getHealthScore = (lastContactValue, freq) => {
  if (!freq || freq <= 0) return 50;
  const daysSince = getDaysSince(lastContactValue);
  return Math.round(Math.max(0, 100 - (daysSince / freq) * 100));
};

export const getHealthColor = (score) => {
  if (score > 66) return 'bg-emerald-500';
  if (score > 33) return 'bg-amber-400';
  return 'bg-rose-500';
};

export const getHealthLabel = (score) => {
  if (score > 66) return 'Bon';
  if (score > 33) return 'À revoir';
  return 'Urgent';
};
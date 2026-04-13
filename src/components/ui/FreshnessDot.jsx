import React from 'react';
import { getRelativeTime } from '../../utils/formatters';

/**
 * <FreshnessDot /> — Indicateur de fraîcheur d'une donnée live.
 *
 * Dot coloré selon l'âge :
 *   - < 5 min    → vert (live)
 *   - < 1 h      → ambre (récent)
 *   - < 24 h     → orange (périmé)
 *   - >= 24 h    → rouge (stale)
 *   - null       → gris (jamais sync)
 *
 * Props :
 *   - timestamp : number | Date | null — dernière mise à jour
 *   - size      : px (défaut 6)
 *   - showLabel : bool — affiche aussi "il y a X min"
 */
const FreshnessDot = ({ timestamp, size = 6, showLabel = false, className = '' }) => {
  const ts = timestamp instanceof Date ? timestamp.getTime() : timestamp;
  const age = ts ? Date.now() - ts : null;

  let colorCls;
  let label;
  if (age === null) {
    colorCls = 'bg-slate-400 dark:bg-slate-600';
    label = 'Jamais synchronisé';
  } else if (age < 5 * 60 * 1000) {
    colorCls = 'bg-emerald-500 shadow-emerald-500/50 shadow-sm';
    label = 'Live';
  } else if (age < 60 * 60 * 1000) {
    colorCls = 'bg-emerald-400';
    label = getRelativeTime(new Date(ts));
  } else if (age < 24 * 60 * 60 * 1000) {
    colorCls = 'bg-amber-500';
    label = getRelativeTime(new Date(ts));
  } else {
    colorCls = 'bg-rose-500';
    label = getRelativeTime(new Date(ts));
  }

  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`} title={label}>
      <span
        className={`rounded-full shrink-0 ${colorCls}`}
        style={{ width: size, height: size }}
        aria-label={label}
      />
      {showLabel && (
        <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
          {label}
        </span>
      )}
    </span>
  );
};

export default FreshnessDot;

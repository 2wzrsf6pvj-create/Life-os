import React from 'react';
import { Plus } from 'lucide-react';

/**
 * <EmptyState /> — Bloc d'état vide actionnable.
 *
 * Remplace les "Aucune donnée" passifs par une CTA guidante.
 *
 * Props :
 *   - icon       : composant Lucide (ex: Wallet)
 *   - title      : titre principal
 *   - description: sous-texte explicatif
 *   - ctaLabel   : label du bouton (optionnel)
 *   - onCta      : callback du bouton
 *   - secondary  : optionnel — 2e action discrète
 *   - color      : 'indigo' | 'emerald' | 'rose' | 'amber' | 'slate'
 */
const COLORS = {
  indigo:  { bg: 'bg-indigo-50 dark:bg-indigo-900/20',   text: 'text-indigo-600 dark:text-indigo-400',   border: 'border-indigo-200 dark:border-indigo-800/50',   btn: 'bg-indigo-600 hover:bg-indigo-700'   },
  emerald: { bg: 'bg-emerald-50 dark:bg-emerald-900/20', text: 'text-emerald-600 dark:text-emerald-400', border: 'border-emerald-200 dark:border-emerald-800/50', btn: 'bg-emerald-600 hover:bg-emerald-700' },
  rose:    { bg: 'bg-rose-50 dark:bg-rose-900/20',       text: 'text-rose-600 dark:text-rose-400',       border: 'border-rose-200 dark:border-rose-800/50',       btn: 'bg-rose-600 hover:bg-rose-700'       },
  amber:   { bg: 'bg-amber-50 dark:bg-amber-900/20',     text: 'text-amber-600 dark:text-amber-400',     border: 'border-amber-200 dark:border-amber-800/50',     btn: 'bg-amber-600 hover:bg-amber-700'     },
  slate:   { bg: 'bg-slate-50 dark:bg-slate-800/30',     text: 'text-slate-500 dark:text-slate-400',     border: 'border-slate-200 dark:border-slate-700',        btn: 'bg-slate-800 hover:bg-slate-900'     },
};

const EmptyState = ({
  icon: Icon = Plus,
  title,
  description,
  ctaLabel,
  onCta,
  secondary,
  color = 'indigo',
  className = '',
}) => {
  const theme = COLORS[color] || COLORS.indigo;

  return (
    <div className={`
      py-12 px-6 flex flex-col items-center justify-center text-center
      bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm
      rounded-3xl border border-dashed ${theme.border}
      animate-in fade-in zoom-in-95 duration-500
      ${className}
    `}>
      <div className={`
        w-16 h-16 rounded-2xl flex items-center justify-center mb-4 shadow-inner
        ${theme.bg} ${theme.text} border ${theme.border}
      `}>
        <Icon size={26} strokeWidth={2} />
      </div>
      <h3 className="font-black text-base uppercase tracking-widest text-slate-800 dark:text-slate-200 mb-2">
        {title}
      </h3>
      {description && (
        <p className="text-xs font-bold text-slate-500 dark:text-slate-400 max-w-xs mb-5 leading-relaxed">
          {description}
        </p>
      )}
      {ctaLabel && onCta && (
        <button
          type="button"
          onClick={onCta}
          className={`
            flex items-center gap-2 px-5 py-2.5 rounded-xl
            text-xs font-black uppercase tracking-widest text-white
            shadow-md transition-all active:scale-95 cursor-pointer
            ${theme.btn}
          `}
        >
          <Plus size={14} strokeWidth={3} />
          {ctaLabel}
        </button>
      )}
      {secondary && (
        <button
          type="button"
          onClick={secondary.onClick}
          className="mt-3 text-[10px] font-bold text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 uppercase tracking-widest cursor-pointer transition-colors"
        >
          {secondary.label}
        </button>
      )}
    </div>
  );
};

export default EmptyState;

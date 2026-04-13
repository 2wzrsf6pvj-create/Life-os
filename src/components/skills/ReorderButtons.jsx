import React from 'react';
import { ArrowUp, ArrowDown } from 'lucide-react';

const ReorderButtons = ({ onUp, onDown, disableUp, disableDown }) => (
  <div className="flex flex-col gap-0.5 opacity-0 group-hover/item:opacity-100 transition-opacity shrink-0">
    {[['up', onUp, disableUp, 'Monter'], ['down', onDown, disableDown, 'Descendre']].map(([dir, fn, dis, label]) => (
      <button key={dir} type="button" onClick={(e) => { e.stopPropagation(); fn(); }}
        disabled={dis} aria-label={label}
        className="p-0.5 rounded text-slate-300 dark:text-slate-600 hover:text-slate-600 dark:hover:text-slate-300 disabled:opacity-20 disabled:cursor-not-allowed transition-colors">
        {dir === 'up' ? <ArrowUp size={11} strokeWidth={2.5} /> : <ArrowDown size={11} strokeWidth={2.5} />}
      </button>
    ))}
  </div>
);

export default ReorderButtons;
import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown } from 'lucide-react';

// Dropdown de filtre/tri partagé par BooksTab et TrainingsTab.
// Extrait pour supprimer la duplication qui existait entre les deux fichiers.
const LearningDropdown = ({ value, onChange, options, icon: IconComp, prefix = '' }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handler = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const current = options.find(o => o.value === value) ?? options[0];

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer select-none ${
          open
            ? 'bg-purple-600 text-white border-purple-600 shadow-sm'
            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-purple-300 dark:hover:border-purple-500'
        }`}
      >
        {IconComp && <IconComp size={12} className={open ? 'text-white' : 'text-slate-400 dark:text-slate-500'} />}
        {prefix && <span className={`font-bold ${open ? 'text-purple-200' : 'text-slate-400 dark:text-slate-500'}`}>{prefix}</span>}
        <span className="max-w-28 truncate">{current.label}</span>
        {current.count !== undefined && (
          <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-full ${open ? 'bg-white/20 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'}`}>
            {current.count}
          </span>
        )}
        <ChevronDown size={13} className={`transition-transform duration-200 shrink-0 ${open ? 'rotate-180 text-white' : 'text-slate-400 dark:text-slate-500'}`} />
      </button>

      {open && (
        <div className="absolute top-full mt-1.5 left-0 z-50 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150 min-w-44">
          {options.map(opt => (
            <button
              key={opt.value}
              type="button"
              onClick={() => { onChange(opt.value); setOpen(false); }}
              className={`w-full flex items-center gap-2.5 px-4 py-2.5 text-xs font-bold text-left transition-colors cursor-pointer ${
                opt.value === value
                  ? 'bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {opt.icon && <span className="w-4 h-4 flex items-center justify-center shrink-0">{opt.icon}</span>}
              <span className="flex-1">{opt.label}</span>
              {opt.count !== undefined && (
                <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-full shrink-0 ${
                  opt.value === value
                    ? 'bg-purple-100 dark:bg-purple-800/40 text-purple-600 dark:text-purple-300'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500'
                }`}>{opt.count}</span>
              )}
              {opt.value === value && (
                <span className="w-1.5 h-1.5 rounded-full bg-purple-500 shrink-0" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default LearningDropdown;

// ── src/components/shared/DatePicker.jsx ────────────────────────────────────
// Composant DatePicker partagé entre AddModal et EditModal.
// Props :
//   value      : string ISO (ex: '2026-03-17') ou ''
//   onChange   : (isoString) => void
//   allowPast  : boolean (default false) — autorise la sélection de dates passées

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react';

const MONTHS_FR = ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];
const DAYS_FR   = ['L','M','M','J','V','S','D'];
const SHORTCUTS = [
  { label: "Aujourd'hui", days: 0 },
  { label: 'Demain',      days: 1 },
  { label: '+1 sem.',     days: 7 },
  { label: '+1 mois',     days: 30 },
];

const DatePicker = ({ value, onChange, allowPast = false }) => {
  const today = useMemo(() => {
    const d = new Date(); d.setHours(0,0,0,0); return d;
  }, []);

  const selected = value ? new Date(value + 'T00:00:00') : null;

  const [display, setDisplay] = useState(() => {
    const base = selected ?? today;
    return { y: base.getFullYear(), m: base.getMonth() };
  });
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  // Synchronise display quand value change depuis le parent
  useEffect(() => {
    if (selected) setDisplay({ y: selected.getFullYear(), m: selected.getMonth() });
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps

  // Fermeture au clic extérieur
  useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  const prevMonth = () => setDisplay(d => d.m === 0 ? { y: d.y-1, m: 11 } : { y: d.y, m: d.m-1 });
  const nextMonth = () => setDisplay(d => d.m === 11 ? { y: d.y+1, m: 0  } : { y: d.y, m: d.m+1 });

  const padding     = (() => { const f = new Date(display.y, display.m, 1).getDay(); return f === 0 ? 6 : f - 1; })();
  const daysInMonth = new Date(display.y, display.m + 1, 0).getDate();
  const toISO       = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;

  const handleShortcut = (days) => {
    const d = new Date(today); d.setDate(d.getDate() + days);
    onChange(toISO(d)); setDisplay({ y: d.getFullYear(), m: d.getMonth() }); setOpen(false);
  };
  const handleDay   = (day) => { onChange(toISO(new Date(display.y, display.m, day))); setOpen(false); };
  const handleClear = ()     => { onChange(''); };

  const isPast     = day => !allowPast && new Date(display.y, display.m, day) < today;
  const isToday    = day => new Date(display.y, display.m, day).getTime() === today.getTime();
  const isSelected = day => selected && new Date(display.y, display.m, day).getTime() === selected.getTime();

  const displayLabel = selected
    ? selected.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'long' })
    : 'Choisir une date...';

  return (
    <div className="relative" ref={wrapRef}>

      {/* Trigger + bouton effacer */}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setOpen(o => !o)}
          aria-expanded={open}
          aria-label="Ouvrir le calendrier"
          className={'flex-1 flex items-center gap-2 px-3 py-2.5 rounded-xl border text-sm transition-all ' + (
            open
              ? 'border-amber-300 ring-2 ring-amber-100 bg-white dark:bg-slate-800 dark:border-amber-700 dark:ring-amber-900/50'
              : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 hover:border-amber-200'
          )}
        >
          <Calendar size={14} className={selected ? 'text-amber-500' : 'text-slate-400'} aria-hidden="true" />
          <span className={'flex-1 text-left text-sm ' + (selected ? 'text-slate-800 dark:text-slate-100 font-semibold' : 'text-slate-400')}>
            {displayLabel}
          </span>
        </button>
        {selected && (
          <button
            type="button"
            onClick={handleClear}
            aria-label="Effacer la date"
            className="px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-400 hover:text-rose-500 hover:border-rose-200 transition-all"
          >
            <X size={14} aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Raccourcis rapides */}
      <div className="flex gap-1.5 flex-wrap mt-2">
        {SHORTCUTS.map(s => (
          <button key={s.label} type="button" onClick={() => handleShortcut(s.days)}
            className="px-2.5 py-1 text-[11px] font-bold bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 rounded-lg hover:bg-amber-100 dark:hover:bg-amber-900/40 transition-colors border border-amber-100 dark:border-amber-800/50">
            {s.label}
          </button>
        ))}
      </div>

      {/* Calendrier inline */}
      {open && (
        <div className="absolute top-[calc(100%+6px)] left-0 right-0 z-50 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800">
            <button type="button" onClick={prevMonth} aria-label="Mois précédent"
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 transition-colors">
              <ChevronLeft size={14} aria-hidden="true" />
            </button>
            <span className="text-xs font-black text-slate-700 dark:text-slate-200">
              {MONTHS_FR[display.m]} {display.y}
            </span>
            <button type="button" onClick={nextMonth} aria-label="Mois suivant"
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 transition-colors">
              <ChevronRight size={14} aria-hidden="true" />
            </button>
          </div>
          <div className="px-3 pb-3 pt-1">
            <div className="grid grid-cols-7 mb-1">
              {DAYS_FR.map((d, i) => (
                <div key={i} className="text-center text-[9px] font-black text-slate-400 py-0.5">{d}</div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-y-0.5">
              {Array.from({ length: padding }).map((_, i) => <div key={'p'+i} />)}
              {Array.from({ length: daysInMonth }, (_, i) => i+1).map(day => (
                <button
                  key={day}
                  type="button"
                  disabled={isPast(day)}
                  onClick={() => !isPast(day) && handleDay(day)}
                  className={'w-full aspect-square flex items-center justify-center rounded-lg text-xs font-bold transition-all ' + (
                    isSelected(day) ? 'bg-amber-500 text-white shadow-sm' :
                    isToday(day)    ? 'bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 ring-1 ring-amber-300' :
                    isPast(day)     ? 'text-slate-300 dark:text-slate-600 cursor-not-allowed' :
                                      'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  )}
                >
                  {day}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DatePicker;
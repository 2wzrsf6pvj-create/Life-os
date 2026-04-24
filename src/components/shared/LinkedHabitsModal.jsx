import React, { useState, useEffect, useMemo } from 'react';
import { X, Zap, Check, Flame, Search } from 'lucide-react';
import { useLocalStorage } from '../../hooks/useLocalStorage';

// Palettes de couleurs par module appelant (propagées via prop `accent`).
const ACCENT = {
  purple: {
    text:   'text-purple-600 dark:text-purple-400',
    border: 'border-purple-400 dark:border-purple-600',
    bg:     'bg-purple-50 dark:bg-purple-900/20',
    check:  'border-purple-500 bg-purple-500',
    ring:   'focus:ring-purple-100 dark:focus:ring-purple-900/20',
    button: 'bg-purple-600 hover:bg-purple-700',
  },
  blue: {
    text:   'text-blue-600 dark:text-blue-400',
    border: 'border-blue-400 dark:border-blue-600',
    bg:     'bg-blue-50 dark:bg-blue-900/20',
    check:  'border-blue-500 bg-blue-500',
    ring:   'focus:ring-blue-100 dark:focus:ring-blue-900/20',
    button: 'bg-blue-600 hover:bg-blue-700',
  },
};

const TIME_EMOJI = {
  Matin: '🌅',
  Midi:  '🌞',
  Soir:  '🌙',
  Anti:  '🚫',
};

/**
 * LinkedHabitsModal — lie des habitudes du module Discipline à un élément
 * (facette Skills ou chapitre Knowledge). Partagé entre les deux modules.
 *
 * Props :
 *   isOpen, onClose, onSave(ids[])
 *   selectedHabitIds: string[]   IDs déjà liés (initial state)
 *   itemLabel: string             Label affiché dans le header pour le contexte
 *   accent: 'purple' | 'blue'     Palette du module appelant
 */
const LinkedHabitsModal = ({
  isOpen, onClose, onSave,
  selectedHabitIds = [], itemLabel = '', accent = 'blue',
}) => {
  const [habits] = useLocalStorage('life_os_habits_v5', []);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(new Set());

  const palette = ACCENT[accent] ?? ACCENT.blue;

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    setSelected(new Set(selectedHabitIds));

    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isOpen, onClose, selectedHabitIds]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return habits;
    return habits.filter((h) => (h.label || '').toLowerCase().includes(q));
  }, [habits, query]);

  if (!isOpen) return null;

  const toggle = (habitId) => {
    setSelected((prev) => {
      const next = new Set(prev);
      // Les IDs legacy peuvent être numériques → on normalise en string pour la comparaison
      const key = String(habitId);
      if (next.has(key) || next.has(habitId)) {
        next.delete(key);
        next.delete(habitId);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  const isSelected = (habitId) => selected.has(String(habitId)) || selected.has(habitId);

  const handleSave = () => {
    onSave(Array.from(selected));
    onClose();
  };

  const hasHabits = habits.length > 0;
  const selectedCount = selected.size;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-900/40 dark:bg-slate-950/80 backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-2xl shadow-2xl relative z-10 overflow-hidden animate-in fade-in zoom-in-95 duration-200 max-h-[80vh] flex flex-col border border-transparent dark:border-slate-800">

        {/* Header */}
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 shrink-0">
          <div className="flex justify-between items-start mb-3">
            <div>
              <h3 className="font-bold text-lg text-slate-800 dark:text-white flex items-center gap-2">
                <Zap size={18} className={palette.text} />
                Habitudes liées
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {itemLabel
                  ? <>Pour <span className={`font-bold ${palette.text}`}>{itemLabel}</span></>
                  : 'Sélectionne les habitudes qui soutiennent cet élément.'}
              </p>
            </div>
            <button
              type="button" onClick={onClose} aria-label="Fermer"
              className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500"
            >
              <X size={18} />
            </button>
          </div>

          {hasHabits && (
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <input
                autoFocus
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filtrer les habitudes..."
                className={`w-full pl-9 pr-4 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:border-slate-400 ${palette.ring} text-slate-800 dark:text-slate-200 placeholder:text-slate-400`}
              />
            </div>
          )}
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto flex-1 space-y-2">
          {!hasHabits ? (
            <div className="text-center py-10">
              <Zap size={32} className="text-slate-300 dark:text-slate-600 mx-auto mb-3" />
              <p className="text-sm font-bold text-slate-500 dark:text-slate-400">
                Aucune habitude dans Discipline
              </p>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 max-w-xs mx-auto">
                Crée d'abord une habitude quotidienne dans le module <strong>Discipline</strong>.
              </p>
            </div>
          ) : filtered.length === 0 ? (
            <p className="text-xs text-slate-400 dark:text-slate-500 text-center py-8">
              Aucune habitude ne correspond à «&nbsp;{query}&nbsp;».
            </p>
          ) : (
            filtered.map((habit) => {
              const checked = isSelected(habit.id);
              const streak = habit.streak || 0;
              return (
                <button
                  key={habit.id}
                  type="button"
                  onClick={() => toggle(habit.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border text-left transition-all ${
                    checked
                      ? `${palette.border} ${palette.bg}`
                      : 'border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-800/50 hover:border-slate-300 dark:hover:border-slate-600'
                  }`}
                >
                  <div className={`shrink-0 w-4 h-4 rounded border-2 flex items-center justify-center transition-all ${
                    checked
                      ? `${palette.check} text-white`
                      : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900'
                  }`}>
                    {checked && <Check size={10} strokeWidth={3.5} />}
                  </div>

                  <span className="shrink-0 text-base leading-none" aria-hidden="true">
                    {TIME_EMOJI[habit.time] ?? '🔄'}
                  </span>

                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-bold text-slate-800 dark:text-slate-200 truncate">
                      {habit.label}
                    </div>
                    <div className="text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-wide">
                      {habit.time}
                    </div>
                  </div>

                  {streak > 0 && (
                    <span className="shrink-0 text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-orange-100 dark:bg-orange-900/40 text-orange-600 dark:text-orange-400 flex items-center gap-0.5">
                      <Flame size={9} strokeWidth={2.5} />
                      {streak}j
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 flex items-center justify-between gap-3 shrink-0">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
            {selectedCount} habitude{selectedCount > 1 ? 's' : ''} liée{selectedCount > 1 ? 's' : ''}
          </span>

          <div className="flex gap-2">
            <button
              type="button" onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              Annuler
            </button>
            <button
              type="button" onClick={handleSave}
              className={`px-4 py-2 text-xs font-bold text-white rounded-lg transition-colors shadow-sm ${palette.button}`}
            >
              Enregistrer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LinkedHabitsModal;

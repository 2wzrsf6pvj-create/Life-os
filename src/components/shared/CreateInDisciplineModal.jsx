import React, { useEffect, useState } from 'react';
import { X, Target, Zap, CheckCircle2 } from 'lucide-react';
import { useLocalStorage } from '../../hooks/useLocalStorage';

const ACCENT = {
  purple: { bg: 'bg-purple-600', hover: 'hover:bg-purple-700', text: 'text-purple-600 dark:text-purple-400', ring: 'focus:ring-purple-100 dark:focus:ring-purple-900/30' },
  blue:   { bg: 'bg-blue-600',   hover: 'hover:bg-blue-700',   text: 'text-blue-600 dark:text-blue-400',     ring: 'focus:ring-blue-100 dark:focus:ring-blue-900/30' },
};

const HABIT_TIMES = [
  { id: 'Matin', emoji: '🌅', label: 'Matin' },
  { id: 'Midi',  emoji: '🌞', label: 'Midi'  },
  { id: 'Soir',  emoji: '🌙', label: 'Soir'  },
  { id: 'Anti',  emoji: '🚫', label: 'Anti'  }, // non-négociables
];

/**
 * CreateInDisciplineModal — crée une habitude ou un objectif directement
 * depuis une facette/chapitre. Ferme la boucle Skills/Knowledge → Discipline.
 *
 * Props :
 *   isOpen, onClose
 *   itemLabel         label de la facette/chapitre (pré-remplit le formulaire)
 *   accent: 'purple'|'blue'
 *   onHabitCreated(habitId)   callback avec l'ID de l'habit créée
 *                             (utilisé pour l'auto-link côté Skills/Knowledge)
 *   onGoalCreated(goalId)     idem pour les objectifs
 */
const CreateInDisciplineModal = ({
  isOpen, onClose,
  itemLabel = '',
  accent = 'purple',
  onHabitCreated, onGoalCreated,
}) => {
  const palette = ACCENT[accent] ?? ACCENT.purple;

  const [mode, setMode] = useState('habit'); // 'habit' | 'goal'

  // Habit state
  const [habitLabel, setHabitLabel] = useState('');
  const [habitTime, setHabitTime]   = useState('Matin');

  // Goal state
  const [goalLabel, setGoalLabel]   = useState('');
  const [targetValue, setTargetValue] = useState('');
  const [unit, setUnit]             = useState('%');
  const [deadline, setDeadline]     = useState('');

  // Stockage Discipline (persistance via useLocalStorage — partagée avec DisciplineEngine)
  const [habits, setHabits] = useLocalStorage('life_os_habits_v5', []);
  const [goals, setGoals]   = useLocalStorage('life_os_goals_v7', []);

  // Pré-remplissage intelligent à l'ouverture
  useEffect(() => {
    if (!isOpen) return;
    // Pour l'habit : "Pratiquer X" si le label est un nom, sinon tel quel
    setHabitLabel(itemLabel);
    setHabitTime('Matin');
    // Pour le goal : "Maîtriser X"
    setGoalLabel(itemLabel ? `Maîtriser ${itemLabel}` : '');
    setTargetValue('100');
    setUnit('%');
    setDeadline('');
    setMode('habit');

    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isOpen, itemLabel, onClose]);

  if (!isOpen) return null;

  const canSubmitHabit = !!habitLabel.trim();
  const canSubmitGoal  = !!goalLabel.trim();

  const handleCreateHabit = () => {
    if (!canSubmitHabit) return;
    const id = Date.now();
    const habit = {
      id,
      label: habitLabel.trim(),
      time: habitTime,
      done: false,
      streak: 0,
      lastCompletedDate: null,
    };
    setHabits((prev) => [...prev, habit]);
    onHabitCreated?.(id);
    onClose();
  };

  const handleCreateGoal = () => {
    if (!canSubmitGoal) return;
    const id = Date.now();
    const goal = {
      id,
      type: 'metric',
      label: goalLabel.trim(),
      anchor: '',
      iconKey: 'target',
      archived: false,
      archiveReason: null,
      metric: {
        startValue: 0,
        current: 0,
        targetValue: Number(targetValue) || 100,
        unit: unit.trim() || '%',
        deadline: deadline || '',
      },
    };
    setGoals((prev) => [...prev, goal]);
    onGoalCreated?.(id);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-900/40 dark:bg-slate-950/80 backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-2xl shadow-2xl relative z-10 overflow-hidden animate-in fade-in zoom-in-95 duration-200 border border-transparent dark:border-slate-800">

        {/* Header */}
        <div className="p-5 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-start justify-between mb-3">
            <div>
              <h3 className="font-bold text-lg text-slate-800 dark:text-white">
                Créer dans Discipline
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Pour soutenir <span className={`font-bold ${palette.text}`}>{itemLabel}</span>
              </p>
            </div>
            <button
              type="button" onClick={onClose} aria-label="Fermer"
              className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500"
            >
              <X size={18} />
            </button>
          </div>

          {/* Tabs */}
          <div className="flex gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            <button
              type="button" onClick={() => setMode('habit')}
              className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs font-black uppercase tracking-wide rounded-md transition-all ${
                mode === 'habit'
                  ? 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
              }`}
            >
              <Zap size={12} />
              Habitude quotidienne
            </button>
            <button
              type="button" onClick={() => setMode('goal')}
              className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs font-black uppercase tracking-wide rounded-md transition-all ${
                mode === 'goal'
                  ? 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
              }`}
            >
              <Target size={12} />
              Objectif long-terme
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {mode === 'habit' ? (
            <>
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-1.5 block">
                  Intitulé de l'habitude
                </label>
                <input
                  type="text" autoFocus value={habitLabel}
                  onChange={(e) => setHabitLabel(e.target.value)}
                  placeholder="Méditer 10 min, Lire 20 pages..."
                  className={`w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg outline-none focus:ring-2 ${palette.ring} text-slate-800 dark:text-white placeholder:text-slate-400 transition-colors`}
                />
              </div>

              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-1.5 block">
                  Créneau
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {HABIT_TIMES.map((t) => (
                    <button
                      key={t.id} type="button"
                      onClick={() => setHabitTime(t.id)}
                      className={`py-2 text-xs font-bold rounded-lg border transition-all flex flex-col items-center gap-0.5 ${
                        habitTime === t.id
                          ? 'border-slate-400 dark:border-slate-500 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 text-slate-500 hover:border-slate-300'
                      }`}
                    >
                      <span className="text-base leading-none" aria-hidden="true">{t.emoji}</span>
                      <span className="text-[9px]">{t.label}</span>
                    </button>
                  ))}
                </div>
                <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1.5">
                  <strong>Anti</strong> = habitude à <em>éviter</em> (ex: "pas d'écrans après 22h").
                </p>
              </div>
            </>
          ) : (
            <>
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-1.5 block">
                  Intitulé de l'objectif
                </label>
                <input
                  type="text" autoFocus value={goalLabel}
                  onChange={(e) => setGoalLabel(e.target.value)}
                  placeholder="Maîtriser Rust, Lire 12 livres..."
                  className={`w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg outline-none focus:ring-2 ${palette.ring} text-slate-800 dark:text-white placeholder:text-slate-400 transition-colors`}
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-1.5 block">
                    Cible
                  </label>
                  <input
                    type="number" value={targetValue} onChange={(e) => setTargetValue(e.target.value)}
                    placeholder="100"
                    className={`w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg outline-none focus:ring-2 ${palette.ring} text-slate-800 dark:text-white`}
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-1.5 block">
                    Unité
                  </label>
                  <input
                    type="text" value={unit} onChange={(e) => setUnit(e.target.value)}
                    placeholder="%, pages, €..."
                    className={`w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg outline-none focus:ring-2 ${palette.ring} text-slate-800 dark:text-white placeholder:text-slate-400`}
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-1.5 block">
                  Échéance (optionnelle)
                </label>
                <input
                  type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)}
                  className={`w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg outline-none focus:ring-2 ${palette.ring} text-slate-800 dark:text-white`}
                />
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 flex gap-2 justify-end">
          <button
            type="button" onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={mode === 'habit' ? handleCreateHabit : handleCreateGoal}
            disabled={mode === 'habit' ? !canSubmitHabit : !canSubmitGoal}
            className={`px-4 py-2 text-xs font-bold text-white rounded-lg transition-colors shadow-sm flex items-center gap-2 ${palette.bg} ${palette.hover} disabled:opacity-40 disabled:cursor-not-allowed`}
          >
            <CheckCircle2 size={14} />
            {mode === 'habit' ? "Créer l'habitude" : "Créer l'objectif"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CreateInDisciplineModal;

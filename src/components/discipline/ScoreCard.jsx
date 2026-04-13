import React from 'react';
import { Flame } from 'lucide-react';

const ScoreCard = ({ progress, completedCount, totalHabits }) => {
  // FIX — guard division par zéro : 0 habitude → état vide guidant
  const hasHabits = totalHabits > 0;

  return (
    <div className="bg-slate-900 dark:bg-slate-950 rounded-3xl p-6 text-white shadow-xl shadow-slate-200/60 dark:shadow-slate-900/80 relative overflow-hidden group transition-colors duration-300">
      <div className="absolute top-0 right-0 w-48 h-48 bg-indigo-500 opacity-10 rounded-full -mr-10 -mt-10 blur-3xl group-hover:opacity-20 transition-opacity duration-700" />

      <div className="relative z-10">
        <div className="flex justify-between items-start mb-4">
          <div>
            <div className="text-slate-400 font-bold uppercase tracking-widest text-[10px] mb-1">
              Score du jour
            </div>
            <div className="text-5xl font-black tracking-tighter">{progress}%</div>
          </div>
          <div className="p-3 bg-white/5 rounded-2xl backdrop-blur-sm border border-white/10 shadow-[0_0_15px_rgba(99,102,241,0.15)]">
            <Flame size={26} strokeWidth={1.5} className="text-indigo-400 fill-indigo-500/30 drop-shadow-[0_0_8px_rgba(129,140,248,0.5)]" aria-hidden="true" />
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex justify-between text-xs text-slate-400 font-medium">
            <span>Progression</span>
            {hasHabits ? (
              <span>{completedCount}/{totalHabits}</span>
            ) : (
              <span className="italic opacity-60">Aucune habitude</span>
            )}
          </div>

          <div className="h-2 w-full bg-slate-800 dark:bg-slate-700/60 rounded-full overflow-hidden shadow-inner transition-colors duration-300">
            {hasHabits ? (
              <div
                className="h-full bg-gradient-to-r from-indigo-600 to-indigo-400 transition-all duration-1000 ease-out relative"
                style={{ width: `${progress}%` }}
                role="progressbar"
                aria-valuenow={progress}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Progression du jour"
              >
                <div className="absolute top-0 right-0 bottom-0 w-8 bg-gradient-to-r from-transparent to-white/20" />
              </div>
            ) : (
              <div className="h-full w-full rounded-full bg-slate-700/30" />
            )}
          </div>

          {!hasHabits && (
            <p className="text-[11px] text-slate-500 italic leading-snug">
              Configurez vos habitudes dans l'onglet Systèmes pour commencer le suivi.
            </p>
          )}

          <p className="text-[11px] text-slate-400 italic mt-2 opacity-80 font-serif">
            "La consistance bat l'intensité."
          </p>
        </div>
      </div>
    </div>
  );
};

export default ScoreCard;
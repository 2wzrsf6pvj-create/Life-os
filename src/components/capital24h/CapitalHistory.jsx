import React, { useState } from 'react';
import { CalendarDays, ChevronDown, ChevronUp, Clock, History } from 'lucide-react';
import { timeToMinutes, calculateHours } from '../../utils/capitalHelpers';

// ── Classes statiques couleur barre gauche (purge-safe) ──────────
const BAR_COLORS = {
  slate:   'bg-slate-500',   red:     'bg-red-500',
  orange:  'bg-orange-500',  amber:   'bg-amber-500',
  emerald: 'bg-emerald-500', teal:    'bg-teal-500',
  blue:    'bg-blue-500',    indigo:  'bg-indigo-500',
  purple:  'bg-purple-500',  rose:    'bg-rose-500',
  green:   'bg-green-500',   pink:    'bg-pink-500',
};

const CapitalHistory = ({ history }) => {
  const [expandedDay, setExpandedDay] = useState(null);

  if (!history || history.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-12 bg-white dark:bg-slate-900/50 rounded-[2.5rem] border border-slate-200 dark:border-slate-800 shadow-sm animate-in fade-in zoom-in-95 duration-500 transition-colors">
        <div className="w-20 h-20 bg-slate-50 dark:bg-slate-800 rounded-full flex items-center justify-center mb-6">
          <History size={32} className="text-slate-300 dark:text-slate-600" />
        </div>
        <h3 className="text-xl font-black text-slate-800 dark:text-slate-100">Aucun historique</h3>
        <p className="text-sm font-bold text-slate-400 dark:text-slate-500 mt-2 text-center max-w-sm">
          Clôturez votre première journée depuis l'onglet "Bilan" pour voir apparaître vos statistiques temporelles ici.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-in fade-in duration-500">
      {history.map((day, index) => {
        const isExpanded  = expandedDay === index;
        const sortedBlocks = [...day.blocks].sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

        return (
          <div key={index} className="bg-white dark:bg-slate-900/80 rounded-[2rem] border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden transition-all hover:border-indigo-200 dark:hover:border-indigo-500/50 hover:shadow-md">
            <button
              type="button"
              onClick={() => setExpandedDay(isExpanded ? null : index)}
              className="w-full p-6 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors focus:outline-none"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                  <CalendarDays size={20} />
                </div>
                <div className="text-left">
                  <h4 className="text-lg font-black text-slate-800 dark:text-slate-100 capitalize">{day.dateStr}</h4>
                  <p className="text-xs font-bold text-slate-400 dark:text-slate-500 mt-0.5">{day.blocks.length} blocs enregistrés</p>
                </div>
              </div>
              <div className={`p-2 rounded-full transition-colors ${isExpanded ? 'bg-indigo-100 dark:bg-indigo-500 text-indigo-600 dark:text-white' : 'text-slate-400 bg-slate-50 dark:bg-slate-800'}`}>
                {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
              </div>
            </button>

            {isExpanded && (
              <div className="p-6 pt-0 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 animate-in slide-in-from-top-2">
                <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-3">
                  {sortedBlocks.map(block => {
                    // ✅ classe statique via BAR_COLORS
                    const colorKey  = block.type === 'sport' ? 'red' : (block.color || 'slate');
                    const barColor  = BAR_COLORS[colorKey] ?? BAR_COLORS.slate;
                    return (
                      <div key={block.id}
                        className="flex items-center gap-4 p-3 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-xl shadow-sm hover:border-slate-300 dark:hover:border-slate-700 transition-colors">
                        <div className={`w-1.5 h-10 rounded-full ${barColor} opacity-80 shrink-0`} />
                        <div className="flex-1 min-w-0">
                          <h5 className="text-sm font-bold text-slate-800 dark:text-slate-200 truncate">{block.title}</h5>
                          <div className="flex items-center gap-1.5 mt-1">
                            <Clock size={12} className="text-slate-400 dark:text-slate-500" />
                            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                              {block.startTime} – {block.endTime} ({calculateHours(block.startTime, block.endTime)}h)
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default CapitalHistory;
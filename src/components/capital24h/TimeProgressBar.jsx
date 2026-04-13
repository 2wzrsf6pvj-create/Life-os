import React from 'react';
import { Hourglass, Dumbbell, Coffee, Calendar } from 'lucide-react';

// ── Couleurs statiques (purge-safe) + green/pink ajoutés ─────────
const BG_COLORS = {
  slate:   'bg-slate-500',   red:     'bg-red-500',
  orange:  'bg-orange-500',  amber:   'bg-amber-500',
  emerald: 'bg-emerald-500', teal:    'bg-teal-500',
  blue:    'bg-blue-500',    indigo:  'bg-indigo-500',
  purple:  'bg-purple-500',  rose:    'bg-rose-500',
  green:   'bg-green-500',   pink:    'bg-pink-500',
};

const TimeProgressBar = ({
  hoursLeft,
  minutesLeft,
  percentagePassed,
  selectedDay,
  todayName,
  isTodayView,
  isRestDay,
  todaysWorkout,
  blocks,
  // calculateHours — retiré (prop morte, non utilisée ici)
  timeToMinutes,
  setEditingBlock,
}) => {
  return (
    <div className="bg-slate-900 dark:bg-slate-950 rounded-[2.5rem] p-8 md:p-10 text-white shadow-2xl dark:shadow-black/40 relative overflow-hidden mb-8 border border-slate-800 dark:border-slate-800/50 transition-colors duration-500">

      <div className="absolute top-0 right-0 w-64 h-64 bg-slate-800 dark:bg-indigo-900/20 rounded-full blur-[80px] -translate-y-1/2 translate-x-1/4 opacity-50 transition-colors duration-500" />

      <div className="flex flex-col md:flex-row justify-between items-center gap-8 relative z-10">
        <div>
          {isTodayView ? (
            <>
              <div className="flex items-center gap-2 mb-2 text-slate-400 font-bold uppercase tracking-widest text-xs">
                <Hourglass size={14} className="animate-pulse" /> Temps restant aujourd'hui
              </div>
              <div className="text-6xl md:text-7xl font-black tracking-tighter">
                {hoursLeft}<span className="text-slate-500">h</span> {minutesLeft}<span className="text-slate-500">m</span>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2 mb-2 text-slate-400 font-bold uppercase tracking-widest text-xs">
                <Calendar size={14} /> Mode Aperçu / Planification
              </div>
              <div className="text-5xl md:text-6xl font-black tracking-tighter text-slate-100 capitalize">
                {selectedDay}
              </div>
            </>
          )}
        </div>

        <div className="w-full md:w-1/3 text-right">
          <div className="text-sm font-bold text-slate-300 mb-2">
            Gabarit du <span className="text-white capitalize">{selectedDay}</span>
          </div>
          {!isRestDay ? (
            <div className="inline-flex items-center gap-2 bg-red-500/20 text-red-400 px-4 py-2 rounded-xl border border-red-500/30 font-bold text-sm">
              <Dumbbell size={16} /> Prévu : {todaysWorkout?.focus || 'Aucun focus'}
            </div>
          ) : (
            <div className="inline-flex items-center gap-2 bg-teal-500/20 text-teal-400 px-4 py-2 rounded-xl border border-teal-500/30 font-bold text-sm">
              <Coffee size={16} /> Jour de Repos (Récupération)
            </div>
          )}
        </div>
      </div>

      {/* ── Ligne du temps ── */}
      <div className="mt-10">
        <div className="flex justify-between text-[10px] font-bold text-slate-500 mb-2 px-1">
          <span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>23:59</span>
        </div>
        <div className="h-5 w-full bg-slate-800 dark:bg-slate-900 rounded-full flex relative shadow-inner transition-colors duration-500">
          <div className="absolute top-0 bottom-0 left-1/4 w-px bg-slate-700/50 z-0" />
          <div className="absolute top-0 bottom-0 left-1/2 w-px bg-slate-700/50 z-0" />
          <div className="absolute top-0 bottom-0 left-3/4 w-px bg-slate-700/50 z-0" />

          {isTodayView && (
            <div
              className="absolute -top-1 -bottom-1 w-1.5 bg-white z-30 shadow-[0_0_12px_rgba(255,255,255,0.8)] rounded-full transition-all duration-1000 -translate-x-1/2"
              style={{ left: `${percentagePassed}%` }}
            />
          )}

          {blocks.map(block => {
            const startMin   = timeToMinutes(block.startTime);
            const endMin     = timeToMinutes(block.endTime);
            const colorKey   = block.type === 'sport' ? (isRestDay ? 'teal' : 'red') : block.color;
            const bgColor    = BG_COLORS[colorKey] ?? BG_COLORS.slate;
            const base       = `absolute top-0 bottom-0 ${bgColor} opacity-70 hover:opacity-100 cursor-pointer hover:scale-y-125 hover:z-20 transition-all duration-200`;
            const tooltip    = `${block.title} (${block.startTime} - ${block.endTime})`;

            if (startMin < endMin) {
              const width = ((endMin - startMin) / 1440) * 100;
              const left  = (startMin / 1440) * 100;
              let rounded = 'rounded-none';
              if (startMin === 0 && endMin === 1440) rounded = 'rounded-full';
              else if (startMin === 0) rounded = 'rounded-l-full';
              else if (endMin === 1440) rounded = 'rounded-r-full';
              return (
                <div key={block.id}
                  onClick={() => setEditingBlock(block)}
                  style={{ left: `${left}%`, width: `calc(${width}% + 1px)` }}
                  className={`${base} ${rounded}`}
                  title={tooltip}
                />
              );
            }
            // Bloc nuit (traverse minuit)
            const w1 = ((1440 - startMin) / 1440) * 100;
            const l1 = (startMin / 1440) * 100;
            const w2 = (endMin / 1440) * 100;
            return (
              <React.Fragment key={block.id}>
                <div onClick={() => setEditingBlock(block)} style={{ left: `${l1}%`, width: `calc(${w1}% + 1px)` }} className={`${base} rounded-r-full`} title={tooltip} />
                <div onClick={() => setEditingBlock(block)} style={{ left: '0%', width: `calc(${w2}% + 1px)` }} className={`${base} rounded-l-full`} title={tooltip} />
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default TimeProgressBar;
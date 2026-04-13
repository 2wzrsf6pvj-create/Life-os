import React, { useRef, useState, useMemo } from 'react';
import {
  toIso, weekdayMon, eventMatchesDate, getSpanPos,
  isMultiDay, getCat, FR_DAYS_SHORT,
} from './calendarHelpers';

const CELL_H = 'min-h-[90px]';

// ── Style tâche vs événement ─────────────────────────────────────────────────
// Les tâches ont un fond hachuré, une icône ✓ et une bordure en pointillés
const getEventStyle = (ev, cat) => {
  if (!ev._isTask) return { pill: cat.pill, border: `border ${cat.border}`, dot: cat.dot };
  return {
    // Fond légèrement plus transparent + bordure pointillée
    pill  : `${cat.pill} opacity-85`,
    border: `border border-dashed ${cat.border}`,
    dot   : cat.dot,
  };
};

const CalendarMonthView = ({ year, month, events, today, onDayClick, onEventClick, onDrop }) => {
  const firstDay    = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const startOffset = weekdayMon(firstDay);

  const cells = useMemo(() => {
    const c = [];
    for (let i = 0; i < startOffset; i++) c.push(null);
    for (let d = 1; d <= daysInMonth; d++) c.push(d);
    while (c.length % 7 !== 0) c.push(null);
    return c;
  }, [year, month, startOffset, daysInMonth]);

  const eventsByIso = useMemo(() => {
    const map = {};
    cells.forEach(day => {
      if (!day) return;
      const iso = toIso(year, month, day);
      map[iso] = events.filter(ev => eventMatchesDate(ev, iso));
    });
    return map;
  }, [cells, events, year, month]);

  const dragId  = useRef(null);
  const [overIso, setOverIso] = useState(null);

  const handleDragStart = (e, evId) => {
    dragId.current = evId;
    e.dataTransfer.effectAllowed = 'move';
  };
  const handleDragOver = (e, iso) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (overIso !== iso) setOverIso(iso);
  };
  const handleDragLeave = () => setOverIso(null);
  const handleDrop = (e, iso) => {
    e.preventDefault();
    if (dragId.current) { onDrop(dragId.current, iso); }
    dragId.current = null;
    setOverIso(null);
  };
  const handleDragEnd = () => { dragId.current = null; setOverIso(null); };

  const todayY = today.getFullYear();
  const todayM = today.getMonth();
  const todayD = today.getDate();
  const todayMidnight = new Date(todayY, todayM, todayD);

  return (
    <div>
      {/* ── En-têtes ── */}
      <div className="grid grid-cols-7 border-b border-slate-100 dark:border-slate-800">
        {FR_DAYS_SHORT.map((d, i) => (
          <div key={`${d}-${i}`}
            className={`text-center text-[10px] font-black uppercase tracking-widest py-2.5 select-none ${
              i >= 5 ? 'text-indigo-400 dark:text-indigo-500' : 'text-slate-400 dark:text-slate-500'
            }`}>
            {d}
          </div>
        ))}
      </div>

      {/* ── Légende ── */}
      <div className="flex items-center gap-4 px-3 py-1.5 border-b border-slate-50 dark:border-slate-800/50 bg-slate-50/40 dark:bg-slate-900/20">
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-indigo-100 dark:bg-indigo-500/20 border border-indigo-200 dark:border-indigo-500/40" />
          <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">Événement</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-amber-50 dark:bg-amber-900/20 border border-dashed border-amber-200 dark:border-amber-700/40" />
          <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">Tâche</span>
        </div>
      </div>

      {/* ── Grille ── */}
      <div className="grid grid-cols-7">
        {cells.map((day, i) => {
          if (!day) return (
            <div key={`empty-${i}`}
              className={`${CELL_H} border-b border-r border-slate-50 dark:border-slate-800/40 bg-slate-50/30 dark:bg-slate-900/30`} />
          );

          const iso        = toIso(year, month, day);
          const isToday    = todayY === year && todayM === month && todayD === day;
          const isPast     = new Date(year, month, day) < todayMidnight;
          const isWeekend  = (i % 7) >= 5;
          const isDragOver = overIso === iso;
          const dayEvents  = eventsByIso[iso] ?? [];
          const visible    = dayEvents.slice(0, 3);
          const overflow   = dayEvents.length - 3;

          return (
            <div key={iso}
              onClick={() => onDayClick(iso)}
              onDragOver={e => handleDragOver(e, iso)}
              onDragLeave={handleDragLeave}
              onDrop={e => handleDrop(e, iso)}
              className={`relative ${CELL_H} p-1.5 flex flex-col gap-0.5 cursor-pointer
                transition-colors duration-100 group
                border-b border-r border-slate-100 dark:border-slate-800/60
                ${isDragOver
                  ? 'bg-indigo-100/60 dark:bg-indigo-900/25 ring-2 ring-inset ring-indigo-300 dark:ring-indigo-700'
                  : isToday
                    ? 'bg-indigo-50/70 dark:bg-indigo-900/10'
                    : isPast
                      ? 'bg-slate-50/40 dark:bg-transparent hover:bg-slate-50 dark:hover:bg-slate-800/20'
                      : 'hover:bg-indigo-50/40 dark:hover:bg-indigo-900/10'
                }`}
            >
              {/* Numéro + bouton + */}
              <div className="flex items-start justify-between mb-0.5">
                <span className={`w-7 h-7 flex items-center justify-center rounded-full
                  text-xs font-black leading-none transition-colors select-none ${
                  isToday
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/30'
                    : isPast
                      ? 'text-slate-300 dark:text-slate-600'
                      : isWeekend
                        ? 'text-indigo-500 dark:text-indigo-400 group-hover:bg-indigo-100 dark:group-hover:bg-indigo-900/30'
                        : 'text-slate-700 dark:text-slate-200 group-hover:bg-slate-100 dark:group-hover:bg-slate-800'
                }`}>
                  {day}
                </span>
                <button
                  type="button"
                  onClick={e => { e.stopPropagation(); onDayClick(iso); }}
                  className="opacity-0 group-hover:opacity-100 w-5 h-5 flex items-center justify-center rounded-full bg-indigo-100 dark:bg-indigo-900/50 text-indigo-500 dark:text-indigo-400 transition-opacity text-xs font-black hover:bg-indigo-200 dark:hover:bg-indigo-800/60"
                  aria-label={`Ajouter un événement le ${day}`}
                >
                  +
                </button>
              </div>

              {/* ── Événements ── */}
              <div className="flex flex-col gap-0.5 overflow-hidden flex-1">
                {visible.map(ev => {
                  const cat     = getCat(ev.category);
                  const span    = getSpanPos(ev, iso);
                  const isStart = span === 'start' || span === null;
                  const isEnd   = span === 'end'   || span === null;
                  const style   = getEventStyle(ev, cat);

                  return (
                    <div
                      key={ev.id}
                      draggable={!isMultiDay(ev)}
                      onDragStart={e => { e.stopPropagation(); handleDragStart(e, ev.id); }}
                      onDragEnd={handleDragEnd}
                      onClick={e => { e.stopPropagation(); onEventClick(ev, iso); }}
                      className={`w-full flex items-center gap-1 text-[10px] font-bold
                        cursor-grab active:cursor-grabbing select-none
                        transition-all hover:brightness-95 active:opacity-50
                        ${style.pill} ${style.border} py-0.5
                        ${isStart && isEnd  ? 'rounded-md px-1.5' :
                          isStart           ? 'rounded-l-md rounded-r-none pl-1.5 pr-0.5 border-r-0' :
                          isEnd             ? 'rounded-r-md rounded-l-none pr-1.5 pl-0.5 border-l-0' :
                          'rounded-none px-0.5 border-x-0'
                        }`}
                    >
                      {isStart && (
                        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${style.dot}`} />
                      )}
                      {isStart && (
                        <span className="truncate flex items-center gap-0.5">
                          {/* Icône ✓ pour les tâches */}
                          {ev._isTask && <span className="shrink-0 text-[8px] opacity-70">✓</span>}
                          {ev.time ? `${ev.time} ` : ''}{ev.title}
                        </span>
                      )}
                    </div>
                  );
                })}

                {overflow > 0 && (
                  <button
                    type="button"
                    onClick={e => { e.stopPropagation(); onDayClick(iso); }}
                    className="text-left text-[9px] font-bold text-slate-400 dark:text-slate-500 hover:text-indigo-500 dark:hover:text-indigo-400 pl-1.5 transition-colors"
                  >
                    +{overflow} autre{overflow > 1 ? 's' : ''}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default CalendarMonthView;
import React, { useRef, useEffect, useState } from 'react';
import { Bell, Plus } from 'lucide-react';
import {
  toIso, pad, eventMatchesDate, getCat,
  FR_DAYS_LONG, FR_MONTHS, weekdayMon,
  computeDayLayout,
} from './calendarHelpers';

const SLOT_H     = 64;
const PX_PER_MIN = SLOT_H / 60;

const getBlockStyle = (ev, cat) => {
  if (!ev._isTask) return `${cat.pill} border ${cat.border}`;
  return `${cat.pill} border border-dashed ${cat.border} opacity-90`;
};

const CalendarDayView = ({ date, events, onSlotClick, onEventClick, onReschedule }) => {
  const hours     = Array.from({ length: 24 }, (_, i) => i);
  const now       = new Date();
  const iso       = toIso(date.getFullYear(), date.getMonth(), date.getDate());
  const isToday   = now.toDateString() === date.toDateString();
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      const h = isToday ? Math.max(0, now.getHours() - 1) : 7;
      scrollRef.current.scrollTop = h * SLOT_H;
    }
  }, [date]);

  const allDayEvs  = events.filter(ev => eventMatchesDate(ev, iso) && !ev.time);
  const timedEvs   = events.filter(ev => eventMatchesDate(ev, iso) && ev.time);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const layout     = computeDayLayout(timedEvs);

  const dragEv = useRef(null);
  const [dropH, setDropH] = useState(null);

  const handleDragStart = (e, ev) => {
    dragEv.current = ev;
    e.dataTransfer.effectAllowed = 'move';
    const ghost = document.createElement('div');
    ghost.style.cssText = 'position:absolute;top:-9999px;width:1px;height:1px;';
    document.body.appendChild(ghost);
    e.dataTransfer.setDragImage(ghost, 0, 0);
    setTimeout(() => document.body.removeChild(ghost), 0);
  };

  const handleSlotDragOver = (e, h) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dropH !== h) setDropH(h);
  };

  const handleSlotDrop = (e, h) => {
    e.preventDefault();
    if (!dragEv.current) { reset(); return; }
    const rect    = e.currentTarget.getBoundingClientRect();
    const relY    = e.clientY - rect.top;
    const mins    = Math.round((relY / SLOT_H) * 60 / 15) * 15;
    const newTime = `${pad(h)}:${pad(Math.min(mins, 59))}`;
    onReschedule?.(dragEv.current.id, iso, newTime);
    reset();
  };

  const reset = () => { dragEv.current = null; setDropH(null); };

  return (
    <div className="flex flex-col" style={{ height: '600px' }}>

      {/* ── Header ── */}
      <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0">
        <div className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
          {FR_DAYS_LONG[weekdayMon(date)]}
        </div>
        <div className={`text-2xl font-black mt-0.5 ${isToday ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-900 dark:text-white'}`}>
          {date.getDate()} {FR_MONTHS[date.getMonth()]}
        </div>
        {/* Légende inline */}
        <div className="flex items-center gap-3 mt-1.5">
          <div className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-indigo-100 dark:bg-indigo-500/20 border border-indigo-200 dark:border-indigo-500/40" />
            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Événement</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-amber-50 dark:bg-amber-900/20 border border-dashed border-amber-300 dark:border-amber-700/50" />
            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Tâche</span>
          </div>
        </div>
      </div>

      {/* ── All-day ── */}
      {allDayEvs.length > 0 && (
        <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/20 flex flex-wrap gap-1.5 shrink-0">
          <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest self-center mr-1">
            Toute la journée
          </span>
          {allDayEvs.map(ev => {
            const cat = getCat(ev.category);
            return (
              <div key={ev.id} onClick={() => onEventClick(ev)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer hover:brightness-95
                  ${getBlockStyle(ev, cat)}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${cat.dot}`} />
                {ev._isTask && <span className="text-[9px] opacity-70">✓</span>}
                {ev.title}
              </div>
            );
          })}
        </div>
      )}

      {/* ── Grille horaire ── */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto relative">

        {isToday && (
          <div className="absolute z-20 pointer-events-none left-14 right-0"
            style={{ top: `${nowMinutes * PX_PER_MIN}px` }}>
            <div className="flex items-center">
              <div className="w-2 h-2 rounded-full bg-red-500 -ml-1 shrink-0" />
              <div className="flex-1 h-px bg-red-500" />
            </div>
          </div>
        )}

        {hours.map(h => {
          const slotEvs    = timedEvs.filter(ev => parseInt(ev.time.split(':')[0]) === h);
          const isDragOver = dropH === h && !!dragEv.current;

          return (
            <div key={h}
              style={{ minHeight: `${SLOT_H}px` }}
              onClick={() => !dragEv.current && onSlotClick(iso, `${pad(h)}:00`)}
              onDragOver={e => handleSlotDragOver(e, h)}
              onDragLeave={() => setDropH(null)}
              onDrop={e => handleSlotDrop(e, h)}
              className={`flex border-b cursor-pointer group transition-colors
                border-slate-50 dark:border-slate-800/50
                ${isDragOver
                  ? 'bg-indigo-50/60 dark:bg-indigo-900/20'
                  : isToday
                    ? 'bg-indigo-50/10 dark:bg-indigo-900/5 hover:bg-indigo-50/30 dark:hover:bg-indigo-900/10'
                    : 'hover:bg-slate-50/60 dark:hover:bg-slate-800/20'
                }`}
            >
              <div className="w-14 shrink-0 text-[10px] font-bold text-slate-300 dark:text-slate-600 text-right pr-3 pt-1 select-none">
                {pad(h)}h
              </div>

              <div className="flex-1 relative border-l border-slate-100 dark:border-slate-800/60 py-0.5">
                {isDragOver && (
                  <div className="absolute inset-0 border-2 border-dashed border-indigo-300 dark:border-indigo-600 pointer-events-none z-10 rounded-r-xl" />
                )}

                {slotEvs.map(ev => {
                  const cat        = getCat(ev.category);
                  const [evH, evM] = ev.time.split(':').map(Number);
                  const isDragging = dragEv.current?.id === ev.id;
                  const { col = 0, totalCols = 1 } = layout[ev.id] ?? {};
                  const pct   = 100 / totalCols;
                  const left  = `calc(${col * pct}% + 2px)`;
                  const width = `calc(${pct}% - ${totalCols > 1 ? 3 : 4}px)`;

                  let blockH = null;
                  if (ev.timeEnd) {
                    const [eh, em] = ev.timeEnd.split(':').map(Number);
                    const dur = (eh * 60 + em) - (evH * 60 + evM);
                    if (dur > 0) blockH = Math.max(dur * PX_PER_MIN, 24);
                  }

                  return (
                    <div
                      key={ev.id}
                      draggable
                      onDragStart={e => { e.stopPropagation(); handleDragStart(e, ev); }}
                      onDragEnd={reset}
                      onClick={e => { e.stopPropagation(); if (!dragEv.current) onEventClick(ev); }}
                      style={{
                        position: 'absolute',
                        top:   `${evM * PX_PER_MIN}px`,
                        left, width,
                        ...(blockH ? { height: `${blockH}px`, minHeight: '24px' } : {}),
                      }}
                      className={`rounded-xl px-2 py-1 text-[10px] font-bold
                        cursor-grab active:cursor-grabbing select-none
                        hover:brightness-95 hover:shadow-md transition-all z-10
                        ${getBlockStyle(ev, cat)}
                        ${blockH ? 'overflow-hidden flex flex-col' : ''}
                        ${isDragging ? 'opacity-30 scale-95 shadow-none' : ''}
                      `}
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${cat.dot}`} />
                        <span className="font-black shrink-0">{ev.time}</span>
                        {ev._isTask && <span className="text-[8px] shrink-0 opacity-70">✓</span>}
                        <span className="truncate">{ev.title}</span>
                        {ev.reminder && <Bell size={10} className="opacity-60 shrink-0 ml-auto" />}
                      </div>
                      {blockH && blockH > 44 && ev.timeEnd && (
                        <p className="mt-0.5 text-[9px] opacity-60 pl-3">→ {ev.timeEnd}</p>
                      )}
                    </div>
                  );
                })}

                {slotEvs.length === 0 && !isDragOver && (
                  <div className="absolute inset-0 opacity-0 group-hover:opacity-100 flex items-center transition-opacity pointer-events-none">
                    <Plus size={13} className="text-indigo-400 dark:text-indigo-500 ml-1" />
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default CalendarDayView;
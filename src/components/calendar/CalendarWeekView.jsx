import React, { useRef, useEffect, useState } from 'react';
import { Bell, Plus } from 'lucide-react';
import { toIso, sameDay, pad, eventMatchesDate, getCat, FR_DAYS_SHORT } from './calendarHelpers';

const SLOT_H     = 60;
const PX_PER_MIN = SLOT_H / 60;

// Styles tâche vs événement dans les blocs horaires
const getBlockStyle = (ev, cat) => {
  if (!ev._isTask) {
    return `${cat.pill} border ${cat.border}`;
  }
  // Tâche : fond hachuré via gradient, bordure pointillée
  return `${cat.pill} border border-dashed ${cat.border} opacity-90`;
};

const CalendarWeekView = ({ weekStart, events, today, onSlotClick, onEventClick, onReschedule }) => {
  const hours     = Array.from({ length: 24 }, (_, i) => i);
  const now       = new Date();
  const scrollRef = useRef(null);

  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + i);
    return d;
  });

  useEffect(() => {
    if (scrollRef.current) {
      const h = days.some(d => sameDay(d, today)) ? Math.max(0, now.getHours() - 1) : 7;
      scrollRef.current.scrollTop = h * SLOT_H;
    }
  }, [weekStart]);

  const todayColIdx = days.findIndex(d => sameDay(d, today));
  const nowMinutes  = now.getHours() * 60 + now.getMinutes();

  const dragEv  = useRef(null);
  const [overSlot, setOverSlot] = useState(null);

  const handleDragStart = (e, ev) => {
    dragEv.current = ev;
    e.dataTransfer.effectAllowed = 'move';
    const ghost = document.createElement('div');
    ghost.style.cssText = 'position:absolute;top:-9999px;width:1px;height:1px;';
    document.body.appendChild(ghost);
    e.dataTransfer.setDragImage(ghost, 0, 0);
    setTimeout(() => document.body.removeChild(ghost), 0);
  };

  const handleSlotDragOver = (e, iso, h) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (!overSlot || overSlot.iso !== iso || overSlot.h !== h) setOverSlot({ iso, h });
  };

  const handleSlotDrop = (e, iso, h) => {
    e.preventDefault();
    if (!dragEv.current) { resetDrag(); return; }
    const rect    = e.currentTarget.getBoundingClientRect();
    const relY    = e.clientY - rect.top;
    const mins    = Math.round((relY / SLOT_H) * 60 / 15) * 15;
    const newTime = `${pad(h)}:${pad(Math.min(mins, 59))}`;
    onReschedule?.(dragEv.current.id, iso, newTime);
    resetDrag();
  };

  const resetDrag = () => { dragEv.current = null; setOverSlot(null); };

  return (
    <div className="flex flex-col" style={{ height: '600px' }}>

      {/* ── Header jours ── */}
      <div className="grid grid-cols-[56px_repeat(7,1fr)] border-b border-slate-100 dark:border-slate-800 sticky top-0 bg-white dark:bg-slate-900 z-10 shrink-0">
        <div className="py-3" />
        {days.map((d, i) => {
          const isToday = sameDay(d, today);
          return (
            <div key={i} className={`py-3 text-center ${isToday ? 'bg-indigo-50/50 dark:bg-indigo-900/10' : ''}`}>
              <div className={`text-[10px] font-bold uppercase tracking-widest ${isToday ? 'text-indigo-500 dark:text-indigo-400' : 'text-slate-400 dark:text-slate-500'}`}>
                {FR_DAYS_SHORT[i]}
              </div>
              <div className={`text-base font-black mt-0.5 w-8 h-8 rounded-full flex items-center justify-center mx-auto transition-colors ${
                isToday ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30' : 'text-slate-700 dark:text-slate-200'
              }`}>
                {d.getDate()}
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Rangée all-day ── */}
      <div className="grid grid-cols-[56px_repeat(7,1fr)] border-b border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/20 shrink-0">
        <div className="text-[9px] font-bold text-slate-300 dark:text-slate-600 text-right pr-2 pt-1.5 leading-none select-none">
          tt. la<br/>journée
        </div>
        {days.map((d, di) => {
          const iso    = toIso(d.getFullYear(), d.getMonth(), d.getDate());
          const isToday = sameDay(d, today);
          const allDay = events.filter(ev => eventMatchesDate(ev, iso) && !ev.time);
          return (
            <div key={di} className={`border-l border-slate-100 dark:border-slate-800/50 px-0.5 py-0.5 flex flex-col gap-0.5 min-h-[24px] ${isToday ? 'bg-indigo-50/30 dark:bg-indigo-900/5' : ''}`}>
              {allDay.map(ev => {
                const cat = getCat(ev.category);
                return (
                  <div key={ev.id} onClick={() => onEventClick(ev)}
                    className={`text-[9px] font-bold px-1.5 py-0.5 rounded-md truncate cursor-pointer hover:brightness-95 transition-all flex items-center gap-1
                      ${getBlockStyle(ev, cat)}`}>
                    {ev._isTask && <span className="text-[8px] shrink-0">✓</span>}
                    {ev.title}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* ── Grille horaire ── */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto relative">

        {todayColIdx >= 0 && (
          <div
            className="absolute z-20 pointer-events-none"
            style={{
              top: `${nowMinutes * PX_PER_MIN}px`,
              left: `calc(56px + ${todayColIdx} * ((100% - 56px) / 7))`,
              width: `calc((100% - 56px) / 7)`,
            }}
          >
            <div className="flex items-center">
              <div className="w-2 h-2 rounded-full bg-red-500 -ml-1 shrink-0" />
              <div className="flex-1 h-px bg-red-500" />
            </div>
          </div>
        )}

        {hours.map(h => (
          <div key={h}
            className="grid grid-cols-[56px_repeat(7,1fr)] border-b border-slate-50 dark:border-slate-800/50"
            style={{ minHeight: `${SLOT_H}px` }}
          >
            <div className="text-[10px] font-bold text-slate-300 dark:text-slate-600 text-right pr-2 pt-1 select-none shrink-0">
              {pad(h)}h
            </div>

            {days.map((d, di) => {
              const iso        = toIso(d.getFullYear(), d.getMonth(), d.getDate());
              const isToday    = sameDay(d, today);
              const isOver     = overSlot?.iso === iso && overSlot?.h === h && dragEv.current;
              const slotEvents = events.filter(ev =>
                eventMatchesDate(ev, iso) && ev.time && parseInt(ev.time.split(':')[0]) === h
              );

              return (
                <div
                  key={di}
                  onClick={() => !dragEv.current && onSlotClick(iso, `${pad(h)}:00`)}
                  onDragOver={e => handleSlotDragOver(e, iso, h)}
                  onDragLeave={() => setOverSlot(null)}
                  onDrop={e => handleSlotDrop(e, iso, h)}
                  className={`relative border-l border-slate-50 dark:border-slate-800/50 cursor-pointer transition-colors group ${
                    isOver
                      ? 'bg-indigo-100/60 dark:bg-indigo-900/25'
                      : isToday
                        ? 'bg-indigo-50/20 dark:bg-indigo-900/5 hover:bg-indigo-50/40 dark:hover:bg-indigo-900/10'
                        : 'hover:bg-indigo-50/20 dark:hover:bg-indigo-900/5'
                  }`}
                >
                  {isOver && (
                    <div className="absolute inset-0 border-2 border-dashed border-indigo-300 dark:border-indigo-600 pointer-events-none z-10 rounded-sm" />
                  )}

                  {slotEvents.map(ev => {
                    const [, evM]   = ev.time.split(':').map(Number);
                    const isDragging = dragEv.current?.id === ev.id;
                    const cat        = getCat(ev.category);

                    let blockH = null;
                    if (ev.timeEnd) {
                      const [sh, sm] = ev.time.split(':').map(Number);
                      const [eh, em] = ev.timeEnd.split(':').map(Number);
                      const dur = (eh * 60 + em) - (sh * 60 + sm);
                      if (dur > 0) blockH = Math.max(dur * PX_PER_MIN, 20);
                    }

                    return (
                      <div
                        key={ev.id}
                        draggable
                        onDragStart={e => { e.stopPropagation(); handleDragStart(e, ev); }}
                        onDragEnd={resetDrag}
                        onClick={e => { e.stopPropagation(); if (!dragEv.current) onEventClick(ev); }}
                        style={{
                          top: `${evM * PX_PER_MIN}px`,
                          ...(blockH ? { height: `${blockH}px` } : {}),
                        }}
                        className={`absolute left-0.5 right-0.5 rounded-lg px-1.5 py-0.5 text-[10px] font-bold
                          cursor-grab active:cursor-grabbing select-none
                          hover:brightness-95 hover:shadow-sm transition-all z-10
                          ${getBlockStyle(ev, cat)}
                          ${blockH ? 'overflow-hidden' : ''}
                          ${isDragging ? 'opacity-30 scale-95' : ''}
                        `}
                      >
                        <div className="truncate font-black flex items-center gap-1">
                          {ev._isTask && <span className="text-[8px] shrink-0 opacity-70">✓</span>}
                          {ev.time} {ev.title}
                        </div>
                        {ev.reminder && <Bell size={8} className="mt-0.5 opacity-60" />}
                      </div>
                    );
                  })}

                  {slotEvents.length === 0 && !isOver && (
                    <div className="absolute inset-0 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity pointer-events-none">
                      <Plus size={11} className="text-indigo-300 dark:text-indigo-600" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
};

export default CalendarWeekView;
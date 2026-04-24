import React, { useState, useRef } from 'react';
import { Plus, X, Calendar, Bell, Repeat, Edit3 } from 'lucide-react';
import {
  parseIso, weekdayMon, eventMatchesDate,
  getCat, RECURRENCES, FR_DAYS_LONG, FR_MONTHS,
} from './calendarHelpers';

const CalendarDayPanel = ({ iso, events, onAdd, onEventClick, onClose, onReorder }) => {
  const d = parseIso(iso);

  const [orderedIds, setOrderedIds] = useState(null);

  const sorted = events
    .filter(ev => eventMatchesDate(ev, iso))
    .sort((a, b) => (a.time || '').localeCompare(b.time || ''));

  const displayed = orderedIds
    ? orderedIds.map(id => sorted.find(ev => ev.id === id)).filter(Boolean)
    : sorted;

  const prevCount = useRef(sorted.length);
  if (sorted.length !== prevCount.current) {
    prevCount.current = sorted.length;
    if (orderedIds !== null) setOrderedIds(null);
  }

  const dragId  = useRef(null);
  const dragIdx = useRef(null);
  const [overIdx, setOverIdx] = useState(null);

  const handleDragStart = (e, id, idx) => {
    dragId.current  = id;
    dragIdx.current = idx;
    e.dataTransfer.effectAllowed = 'move';
    const ghost = document.createElement('div');
    ghost.style.position = 'absolute';
    ghost.style.top = '-9999px';
    document.body.appendChild(ghost);
    e.dataTransfer.setDragImage(ghost, 0, 0);
    setTimeout(() => document.body.removeChild(ghost), 0);
  };

  const handleDragOver = (e, idx) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (idx !== overIdx) setOverIdx(idx);
  };

  const handleDrop = (e, targetIdx) => {
    e.preventDefault();
    const srcIdx = dragIdx.current;
    if (srcIdx === null || srcIdx === targetIdx) { reset(); return; }
    const next = [...displayed];
    const [moved] = next.splice(srcIdx, 1);
    next.splice(targetIdx, 0, moved);
    const newIds = next.map(ev => ev.id);
    setOrderedIds(newIds);
    onReorder?.(newIds);
    reset();
  };

  const reset = () => { dragId.current = null; dragIdx.current = null; setOverIdx(null); };

  return (
    <div className="animate-in fade-in duration-150">

      {/* En-tête jour */}
      <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
        <div>
          <p className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
            {FR_DAYS_LONG[weekdayMon(d)]}
          </p>
          <h3 className="font-black text-slate-900 dark:text-white text-base leading-tight">
            {d.getDate()} {FR_MONTHS[d.getMonth()]}
          </h3>
        </div>
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={() => onAdd(iso)}
            className="p-1.5 rounded-lg bg-indigo-600 text-white hover:bg-indigo-500 transition-colors active:scale-95 cursor-pointer"
            aria-label="Ajouter un événement">
            <Plus size={14} />
          </button>
          <button type="button" onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Fermer">
            <X size={14} />
          </button>
        </div>
      </div>

      {/* Légende */}
      <div className="flex items-center gap-3 px-4 py-1.5 border-b border-slate-50 dark:border-slate-800/50 bg-slate-50/40 dark:bg-slate-900/20">
        <div className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-sm bg-indigo-100 dark:bg-indigo-500/20 border border-indigo-200 dark:border-indigo-500/40" />
          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Événement</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-sm bg-amber-50 dark:bg-amber-900/20 border border-dashed border-amber-300 dark:border-amber-700/50" />
          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Tâche</span>
        </div>
      </div>

      {/* Liste événements */}
      <div className="p-3 space-y-1 max-h-64 overflow-y-auto">
        {displayed.length === 0 ? (
          <div className="text-center py-8">
            <Calendar size={24} className="text-slate-200 dark:text-slate-700 mx-auto mb-2" />
            <p className="text-xs text-slate-400 dark:text-slate-500 font-medium">Aucun événement</p>
            <button type="button" onClick={() => onAdd(iso)}
              className="mt-2 text-xs font-bold text-indigo-500 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer">
              + Ajouter
            </button>
          </div>
        ) : displayed.map((ev, idx) => {
          const cat = getCat(ev.category);
          const rec = RECURRENCES.find(r => r.id === ev.recurrence);
          const isDragging = dragId.current === ev.id;
          const isOver     = overIdx === idx && !isDragging;

          const pillStyle = ev._isTask
            ? `${cat.pill} border border-dashed ${cat.border}`
            : `${cat.pill} border ${cat.border}`;

          return (
            <div key={ev.id}>
              {isOver && (
                <div className="h-0.5 bg-indigo-400 dark:bg-indigo-500 rounded-full mx-2 mb-1 transition-all" />
              )}

              <div
                draggable
                onDragStart={e => handleDragStart(e, ev.id, idx)}
                onDragOver={e => handleDragOver(e, idx)}
                onDrop={e => handleDrop(e, idx)}
                onDragEnd={reset}
                onClick={() => onEventClick(ev)}
                className={`
                  p-2.5 rounded-xl select-none
                  hover:shadow-sm hover:-translate-y-px transition-all
                  cursor-pointer
                  ${pillStyle}
                  ${isDragging ? 'opacity-30 scale-95' : 'opacity-100 scale-100'}
                `}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      {/* Grip discret */}
                      <span className="shrink-0 flex flex-col gap-[3px] opacity-25 cursor-grab">
                        <span className="w-2.5 h-px bg-current rounded-full" />
                        <span className="w-2.5 h-px bg-current rounded-full" />
                        <span className="w-2 h-px bg-current rounded-full" />
                      </span>
                      <span className={`w-2 h-2 rounded-full shrink-0 ${cat.dot}`} />
                      {ev._isTask && (
                        <span className="shrink-0 text-[9px] font-black px-1 py-0.5 rounded bg-current/10 opacity-70">✓ tâche</span>
                      )}
                      <span className="font-bold text-xs truncate">{ev.title}</span>
                      {ev.reminder && <Bell size={10} className="shrink-0 opacity-60" />}
                    </div>
                    {(ev.time || (rec && rec.id !== 'none')) && (
                      <div className="flex items-center gap-2 mt-0.5 pl-8">
                        {ev.time && <span className="text-[10px] font-bold opacity-70">{ev.time}</span>}
                        {rec && rec.id !== 'none' && (
                          <span className="flex items-center gap-0.5 text-[9px] font-bold opacity-60">
                            <Repeat size={8} /> {rec.label}
                          </span>
                        )}
                      </div>
                    )}
                    {ev.note && (
                      <p className="text-[10px] opacity-60 mt-0.5 pl-8 truncate">{ev.note}</p>
                    )}
                  </div>
                  <Edit3 size={11} className="opacity-30 shrink-0 mt-0.5" />
                </div>
              </div>
            </div>
          );
        })}

        {displayed.length > 0 && dragId.current && (
          <div
            className="h-8 rounded-xl border-2 border-dashed border-indigo-200 dark:border-indigo-800/40 transition-all"
            onDragOver={e => handleDragOver(e, displayed.length)}
            onDrop={e => handleDrop(e, displayed.length)}
          />
        )}
      </div>
    </div>
  );
};

export default CalendarDayPanel;
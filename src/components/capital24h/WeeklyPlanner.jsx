import React, { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ConfirmModal } from '../ui/ConfirmModal';
import {
  Plus, CheckCircle2, AlertTriangle, Clock as ClockIcon,
  Dumbbell, Coffee, CalendarDays, Calendar, ExternalLink, Trash2,
} from 'lucide-react';
import TimeProgressBar from './TimeProgressBar';
import {
  DAYS_OF_WEEK, calculateHours, hasOverlap, getLogicalSortMinutes,
  isBlockActive, timeToMinutes, ICON_MAP,
  taskToCapitalBlock, getDateForDay,
  calendarEventToBlock, getCalendarEventsForDate,
  getDayOverrides, applyDayOverrides,
} from '../../utils/capitalHelpers';

// ── Map couleurs statiques — Tailwind ne purge pas les classes non-interpolées ──
const COLOR_MAP = {
  slate:   { bg: 'bg-slate-50 dark:bg-slate-900/20',   bgActive: 'bg-slate-500 dark:bg-slate-600',   text: 'text-slate-600 dark:text-slate-400',   border: 'border-slate-300 dark:border-slate-700/50',   line: 'bg-slate-200 dark:bg-slate-800' },
  red:     { bg: 'bg-red-50 dark:bg-red-900/20',       bgActive: 'bg-red-500 dark:bg-red-600',       text: 'text-red-600 dark:text-red-400',       border: 'border-red-300 dark:border-red-700/50',       line: 'bg-red-200 dark:bg-red-900/50' },
  orange:  { bg: 'bg-orange-50 dark:bg-orange-900/20', bgActive: 'bg-orange-500 dark:bg-orange-600', text: 'text-orange-600 dark:text-orange-400', border: 'border-orange-300 dark:border-orange-700/50', line: 'bg-orange-200 dark:bg-orange-900/50' },
  amber:   { bg: 'bg-amber-50 dark:bg-amber-900/20',   bgActive: 'bg-amber-500 dark:bg-amber-600',   text: 'text-amber-600 dark:text-amber-400',   border: 'border-amber-300 dark:border-amber-700/50',   line: 'bg-amber-200 dark:bg-amber-900/50' },
  emerald: { bg: 'bg-emerald-50 dark:bg-emerald-900/20', bgActive: 'bg-emerald-500 dark:bg-emerald-600', text: 'text-emerald-600 dark:text-emerald-400', border: 'border-emerald-300 dark:border-emerald-700/50', line: 'bg-emerald-200 dark:bg-emerald-900/50' },
  teal:    { bg: 'bg-teal-50 dark:bg-teal-900/20',     bgActive: 'bg-teal-500 dark:bg-teal-600',     text: 'text-teal-600 dark:text-teal-400',     border: 'border-teal-300 dark:border-teal-700/50',     line: 'bg-teal-200 dark:bg-teal-900/50' },
  blue:    { bg: 'bg-blue-50 dark:bg-blue-900/20',     bgActive: 'bg-blue-500 dark:bg-blue-600',     text: 'text-blue-600 dark:text-blue-400',     border: 'border-blue-300 dark:border-blue-700/50',     line: 'bg-blue-200 dark:bg-blue-900/50' },
  indigo:  { bg: 'bg-indigo-50 dark:bg-indigo-900/20', bgActive: 'bg-indigo-500 dark:bg-indigo-600', text: 'text-indigo-600 dark:text-indigo-400', border: 'border-indigo-300 dark:border-indigo-700/50', line: 'bg-indigo-200 dark:bg-indigo-900/50' },
  purple:  { bg: 'bg-purple-50 dark:bg-purple-900/20', bgActive: 'bg-purple-500 dark:bg-purple-600', text: 'text-purple-600 dark:text-purple-400', border: 'border-purple-300 dark:border-purple-700/50', line: 'bg-purple-200 dark:bg-purple-900/50' },
  rose:    { bg: 'bg-rose-50 dark:bg-rose-900/20',     bgActive: 'bg-rose-500 dark:bg-rose-600',     text: 'text-rose-600 dark:text-rose-400',     border: 'border-rose-300 dark:border-rose-700/50',     line: 'bg-rose-200 dark:bg-rose-900/50' },
  green:   { bg: 'bg-green-50 dark:bg-green-900/20',   bgActive: 'bg-green-500 dark:bg-green-600',   text: 'text-green-600 dark:text-green-400',   border: 'border-green-300 dark:border-green-700/50',   line: 'bg-green-200 dark:bg-green-900/50' },
  pink:    { bg: 'bg-pink-50 dark:bg-pink-900/20',     bgActive: 'bg-pink-500 dark:bg-pink-600',     text: 'text-pink-600 dark:text-pink-400',     border: 'border-pink-300 dark:border-pink-700/50',     line: 'bg-pink-200 dark:bg-pink-900/50' },
};
const c = (color) => COLOR_MAP[color] ?? COLOR_MAP.slate;



const WeeklyPlanner = ({
  currentTime, logicalDate, todayName, healthData,
  weeklyBlocks, setWeeklyBlocks, setEditingBlock,
  logisticsTasks = [],
  onTaskClick,
  calendarEvents = [],
  blockOverrides = {},
  onBlockMoved,
}) => {
  const [selectedDay, setSelectedDay] = useState(todayName);

  // ── Drag-to-reorder blocs timeline ───────────────────────────────
  const dragIdx   = useRef(null);
  const [overIdx,       setOverIdx]      = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const handleDragStart = (e, idx) => {
    dragIdx.current = idx;
    e.dataTransfer.effectAllowed = 'move';
    const ghost = document.createElement('div');
    ghost.style.cssText = 'position:absolute;top:-9999px;width:1px;height:1px;';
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
    if (srcIdx === null || srcIdx === targetIdx) { resetDrag(); return; }
    // Réordonner uniquement les blocs manuels (pas logistics ni calendar)
    const manualBlocks = sortedBlocks.filter(b => b.type !== 'logistics' && b.type !== 'calendar');
    const moved = manualBlocks[srcIdx];
    if (!moved) { resetDrag(); return; }
    // Swap startTime entre les deux blocs
    const target = sortedBlocks.filter(b => b.type !== 'logistics' && b.type !== 'calendar')[targetIdx];
    if (!target || target.id === moved.id) { resetDrag(); return; }
    const newStart = target.startTime;
    const newEnd   = target.endTime;
    setWeeklyBlocks(prev => {
      const day = [...(prev[selectedDay] || [])];
      return {
        ...prev,
        [selectedDay]: day.map(b => {
          if (b.id === moved.id)  return { ...b, startTime: newStart, endTime: newEnd };
          if (b.id === target.id) return { ...b, startTime: moved.startTime, endTime: moved.endTime };
          return b;
        }),
      };
    });
    // ── Sync → Calendar : crée les events pour ce jour précis ──
    onBlockMoved?.(moved,  newStart,          newEnd,           selectedDateISO);
    onBlockMoved?.(target, moved.startTime,   moved.endTime,    selectedDateISO);
    resetDrag();
  };

  const resetDrag = () => { dragIdx.current = null; setOverIdx(null); };
  const isTodayView = selectedDay === todayName;

  const currentBlocks  = weeklyBlocks[selectedDay] || [];
  const todaysWorkout  = healthData.weekProgram?.find(w => w.day === selectedDay);
  const isRestDay      = !todaysWorkout || todaysWorkout.type === 'rest';

  const hoursLeft        = 23 - currentTime.getHours();
  const minutesLeft      = 59 - currentTime.getMinutes();
  const percentagePassed = ((currentTime.getHours() * 60 + currentTime.getMinutes()) / 1440) * 100;
  const currentMins      = currentTime.getHours() * 60 + currentTime.getMinutes();

  // ── ISO date du jour sélectionné ──────────────────────────────────────
  const selectedDateISO = getDateForDay(selectedDay, todayName, logicalDate);

  // ── Blocs logistiques ─────────────────────────────────────────────────
  const tasksForDay     = logisticsTasks.filter(t => t.due === selectedDateISO);
  const scheduledBlocks = tasksForDay.filter(t => t.scheduledTime && t.duration).map(t => taskToCapitalBlock(t)).filter(Boolean);
  const unscheduledTasks = tasksForDay.filter(t => !t.scheduledTime || !t.duration);

  // ── Blocs Calendar — lecture seule ────────────────────────────────────
  const calEventsForDay = getCalendarEventsForDate(calendarEvents, selectedDateISO);
  const calTimedBlocks  = calEventsForDay.filter(ev => ev.time).map(calendarEventToBlock).filter(Boolean);
  const calAllDayEvs    = calEventsForDay.filter(ev => !ev.time);

  // ── Appliquer les overrides du jour sur le template ──────────────────────
  const dayOverrides     = getDayOverrides(blockOverrides, selectedDateISO);
  const overriddenBlocks = applyDayOverrides(currentBlocks, dayOverrides);

  // ── Merge tous les blocs ───────────────────────────────────────────────
  const allBlocks = [...overriddenBlocks, ...scheduledBlocks, ...calTimedBlocks];

  const totalAllocatedHours = [...overriddenBlocks, ...scheduledBlocks]
    .reduce((acc, b) => acc + calculateHours(b.startTime, b.endTime), 0);
  const isOverBudget     = totalAllocatedHours > 24;
  const isUnderBudget    = totalAllocatedHours < 24;
  const overlapsDetected = hasOverlap([...overriddenBlocks, ...scheduledBlocks]);

  const sortedBlocks = [...allBlocks].sort(
    (a, b) => getLogicalSortMinutes(a.startTime) - getLogicalSortMinutes(b.startTime)
  );

  const handleCreateNewBlock = () => {
    setEditingBlock({
      isNew: true, title: 'Nouvelle Activité', startTime: '12:00', endTime: '13:00',
      type: 'life', iconName: 'Clock', color: 'blue', targetDay: selectedDay,
    });
  };

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">

      {/* ── Sélecteur de jour ── */}
      <div className="flex bg-white dark:bg-slate-900/50 p-2 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm mb-6 overflow-x-auto gap-2 transition-colors">
        {DAYS_OF_WEEK.map(day => (
          <button key={day} onClick={() => setSelectedDay(day)}
            className={`flex-1 py-2.5 px-4 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 shrink-0 ${
              selectedDay === day
                ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 shadow-sm'
                : 'text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-200'
            }`}>
            {day}
            {day === todayName && (
              <span className={`w-2 h-2 rounded-full ${selectedDay === day ? 'bg-emerald-400 dark:bg-emerald-500' : 'bg-emerald-500'} animate-pulse`} />
            )}
          </button>
        ))}
      </div>

      <TimeProgressBar
        hoursLeft={hoursLeft} minutesLeft={minutesLeft} percentagePassed={percentagePassed}
        selectedDay={selectedDay} todayName={todayName} isTodayView={isTodayView}
        isRestDay={isRestDay} todaysWorkout={todaysWorkout} blocks={overriddenBlocks}
        timeToMinutes={timeToMinutes}
        setEditingBlock={b => setEditingBlock({ ...b, targetDay: selectedDay })}
      />

      <div key={selectedDay} className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">

        {/* ── Events all-day du Calendar ── */}
        {calAllDayEvs.length > 0 && (
          <div className="flex flex-wrap gap-2 px-1 mb-2">
            <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest self-center flex items-center gap-1.5">
              <Calendar size={11} /> Toute la journée
            </span>
            {calAllDayEvs.map(ev => (
              <span key={ev.id}
                className="flex items-center gap-1.5 px-3 py-1 rounded-xl text-[11px] font-bold bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-200 dark:border-indigo-800/40 text-indigo-700 dark:text-indigo-300">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 shrink-0" />
                {ev.title}
              </span>
            ))}
          </div>
        )}

        {/* ── Panneau budget (hors blocs calendar) ── */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 p-4 bg-white dark:bg-slate-900/80 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
          <div className="flex items-center gap-4">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-black text-lg ${
              isOverBudget || overlapsDetected
                ? 'bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400'
                : isUnderBudget
                  ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400'
                  : 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400'
            }`}>
              {totalAllocatedHours}h
            </div>
            <div>
              <h4 className="font-bold text-slate-800 dark:text-slate-200">Budget Temporel</h4>
              <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                {overlapsDetected
                  ? <span className="text-rose-500 dark:text-rose-400 flex items-center gap-1"><AlertTriangle size={12} /> Blocs superposés.</span>
                  : isOverBudget
                    ? <span className="text-rose-500 dark:text-rose-400 flex items-center gap-1"><AlertTriangle size={12} /> Dépassement des 24h.</span>
                    : isUnderBudget
                      ? <span className="text-amber-500 dark:text-amber-400">Il reste {Math.round((24 - totalAllocatedHours) * 10) / 10}h non allouées.</span>
                      : <span className="text-emerald-500 dark:text-emerald-400 flex items-center gap-1"><CheckCircle2 size={12} /> 24h optimisées à 100%.</span>
                }
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            {/* Compteur events calendar */}
            {calTimedBlocks.length > 0 && (
              <Link to="/calendar"
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800/40 hover:bg-indigo-100 dark:hover:bg-indigo-900/40 transition-colors">
                <Calendar size={13} />
                {calTimedBlocks.length} RDV
                <ExternalLink size={10} className="opacity-60" />
              </Link>
            )}
            <button onClick={handleCreateNewBlock}
              className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-4 py-2.5 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-xl text-xs font-bold hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-colors">
              <Plus size={14} /> Ajouter un bloc
            </button>
          </div>
        </div>

        {/* ── TIMELINE ── */}
        {sortedBlocks.map(block => {
          const isCalendar  = block.type === 'calendar';
          const isLogistics = block.type === 'logistics';
          const isSport     = block.type === 'sport';

          const displayTitle = isSport
            ? (isRestDay ? 'Repos Actif / Flex' : `Sport : ${todaysWorkout?.focus}`)
            : block.title;
          const displayColor = isSport ? (isRestDay ? 'teal' : 'red') : block.color;
          const Icon = isSport
            ? (isRestDay ? Coffee : Dumbbell)
            : (ICON_MAP[block.iconName] || ClockIcon);
          const hours    = calculateHours(block.startTime, block.endTime);
          const isActive = isTodayView && isBlockActive(block.startTime, block.endTime, currentMins);

          const handleBlockClick = () => {
            if (isCalendar)   return; // lecture seule — pas d'édition ici
            if (isLogistics && onTaskClick) onTaskClick(block._taskRef);
            else setEditingBlock({ ...block, targetDay: selectedDay });
          };

          const blockIdx = sortedBlocks
            .filter(b => b.type !== 'logistics' && b.type !== 'calendar')
            .indexOf(block);
          const isDraggable  = !isCalendar && !isLogistics;
          const isDragOver   = isDraggable && overIdx === blockIdx && dragIdx.current !== null;

          return (
            <div key={block.id}
              draggable={isDraggable}
              onDragStart={isDraggable ? e => handleDragStart(e, blockIdx) : undefined}
              onDragOver={isDraggable ? e => handleDragOver(e, blockIdx) : undefined}
              onDrop={isDraggable ? e => handleDrop(e, blockIdx) : undefined}
              onDragEnd={resetDrag}
              className={`flex gap-4 group transition-all ${isDraggable ? 'cursor-grab active:cursor-grabbing' : ''}
                ${dragIdx.current !== null && dragIdx.current === blockIdx ? 'opacity-40 scale-[0.98]' : ''}
                ${isDragOver ? 'translate-y-1' : ''}
              `}>
              {/* Indicateur drop */}
              {isDragOver && (
                <div className="absolute left-0 right-0 h-0.5 bg-indigo-400 dark:bg-indigo-500 rounded-full pointer-events-none -translate-y-2 z-20" />
              )}
              {/* Ligne de temps */}
              <div className="flex flex-col items-center w-16 shrink-0 pt-3">
                <span className={`text-xs font-bold transition-colors ${isActive ? c(displayColor).text : 'text-slate-400 dark:text-slate-500'}`}>
                  {block.startTime}
                </span>
                <div className={`w-px h-full mt-2 group-last:hidden transition-colors ${
                  isActive ? c(displayColor).line : 'bg-slate-200 dark:bg-slate-800'
                }`} />
              </div>

              {/* ── Carte bloc Calendar — style distinct ── */}
              {isCalendar ? (
                <Link to="/calendar"
                  className={`flex-1 px-4 py-3 rounded-2xl border transition-all flex items-center gap-3 relative overflow-hidden
                    bg-indigo-50/60 dark:bg-indigo-900/10
                    border-indigo-200 dark:border-indigo-800/40
                    hover:bg-indigo-50 dark:hover:bg-indigo-900/20
                    hover:border-indigo-300 dark:hover:border-indigo-700
                    hover:shadow-md hover:-translate-y-0.5
                  `}>
                  {/* Badge Calendar */}
                  <div className="absolute top-0 right-0 flex items-center gap-1 px-2.5 py-1 bg-indigo-100 dark:bg-indigo-900/40 text-indigo-500 dark:text-indigo-400 text-[9px] font-black uppercase tracking-widest rounded-bl-xl">
                    <Calendar size={8} /> Calendrier
                  </div>
                  {/* Icône catégorie */}
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${c(displayColor).bg} ${c(displayColor).text}`}>
                    <Icon size={18} strokeWidth={2.5} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-base font-black text-slate-800 dark:text-slate-100 truncate">{displayTitle}</h4>
                    <p className="text-xs font-bold text-slate-400 dark:text-slate-500 mt-0.5">
                      {block.startTime} → {block.endTime}
                      {block._calRef?.category && (
                        <span className={`ml-2 capitalize ${c(displayColor).text}`}>
                          · {block._calRef.category}
                        </span>
                      )}
                    </p>
                    {block.note && (
                      <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5 truncate italic">{block.note}</p>
                    )}
                  </div>
                  <ExternalLink size={13} className="text-indigo-400 dark:text-indigo-500 shrink-0 opacity-60" />
                </Link>

              ) : (
                /* ── Carte bloc normal (blocs manuels + logistique) ── */
                <div
                  onClick={handleBlockClick}
                  className={`flex-1 p-5 rounded-[2rem] bg-white dark:bg-slate-900/80 transition-all flex items-center gap-4 cursor-pointer relative overflow-hidden group
                    ${isLogistics ? `border-2 border-dashed ${c(displayColor).border}` : ''}
                    ${isActive
                      ? `border-2 ${c(displayColor).border} shadow-lg scale-[1.02]`
                      : !isLogistics
                        ? 'border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-lg hover:-translate-y-1'
                        : `hover:shadow-md hover:-translate-y-0.5`
                    }`}
                >
                  {isActive && (
                    <div className={'absolute top-0 right-0 px-3 py-1 bg-slate-900 dark:bg-slate-800 text-white text-[9px] font-black uppercase tracking-widest rounded-bl-xl shadow-sm flex items-center gap-1.5 z-10'}>
                      <span className={'w-1.5 h-1.5 bg-white/70 rounded-full animate-pulse'} /> En cours
                    </div>
                  )}
                  {isLogistics && !isActive && (
                    <div className="absolute top-0 right-0 px-2.5 py-1 bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 text-[9px] font-black uppercase tracking-widest rounded-bl-xl">
                      Tâche
                    </div>
                  )}
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 transition-colors ${
                    isActive
                      ? `${c(displayColor).bgActive} text-white shadow-md`
                      : `${c(displayColor).bg} ${c(displayColor).text}`
                  }`}>
                    <Icon size={20} strokeWidth={2.5} />
                  </div>
                  <div className="flex-1">
                    <h4 className="text-lg font-black text-slate-800 dark:text-slate-100">{displayTitle}</h4>
                    <p className={`text-xs font-bold mt-0.5 ${isActive ? 'text-slate-500 dark:text-slate-400' : 'text-slate-400 dark:text-slate-500'}`}>
                      {hours} h • Jusqu'à {block.endTime}
                      {isLogistics && block._taskRef?.category && (
                        <span className={c(displayColor).text + " ml-2"}>• {block._taskRef.category}</span>
                      )}
                    </p>
                  </div>
                  {/* Bouton suppression définitive — visible au hover, uniquement blocs manuels */}
                  {!isLogistics && !isSport && (
                    <button
                      type="button"
                      onClick={e => { e.stopPropagation(); setConfirmDelete({ id: block.id, title: block.title }); }}
                      title="Supprimer définitivement"
                      className="shrink-0 p-2 rounded-xl opacity-0 group-hover:opacity-100 text-slate-300 dark:text-slate-600 hover:text-rose-500 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/20 transition-all"
                    >
                      <Trash2 size={15} strokeWidth={2} />
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {/* ── SECTION "À PLANIFIER" ── */}
        {unscheduledTasks.length > 0 && (
          <div className="mt-6 space-y-3">
            <h4 className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-2">
              <CalendarDays size={12} aria-hidden="true" />
              À planifier ce jour
              <span className="ml-auto text-[10px] font-bold px-2 py-0.5 bg-amber-50 dark:bg-amber-900/30 text-amber-500 rounded-lg border border-amber-100 dark:border-amber-800/30 normal-case tracking-normal">
                {unscheduledTasks.length} tâche{unscheduledTasks.length > 1 ? 's' : ''}
              </span>
            </h4>
            <div className="space-y-2">
              {unscheduledTasks.map(task => (
                <div key={task.id}
                  onClick={() => onTaskClick && onTaskClick(task)}
                  className="flex items-center gap-3 p-3 rounded-2xl bg-white dark:bg-slate-900/80 border border-dashed border-slate-200 dark:border-slate-700 hover:border-amber-300 dark:hover:border-amber-700 hover:shadow-sm cursor-pointer transition-all group">
                  <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-900/20 flex items-center justify-center shrink-0">
                    <ClockIcon size={14} className="text-amber-500" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-bold text-slate-700 dark:text-slate-200">{task.task}</p>
                    {task.duration && (
                      <p className="text-[10px] text-slate-400 dark:text-slate-500">{task.duration} min</p>
                    )}
                  </div>
                  <span className="text-[9px] font-black text-amber-500 uppercase tracking-widest group-hover:text-amber-600 transition-colors">
                    + Heure
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>

      {/* ── Confirmation suppression définitive ── */}
      {confirmDelete && (
        <ConfirmModal
          message={`"${confirmDelete.title}" sera supprimé de tous les jours de votre planning.`}
          onConfirm={() => handlePermDelete(confirmDelete.id)}
          onCancel={() => setConfirmDelete(null)}
        />
      )}
    </div>
  );
};

export default WeeklyPlanner;
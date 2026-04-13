import React, { useState, useRef } from 'react';
import { Plus, X, Check, GripVertical, Calendar } from 'lucide-react';
import { syncToCalendar, removeFromCalendar } from '../../utils/calendarSync';

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────────────────
const genSubId = () => `st_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

const toISO = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const relativeDate = (iso) => {
  if (!iso) return null;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const d     = new Date(iso + 'T00:00:00');
  const diff  = Math.round((d - today) / 86400000);
  if (diff < 0)   return { label: `${Math.abs(diff)}j de retard`, color: 'text-red-500 dark:text-red-400' };
  if (diff === 0) return { label: "Aujourd'hui",                   color: 'text-amber-500 dark:text-amber-400' };
  if (diff === 1) return { label: 'Demain',                        color: 'text-amber-500 dark:text-amber-400' };
  return            { label: `dans ${diff}j`,                      color: 'text-slate-400 dark:text-slate-500' };
};

// ─────────────────────────────────────────────────────────────────────────────
// BARRE DE PROGRESSION
// ─────────────────────────────────────────────────────────────────────────────
export const SubTaskProgress = ({ subTasks = [], compact = false }) => {
  if (!subTasks.length) return null;
  const done  = subTasks.filter(s => s.done).length;
  const total = subTasks.length;
  const pct   = Math.round((done / total) * 100);

  if (compact) {
    return (
      <span className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 dark:text-slate-500">
        <span className={`font-black ${done === total ? 'text-emerald-500' : 'text-indigo-500 dark:text-indigo-400'}`}>
          {done}/{total}
        </span>
        sous-tâche{total > 1 ? 's' : ''}
      </span>
    );
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">
          {done}/{total} sous-tâche{total > 1 ? 's' : ''}
        </span>
        <span className={`text-[10px] font-black ${done === total ? 'text-emerald-500' : 'text-indigo-500 dark:text-indigo-400'}`}>
          {pct}%
        </span>
      </div>
      <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${done === total ? 'bg-emerald-500' : 'bg-indigo-500 dark:bg-indigo-400'}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// COMPOSANT PRINCIPAL
// ─────────────────────────────────────────────────────────────────────────────
/**
 * SubTaskList
 *
 * Props :
 *   subTasks    — tableau de sous-tâches
 *   onChange    — fn(newSubTasks)
 *   parentId    — id de la tâche parente (= eventId dans le calendrier)
 *   readOnly    — mode lecture seule
 *   accentColor — 'amber' | 'indigo'
 */
const SubTaskList = ({
  subTasks = [],
  onChange,
  parentId,
  readOnly = false,
  accentColor = 'amber',
}) => {
  const [newTitle,   setNewTitle]   = useState('');
  const [editingId,  setEditingId]  = useState(null);
  const [editTitle,  setEditTitle]  = useState('');
  const [showDates,  setShowDates]  = useState({});
  const inputRef    = useRef(null);
  const dragFromIdx = useRef(null);
  const [draggingId, setDraggingId] = useState(null);
  const [overIdx,    setOverIdx]    = useState(null);

  const ac = accentColor === 'indigo' ? 'indigo' : 'amber';

  // ── Sync calendrier ───────────────────────────────────────────────────────
  // FIX : on passe parentTaskId = parentId dans le fakeTask
  // → calendarSync stocke _parentTaskId dans l'event
  // → CalendarTaskModal peut naviguer vers la tâche parente
  const syncSubTask = (sub) => {
    if (!sub.due || sub.done) return;
    const fakeTask = {
      task         : sub.title,
      category     : 'Logistique',
      notes        : '',
      due          : sub.due,
      parentTaskId : parentId, // ← clé ajoutée pour navigation calendrier
    };
    syncToCalendar(fakeTask, `${parentId}_sub_${sub.id}`);
  };

  const removeSubSync = (sub) => {
    removeFromCalendar(`${parentId}_sub_${sub.id}`);
  };

  // ── CRUD ─────────────────────────────────────────────────────────────────
  const addSubTask = () => {
    if (!newTitle.trim()) return;
    const sub  = { id: genSubId(), title: newTitle.trim(), done: false, due: '' };
    const next = [...subTasks, sub];
    onChange(next);
    setNewTitle('');
    inputRef.current?.focus();
  };

  const toggleDone = (id) => {
    const next = subTasks.map(s => {
      if (s.id !== id) return s;
      const updated = { ...s, done: !s.done };
      if (updated.done) removeSubSync(updated);
      else if (updated.due) syncSubTask(updated);
      return updated;
    });
    onChange(next);
  };

  const removeSubTask = (id) => {
    const sub = subTasks.find(s => s.id === id);
    if (sub) removeSubSync(sub);
    onChange(subTasks.filter(s => s.id !== id));
  };

  const updateTitle = (id, title) => {
    onChange(subTasks.map(s => s.id === id ? { ...s, title } : s));
    setEditingId(null);
  };

  const updateDue = (id, due) => {
    const next = subTasks.map(s => {
      if (s.id !== id) return s;
      const updated = { ...s, due };
      if (due && !updated.done) syncSubTask(updated);
      else removeSubSync(updated);
      return updated;
    });
    onChange(next);
  };

  // ── Drag & drop ───────────────────────────────────────────────────────────
  const handleDragStart = (e, idx, id) => {
    dragFromIdx.current = idx;
    setDraggingId(id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e, idx) => {
    e.preventDefault();
    setOverIdx(idx);
  };

  const handleDrop = (e, toIdx) => {
    e.preventDefault();
    const fromIdx = dragFromIdx.current;
    if (fromIdx === null || fromIdx === toIdx) { reset(); return; }
    const next = [...subTasks];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    onChange(next);
    reset();
  };

  const reset = () => { dragFromIdx.current = null; setDraggingId(null); setOverIdx(null); };

  const inputCls = `flex-1 text-xs bg-transparent outline-none text-slate-700 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500`;

  return (
    <div className="space-y-2">
      {subTasks.map((sub, idx) => {
        const rel      = relativeDate(sub.due);
        const isDrag   = draggingId === sub.id;
        const isOver   = overIdx === idx && !isDrag;
        const showDate = showDates[sub.id];

        return (
          <div key={sub.id}>
            {isOver && <div className="h-0.5 bg-indigo-400 dark:bg-indigo-500 rounded-full mx-2 mb-1" />}

            <div
              draggable={!readOnly}
              onDragStart={e => handleDragStart(e, idx, sub.id)}
              onDragOver={e => handleDragOver(e, idx)}
              onDrop={e => handleDrop(e, idx)}
              onDragEnd={reset}
              className={`
                flex items-start gap-2 p-2 rounded-xl border transition-all
                ${isDrag ? 'opacity-30 scale-95' : ''}
                ${sub.done
                  ? 'bg-slate-50/50 dark:bg-slate-800/30 border-slate-100 dark:border-slate-800'
                  : 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800'
                }
              `}
            >
              {/* Grip */}
              {!readOnly && (
                <div className="cursor-grab text-slate-200 dark:text-slate-700 mt-0.5 shrink-0">
                  <GripVertical size={13} aria-hidden="true" />
                </div>
              )}

              {/* Checkbox */}
              <button
                type="button"
                onClick={() => toggleDone(sub.id)}
                aria-label={sub.done ? 'Marquer non-fait' : 'Marquer fait'}
                style={{ width: 18, height: 18 }}
                className={`
                  shrink-0 rounded-md border-2 flex items-center justify-center
                  transition-all cursor-pointer active:scale-90 mt-0.5
                  ${sub.done
                    ? 'bg-emerald-500 border-emerald-500'
                    : `border-slate-300 dark:border-slate-600 hover:border-${ac}-400`
                  }
                `}
              >
                {sub.done && <Check size={11} className="text-white" strokeWidth={3} aria-hidden="true" />}
              </button>

              {/* Titre */}
              <div className="flex-1 min-w-0">
                {editingId === sub.id ? (
                  <input
                    autoFocus
                    type="text"
                    value={editTitle}
                    onChange={e => setEditTitle(e.target.value)}
                    onBlur={() => updateTitle(sub.id, editTitle || sub.title)}
                    onKeyDown={e => {
                      if (e.key === 'Enter')  { e.preventDefault(); updateTitle(sub.id, editTitle || sub.title); }
                      if (e.key === 'Escape') { setEditingId(null); }
                    }}
                    className={`${inputCls} w-full`}
                  />
                ) : (
                  <span
                    onClick={() => { if (!readOnly) { setEditingId(sub.id); setEditTitle(sub.title); } }}
                    className={`text-xs font-bold block cursor-text transition-colors ${
                      sub.done
                        ? 'line-through text-slate-400 dark:text-slate-500'
                        : 'text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {sub.title}
                  </span>
                )}

                {/* Date */}
                {(sub.due || showDate) && (
                  <div className="flex items-center gap-1.5 mt-1">
                    <Calendar size={10} className="text-slate-400 shrink-0" aria-hidden="true" />
                    <input
                      type="date"
                      value={sub.due || ''}
                      onChange={e => updateDue(sub.id, e.target.value)}
                      className="text-[10px] font-bold bg-transparent outline-none text-slate-500 dark:text-slate-400 cursor-pointer"
                    />
                    {rel && (
                      <span className={`text-[10px] font-bold ${rel.color}`}>{rel.label}</span>
                    )}
                  </div>
                )}
              </div>

              {/* Actions */}
              {!readOnly && (
                <div className="flex items-center gap-1 shrink-0">
                  {!sub.due && !showDate && (
                    <button
                      type="button"
                      onClick={() => setShowDates(p => ({ ...p, [sub.id]: true }))}
                      title="Ajouter une date"
                      aria-label="Ajouter une date"
                      className="p-1 rounded-md text-slate-300 dark:text-slate-600 hover:text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/20 transition-all cursor-pointer active:scale-90"
                    >
                      <Calendar size={11} aria-hidden="true" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => removeSubTask(sub.id)}
                    title="Supprimer"
                    aria-label={`Supprimer la sous-tâche ${sub.title}`}
                    className="p-1 rounded-md text-slate-300 dark:text-slate-600 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all cursor-pointer active:scale-90"
                  >
                    <X size={11} aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          </div>
        );
      })}

      {/* Champ ajout */}
      {!readOnly && (
        <div className={`flex items-center gap-2 px-2.5 py-2 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 transition-colors group`}>
          <Plus size={13} className="text-slate-300 dark:text-slate-600 group-focus-within:text-amber-500 transition-colors shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={newTitle}
            onChange={e => setNewTitle(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addSubTask(); } }}
            placeholder="Ajouter une sous-tâche..."
            className={`${inputCls} text-[12px]`}
          />
          {newTitle.trim() && (
            <button
              type="button"
              onClick={addSubTask}
              aria-label="Ajouter"
              className="shrink-0 p-1 rounded-md bg-amber-500 text-white hover:bg-amber-400 active:scale-90 transition-all cursor-pointer"
            >
              <Check size={11} strokeWidth={3} aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default SubTaskList;
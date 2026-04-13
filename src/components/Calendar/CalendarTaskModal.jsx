/**
 * CalendarTaskModal — à remplacer dans CalendarPage.jsx
 *
 * FIX : utilise ev._parentTaskId (tâche parente) au lieu de ev._taskId
 * pour les sous-tâches dont _taskId = "parentId_sub_subId".
 * Pour les tâches normales, _parentTaskId === _taskId, donc sans impact.
 */

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Calendar, Clock, ExternalLink, Tag } from 'lucide-react';

// getCat doit être importé depuis calendarHelpers dans CalendarPage
// Ce fichier expose uniquement le composant — à importer dans CalendarPage.jsx

const CalendarTaskModal = ({ ev, onClose, getCat }) => {
  const navigate = useNavigate();
  const cat = getCat(ev.category);

  const formattedDate = ev.date
    ? new Date(ev.date + 'T00:00:00').toLocaleDateString('fr-FR', {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
      })
    : null;

  const [visible, setVisible] = useState(false);
  useEffect(() => { const t = setTimeout(() => setVisible(true), 10); return () => clearTimeout(t); }, []);

  const handleClose = () => { setVisible(false); setTimeout(onClose, 200); };

  const goToTask = () => {
    // FIX : _parentTaskId → navigue vers la tâche parente
    // Pour une tâche normale : _parentTaskId === _taskId
    // Pour une sous-tâche    : _parentTaskId === parentId (pas le composite _sub_)
    const targetId = ev._parentTaskId || ev._taskId;
    navigate('/logistics', { state: { openTaskId: targetId } });
  };

  // Détecter si c'est une sous-tâche (id composite)
  const isSubTask = ev._taskId && ev._taskId.includes('_sub_');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 cursor-pointer"
      onClick={handleClose}
    >
      <div className={`absolute inset-0 bg-black/40 dark:bg-black/60 backdrop-blur-sm transition-opacity duration-200 ${visible ? 'opacity-100' : 'opacity-0'}`} />

      <div
        onClick={e => e.stopPropagation()}
        className={`
          relative w-full max-w-sm bg-white dark:bg-slate-900
          rounded-3xl shadow-2xl border border-slate-200/60 dark:border-slate-800
          overflow-hidden cursor-default
          transition-all duration-200
          ${visible ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 translate-y-4'}
        `}
      >
        <div className="p-6">

          {/* Header */}
          <div className="flex items-start justify-between gap-3 mb-5">
            <div className="flex items-center gap-3 min-w-0">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${cat.pill}`}>
                <span className="text-base font-black">✓</span>
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-0.5">
                  {isSubTask ? 'Sous-tâche planifiée' : 'Tâche planifiée'}
                </p>
                <h3 className="font-black text-slate-900 dark:text-white text-base leading-tight truncate">
                  {ev.title}
                </h3>
              </div>
            </div>
            <button type="button" onClick={handleClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer shrink-0">
              <X size={16} aria-hidden="true" />
            </button>
          </div>

          {/* Infos */}
          <div className="space-y-2 mb-6">
            {formattedDate && (
              <div className="flex items-center gap-2.5 text-sm text-slate-600 dark:text-slate-300">
                <Calendar size={13} className="text-indigo-400 shrink-0" aria-hidden="true" />
                <span className="capitalize">{formattedDate}</span>
                {ev.time && (
                  <span className="flex items-center gap-1 text-slate-400 dark:text-slate-500 text-xs font-bold ml-auto">
                    <Clock size={11} aria-hidden="true" /> {ev.time}
                  </span>
                )}
              </div>
            )}

            {ev.category && (
              <div className="flex items-center gap-2.5">
                <Tag size={12} className={`${cat.dot.replace('bg-', 'text-')} shrink-0`} aria-hidden="true" />
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400">{cat.label}</span>
              </div>
            )}

            {ev.note && (
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed pl-5 line-clamp-2">
                {ev.note}
              </p>
            )}

            {/* Indication sous-tâche */}
            {isSubTask && (
              <div className="flex items-center gap-2 px-3 py-2 bg-indigo-50 dark:bg-indigo-900/20 rounded-xl border border-indigo-100 dark:border-indigo-800/40 animate-in fade-in duration-150">
                <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400">
                  Sous-tâche — cliquer "Voir la tâche" ouvre la tâche principale
                </span>
              </div>
            )}

            {!ev.note && !ev.time && !isSubTask && (
              <p className="text-xs text-slate-400 dark:text-slate-500 italic pl-5">
                Tâche sans heure — visible toute la journée
              </p>
            )}
          </div>

          {/* Actions */}
          <div className="flex gap-2">
            <button type="button" onClick={handleClose}
              className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 text-sm font-bold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer">
              Fermer
            </button>
            <button type="button" onClick={goToTask}
              className="flex-1 py-2.5 rounded-xl bg-amber-500 text-white text-sm font-bold hover:bg-amber-400 active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer">
              {isSubTask ? 'Voir la tâche parente' : 'Voir la tâche'}
              <ExternalLink size={13} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CalendarTaskModal;
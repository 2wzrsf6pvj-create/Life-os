import React, { useState } from 'react';
import { Check, Trash2, Phone, FileText, Mail, X } from 'lucide-react';
import { getAdminDueStatus as getDueStatus } from '../../utils/dueStatus';

// Fix #9 : config type fusionnée (icône + couleur) au lieu de deux switches
const TYPE_CONFIG = {
  Appel:    { Icon: Phone,    color: 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400' },
  Document: { Icon: FileText, color: 'bg-blue-50    dark:bg-blue-900/20    text-blue-600    dark:text-blue-400'    },
  default:  { Icon: Mail,     color: 'bg-purple-50  dark:bg-purple-900/20  text-purple-600  dark:text-purple-400'  },
};

const Admin = ({ adminTasks, setAdminTasks, setEditingItem }) => {
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  // Fix #2 : une seule fonction puisque compléter = supprimer dans ce modèle
  const removeTask = (id) => {
    setAdminTasks(prev => prev.filter(t => t.id !== id));
    setConfirmDeleteId(null);
  };

  // Fix #1 : [...adminTasks].sort() — ne jamais muter le state directement
  const sortedTasks = [...adminTasks].sort(
    (a, b) => new Date(a.deadline || '2099-12-31') - new Date(b.deadline || '2099-12-31')
  );

  return (
    <div className="flex flex-col gap-3 pb-4">
      {sortedTasks.length > 0 ? (
        sortedTasks.map((task, index) => {
          const status     = getDueStatus(task.deadline);
          const StatusIcon = status.icon;
          const { Icon: TypeIcon, color: typeColor } = TYPE_CONFIG[task.type] ?? TYPE_CONFIG.default;
          const delay = Math.min(index * 50, 500);

          return (
            <div
              key={task.id}
              style={{ animationDelay: `${delay}ms` }}
              className="group flex items-center justify-between p-4 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl shadow-sm hover:shadow-md dark:hover:shadow-none hover:border-purple-200 dark:hover:border-purple-800/50 transition-all duration-200 animate-in fade-in slide-in-from-bottom-2 [animation-fill-mode:both]"
            >
              {/* GAUCHE : zone cliquable pour édition */}
              {/* Fix #3 : button au lieu de div — accessible clavier */}
              <button
                type="button"
                onClick={() => setEditingItem?.({ type: 'Document', data: task })}
                className="flex items-start gap-4 flex-1 text-left min-w-0"
                aria-label={`Modifier : ${task.title}`}
              >
                <div className={`p-3 rounded-xl shrink-0 transition-colors ${typeColor}`}>
                  {/* Fix #6 : aria-hidden sur icônes décoratives */}
                  <TypeIcon size={18} aria-hidden="true" />
                </div>

                <div className="flex flex-col min-w-0">
                  <span className="font-bold text-slate-800 dark:text-slate-200 text-sm truncate transition-colors">
                    {task.title}
                  </span>
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500">
                      {task.type}
                    </span>
                    {task.deadline && (
                      <div className={`flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border transition-colors ${status.color}`}>
                        <StatusIcon size={10} aria-hidden="true" />
                        {status.label}
                      </div>
                    )}
                  </div>
                </div>
              </button>

              {/* DROITE : actions */}
              <div className="flex items-center gap-2 pl-3 border-l border-slate-100 dark:border-slate-800 ml-3 shrink-0 transition-colors">
                {confirmDeleteId === task.id ? (
                  <div className="flex items-center gap-1 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 rounded-xl p-1.5 animate-in fade-in duration-150">
                    <span className="text-[10px] font-bold text-red-600 dark:text-red-400 px-1 hidden sm:inline">Sûr ?</span>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); removeTask(task.id); }}
                      aria-label="Confirmer la suppression"
                      className="p-1 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
                    >
                      <Check size={12} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); setConfirmDeleteId(null); }}
                      aria-label="Annuler"
                      className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 transition-colors"
                    >
                      <X size={12} aria-hidden="true" />
                    </button>
                  </div>
                ) : (
                  <>
                    {/* Fix #4 : aria-label au lieu de title= */}
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); removeTask(task.id); }}
                      aria-label={`Terminer : ${task.title}`}
                      className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-400 dark:text-slate-500 hover:bg-emerald-500 hover:text-white dark:hover:bg-emerald-600 transition-all shadow-sm active:scale-95"
                    >
                      <Check size={18} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); setConfirmDeleteId(task.id); }}
                      aria-label={`Supprimer : ${task.title}`}
                      className="p-2 rounded-xl text-slate-300 dark:text-slate-600 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-500 dark:hover:text-red-400 transition-all md:opacity-0 md:group-hover:opacity-100"
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })
      ) : (
        <div className="flex flex-col items-center justify-center py-12 text-slate-400 dark:text-slate-500 bg-slate-50/50 dark:bg-slate-800/30 rounded-3xl border border-dashed border-slate-200 dark:border-slate-700 transition-colors animate-in zoom-in-95 duration-300">
          <div className="w-16 h-16 bg-white dark:bg-slate-800 rounded-full flex items-center justify-center shadow-sm mb-3 transition-colors">
            <Check size={32} className="text-emerald-400 dark:text-emerald-500" aria-hidden="true" />
          </div>
          <p className="text-sm font-bold text-slate-600 dark:text-slate-300 transition-colors">Aucune démarche en attente</p>
          <p className="text-xs text-slate-400 dark:text-slate-500 transition-colors">Vous êtes à jour dans vos papiers !</p>
        </div>
      )}
    </div>
  );
};

export default Admin;
import { ICONS } from '../../utils/icons';
import React from 'react';
import Operations from './Operations';

const {
  Bell, CheckCircle2, ShoppingCart, CalendarDays, AlertCircle, ArrowRight,
} = ICONS;

const LogisticsAlerts = ({
  shoppingList      = [],
  setSupplies,
  maintenanceUrgent = [],
  setMaintenance,
  adminUrgent       = [],
  setAdminTasks,
  setEditingItem,
  setActiveView,
  setCompletedTasks,
  maintenance       = [],
  adminTasks        = [],
}) => {
  const combinedTasks  = [
    ...maintenanceUrgent.map(m => ({ ...m, _source: 'maintenance' })),
    ...adminUrgent.map(a => ({ ...a, _source: 'admin' })),
  ];

  const hasUrgentTasks   = combinedTasks.length > 0;
  const hasShoppingItems = shoppingList.length > 0;
  const isAllClear       = !hasUrgentTasks;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">

      {/* ── HEADER — cohérent avec LogisticsFocus ── */}
      <div className="flex items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 transition-colors ${
            isAllClear
              ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-500'
              : 'bg-rose-50 dark:bg-rose-900/20 text-rose-500'
          }`}>
            <Bell size={20} aria-hidden="true" className={isAllClear ? '' : 'animate-ring'} />
          </div>
          <div>
            <h2 className="text-base font-black text-slate-800 dark:text-white leading-none">
              Centre d'Urgences
            </h2>
            <p className="text-xs font-medium text-slate-400 dark:text-slate-500 mt-0.5">
              {isAllClear
                ? 'Aucune tâche urgente — tout est à jour.'
                : `${combinedTasks.length} tâche${combinedTasks.length > 1 ? 's' : ''} nécessite${combinedTasks.length > 1 ? 'nt' : ''} votre attention.`}
            </p>
          </div>
        </div>

        {/* Badge urgences — cohérent avec les pills du module */}
        {hasUrgentTasks && (
          <span className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800/30 rounded-xl text-xs font-black text-rose-600 dark:text-rose-400">
            <AlertCircle size={12} aria-hidden="true" />
            {combinedTasks.length} urgence{combinedTasks.length > 1 ? 's' : ''}
          </span>
        )}
        {isAllClear && (
          <span className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800/30 rounded-xl text-xs font-black text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 size={12} aria-hidden="true" />
            Tout est OK
          </span>
        )}
      </div>

      {isAllClear && !hasShoppingItems ? (

        /* ── ÉTAT ZEN TOTAL ── */
        <div className="flex flex-col items-center justify-center py-12 text-center animate-in fade-in zoom-in-95 duration-700">
          <div className="w-14 h-14 bg-emerald-50 dark:bg-emerald-900/20 rounded-2xl flex items-center justify-center mb-4">
            <CheckCircle2 size={28} className="text-emerald-500" aria-hidden="true" />
          </div>
          <h3 className="text-base font-bold text-slate-800 dark:text-white">Tout est sous contrôle</h3>
          <p className="text-slate-500 dark:text-slate-400 mt-2 max-w-xs mx-auto">
            Aucune tâche urgente ni article à acheter pour le moment.
          </p>
          {setActiveView && (
            <button type="button" onClick={() => setActiveView('operations')}
              className="mt-6 flex items-center gap-2 px-4 py-2.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-xl text-sm font-bold hover:bg-orange-50 dark:hover:bg-orange-900/20 hover:text-orange-600 dark:hover:text-orange-400 transition-all">
              Voir toutes les tâches <ArrowRight size={15} />
            </button>
          )}
        </div>

      ) : (

        <div className="space-y-6">

          {/* ── TÂCHES URGENTES ── */}
          {hasUrgentTasks && (
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-black text-slate-400 dark:text-slate-500 flex items-center gap-2 text-[11px] uppercase tracking-widest">
                  <CalendarDays size={14} className="text-rose-500" aria-hidden="true" />
                  Tâches urgentes
                </h3>
                {setActiveView && (
                  <button type="button" onClick={() => setActiveView('operations')}
                    className="flex items-center gap-1 text-[10px] font-bold text-orange-500 hover:text-orange-600 transition-colors">
                    Tout voir <ArrowRight size={11} />
                  </button>
                )}
              </div>
              <div className="animate-in slide-in-from-top-2 duration-500">
                <Operations
                  operations={combinedTasks}
                  setMaintenance={setMaintenance}
                  setAdminTasks={setAdminTasks}
                  setEditingItem={setEditingItem}
                  setCompletedTasks={setCompletedTasks}
                />
              </div>
            </section>
          )}

          {/* ── COURSES ── */}
          {hasShoppingItems && (
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-black text-slate-400 dark:text-slate-500 flex items-center gap-2 text-[11px] uppercase tracking-widest">
                  <ShoppingCart size={14} className="text-blue-500" aria-hidden="true" />
                  Articles à acheter
                  <span className="text-[10px] font-bold px-2 py-0.5 bg-blue-50 dark:bg-blue-900/30 text-blue-500 rounded-lg border border-blue-100 dark:border-blue-800/30 normal-case tracking-normal">
                    {shoppingList.length} article{shoppingList.length > 1 ? 's' : ''}
                  </span>
                </h3>
                {setActiveView && (
                  <button type="button" onClick={() => setActiveView('courses')}
                    className="flex items-center gap-1 text-[10px] font-bold text-orange-500 hover:text-orange-600 transition-colors">
                    Voir les courses <ArrowRight size={11} />
                  </button>
                )}
              </div>
              <div className="animate-in slide-in-from-bottom-2 duration-500 space-y-2">
                {shoppingList.slice(0, 6).map((item, i) => (
                  <div key={item.id} style={{animationDelay:`${i*40}ms`}}
                    className="flex items-center gap-3 px-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl animate-in fade-in [animation-fill-mode:both]">
                    <span className="text-base shrink-0">{item.icon || '🛒'}</span>
                    <span className="flex-1 text-sm font-bold text-slate-700 dark:text-slate-200 truncate">{item.item}</span>
                    {item.plannedDay && (
                      <span className="text-[9px] font-black text-orange-500 bg-orange-50 dark:bg-orange-900/20 px-1.5 py-0.5 rounded-md border border-orange-100 dark:border-orange-800/30">{item.plannedDay.slice(0,3)}</span>
                    )}
                  </div>
                ))}
                {shoppingList.length > 6 && (
                  <p className="text-xs text-slate-400 text-center pt-1">+ {shoppingList.length - 6} autre{shoppingList.length > 7 ? 's' : ''}</p>
                )}
              </div>
            </section>
          )}

          {/* ── Zen partiel : tâches OK mais courses présentes ── */}
          {isAllClear && hasShoppingItems && (
            <div className="flex items-center gap-3 p-4 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-800/30 rounded-2xl">
              <CheckCircle2 size={18} className="text-emerald-500 shrink-0" aria-hidden="true" />
              <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400">
                Aucune tâche urgente — pensez juste à passer faire les courses.
              </p>
            </div>
          )}

        </div>
      )}
    </div>
  );
};

export default LogisticsAlerts;
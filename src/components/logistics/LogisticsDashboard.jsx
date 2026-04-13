import { ICONS } from '../../utils/icons';
import React, { useState, useEffect } from 'react';
import Operations  from './Operations';
import WeeklyMenu  from './WeeklyMenu';
import WishList    from './WishList';

const {
  ShoppingCart, ChevronRight, ChevronDown, AlertCircle, CheckCircle2, ListTodo, Clock, Plus, Utensils, ShoppingBag,
  CalendarDays, ArrowRight,
} = ICONS;

// ── Helper : label de date relatif ───────────────────────────────────────────
const getRelativeLabel = (dateStr) => {
  if (!dateStr) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  const target = new Date(y, m - 1, d); target.setHours(0,0,0,0);
  const today  = new Date(); today.setHours(0,0,0,0);
  const diff   = Math.round((target - today) / 86400000);
  if (diff < 0)   return { label: `${Math.abs(diff)}j de retard`, color: 'text-rose-600 dark:text-rose-400',   bg: 'bg-rose-50 dark:bg-rose-900/20 border-rose-200 dark:border-rose-800/40'   };
  if (diff === 0) return { label: "Aujourd'hui",                   color: 'text-orange-600 dark:text-orange-400', bg: 'bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-800/40' };
  if (diff === 1) return { label: 'Demain',                        color: 'text-amber-600 dark:text-amber-400',  bg: 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800/40'  };
  if (diff <= 7)  return { label: target.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }), color: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800/40' };
  return { label: target.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }), color: 'text-slate-500 dark:text-slate-400', bg: 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700' };
};

const CAT_DOT = {
  'Santé':         'bg-rose-400',
  'Finance':       'bg-green-400',
  'Famille':       'bg-pink-400',
  'Logistique':    'bg-amber-400',
  'Travail':       'bg-blue-400',
  'Bien-être':     'bg-teal-400',
  'Administratif': 'bg-purple-400',
};

// ── BARRE DE STATS ────────────────────────────────────────────────────────────
const StatsBar = ({ maintenance, adminTasks, completedTasks, setActiveView }) => {
  const now   = new Date();
  const month = now.getMonth();
  const year  = now.getFullYear();

  const doneThisMonth = [
    ...maintenance.flatMap(m => (m.history || []).filter(h => {
      const d = new Date(h);
      return d.getMonth() === month && d.getFullYear() === year;
    })),
    ...completedTasks.filter(t => {
      if (!t.completedAt) return false;
      const d = new Date(t.completedAt);
      return d.getMonth() === month && d.getFullYear() === year;
    }),
  ].length;

  const totalDuration = [...maintenance, ...adminTasks]
    .reduce((s, t) => s + (t.duration || 0), 0);
  const fmtDuration = totalDuration >= 60
    ? `${Math.floor(totalDuration/60)}h${totalDuration%60 ? totalDuration%60+'min' : ''}`
    : totalDuration ? `${totalDuration} min` : null;

  const todayOD = new Date(); todayOD.setHours(0,0,0,0);
  const overdueCount = [...maintenance, ...adminTasks].filter(t => {
    const raw = t.due || t.deadline;
    if (!raw) return false;
    const [y, m, d] = raw.split('-').map(Number);
    if (!y) return false;
    return new Date(y, m-1, d) < todayOD;
  }).length;

  const stats = [
    doneThisMonth > 0 ? { label: 'Accomplies ce mois', value: doneThisMonth, color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-900/20' } : null,
    fmtDuration        ? { label: 'Durée estimée',      value: fmtDuration,   color: 'text-orange-600 dark:text-orange-400',  bg: 'bg-orange-50 dark:bg-orange-900/20'  } : null,
    overdueCount > 0   ? { label: 'En retard',          value: overdueCount,  color: 'text-rose-600 dark:text-rose-400',      bg: 'bg-rose-50 dark:bg-rose-900/20'      } : null,
  ].filter(Boolean);

  if (!stats.length) return null;

  return (
    <div className="flex gap-2 px-5 pb-4">
      {stats.map((s, i) => {
        const isHistory = s.label === 'Accomplies ce mois';
        const Wrapper   = isHistory ? 'button' : 'div';
        return (
          <Wrapper key={i} type={isHistory ? 'button' : undefined}
            onClick={isHistory && setActiveView ? () => setActiveView('operations') : undefined}
            className={`flex-1 flex flex-col items-center justify-center py-2 px-1 rounded-xl transition-colors ${s.bg} ${isHistory ? 'cursor-pointer hover:brightness-95 active:scale-95' : ''}`}>
            <p className={`text-sm font-black ${s.color}`}>{s.value}</p>
            <p className="text-[8px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide text-center leading-tight mt-0.5">{s.label}</p>
            {isHistory && <p className="text-[7px] font-bold text-slate-400 dark:text-slate-600 mt-0.5">Voir →</p>}
          </Wrapper>
        );
      })}
    </div>
  );
};

// ── PROCHAINES ACTIONS ────────────────────────────────────────────────────────
const NextActionsPreview = ({ maintenance = [], adminTasks = [], setActiveView, setEditingItem, operationsUrgent = [] }) => {
  const today = new Date(); today.setHours(0,0,0,0);
  const sevenDaysAgo = new Date(today); sevenDaysAgo.setDate(today.getDate() - 7);
  const urgentIds    = new Set(operationsUrgent.map(t => t.id));

  const allSorted = [
    ...maintenance.map(t => ({ ...t, _source: 'maintenance', _label: t.task  || 'Sans nom', _due: t.due      || null })),
    ...adminTasks.map(t  => ({ ...t, _source: 'admin',       _label: t.title || t.task || 'Sans nom', _due: t.deadline || t.due || null })),
  ]
    .filter(t => !urgentIds.has(t.id))
    .filter(t => {
      if (!t.lastDone) return true;
      const [y, m, d] = t.lastDone.split('-').map(Number);
      if (!y) return true;
      return new Date(y, m - 1, d) < sevenDaysAgo;
    })
    .sort((a, b) => {
      const parseD = str => { if (!str) return new Date('2099-12-31'); const [y,m,d] = str.split('-').map(Number); return new Date(y, m-1, d); };
      return parseD(a._due) - parseD(b._due);
    })
    .slice(0, 3);

  if (!allSorted.length) return null;

  return (
    <div className="mt-3 space-y-1.5">
      <div className="flex items-center justify-between mb-3">
        <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
          <CalendarDays size={11} aria-hidden="true" /> Prochaines actions
        </p>
        <button type="button" onClick={() => setActiveView('operations')}
          className="text-[10px] font-bold text-orange-500 hover:text-orange-600 dark:text-orange-400 flex items-center gap-0.5 transition-colors cursor-pointer">
          Tout voir <ArrowRight size={11} />
        </button>
      </div>

      {allSorted.map((task, i) => {
        const rel = getRelativeLabel(task._due);
        const dot = CAT_DOT[task.category] ?? 'bg-slate-300';
        return (
          <button key={`${task._source}-${task.id}`} type="button"
            onClick={() => setEditingItem?.({ type: task._source === 'maintenance' ? 'Tâche' : 'Document', data: task })}
            style={{ animationDelay: `${i * 60}ms` }}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 hover:border-orange-200 dark:hover:border-orange-800/30 hover:bg-white dark:hover:bg-slate-800 hover:shadow-sm transition-all text-left animate-in fade-in slide-in-from-bottom-1 [animation-fill-mode:both] cursor-pointer">
            <span className={`w-2 h-2 rounded-full shrink-0 ${dot}`} aria-hidden="true" />
            <span className="flex-1 text-xs font-bold text-slate-700 dark:text-slate-200 truncate">{task._label}</span>
            {rel ? (
              <span className={`text-[9px] font-black px-2 py-0.5 rounded-full border shrink-0 ${rel.bg} ${rel.color}`}>{rel.label}</span>
            ) : (
              <span className="text-[9px] font-bold text-slate-400 shrink-0">Sans date</span>
            )}
            <ChevronRight size={12} className="text-slate-300 dark:text-slate-600 shrink-0" aria-hidden="true" />
          </button>
        );
      })}
    </div>
  );
};

const LOAD_LOGISTICS_VISIBLE = () => {
  try {
    const saved = localStorage.getItem('dashboard_logistics_visible');
    if (saved) return JSON.parse(saved);
  } catch {}
  return { tasks: true, courses: true, wish: true };
};

// ─────────────────────────────────────────────────────────────────────────────
// COMPOSANT PRINCIPAL
// ─────────────────────────────────────────────────────────────────────────────
const LogisticsDashboard = ({
  logisticsVisible: logisticsVisibleProp = null,
  setActiveView,
  supplies         = [],
  setSupplies,
  shoppingList     = [],
  operationsUrgent = [],
  maintenance      = [],
  adminTasks       = [],
  setMaintenance,
  setAdminTasks,
  setEditingItem,
  onAddTask,
  completedTasks   = [],
  setCompletedTasks,
  wishlist         = [],
  setWishlist,
}) => {
  const totalOps    = maintenance.length + adminTasks.length;
  const urgentCount = operationsUrgent.length;
  const [mounted,   setMounted] = useState(false);

  // ── Listener storage : recharge adminTasks et maintenance ─────────────────
  // Déclenché par AddTaskInline (contact → tâche) via StorageEvent dispatch
  // et par tout autre composant qui modifie ces clés directement
  useEffect(() => {
    const handleStorage = (e) => {
      if (e.key === 'life_os_admin_v1') {
        try {
          const raw = localStorage.getItem('life_os_admin_v1');
          if (raw) setAdminTasks(JSON.parse(raw));
        } catch {}
      }
      if (e.key === 'life_os_maintenance_v1') {
        try {
          const raw = localStorage.getItem('life_os_maintenance_v1');
          if (raw) setMaintenance(JSON.parse(raw));
        } catch {}
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [setAdminTasks, setMaintenance]);

  // Persistance collapse
  const loadCollapse = () => {
    try { return JSON.parse(localStorage.getItem('life_os_dashboard_logistics_collapse_v1') || '{}'); }
    catch { return {}; }
  };
  const visib        = logisticsVisibleProp ?? LOAD_LOGISTICS_VISIBLE();
  const blockVisible = (key) => visib[key] !== false;

  const [tasksOpen,   setTasksOpenRaw]   = useState(() => loadCollapse().tasks   !== false);
  const [coursesOpen, setCoursesOpenRaw] = useState(() => loadCollapse().courses !== false);
  const [wishOpen,    setWishOpenRaw]    = useState(() => loadCollapse().wish    !== false);

  const saveCollapse = (key, value) => {
    try {
      const current = loadCollapse();
      localStorage.setItem('life_os_dashboard_logistics_collapse_v1', JSON.stringify({ ...current, [key]: value }));
    } catch {}
  };

  const setTasksOpen   = (v) => { const val = typeof v === 'function' ? v(tasksOpen)   : v; setTasksOpenRaw(val);   saveCollapse('tasks',   val); };
  const setCoursesOpen = (v) => { const val = typeof v === 'function' ? v(coursesOpen) : v; setCoursesOpenRaw(val); saveCollapse('courses', val); };
  const setWishOpen    = (v) => { const val = typeof v === 'function' ? v(wishOpen)    : v; setWishOpenRaw(val);    saveCollapse('wish',    val); };

  useEffect(() => { const t = setTimeout(() => setMounted(true), 50); return () => clearTimeout(t); }, []);

  const parseD = (str) => {
    if (!str) return new Date(2099, 11, 31);
    const [y, m, d] = str.split('-').map(Number);
    return y ? new Date(y, m-1, d) : new Date(2099, 11, 31);
  };
  const previewOps = [...operationsUrgent]
    .sort((a, b) => parseD(a.due || a.deadline) - parseD(b.due || b.deadline))
    .slice(0, 3);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">

      {/* ── TÂCHES — 7 cols ── */}
      <div className={`lg:col-span-7 flex flex-col transition-all duration-500 ${blockVisible('tasks') ? '' : 'hidden'} ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"}`} style={{ transitionDelay: "0ms" }}>
        <div className="bg-white dark:bg-slate-900 rounded-4xl border border-slate-100 dark:border-slate-800 shadow-xl shadow-slate-200/40 dark:shadow-none overflow-hidden group hover:border-orange-200 dark:hover:border-orange-800/50 hover:shadow-2xl hover:shadow-slate-200/60 dark:hover:shadow-none transition-all duration-300">

          <div className="p-8 border-b border-slate-50 dark:border-slate-800/50 flex justify-between items-center bg-gradient-to-r from-orange-50/40 dark:from-orange-900/10 to-transparent transition-colors">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400 rounded-2xl flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform">
                <ListTodo size={24} aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-slate-800 dark:text-white transition-colors">Tâches</h3>
                <p className="text-sm font-medium transition-colors">
                  {urgentCount > 0
                    ? <span className="text-rose-500 dark:text-rose-400 font-bold">{urgentCount} urgence{urgentCount > 1 ? 's' : ''} · </span>
                    : null}
                  <span className="text-slate-500 dark:text-slate-400">{totalOps} tâche{totalOps !== 1 ? 's' : ''} au total</span>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {tasksOpen && onAddTask && (
                <button type="button" onClick={onAddTask} aria-label="Ajouter une tâche"
                  className="p-2 bg-orange-50 dark:bg-orange-900/20 border border-orange-100 dark:border-orange-800/30 rounded-xl text-orange-600 dark:text-orange-400 hover:bg-orange-100 dark:hover:bg-orange-900/40 transition-all shadow-sm cursor-pointer">
                  <Plus size={16} aria-hidden="true" />
                </button>
              )}
              {tasksOpen && (
                <button type="button" onClick={() => setActiveView('operations')} aria-label="Ouvrir les tâches"
                  className="px-4 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-orange-600 dark:hover:text-orange-400 hover:border-orange-200 dark:hover:border-orange-700 transition-all shadow-sm flex items-center gap-2 cursor-pointer">
                  Tout voir <ChevronRight size={14} aria-hidden="true" />
                </button>
              )}
              <button type="button" onClick={() => setTasksOpen(v => !v)}
                aria-label={tasksOpen ? 'Réduire les tâches' : 'Développer les tâches'}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer">
                <ChevronDown size={16} className={`transition-transform duration-300 ${tasksOpen ? '' : '-rotate-90'}`} />
              </button>
            </div>
          </div>

          {tasksOpen && (
            <div>
              <div className="p-5">
                {urgentCount > 0 ? (
                  <div className="space-y-3">
                    <p className="text-[10px] font-black text-rose-500 uppercase tracking-widest flex items-center gap-1.5">
                      <AlertCircle size={11} aria-hidden="true" /> Échéances imminentes
                    </p>
                    <Operations
                      operations={previewOps}
                      setMaintenance={setMaintenance}
                      setAdminTasks={setAdminTasks}
                      setEditingItem={setEditingItem}
                      setCompletedTasks={setCompletedTasks}
                    />
                    {urgentCount > 3 && (
                      <button type="button" onClick={() => setActiveView('operations')}
                        className="w-full py-2 text-xs font-bold text-orange-500 dark:text-orange-400 hover:text-orange-700 transition-colors cursor-pointer">
                        + {urgentCount - 3} autre{urgentCount - 4 >= 0 ? 's' : ''} urgence{urgentCount - 4 >= 0 ? 's' : ''}
                      </button>
                    )}
                  </div>
                ) : totalOps > 0 ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2.5 px-3 py-2.5 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-800/30 rounded-xl transition-colors">
                      <CheckCircle2 size={15} className="text-emerald-500 shrink-0" aria-hidden="true" />
                      <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400">Aucune urgence — toutes vos échéances sont sous contrôle.</p>
                    </div>
                    {(() => {
                      const _sevenDaysAgo = new Date(); _sevenDaysAgo.setHours(0,0,0,0); _sevenDaysAgo.setDate(_sevenDaysAgo.getDate() - 7);
                      const _isRecent = (lastDone) => {
                        if (!lastDone) return false;
                        const [y, m, d] = lastDone.split('-').map(Number);
                        return y && new Date(y, m-1, d) >= _sevenDaysAgo;
                      };
                      const allOps = [
                        ...maintenance.filter(t => !_isRecent(t.lastDone)).map(t => ({ category: t.category || 'Logistique' })),
                        ...adminTasks.filter(t  => !_isRecent(t.lastDone)).map(t  => ({ category: t.category || 'Administratif' })),
                      ];
                      const counts = allOps.reduce((acc, op) => {
                        acc[op.category] = (acc[op.category] || 0) + 1;
                        return acc;
                      }, {});
                      const STYLE = {
                        'Santé':         'bg-rose-50   dark:bg-rose-900/20   text-rose-600   dark:text-rose-400   border-rose-100   dark:border-rose-800/30',
                        'Finance':       'bg-green-50  dark:bg-green-900/20  text-green-600  dark:text-green-400  border-green-100  dark:border-green-800/30',
                        'Famille':       'bg-pink-50   dark:bg-pink-900/20   text-pink-600   dark:text-pink-400   border-pink-100   dark:border-pink-800/30',
                        'Logistique':    'bg-amber-50  dark:bg-amber-900/20  text-amber-600  dark:text-amber-400  border-amber-100  dark:border-amber-800/30',
                        'Travail':       'bg-blue-50   dark:bg-blue-900/20   text-blue-600   dark:text-blue-400   border-blue-100   dark:border-blue-800/30',
                        'Bien-être':     'bg-teal-50   dark:bg-teal-900/20   text-teal-600   dark:text-teal-400   border-teal-100   dark:border-teal-800/30',
                        'Administratif': 'bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400 border-purple-100 dark:border-purple-800/30',
                      };
                      const DEFAULT_STYLE = 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-100 dark:border-slate-700';
                      return (
                        <div className="grid grid-cols-2 gap-2">
                          {Object.entries(counts).map(([cat, count], i) => (
                            <div key={cat}
                              style={{ animationDelay: `${i * 80}ms` }}
                              onClick={() => setActiveView('operations')}
                              className={`flex items-center justify-between px-3 py-2 rounded-xl border transition-all duration-200 hover:scale-[1.02] hover:shadow-sm cursor-pointer animate-in fade-in zoom-in-95 [animation-fill-mode:both] ${STYLE[cat] ?? DEFAULT_STYLE}`}>
                              <p className="text-[10px] font-bold truncate pr-1">{cat}</p>
                              <span className="text-xs font-black shrink-0">{count}</span>
                            </div>
                          ))}
                        </div>
                      );
                    })()}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-10 text-center">
                    <div className="w-14 h-14 bg-slate-50 dark:bg-slate-800 rounded-2xl flex items-center justify-center mb-3">
                      <Clock size={28} className="text-slate-300 dark:text-slate-600" aria-hidden="true" />
                    </div>
                    <p className="text-sm font-bold text-slate-500 dark:text-slate-400">Aucune tâche planifiée</p>
                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 mb-4">Ajoutez une maintenance ou une démarche admin.</p>
                    {onAddTask && (
                      <button type="button" onClick={onAddTask}
                        className="flex items-center gap-2 px-4 py-2 bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400 border border-orange-100 dark:border-orange-800/30 rounded-xl text-xs font-bold hover:bg-orange-100 transition-colors cursor-pointer">
                        <Plus size={14} aria-hidden="true" /> Créer une tâche
                      </button>
                    )}
                  </div>
                )}
              </div>

              {totalOps > 0 && (
                <>
                  <StatsBar
                    maintenance={maintenance}
                    adminTasks={adminTasks}
                    completedTasks={completedTasks}
                    setActiveView={setActiveView}
                  />
                  <div className="px-5 pb-4">
                    <NextActionsPreview
                      maintenance={maintenance}
                      adminTasks={adminTasks}
                      operationsUrgent={operationsUrgent}
                      setActiveView={setActiveView}
                      setEditingItem={setEditingItem}
                    />
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ── COLONNE DROITE ── */}
      <div className={`lg:col-span-5 flex flex-col gap-5 transition-all duration-500 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"}`} style={{ transitionDelay: "150ms" }}>

        {/* Courses — collapsible */}
        <div className={`bg-white dark:bg-slate-900 rounded-4xl border border-slate-100 dark:border-slate-800 shadow-xl shadow-slate-200/40 dark:shadow-none overflow-hidden group hover:border-orange-200 dark:hover:border-orange-800/50 hover:shadow-2xl dark:hover:shadow-none transition-all duration-300 ${!blockVisible('courses') ? 'hidden' : ''}`}>
          <div className="px-6 py-4 border-b border-slate-50 dark:border-slate-800/50 bg-gradient-to-r from-orange-50/30 dark:from-orange-900/10 to-transparent transition-colors">
            <div className="flex items-center justify-between">
              <button type="button" onClick={() => setActiveView('courses')} className="flex items-center gap-3 text-left flex-1 min-w-0 cursor-pointer">
                <div className="w-10 h-10 bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400 rounded-2xl flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform shrink-0">
                  <ShoppingCart size={20} aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-800 dark:text-white">Courses & Menu</h3>
                  <p className="text-xs font-medium">
                    {shoppingList.length > 0
                      ? <span className="text-orange-600 dark:text-orange-400 font-bold">{shoppingList.length} article{shoppingList.length > 1 ? 's' : ''}</span>
                      : <span className="text-slate-500 dark:text-slate-400">Aucun article</span>}
                  </p>
                </div>
              </button>
              <div className="flex items-center gap-2 shrink-0">
                {coursesOpen && (
                  <ChevronRight size={16} className="text-slate-300 dark:text-slate-600 group-hover:text-orange-500 group-hover:translate-x-0.5 transition-all" aria-hidden="true" />
                )}
                <button type="button" onClick={() => setCoursesOpen(v => !v)}
                  aria-label={coursesOpen ? 'Réduire les courses' : 'Développer les courses'}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer">
                  <ChevronDown size={16} className={`transition-transform duration-300 ${coursesOpen ? '' : '-rotate-90'}`} />
                </button>
              </div>
            </div>
          </div>
          {coursesOpen && (
            <div className="p-4">
              {shoppingList.length > 0 ? (
                <div className="space-y-1.5">
                  {shoppingList.slice(0, 4).map((item, i) => (
                    <div key={item.id}
                      style={{ animationDelay: `${i * 60}ms` }}
                      onClick={() => setActiveView('courses')}
                      className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-700/50 animate-in fade-in [animation-fill-mode:both] duration-300 hover:border-orange-200 transition-colors cursor-pointer">
                      <span className="text-sm">{item.icon || '🛒'}</span>
                      <span className="flex-1 text-xs font-bold text-slate-700 dark:text-slate-200 truncate">{item.item}</span>
                      {item.plannedDay
                        ? <span className="text-[9px] font-black text-orange-500 bg-orange-50 dark:bg-orange-900/20 px-1.5 py-0.5 rounded-md border border-orange-100 dark:border-orange-800/30">{item.plannedDay.slice(0,3)}</span>
                        : <span className="text-[9px] font-bold text-amber-500 bg-amber-50 dark:bg-amber-900/20 px-1.5 py-0.5 rounded-md border border-amber-100 dark:border-amber-800/30">+ Jour</span>}
                    </div>
                  ))}
                  {shoppingList.length > 4 && (
                    <p className="text-xs text-slate-400 text-center pt-1">+ {shoppingList.length - 4} autre{shoppingList.length - 4 > 1 ? 's' : ''}</p>
                  )}
                </div>
              ) : (
                <button type="button" onClick={() => setActiveView('courses')}
                  className="w-full flex items-center gap-3 p-3 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 hover:border-orange-300 dark:hover:border-orange-700 text-slate-400 hover:text-orange-500 transition-all group/empty cursor-pointer">
                  <ShoppingCart size={16} className="shrink-0 group-hover/empty:scale-110 transition-transform" />
                  <span className="text-xs font-bold">Planifier les courses de la semaine</span>
                  <ChevronRight size={13} className="ml-auto shrink-0" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Liste de souhaits — collapsible */}
        <div className={`bg-white dark:bg-slate-900 rounded-4xl border border-slate-100 dark:border-slate-800 shadow-xl shadow-slate-200/40 dark:shadow-none overflow-hidden group transition-all duration-300 hover:border-orange-200 dark:hover:border-orange-800/50 hover:shadow-2xl dark:hover:shadow-none ${!blockVisible('wish') ? 'hidden' : ''}`}>
          <div className="px-6 py-4 border-b border-slate-50 dark:border-slate-800/50 bg-gradient-to-r from-orange-50/30 dark:from-orange-900/10 to-transparent transition-colors">
            <div className="flex items-center justify-between">
              <button type="button" onClick={() => setActiveView('stock')} className="flex items-center gap-3 text-left flex-1 min-w-0 cursor-pointer">
                <div className="w-10 h-10 bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400 rounded-2xl flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform shrink-0">
                  <ShoppingBag size={20} aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-800 dark:text-white">Liste de souhaits</h3>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {wishlist.length > 0
                      ? `${wishlist.length} article${wishlist.length > 1 ? 's' : ''} · ${
                          wishlist.filter(i => i.priority === 'urgent').length > 0
                            ? wishlist.filter(i => i.priority === 'urgent').length + ' urgent' + (wishlist.filter(i => i.priority === 'urgent').length > 1 ? 's' : '')
                            : 'en attente'
                        }`
                      : 'Aucun souhait'}
                  </p>
                </div>
              </button>
              <div className="flex items-center gap-2 shrink-0">
                {wishOpen && <ChevronRight size={16} className="text-slate-300 dark:text-slate-600 group-hover:text-orange-500 transition-all" aria-hidden="true" />}
                <button type="button" onClick={() => setWishOpen(v => !v)}
                  aria-label={wishOpen ? 'Réduire' : 'Développer'}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer">
                  <ChevronDown size={16} className={`transition-transform duration-300 ${wishOpen ? '' : '-rotate-90'}`} />
                </button>
              </div>
            </div>
          </div>
          {wishOpen && (
            <div className="p-4">
              {wishlist.length === 0 ? (
                <button type="button" onClick={() => setActiveView('stock')}
                  className="w-full flex items-center gap-3 p-3 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 hover:border-orange-300 dark:hover:border-orange-700 text-slate-400 hover:text-orange-500 transition-all cursor-pointer">
                  <ShoppingBag size={16} className="shrink-0" />
                  <span className="text-xs font-bold">Ajouter des souhaits</span>
                  <ChevronRight size={13} className="ml-auto shrink-0" />
                </button>
              ) : (
                <WishList wishlist={wishlist} setWishlist={setWishlist} noHeader />
              )}
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

export default LogisticsDashboard;
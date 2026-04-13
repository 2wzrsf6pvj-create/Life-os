import { ICONS } from '../../../utils/icons';
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Card from '../../ui/Card';

const {
  ClipboardList, Check, Plus, AlertCircle, ListTodo, User,
} = ICONS;

const CAT_DOT = {
  'Mon Quotidien': 'bg-amber-400',
  'Santé'        : 'bg-rose-400',
  'Finance'      : 'bg-green-400',
  'Famille'      : 'bg-pink-400',
  'Travail'      : 'bg-blue-400',
  'Bien-être'    : 'bg-teal-400',
};

const LOGISTICS_KEYS = new Set(['life_os_maintenance_v1', 'life_os_admin_v1']);

const parseLocalDate = (str) => {
  if (!str) return null;
  const [y, m, d] = str.split('-').map(Number);
  if (!y) return null;
  const date = new Date(y, m - 1, d);
  date.setHours(0, 0, 0, 0);
  return date;
};

// ── Mini barre sous-tâches ────────────────────────────────────────────────────
const SubTaskMini = ({ subTasks = [] }) => {
  if (!subTasks.length) return null;
  const done  = subTasks.filter(s => s.done).length;
  const total = subTasks.length;
  const pct   = Math.round((done / total) * 100);
  const full  = done === total;
  return (
    <div className="flex items-center gap-1.5 mt-1 pl-4">
      <div className="flex-1 h-1 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${full ? 'bg-emerald-500' : 'bg-indigo-400 dark:bg-indigo-500'}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className={`text-[9px] font-black shrink-0 ${full ? 'text-emerald-500 dark:text-emerald-400' : 'text-indigo-500 dark:text-indigo-400'}`}>
        {done}/{total}
      </span>
    </div>
  );
};

// ── Charge les tâches depuis localStorage ─────────────────────────────────────
const loadTasks = (todayISO, today) => {
  const getDiff = (due) => {
    const d = parseLocalDate(due);
    return d ? Math.ceil((d - today) / 86400000) : null;
  };
  try {
    const maintenance = JSON.parse(localStorage.getItem('life_os_maintenance_v1') || '[]');
    const adminTasks  = JSON.parse(localStorage.getItem('life_os_admin_v1') || '[]');
    return [
      ...maintenance.filter(t => t.lastDone !== todayISO).map(t => ({ ...t })),
      ...adminTasks.filter(t => t.lastDone !== todayISO).map(t => ({
        ...t,
        task: t.task || t.title || 'Document',
      })),
    ]
      .map(t => ({ ...t, diff: getDiff(t.due || t.deadline) }))
      .sort((a, b) => {
        if (a.diff === null && b.diff === null) return 0;
        if (a.diff === null) return 1;
        if (b.diff === null) return -1;
        return a.diff - b.diff;
      });
  } catch { return []; }
};

// ─────────────────────────────────────────────────────────────────────────────
export const LogisticsCard = () => {
  const navigate = useNavigate();
  const [mounted, setMounted] = useState(false);

  const today    = new Date(); today.setHours(0, 0, 0, 0);
  const todayISO = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`;

  const [allTasks, setAllTasks] = useState(() => loadTasks(todayISO, today));

  // Refresh au montage
  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 80);
    return () => clearTimeout(t);
  }, []);

  // Listener storage — se met à jour quand une tâche est complétée/ajoutée n'importe où
  useEffect(() => {
    const handler = (e) => {
      if (!e.key || LOGISTICS_KEYS.has(e.key)) {
        setAllTasks(loadTasks(todayISO, today));
      }
    };
    window.addEventListener('storage', handler);
    // Écoute aussi les CustomEvents internes (même onglet)
    window.addEventListener('life_os_logistics_update', () => setAllTasks(loadTasks(todayISO, today)));
    return () => {
      window.removeEventListener('storage', handler);
      window.removeEventListener('life_os_logistics_update', handler);
    };
  }, [todayISO]);

  const urgentCount = allTasks.filter(t => t.diff !== null && t.diff <= 7).length;

  const getBadge = (diff) => {
    if (diff === null) return null;
    if (diff < 0)   return <span className="shrink-0 text-[9px] font-bold text-rose-600 dark:text-rose-400 bg-rose-100 dark:bg-rose-900/40 px-1.5 py-0.5 rounded border border-rose-200 dark:border-rose-800/50">Retard</span>;
    if (diff === 0) return <span className="shrink-0 text-[9px] font-bold text-orange-600 dark:text-orange-400 bg-orange-100 dark:bg-orange-900/40 px-1.5 py-0.5 rounded border border-orange-200 dark:border-orange-800/50">Auj.</span>;
    if (diff <= 7)  return <span className="shrink-0 text-[9px] font-bold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/30 px-1.5 py-0.5 rounded border border-amber-200 dark:border-amber-800/50">J-{diff}</span>;
    return            <span className="shrink-0 text-[9px] font-bold text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-slate-700/50 px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-600/50">{diff}j</span>;
  };

  return (
    <Card title="Mon Quotidien" icon={<ClipboardList />} color="orange" to="/logistics">

      {/* KPI pills */}
      <div className="flex gap-2 mt-2 mb-4">
        <button type="button"
          onClick={e => { e.preventDefault(); e.stopPropagation(); navigate('/logistics', { state: { initialView: 'alerts' } }); }}
          className={`flex-1 p-2 rounded-lg text-center border transition-all duration-500 active:scale-95 hover:brightness-95 cursor-pointer ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'} ${
            urgentCount > 0
              ? 'bg-rose-50 dark:bg-rose-900/20 border-rose-100 dark:border-rose-800/30 text-rose-600 dark:text-rose-400'
              : 'bg-slate-50 dark:bg-slate-800/50 border-slate-100 dark:border-slate-700/50 text-slate-400 dark:text-slate-500'
          }`}>
          <div className="font-black text-lg flex items-center justify-center gap-1">
            <AlertCircle size={13} className={`opacity-70 ${urgentCount > 0 ? 'animate-pulse' : ''}`} aria-hidden="true" />
            {urgentCount}
          </div>
          <div className="text-[9px] uppercase font-bold tracking-widest mt-0.5">Urgentes</div>
        </button>

        <button type="button"
          onClick={e => { e.preventDefault(); e.stopPropagation(); navigate('/logistics', { state: { initialView: 'operations' } }); }}
          className={`flex-1 p-2 rounded-lg text-center border transition-all duration-500 active:scale-95 hover:brightness-95 cursor-pointer ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'} ${
            allTasks.length > 0
              ? 'bg-amber-50 dark:bg-amber-900/20 border-amber-100 dark:border-amber-800/30 text-amber-600 dark:text-amber-400'
              : 'bg-slate-50 dark:bg-slate-800/50 border-slate-100 dark:border-slate-700/50 text-slate-400 dark:text-slate-500'
          }`}
          style={{ transitionDelay: '80ms' }}>
          <div className="font-black text-lg flex items-center justify-center gap-1">
            <ListTodo size={13} className="opacity-70" aria-hidden="true" /> {allTasks.length}
          </div>
          <div className="text-[9px] uppercase font-bold tracking-widest mt-0.5">Tâches</div>
        </button>
      </div>

      {/* 3 prochaines tâches */}
      <div className="space-y-1.5 min-h-[80px]">
        {allTasks.length > 0 ? (
          allTasks.slice(0, 3).map((task, i) => {
            const subTasks    = task.subTasks || [];
            const hasSubTasks = subTasks.length > 0;
            const allDone     = hasSubTasks && subTasks.every(s => s.done);

            return (
              <div
                key={task.id || i}
                onClick={e => {
                  e.preventDefault(); e.stopPropagation();
                  navigate('/logistics', { state: { initialView: 'operations', openTaskId: task.id } });
                }}
                className={`group flex flex-col px-2 pt-2 pb-2 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border hover:bg-orange-50 dark:hover:bg-orange-900/10 hover:-translate-y-px hover:shadow-sm transition-all duration-300 cursor-pointer ${
                  allDone
                    ? 'border-emerald-100 dark:border-emerald-800/30'
                    : 'border-slate-100 dark:border-slate-700/50 hover:border-orange-200 dark:hover:border-orange-800/40'
                } ${mounted ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-3'}`}
                style={{ transitionDelay: `${160 + i * 80}ms`, transitionProperty: 'opacity, transform, background-color, box-shadow' }}
              >
                {/* Ligne principale */}
                <div className="flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full shrink-0 ${CAT_DOT[task.category] ?? 'bg-slate-300 dark:bg-slate-600'}`} aria-hidden="true" />
                  <span className={`flex-1 text-xs font-bold truncate transition-colors duration-300 ${
                    allDone
                      ? 'text-emerald-600 dark:text-emerald-400 line-through decoration-emerald-300 dark:decoration-emerald-700'
                      : 'text-slate-700 dark:text-slate-200 group-hover:text-orange-700 dark:group-hover:text-orange-400'
                  }`}>
                    {task.task}
                  </span>
                  {getBadge(task.diff)}
                </div>

                {/* Contact lié */}
                {task.linkedContactName && (
                  <div className="flex items-center gap-1 mt-1 pl-4">
                    <User size={9} className="text-slate-400 dark:text-slate-500 shrink-0" aria-hidden="true" />
                    <span className="text-[9px] text-slate-400 dark:text-slate-500 font-medium truncate">
                      {task.linkedContactName}
                    </span>
                  </div>
                )}

                {/* Barre sous-tâches */}
                {hasSubTasks && <SubTaskMini subTasks={subTasks} />}
              </div>
            );
          })
        ) : (
          <div
            onClick={e => { e.preventDefault(); e.stopPropagation(); navigate('/logistics', { state: { initialView: 'operations' } }); }}
            className={`flex flex-col items-center justify-center py-3 bg-slate-50/50 dark:bg-slate-800/30 rounded-xl border border-dashed border-slate-200 dark:border-slate-700/50 hover:bg-orange-50/50 dark:hover:bg-orange-900/20 hover:border-orange-300 transition-all duration-300 cursor-pointer group h-full ${mounted ? 'opacity-100 scale-100' : 'opacity-0 scale-95'}`}
            style={{ transitionDelay: '160ms' }}
          >
            <Check size={20} className="text-emerald-400 dark:text-emerald-500 mb-1 group-hover:hidden" aria-hidden="true" />
            <Plus size={20} className="text-orange-400 mb-1 hidden group-hover:block group-hover:scale-110 transition-all" aria-hidden="true" />
            <span className="text-xs font-bold text-slate-400 dark:text-slate-500 group-hover:text-orange-600 transition-colors">Aucune tâche</span>
          </div>
        )}
      </div>
    </Card>
  );
};
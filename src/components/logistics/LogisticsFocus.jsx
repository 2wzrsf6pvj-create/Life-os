import { ICONS } from '../../utils/icons';
import React, { useState, useRef, useEffect, useMemo } from 'react';
import Operations from './Operations';

const {
  Package, Search, Plus, X, ChevronDown, ListTodo, Filter,
  ArrowUpDown, Clock, Tag, Calendar, Check, History, Trash2, BarChart2,
} = ICONS;

const SORT_OPTIONS = [
  { key: 'due',      label: 'Échéance',   Icon: Calendar  },
  { key: 'alpha',    label: 'A → Z',      Icon: ArrowUpDown},
  { key: 'category', label: 'Catégorie',  Icon: Tag       },
  { key: 'duration', label: 'Durée',      Icon: Clock     },
];

// Groupement temporel des tâches
// Parseur de date local (évite le décalage UTC/timezone)
const parseLocalDate = (str) => {
  if (!str) return null;
  const [y, m, d] = str.split('-').map(Number);
  if (!y) return null;
  const date = new Date(y, m - 1, d);
  date.setHours(0, 0, 0, 0);
  return date;
};

const groupByTime = (ops) => {
  const now  = new Date(); now.setHours(0, 0, 0, 0);
  const in7d = new Date(now); in7d.setDate(now.getDate() + 7);
  const groups = { late: [], week: [], later: [], none: [] };

  ops.forEach(op => {
    const d = parseLocalDate(op.due || op.deadline);
    if (!d) { groups.none.push(op); return; }
    if (d < now)        groups.late.push(op);
    else if (d <= in7d) groups.week.push(op);
    else                groups.later.push(op);
  });
  return groups;
};

const GROUP_META = {
  late:  { label: 'En retard',       color: 'text-rose-600 dark:text-rose-400',   dot: 'bg-rose-500',   bg: 'bg-rose-50 dark:bg-rose-900/10 border-rose-100 dark:border-rose-800/30'   },
  week:  { label: 'Cette semaine',   color: 'text-amber-600 dark:text-amber-400', dot: 'bg-amber-400',  bg: 'bg-amber-50 dark:bg-amber-900/10 border-amber-100 dark:border-amber-800/30' },
  later: { label: 'Plus tard',       color: 'text-slate-500 dark:text-slate-400', dot: 'bg-slate-400',  bg: 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700'   },
  none:  { label: 'Sans échéance',   color: 'text-slate-400 dark:text-slate-500', dot: 'bg-slate-300',  bg: 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800'          },
};

// Groupe repliable
const TaskGroup = ({ groupKey, ops, setMaintenance, setAdminTasks, setEditingItem, setCompletedTasks }) => {
  const [open, setOpen] = useState(true);
  const meta = GROUP_META[groupKey];
  if (!ops.length) return null;
  return (
    <div className="mb-4">
      <button type="button" onClick={() => setOpen(v => !v)}
        className="flex items-center gap-2 mb-2 w-full text-left group cursor-pointer">
        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${meta.dot}`} />
        <span className={`text-[10px] font-black uppercase tracking-widest ${meta.color}`}>{meta.label}</span>
        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full border ${meta.bg} ${meta.color}`}>{ops.length}</span>
        <ChevronDown size={12} className={`ml-auto ${meta.color} transition-transform duration-200 ${open ? '' : '-rotate-90'}`} />
      </button>
      {open && (
        <Operations
          operations={ops}
          setMaintenance={setMaintenance}
          setAdminTasks={setAdminTasks}
          setEditingItem={setEditingItem}
          setCompletedTasks={setCompletedTasks}
        />
      )}
    </div>
  );
};




// ── COULEURS PAR CATÉGORIE (cohérentes avec le reste du module) ───────────────
const CAT_COLORS = {
  'Logistique':    { bar: '#f59e0b', light: '#fef3c7', text: 'text-amber-600  dark:text-amber-400'  },
  'Santé':         { bar: '#f43f5e', light: '#fff1f2', text: 'text-rose-600   dark:text-rose-400'   },
  'Finance':       { bar: '#10b981', light: '#ecfdf5', text: 'text-emerald-600 dark:text-emerald-400' },
  'Famille':       { bar: '#ec4899', light: '#fdf2f8', text: 'text-pink-600   dark:text-pink-400'   },
  'Travail':       { bar: '#3b82f6', light: '#eff6ff', text: 'text-blue-600   dark:text-blue-400'   },
  'Bien-être':     { bar: '#14b8a6', light: '#f0fdfa', text: 'text-teal-600   dark:text-teal-400'   },
  'Administratif': { bar: '#a855f7', light: '#faf5ff', text: 'text-purple-600 dark:text-purple-400' },
  'Autre':         { bar: '#94a3b8', light: '#f8fafc', text: 'text-slate-500  dark:text-slate-400'  },
};
const DEFAULT_COLOR = { bar: '#94a3b8', light: '#f8fafc', text: 'text-slate-500 dark:text-slate-400' };

const PERIOD_OPTS_STATS = [
  { id: 3,  label: '3 mois'  },
  { id: 6,  label: '6 mois'  },
  { id: 12, label: '12 mois' },
];

const StatsView = ({ maintenance = [], completedTasks = [] }) => {
  const [period, setPeriod] = useState(6);
  const [hoveredMonth, setHoveredMonth] = useState(null);

  // ── Construire tous les événements (même logique que HistoryView) ─────────
  const allEvents = useMemo(() => {
    const events = [];
    maintenance.forEach(m => {
      (m.history || []).forEach(iso => {
        events.push({ doneAt: iso, category: m.category || 'Logistique', name: m.task || 'Sans nom', duration: m.duration || 0 });
      });
    });
    completedTasks.forEach(t => {
      events.push({ doneAt: t.completedAt, category: t.category || 'Administratif', name: t.title || t.task || 'Sans nom', duration: t.duration || 0 });
    });
    return events;
  }, [maintenance, completedTasks]);

  // ── Générer les N derniers mois ───────────────────────────────────────────
  const months = useMemo(() => {
    const result = [];
    const now = new Date();
    for (let i = period - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      result.push({
        key:   `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`,
        label: d.toLocaleDateString('fr-FR', { month: 'short' }),
        year:  d.getFullYear(),
        month: d.getMonth(),
        events: [],
      });
    }
    // Répartir les événements dans les mois
    allEvents.forEach(ev => {
      if (!ev.doneAt) return;
      const d   = new Date(ev.doneAt);
      const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
      const m   = result.find(r => r.key === key);
      if (m) m.events.push(ev);
    });
    return result;
  }, [allEvents, period]);

  // ── Stats globales (période sélectionnée) ─────────────────────────────────
  const periodEvents  = useMemo(() => months.flatMap(m => m.events), [months]);
  const totalDone     = periodEvents.length;
  const totalMinutes  = periodEvents.reduce((s, ev) => s + (ev.duration || 0), 0);
  const fmtDuration   = totalMinutes >= 60
    ? `${Math.floor(totalMinutes/60)}h${totalMinutes % 60 ? totalMinutes%60+'min' : ''}`
    : totalMinutes ? `${totalMinutes} min` : '—';

  // Catégories présentes triées par volume
  const catTotals = useMemo(() => {
    const map = {};
    periodEvents.forEach(ev => { map[ev.category] = (map[ev.category] || 0) + 1; });
    return Object.entries(map).sort((a,b) => b[1] - a[1]);
  }, [periodEvents]);

  // Hauteur max bar chart
  const maxCount = Math.max(1, ...months.map(m => m.events.length));

  // Mois courant (pour highlight)
  const now = new Date();
  const currentKey = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}`;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">

      {/* ── EN-TÊTE + SÉLECTEUR PÉRIODE ── */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <p className="text-sm font-black text-slate-800 dark:text-white">Activité</p>
          <p className="text-xs text-slate-400 dark:text-slate-500">
            {totalDone > 0
              ? `${totalDone} tâche${totalDone > 1 ? 's' : ''} accomplie${totalDone > 1 ? 's' : ''} · ${fmtDuration} investies`
              : 'Aucune tâche accomplie sur cette période'}
          </p>
        </div>
        <div className="flex gap-1">
          {PERIOD_OPTS_STATS.map(opt => (
            <button key={opt.id} type="button" onClick={() => setPeriod(opt.id)}
              className={`px-3 py-1.5 rounded-xl text-[10px] font-bold border transition-all cursor-pointer ${
                period === opt.id
                  ? 'bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-700 text-orange-600 dark:text-orange-400'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500 hover:border-orange-200'
              }`}>
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {totalDone === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4">
            <BarChart2 size={28} className="text-slate-300 dark:text-slate-600"/>
          </div>
          <p className="text-sm font-bold text-slate-500 dark:text-slate-400">Pas encore de données</p>
          <p className="text-xs text-slate-400 dark:text-slate-600 mt-1">Validez des tâches pour voir vos statistiques.</p>
        </div>
      ) : (
        <>
          {/* ── GRAPHIQUE EN BARRES STACKÉES ── */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-5">
            <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-4">
              Tâches accomplies par mois
            </p>

            {/* Barres */}
            <div className="flex items-end gap-1.5 h-32 relative">
              {/* Lignes de grille horizontales */}
              {[0.25, 0.5, 0.75, 1].map(ratio => (
                <div key={ratio}
                  className="absolute left-0 right-0 border-t border-slate-100 dark:border-slate-800 pointer-events-none"
                  style={{ bottom: `${ratio * 100}%` }}
                />
              ))}

              {months.map(m => {
                const total   = m.events.length;
                const isHover = hoveredMonth === m.key;
                const isCurrent = m.key === currentKey;
                const heightPct = total > 0 ? Math.max(4, (total / maxCount) * 100) : 0;

                // Calculer les segments par catégorie (barres stackées)
                const catMap = {};
                m.events.forEach(ev => { catMap[ev.category] = (catMap[ev.category] || 0) + 1; });
                const segments = Object.entries(catMap)
                  .sort((a,b) => b[1] - a[1])
                  .map(([cat, count]) => ({
                    cat,
                    pct: (count / total) * 100,
                    color: (CAT_COLORS[cat] || DEFAULT_COLOR).bar,
                  }));

                return (
                  <div key={m.key} className="flex-1 flex flex-col items-center gap-1 relative"
                    onMouseEnter={() => setHoveredMonth(m.key)}
                    onMouseLeave={() => setHoveredMonth(null)}>

                    {/* Tooltip au hover */}
                    {isHover && total > 0 && (
                      <div className="absolute bottom-[calc(100%+8px)] left-1/2 -translate-x-1/2 z-20 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-xl px-3 py-2 text-[10px] font-bold shadow-xl whitespace-nowrap animate-in fade-in zoom-in-95 duration-100">
                        <p className="font-black">{total} tâche{total > 1 ? 's' : ''}</p>
                        {Object.entries(catMap).sort((a,b)=>b[1]-a[1]).map(([cat, count]) => (
                          <p key={cat} className="opacity-80">{cat} · {count}</p>
                        ))}
                        {/* Flèche */}
                        <div className="absolute top-full left-1/2 -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-l-transparent border-r-transparent border-t-slate-900 dark:border-t-white"/>
                      </div>
                    )}

                    {/* Barre stackée */}
                    <div
                      className={`w-full rounded-t-lg overflow-hidden flex flex-col-reverse transition-all duration-500 cursor-pointer ${
                        isCurrent ? 'ring-1 ring-orange-300 ring-offset-1' : ''
                      } ${isHover ? 'opacity-100 scale-[1.03]' : 'opacity-85 hover:opacity-100'}`}
                      style={{ height: total > 0 ? `${heightPct}%` : '4px' }}>
                      {total === 0 ? (
                        <div className="w-full h-full bg-slate-100 dark:bg-slate-800 rounded-t-lg"/>
                      ) : segments.map((seg, si) => (
                        <div key={seg.cat}
                          style={{ height: `${seg.pct}%`, backgroundColor: seg.color, minHeight: '3px' }}
                          className="w-full transition-all duration-300"
                        />
                      ))}
                    </div>

                    {/* Label mois */}
                    <span className={`text-[9px] font-bold uppercase tracking-wide ${
                      isCurrent ? 'text-orange-500 dark:text-orange-400' : 'text-slate-400 dark:text-slate-500'
                    }`}>
                      {m.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* ── LÉGENDE CATÉGORIES + DÉTAIL ── */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-5">
            <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-4">
              Répartition par catégorie de vie
            </p>

            {catTotals.length === 0 ? (
              <p className="text-xs text-slate-400">Aucune donnée</p>
            ) : (
              <div className="space-y-3">
                {catTotals.map(([cat, count], i) => {
                  const col    = CAT_COLORS[cat] || DEFAULT_COLOR;
                  const pct    = Math.round((count / totalDone) * 100);
                  const mins   = periodEvents.filter(ev => ev.category === cat).reduce((s,ev) => s+(ev.duration||0), 0);
                  const fmtMin = mins >= 60 ? `${Math.floor(mins/60)}h${mins%60?mins%60+'min':''}` : mins ? `${mins} min` : null;

                  return (
                    <div key={cat} style={{ animationDelay: `${i * 50}ms` }}
                      className="animate-in fade-in slide-in-from-left-2 [animation-fill-mode:both]">
                      <div className="flex items-center gap-3 mb-1">
                        <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: col.bar }}/>
                        <span className={`text-xs font-bold flex-1 ${col.text}`}>{cat}</span>
                        <span className="text-xs font-black text-slate-700 dark:text-slate-200">{count}</span>
                        <span className="text-[10px] font-bold text-slate-400 w-8 text-right">{pct}%</span>
                        {fmtMin && <span className="text-[10px] font-bold text-orange-500 bg-orange-50 dark:bg-orange-900/20 px-1.5 py-0.5 rounded-md border border-orange-100 dark:border-orange-800/30 ml-1">{fmtMin}</span>}
                      </div>
                      {/* Barre de progression */}
                      <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div className="h-full rounded-full transition-all duration-700 ease-out"
                          style={{ width: `${pct}%`, backgroundColor: col.bar }}/>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

// ── PÉRIODES DE FILTRE ────────────────────────────────────────────────────────
const PERIOD_OPTS = [
  { id: 'all',   label: 'Tout'          },
  { id: 'week',  label: '7 derniers j.' },
  { id: 'month', label: 'Ce mois'       },
  { id: 'year',  label: 'Cette année'   },
];

const inPeriod = (isoStr, period) => {
  if (!isoStr || period === 'all') return true;
  const d   = new Date(isoStr);
  const now = new Date();
  if (period === 'week')  { const w = new Date(now); w.setDate(now.getDate()-7);  return d >= w; }
  if (period === 'month') return d.getMonth()===now.getMonth() && d.getFullYear()===now.getFullYear();
  if (period === 'year')  return d.getFullYear()===now.getFullYear();
  return true;
};

const fmtDate = (isoStr) => {
  if (!isoStr) return '';
  return new Date(isoStr).toLocaleDateString('fr-FR', { day:'numeric', month:'short', year:'numeric' });
};
const fmtTime = (isoStr) => {
  if (!isoStr) return '';
  return new Date(isoStr).toLocaleTimeString('fr-FR', { hour:'2-digit', minute:'2-digit' });
};

const CAT_STYLE_H = {
  'Logistique': 'bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 border-amber-100 dark:border-amber-800/30',
  'Santé':      'bg-rose-50  dark:bg-rose-900/20  text-rose-600  dark:text-rose-400  border-rose-100  dark:border-rose-800/30',
  'Finance':    'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 border-green-100 dark:border-green-800/30',
  'Famille':    'bg-pink-50  dark:bg-pink-900/20  text-pink-600  dark:text-pink-400  border-pink-100  dark:border-pink-800/30',
  'Travail':    'bg-blue-50  dark:bg-blue-900/20  text-blue-600  dark:text-blue-400  border-blue-100  dark:border-blue-800/30',
  'Bien-être':  'bg-teal-50  dark:bg-teal-900/20  text-teal-600  dark:text-teal-400  border-teal-100  dark:border-teal-800/30',
};
const CAT_DEFAULT_H = 'bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700';

const HistoryView = ({
  maintenance = [], completedTasks = [], setCompletedTasks, setMaintenance,
  histSearch, setHistSearch, histPeriod, setHistPeriod,
}) => {
  const [selected, setSelected] = useState(new Set()); // ids sélectionnés

  // Construire la liste complète des événements
  const allEvents = useMemo(() => {
    const events = [];

    // 1. Tâches maintenance : chaque entrée de history[] = un événement
    maintenance.forEach(m => {
      if (!m.history?.length) return;
      m.history.forEach(iso => {
        events.push({
          id:        `m-${m.id}-${iso}`,
          taskId:    m.id,
          name:      m.task || 'Sans nom',
          category:  m.category || '',
          type:      'maintenance',
          icon:      m.icon,
          cycle:     m.cycle,
          duration:  m.duration,
          cost:      m.cost,
          doneAt:    iso,
          _source:   'maintenance',
        });
      });
    });

    // 2. Tâches admin archivées (sans cycle, supprimées après completion)
    completedTasks.forEach(t => {
      events.push({
        id:       `a-${t.id}-${t.completedAt}`,
        taskId:   t.id,
        name:     t.title || t.task || 'Sans nom',
        category: t.category || '',
        type:     'admin',
        icon:     t.icon,
        doneAt:   t.completedAt,
        _source:  'admin',
        _archived: true,
      });
    });

    // Tri anti-chronologique
    return events.sort((a, b) => new Date(b.doneAt) - new Date(a.doneAt));
  }, [maintenance, completedTasks]);

  // Filtrage
  const filtered = useMemo(() => allEvents.filter(ev => {
    const matchSearch = !histSearch ||
      ev.name.toLowerCase().includes(histSearch.toLowerCase()) ||
      (ev.category || '').toLowerCase().includes(histSearch.toLowerCase());
    const matchPeriod = inPeriod(ev.doneAt, histPeriod);
    return matchSearch && matchPeriod;
  }), [allEvents, histSearch, histPeriod]);

  // ── Suppression d'un ou plusieurs événements ──────────────────────────────
  const deleteEvents = (ids) => {
    const toDelete = allEvents.filter(ev => ids.has(ev.id));

    // Grouper par source
    const archivedToRemove  = toDelete.filter(ev => ev._archived);
    const maintenanceDates  = toDelete.filter(ev => !ev._archived);

    if (archivedToRemove.length) {
      setCompletedTasks?.(prev => prev.filter(t =>
        !archivedToRemove.some(ev => t.id === ev.taskId && t.completedAt === ev.doneAt)
      ));
    }
    if (maintenanceDates.length) {
      setMaintenance?.(prev => prev.map(m => {
        const evs = maintenanceDates.filter(ev => ev.taskId === m.id);
        if (!evs.length) return m;
        const removedDates = new Set(evs.map(ev => ev.doneAt));
        const newHistory = (m.history || []).filter(h => !removedDates.has(h));
        // Recalculer lastDone = date la plus récente dans history[] restant, ou null si vide
        const newLastDone = newHistory.length
          ? newHistory.reduce((latest, h) => (h > latest ? h : latest), newHistory[0]).split('T')[0]
          : null;
        return {
          ...m,
          history:  newHistory,
          lastDone: newLastDone,
        };
      }));
    }
    setSelected(new Set());
  };

  const toggleSelect  = (id) => setSelected(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const selectAll     = () => setSelected(new Set(filtered.map(ev => ev.id)));
  const clearSelect   = () => setSelected(new Set());
  const allSelected   = filtered.length > 0 && filtered.every(ev => selected.has(ev.id));

  // Grouper par mois
  const byMonth = useMemo(() => {
    const map = new Map();
    filtered.forEach(ev => {
      const d    = new Date(ev.doneAt);
      const key  = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
      const label = d.toLocaleDateString('fr-FR', { month:'long', year:'numeric' });
      if (!map.has(key)) map.set(key, { label, events: [] });
      map.get(key).events.push(ev);
    });
    return [...map.entries()].sort((a,b) => b[0].localeCompare(a[0]));
  }, [filtered]);

  return (
    <div className="space-y-5 animate-in fade-in duration-300">

      {/* Barre recherche + filtres période */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"/>
          <input type="text" value={histSearch} onChange={e=>setHistSearch(e.target.value)}
            placeholder="Rechercher dans l'historique…"
            className="w-full pl-8 pr-3 py-2.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-slate-200 outline-none focus:ring-1 focus:ring-orange-200 transition-all placeholder:text-slate-400"/>
          {histSearch && <button type="button" onClick={()=>setHistSearch('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"><X size={13}/></button>}
        </div>
        <div className="flex gap-1.5 flex-wrap">
          {PERIOD_OPTS.map(opt=>(
            <button key={opt.id} type="button" onClick={()=>setHistPeriod(opt.id)}
              className={`px-3 py-2 rounded-xl text-[10px] font-bold border transition-all cursor-pointer ${
                histPeriod===opt.id
                  ? 'bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-700 text-orange-600 dark:text-orange-400'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500 hover:border-orange-200'
              }`}>
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Barre compteur + sélection globale */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {/* Checkbox tout sélectionner */}
          {filtered.length > 0 && (
            <button type="button" onClick={allSelected ? clearSelect : selectAll}
              className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all shrink-0 cursor-pointer ${
                allSelected
                  ? 'bg-rose-500 border-rose-500'
                  : selected.size > 0
                    ? 'bg-rose-200 border-rose-400 dark:bg-rose-900/30 dark:border-rose-600'
                    : 'border-slate-300 dark:border-slate-600 hover:border-rose-400'
              }`}
              aria-label={allSelected ? 'Tout désélectionner' : 'Tout sélectionner'}>
              {(allSelected || selected.size > 0) && <Check size={11} className="text-white" />}
            </button>
          )}
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
            {selected.size > 0
              ? `${selected.size} sélectionné${selected.size > 1 ? 's' : ''}`
              : `${filtered.length} action${filtered.length > 1 ? 's' : ''}`}
          </p>
        </div>
        {/* Bouton suppression groupée */}
        {selected.size > 0 && (
          <button type="button" onClick={() => deleteEvents(selected)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold rounded-xl transition-all shadow-sm animate-in fade-in zoom-in-95 duration-150 cursor-pointer">
            <Trash2 size={12} />
            Supprimer ({selected.size})
          </button>
        )}
      </div>

      {/* Liste groupée par mois */}
      {byMonth.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4">
            <History size={28} className="text-slate-300 dark:text-slate-600"/>
          </div>
          <p className="text-sm font-bold text-slate-500 dark:text-slate-400">Aucun historique</p>
          <p className="text-xs text-slate-400 dark:text-slate-600 mt-1">
            {allEvents.length > 0 ? 'Aucun résultat pour ce filtre.' : 'Validez des tâches pour les voir apparaître ici.'}
          </p>
        </div>
      ) : byMonth.map(([key, { label, events }]) => (
        <div key={key} className="space-y-2 group">
          {/* Header mois */}
          <div className="flex items-center gap-3 py-1">
            <span className="text-[10px] font-black text-slate-500 dark:text-slate-400 capitalize tracking-widest">{label}</span>
            <span className="text-[9px] font-bold text-slate-400 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded-full">{events.length}</span>
            <div className="flex-1 h-px bg-slate-100 dark:bg-slate-800"/>
          </div>

          {/* Événements du mois */}
          {events.map((ev, i) => {
            const isSelected = selected.has(ev.id);
            return (
              <div key={ev.id}
                style={{animationDelay:`${i*40}ms`}}
                onClick={() => toggleSelect(ev.id)}
                className={`flex items-center gap-3 px-3 py-3 rounded-2xl border cursor-pointer transition-all animate-in fade-in [animation-fill-mode:both] ${
                  isSelected
                    ? 'bg-rose-50 dark:bg-rose-900/10 border-rose-200 dark:border-rose-800/40 shadow-sm'
                    : 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800 hover:border-orange-200 dark:hover:border-orange-800/30 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                }`}
              >
                {/* Checkbox */}
                <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-all ${
                  isSelected
                    ? 'bg-rose-500 border-rose-500'
                    : 'border-slate-300 dark:border-slate-600'
                }`}>
                  {isSelected && <Check size={11} className="text-white" />}
                </div>

                {/* Icône statut */}
                <div className="w-7 h-7 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-800/30 flex items-center justify-center shrink-0">
                  <Check size={12} className="text-emerald-500 dark:text-emerald-400"/>
                </div>

                {/* Infos */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-slate-700 dark:text-slate-200 truncate">{ev.name}</p>
                  <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                    <span className="text-[9px] font-bold text-slate-400 flex items-center gap-0.5">
                      <Calendar size={9}/> {fmtDate(ev.doneAt)} · {fmtTime(ev.doneAt)}
                    </span>
                    {ev.category && (
                      <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-md border ${CAT_STYLE_H[ev.category]??CAT_DEFAULT_H}`}>
                        {ev.category}
                      </span>
                    )}
                    {ev.cycle && (
                      <span className="text-[9px] font-bold text-blue-500 bg-blue-50 dark:bg-blue-900/20 px-1.5 py-0.5 rounded-md border border-blue-100 dark:border-blue-800/30">
                        ↻ {ev.cycle}j
                      </span>
                    )}
                    {ev.duration && (
                      <span className="text-[9px] font-bold text-orange-500 bg-orange-50 dark:bg-orange-900/20 px-1.5 py-0.5 rounded-md border border-orange-100 dark:border-orange-800/30 flex items-center gap-0.5">
                        <Clock size={8}/> {ev.duration} min
                      </span>
                    )}
                  </div>
                </div>

                {/* Bouton supprimer individuel — visible au hover si rien sélectionné */}
                {!selected.size && (
                  <button type="button"
                    onClick={e => { e.stopPropagation(); deleteEvents(new Set([ev.id])); }}
                    className="p-1.5 rounded-lg text-slate-300 dark:text-slate-600 hover:bg-rose-50 dark:hover:bg-rose-900/20 hover:text-rose-500 transition-all shrink-0 opacity-0 group-hover:opacity-100 cursor-pointer"
                    aria-label="Supprimer">
                    <Trash2 size={13}/>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
};


// ── DROPDOWN TRI COMPACT ──────────────────────────────────────────────────────
const CategoryDropdown = ({ activeCategory, setActiveCategory, allCats }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const h = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button type="button" onClick={() => setOpen(v => !v)}
        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[10px] font-bold border transition-all cursor-pointer ${
          activeCategory !== 'Tout'
            ? 'bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-700 text-orange-600 dark:text-orange-400'
            : open
              ? 'bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-700 text-orange-600 dark:text-orange-400'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500 hover:border-orange-200 hover:text-orange-500'
        }`}>
        <Filter size={10} />
        {activeCategory !== 'Tout' ? activeCategory : 'Filtrer'}
        <ChevronDown size={10} className={`transition-transform duration-150 ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute left-0 top-[calc(100%+4px)] z-50 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl overflow-hidden min-w-[160px] animate-in fade-in slide-in-from-top-1 duration-150">
          {allCats.map(cat => {
            const isUrgent = cat === 'Urgences';
            const isMaint  = cat === 'Maintenance';
            const isAdmin  = cat === 'Administratif';
            const isActive = activeCategory === cat;
            return (
              <button key={cat} type="button"
                onClick={() => { setActiveCategory(cat); setOpen(false); }}
                className={`w-full flex items-center gap-2 px-3 py-2.5 text-xs font-bold transition-colors text-left border-b border-slate-50 dark:border-slate-800 last:border-0 cursor-pointer ${
                  isActive
                    ? isUrgent ? 'bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400'
                    : isMaint  ? 'bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400'
                    : isAdmin  ? 'bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400'
                    :            'bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400'
                    : isUrgent ? 'text-rose-500 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/20'
                    :            'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}>
                {isUrgent ? '🔴' : isMaint ? '🔧' : isAdmin ? '📋' : cat === 'Tout' ? '✦' : '·'}
                <span className="flex-1">{cat}</span>
                {isActive && <Check size={10} className="ml-auto text-orange-500 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

const SortDropdown = ({ sortKey, setSortKey }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const active = SORT_OPTIONS.find(o => o.key === sortKey) ?? SORT_OPTIONS[0];

  useEffect(() => {
    const h = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button type="button" onClick={() => setOpen(v => !v)}
        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[10px] font-bold border transition-all cursor-pointer ${
          open
            ? 'bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-700 text-orange-600 dark:text-orange-400'
            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500 hover:border-orange-200 hover:text-orange-500'
        }`}>
        <active.Icon size={10} />
        {active.label}
        <ChevronDown size={10} className={`transition-transform duration-150 ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute right-0 top-[calc(100%+4px)] z-50 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl overflow-hidden min-w-[130px] animate-in fade-in slide-in-from-top-1 duration-150">
          {SORT_OPTIONS.map(opt => (
            <button key={opt.key} type="button"
              onClick={() => { setSortKey(opt.key); setOpen(false); }}
              className={`w-full flex items-center gap-2 px-3 py-2.5 text-xs font-bold transition-colors text-left border-b border-slate-50 dark:border-slate-800 last:border-0 cursor-pointer ${
                sortKey === opt.key
                  ? 'bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}>
              <opt.Icon size={12} />
              {opt.label}
              {sortKey === opt.key && <Check size={10} className="ml-auto text-orange-500" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

const LogisticsFocus = ({
  activeView, setActiveView, tabs,
  searchQuery, setSearchQuery,
  activeCategory, setActiveCategory,
  stockCategories, operationLifeCategories = [],
  setIsModalOpen,
  getFilteredSupplies, setSupplies,
  getFilteredOperations, setMaintenance, setAdminTasks, maintenance = [],
  handleSaveItem,
  setEditingItem,
  recentlyDone = [],
  completedTasks = [],
  setCompletedTasks,
}) => {
  const [sortKey,       setSortKey]       = useState('due');
  const [quickTask,     setQuickTask]     = useState('');
  const [showRecent,    setShowRecent]    = useState(false);
  const [activeTab,     setActiveTab]     = useState('tasks');
  const [histSearch,    setHistSearch]    = useState('');
  const [histPeriod,    setHistPeriod]    = useState('all');   // 'all'|'week'|'month'|'year'
  const quickRef = useRef(null);

  // Reset catégorie quand on change de vue
  useEffect(() => { setActiveCategory('Tout'); setActiveTab('tasks'); }, [activeView, setActiveCategory]);

  // Catégories à afficher selon la vue
  const TYPE_CATS   = ['Tout', 'Urgences', 'Maintenance', 'Administratif'];
  const LIFE_CATS   = operationLifeCategories;
  const allCats     = useMemo(() => {
    if (activeView !== 'operations') return stockCategories;
    // Merge Type + Vie sans doublon
    const lifeCats = LIFE_CATS.filter(c => !TYPE_CATS.includes(c));
    return [...TYPE_CATS, ...lifeCats];
  }, [activeView, stockCategories, LIFE_CATS]);

  const filteredOperations = activeView === 'operations' ? getFilteredOperations(sortKey) : [];
  const filteredSupplies   = activeView === 'stock'      ? getFilteredSupplies()           : [];
  const grouped            = activeView === 'operations' ? groupByTime(filteredOperations)  : null;

  // Ajout rapide inline — ouvre la modale pré-remplie avec le nom saisi
  const handleQuickAdd = (e) => {
    e.preventDefault();
    const name = quickTask.trim();
    if (!name) return;
    onSetInitialData?.({ task: name, category: 'Logistique' });
    setIsModalOpen(true);
    setQuickTask('');
  };

  const totalDuration = useMemo(() => {
    const mins = filteredOperations.reduce((s, op) => s + (op.duration || 0), 0);
    if (!mins) return null;
    return mins >= 60 ? `${Math.floor(mins/60)}h${mins%60 ? (mins%60)+'min' : ''}` : `${mins} min`;
  }, [filteredOperations]);

  // Nombre total d'entrées historique : completedTasks + toutes les history[] des maintenance
  const totalHistoryCount = useMemo(() => {
    const mCount = maintenance?.reduce((s, m) => s + (m.history?.length || 0), 0) || 0;
    return completedTasks.length + mCount;
  }, [completedTasks, maintenance]);

  const currentLabel = tabs.find(t => t.id === activeView)?.label ?? '';

  return (
    <div className="p-0 animate-in zoom-in-95 duration-300 flex flex-col">

      {/* ── HEADER ── */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6 mb-8 pb-6 border-b border-slate-100 dark:border-slate-800/60 transition-colors">
        <div className="flex items-center gap-4">
          <div className={`p-3 rounded-2xl shadow-sm transition-colors ${
            activeView === 'stock'      ? 'bg-blue-50   dark:bg-blue-900/20   text-blue-600   dark:text-blue-400'
          : activeView === 'operations' ? 'bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400'
          :                               'bg-slate-50  dark:bg-slate-800     text-slate-400'
          }`}>
            {activeView === 'stock'      && <Package  size={24} aria-hidden="true" />}
            {activeView === 'operations' && <ListTodo size={24} aria-hidden="true" />}
          </div>
          <div>
            <h2 className="text-2xl font-black text-slate-800 dark:text-white leading-none mb-1">{currentLabel}</h2>
            <div className="flex items-center gap-3">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Mode Gestion</p>
              {activeView === 'operations' && totalDuration && (
                <span className="flex items-center gap-1 text-[10px] font-bold text-orange-500 bg-orange-50 dark:bg-orange-900/20 px-2 py-0.5 rounded-full border border-orange-100 dark:border-orange-800/30">
                  <Clock size={9} /> {totalDuration} estimé
                </span>
              )}
              {activeView === 'operations' && recentlyDone.length > 0 && (
                <button type="button" onClick={() => setShowRecent(v => !v)}
                  className={`flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border transition-all cursor-pointer ${
                    showRecent
                      ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/30'
                      : 'text-slate-400 border-slate-200 dark:border-slate-700 hover:border-emerald-300 hover:text-emerald-500'
                  }`}>
                  <Check size={9} /> {recentlyDone.length} fait{recentlyDone.length > 1 ? 's' : ''}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Barre recherche + bouton */}
        <div className="flex flex-col md:flex-row items-center gap-3 w-full xl:w-auto">
          <div className="relative w-full md:w-64 group">
            <Search size={18} aria-hidden="true" className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-slate-600 dark:group-focus-within:text-slate-300 transition-colors" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder={activeView === 'stock' ? 'Produit...' : 'Tâche ou document...'}
              className="w-full pl-10 pr-4 py-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/50 rounded-xl text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-slate-900/10 dark:focus:ring-white/10 transition-all placeholder:text-slate-400 dark:placeholder:text-slate-500"
            />
            {searchQuery && (
              <button type="button" onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer">
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </div>
          <button type="button" onClick={() => setIsModalOpen(true)}
            className="flex-1 md:flex-none bg-slate-900 dark:bg-orange-600 text-white px-5 py-3 rounded-xl text-sm font-bold shadow-lg hover:bg-slate-800 dark:hover:bg-orange-700 active:scale-95 transition-all flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer">
            <Plus size={18} aria-hidden="true" /> Nouveau
          </button>
        </div>
      </div>


      {/* ── ONGLETS TÂCHES / HISTORIQUE (opérations seulement) ── */}
      {activeView === 'operations' && (
        <div className="flex gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-2xl w-fit mb-4">
          {[
            { id: 'tasks',   label: 'Tâches',     Icon: ListTodo  },
            { id: 'history', label: 'Historique',  Icon: History   },
            { id: 'stats',   label: 'Stats',        Icon: BarChart2 },
          ].map(tab => (
            <button key={tab.id} type="button" onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-white dark:bg-slate-900 text-orange-600 dark:text-orange-400 shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
              }`}>
              <tab.Icon size={13} />
              {tab.label}
              {tab.id === 'history' && totalHistoryCount > 0 && (
                <span className="text-[9px] font-black bg-orange-100 dark:bg-orange-900/30 text-orange-500 px-1.5 py-0.5 rounded-full">
                  {totalHistoryCount}
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      {/* ── AJOUT RAPIDE + FILTRES + TÂCHES (masqués en mode historique) ── */}
      {activeView === 'operations' && activeTab === 'tasks' && (
        <form onSubmit={handleQuickAdd}
          className="flex gap-2 mb-5 p-3 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-700/50 focus-within:border-orange-300 dark:focus-within:border-orange-700 transition-all">
          <input
            ref={quickRef}
            type="text"
            value={quickTask}
            onChange={e => setQuickTask(e.target.value)}
            placeholder="Ajout rapide : ex. Appeler le plombier…"
            className="flex-1 bg-transparent text-sm font-medium text-slate-800 dark:text-slate-200 outline-none placeholder:text-slate-400 dark:placeholder:text-slate-500"
          />
          {quickTask.trim() && (
            <button type="submit"
              className="px-3 py-1.5 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold rounded-xl transition-all active:scale-95 animate-in fade-in zoom-in-95 duration-150 flex items-center gap-1 cursor-pointer">
              <Plus size={12} /> Ajouter
            </button>
          )}
        </form>
      )}

      {/* ── FILTRES + TRI ── */}
      {activeView === 'operations' && activeTab === 'tasks' && (
        <div className="mb-5 flex items-center gap-2">
          <CategoryDropdown activeCategory={activeCategory} setActiveCategory={setActiveCategory} allCats={allCats} />
          <div className="ml-auto">
            <SortDropdown sortKey={sortKey} setSortKey={setSortKey} />
          </div>
        </div>
      )}

      {/* ── CONTENU ── */}
      <div className="space-y-6">

        {/* Section "Fait récemment" */}
        {activeView === 'operations' && showRecent && recentlyDone.length > 0 && (
          <div className="rounded-2xl border border-emerald-100 dark:border-emerald-800/30 bg-emerald-50/50 dark:bg-emerald-900/10 p-4 animate-in fade-in slide-in-from-top-2 duration-200">
            <p className="text-[10px] font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-widest mb-3 flex items-center gap-1.5">
              <Check size={11} /> Fait récemment (7 derniers jours)
            </p>
            <div className="space-y-2">
              {recentlyDone.map(op => (
                <div key={op.id} className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-emerald-100 dark:border-emerald-800/20">
                  <Check size={14} className="text-emerald-500 shrink-0" />
                  <span className="flex-1 text-xs font-bold text-slate-600 dark:text-slate-300 truncate line-through decoration-emerald-300">
                    {op.task || op.title}
                  </span>
                  <span className="text-[9px] font-bold text-emerald-500 shrink-0">
                    {new Date(op.lastDone).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}


        {/* ── VUE HISTORIQUE ── */}
        {activeView === 'operations' && activeTab === 'stats' && (
          <StatsView
            maintenance={maintenance}
            completedTasks={completedTasks}
          />
        )}

        {activeView === 'operations' && activeTab === 'history' && (
          <HistoryView
            maintenance={maintenance}
            completedTasks={completedTasks}
            setCompletedTasks={setCompletedTasks}
            setMaintenance={setMaintenance}
            histSearch={histSearch}
            setHistSearch={setHistSearch}
            histPeriod={histPeriod}
            setHistPeriod={setHistPeriod}
          />
        )}

        {/* Tâches groupées par horizon temporel — uniquement onglet Tâches */}
        {activeView === 'operations' && activeTab === 'tasks' && (
          grouped && filteredOperations.length > 0 ? (
            <div>
              {['late','week','later','none'].map(gk => (
                <TaskGroup
                  key={gk}
                  groupKey={gk}
                  ops={grouped[gk]}
                  setMaintenance={setMaintenance}
                  setAdminTasks={setAdminTasks}
                  setEditingItem={setEditingItem}
                  setCompletedTasks={setCompletedTasks}
                />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-48 text-slate-400 dark:text-slate-500">
              <ListTodo size={48} className="mb-2 opacity-20" aria-hidden="true" />
              <p className="text-sm font-bold">
                {searchQuery || activeCategory !== 'Tout' ? 'Aucune tâche avec ce filtre' : 'Aucune tâche planifiée'}
              </p>
              {!searchQuery && activeCategory === 'Tout' && (
                <button type="button" onClick={() => setIsModalOpen(true)}
                  className="mt-4 flex items-center gap-2 px-4 py-2 bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400 border border-orange-100 dark:border-orange-800/30 rounded-xl text-xs font-bold hover:bg-orange-100 transition-colors cursor-pointer">
                  <Plus size={14} /> Créer ma première tâche
                </button>
              )}
            </div>
          )
        )}


      </div>
    </div>
  );
};

export default LogisticsFocus;
import React, { useState, useMemo } from 'react';
import { X, Clock, TrendingUp, BarChart2, Trash2, ExternalLink, AlertTriangle } from 'lucide-react';

// ── Helpers ──────────────────────────────────────────────────────────────────
const relativeTime = (iso) => {
  if (!iso) return '';
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1)  return 'À l\'instant';
  if (m < 60) return `Il y a ${m}min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `Il y a ${h}h`;
  const d = Math.floor(h / 24);
  if (d < 7)  return `Il y a ${d}j`;
  return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
};
// FIX — fullDate() supprimée : déclarée mais jamais appelée (dead code)

const groupByDay = (entries) => {
  const groups = {};
  entries.forEach(e => {
    const day = new Date(e.timestamp).toLocaleDateString('fr-FR', {
      weekday: 'long', day: 'numeric', month: 'long',
    });
    if (!groups[day]) groups[day] = [];
    groups[day].push(e);
  });
  return Object.entries(groups);
};

// ── Graphique barres SVG natif ────────────────────────────────────────────────
const WeeklyChart = ({ data }) => {
  const max     = Math.max(...data.map(d => d.count), 1);
  const W       = 100;
  const H       = 60;
  const barW    = W / data.length - 2;
  const padding = 1;

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${W} ${H + 16}`}
        className="w-full h-28"
        aria-label="Graphique de fréquence hebdomadaire"
        role="img"
      >
        {[0.25, 0.5, 0.75, 1].map(ratio => (
          <line
            key={ratio}
            x1={0} x2={W}
            y1={H - ratio * H} y2={H - ratio * H}
            stroke="currentColor"
            strokeWidth="0.3"
            className="text-slate-200 dark:text-slate-700"
            strokeDasharray="2 2"
          />
        ))}

        {data.map((week, i) => {
          const barH   = Math.max((week.count / max) * H, week.count > 0 ? 3 : 0);
          const x      = i * (W / data.length) + padding;
          const y      = H - barH;
          const isLast = i === data.length - 1;

          return (
            <g key={i}>
              <rect
                x={x} y={y}
                width={barW} height={barH}
                rx="1.5"
                className={isLast
                  ? 'fill-indigo-500 dark:fill-indigo-400'
                  : 'fill-slate-200 dark:fill-slate-700'
                }
              />
              {week.count > 0 && (
                <text
                  x={x + barW / 2} y={y - 2}
                  textAnchor="middle"
                  fontSize="4"
                  className="fill-slate-500 dark:fill-slate-400"
                  fontWeight="bold"
                >
                  {week.count}
                </text>
              )}
              <text
                x={x + barW / 2} y={H + 10}
                textAnchor="middle"
                fontSize="3.5"
                className="fill-slate-400 dark:fill-slate-500"
              >
                {week.label}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="flex items-center gap-3 mt-1 text-[10px] text-slate-400 dark:text-slate-500">
        <div className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-sm bg-indigo-500 dark:bg-indigo-400 inline-block" />
          Semaine actuelle
        </div>
        <div className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-sm bg-slate-200 dark:bg-slate-700 inline-block" />
          Semaines passées
        </div>
      </div>
    </div>
  );
};

// ── Modal de confirmation ─────────────────────────────────────────────────────
const ConfirmClear = ({ onConfirm, onCancel, label }) => (
  <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 rounded-2xl animate-in fade-in zoom-in-95 duration-150">
    <div className="flex items-start gap-3">
      <AlertTriangle size={16} className="text-red-500 dark:text-red-400 shrink-0 mt-0.5" />
      <div className="flex-1 min-w-0">
        <p className="text-xs font-bold text-red-700 dark:text-red-400">{label}</p>
        <p className="text-[10px] text-red-500 dark:text-red-500 mt-0.5">Cette action est irréversible.</p>
      </div>
    </div>
    <div className="flex gap-2 mt-3">
      <button type="button" onClick={onCancel}
        className="flex-1 py-2 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer">
        Annuler
      </button>
      <button type="button" onClick={onConfirm}
        className="flex-1 py-2 rounded-xl text-xs font-bold bg-red-500 text-white hover:bg-red-600 active:scale-95 transition-all cursor-pointer">
        Confirmer
      </button>
    </div>
  </div>
);

// ─────────────────────────────────────────────────────────────────────────────
// PANEL PRINCIPAL
// ─────────────────────────────────────────────────────────────────────────────

// FIX — "Top sites" → "Top visités" : le panel couvre Sites ET Créateurs
const TABS = [
  { id: 'history', label: 'Historique', icon: Clock      },
  { id: 'top',     label: 'Top visités', icon: TrendingUp },
  { id: 'chart',   label: 'Fréquence',  icon: BarChart2  },
];

const VisitHistoryPanel = ({
  history,
  totalVisits,
  topTools,
  weeklyData,
  clearAll,
  clearTool,
  onClose,
}) => {
  const [tab,          setTab]          = useState('history');
  const [confirmClear, setConfirmClear] = useState(null);
  const [mounted,      setMounted]      = useState(false);

  React.useEffect(() => {
    const t = setTimeout(() => setMounted(true), 10);
    return () => clearTimeout(t);
  }, []);

  const handleClose = () => {
    setMounted(false);
    setTimeout(onClose, 200);
  };

  // FIX — dépendances stabilisées : history (primitive stable) plutôt que
  // topTools/weeklyData (nouvelles références à chaque render dans l'ancienne version)
  const top5    = useMemo(() => topTools(5),  [topTools]);
  const weekly8 = useMemo(() => weeklyData(8), [weeklyData]);
  const grouped = useMemo(() => groupByDay(history.slice(0, 200)), [history]);
  const maxTop  = top5[0]?.count || 1;

  const handleConfirmClear = () => {
    if (confirmClear === 'all') clearAll();
    else if (confirmClear) clearTool(confirmClear);
    setConfirmClear(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={handleClose}
    >
      <div className={`absolute inset-0 bg-black/40 dark:bg-black/60 backdrop-blur-sm transition-opacity duration-200 ${mounted ? 'opacity-100' : 'opacity-0'}`} />

      <div
        onClick={e => e.stopPropagation()}
        className={`
          relative w-full max-w-lg bg-white dark:bg-slate-900
          rounded-3xl shadow-2xl border border-slate-200/60 dark:border-slate-800
          flex flex-col overflow-hidden max-h-[85vh]
          transition-all duration-200
          ${mounted ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 translate-y-4'}
        `}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <div>
            <h2 className="font-black text-slate-900 dark:text-white text-lg tracking-tight">
              Historique des visites
            </h2>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
              {totalVisits} visite{totalVisits !== 1 ? 's' : ''} au total
            </p>
          </div>
          <div className="flex items-center gap-2">
            {totalVisits > 0 && (
              <button type="button"
                onClick={() => setConfirmClear('all')}
                title="Effacer tout l'historique"
                aria-label="Effacer tout l'historique"
                className="p-2 rounded-xl text-slate-400 dark:text-slate-500 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all cursor-pointer active:scale-95">
                <Trash2 size={16} aria-hidden="true" />
              </button>
            )}
            <button type="button" onClick={handleClose} aria-label="Fermer"
              className="p-2 rounded-xl text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer hover:rotate-90 duration-200">
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-100 dark:border-slate-800 px-4 pt-2 gap-1 shrink-0">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button key={id} type="button" onClick={() => setTab(id)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-t-lg text-xs font-bold transition-all cursor-pointer ${
                tab === id
                  ? 'text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-500'
                  : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'
              }`}>
              <Icon size={13} aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>

        {/* Confirm clear banner */}
        {confirmClear && (
          <div className="px-6 pt-4 shrink-0">
            <ConfirmClear
              label={confirmClear === 'all'
                ? "Effacer tout l'historique ?"
                : 'Effacer les visites de ce favori ?'}
              onConfirm={handleConfirmClear}
              onCancel={() => setConfirmClear(null)}
            />
          </div>
        )}

        {/* Contenu scrollable */}
        <div className="flex-1 overflow-y-auto" style={{ scrollbarWidth: 'thin' }}>

          {/* ── HISTORIQUE ── */}
          {tab === 'history' && (
            <div className="px-4 py-4 space-y-4">
              {grouped.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-slate-400 dark:text-slate-500">
                  <Clock size={32} className="mb-3 text-slate-200 dark:text-slate-700" />
                  <p className="text-sm font-bold text-slate-500 dark:text-slate-400">Aucune visite enregistrée</p>
                  <p className="text-xs mt-1">Cliquez sur "Visiter" pour commencer</p>
                </div>
              ) : grouped.map(([day, entries]) => (
                <div key={day}>
                  <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2 capitalize">
                    {day}
                  </p>
                  <div className="space-y-1">
                    {entries.map(entry => (
                      <div key={entry.id}
                        className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors group/item">
                        <div className="w-8 h-8 rounded-lg bg-white ring-1 ring-slate-200 dark:ring-slate-700 flex items-center justify-center shrink-0 text-base shadow-sm">
                          {entry.toolIcon}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-slate-700 dark:text-slate-200 truncate">
                            {entry.toolName}
                          </p>
                          <p className="text-[10px] text-slate-400 dark:text-slate-500 truncate">
                            {relativeTime(entry.timestamp)}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 opacity-0 group-hover/item:opacity-100 transition-opacity shrink-0">
                          {entry.toolUrl && (
                            <a href={entry.toolUrl.startsWith('http') ? entry.toolUrl : `https://${entry.toolUrl}`}
                              target="_blank" rel="noopener noreferrer"
                              onClick={e => e.stopPropagation()}
                              aria-label={`Visiter ${entry.toolName}`}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-colors cursor-pointer">
                              <ExternalLink size={12} aria-hidden="true" />
                            </a>
                          )}
                          <button type="button"
                            onClick={() => setConfirmClear(entry.toolId)}
                            aria-label={`Effacer les visites de ${entry.toolName}`}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors cursor-pointer">
                            <Trash2 size={12} aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* ── TOP VISITÉS ── */}
          {tab === 'top' && (
            <div className="px-4 py-4 space-y-2">
              {top5.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-slate-400 dark:text-slate-500">
                  <TrendingUp size={32} className="mb-3 text-slate-200 dark:text-slate-700" />
                  <p className="text-sm font-bold text-slate-500 dark:text-slate-400">Aucune donnée</p>
                </div>
              ) : top5.map((tool, idx) => {
                const pct    = Math.round((tool.count / maxTop) * 100);
                const medals = ['🥇', '🥈', '🥉'];
                return (
                  <div key={tool.toolId}
                    className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 transition-colors">
                    <span className="w-7 text-center text-base shrink-0">
                      {medals[idx] ?? <span className="text-xs font-black text-slate-400">#{idx + 1}</span>}
                    </span>
                    <div className="w-8 h-8 rounded-lg bg-white ring-1 ring-slate-200 dark:ring-slate-700 flex items-center justify-center shrink-0 text-base shadow-sm">
                      {tool.toolIcon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-200 truncate">
                          {tool.toolName}
                        </span>
                        <span className="text-xs font-black text-indigo-600 dark:text-indigo-400 ml-2 shrink-0">
                          {tool.count} visite{tool.count > 1 ? 's' : ''}
                        </span>
                      </div>
                      <div className="h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-indigo-500 dark:bg-indigo-400 rounded-full transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                    <button type="button"
                      onClick={() => setConfirmClear(tool.toolId)}
                      aria-label={`Effacer les visites de ${tool.toolName}`}
                      className="p-1.5 rounded-lg text-slate-300 dark:text-slate-600 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors cursor-pointer shrink-0">
                      <Trash2 size={13} aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* ── FRÉQUENCE ── */}
          {tab === 'chart' && (
            <div className="px-6 py-5">
              <div className="mb-4">
                <p className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-0.5">
                  Visites par semaine
                </p>
                <p className="text-[10px] text-slate-400 dark:text-slate-500">
                  8 dernières semaines · {totalVisits} visite{totalVisits !== 1 ? 's' : ''} au total
                </p>
              </div>

              {totalVisits === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-slate-400 dark:text-slate-500">
                  <BarChart2 size={32} className="mb-3 text-slate-200 dark:text-slate-700" />
                  <p className="text-sm font-bold text-slate-500 dark:text-slate-400">Aucune donnée</p>
                </div>
              ) : (
                <>
                  <WeeklyChart data={weekly8} />
                  <div className="grid grid-cols-3 gap-3 mt-5">
                    {[
                      { label: 'Cette semaine', value: weekly8[weekly8.length - 1]?.count ?? 0 },
                      { label: 'Semaine préc.', value: weekly8[weekly8.length - 2]?.count ?? 0 },
                      { label: 'Moy. / semaine', value: weekly8.length ? Math.round(weekly8.reduce((s, w) => s + w.count, 0) / weekly8.length) : 0 },
                    ].map(({ label, value }) => (
                      <div key={label} className="bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-3 border border-slate-100 dark:border-slate-800 text-center">
                        <p className="text-xl font-black text-slate-900 dark:text-white">{value}</p>
                        <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5 font-bold">{label}</p>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default VisitHistoryPanel;
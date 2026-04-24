import React from 'react';
import { TrendingUp, Trophy, Clock, Target } from 'lucide-react';
import { conversionFunnel, avgStageDurationsDays, parseDealPrice } from '../../lib/dealHelpers';

const MetricBlock = ({ icon: Icon, label, value, sub, color = 'slate' }) => {
  const palettes = {
    slate:   'bg-slate-50 dark:bg-slate-800/50 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700',
    emerald: 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/40',
    indigo:  'bg-indigo-50 dark:bg-indigo-900/20 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800/40',
    amber:   'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/40',
  };
  return (
    <div className={`flex-1 min-w-[140px] p-3 rounded-xl border transition-colors ${palettes[color]}`}>
      <div className="flex items-center gap-1.5 mb-1">
        <Icon size={12} className="opacity-70" />
        <span className="text-[10px] font-black uppercase tracking-wider opacity-80">{label}</span>
      </div>
      <div className="text-xl font-bold leading-none">{value}</div>
      {sub && <div className="text-[10px] opacity-70 mt-1">{sub}</div>}
    </div>
  );
};

const CareerAnalytics = ({ deals, config }) => {
  const funnel = conversionFunnel(deals);
  const avgDur = avgStageDurationsDays(deals);
  const totalWonValue = (deals || [])
    .filter(d => d.archived && d.archivedAs === 'won')
    .reduce((acc, d) => acc + parseDealPrice(d.price), 0);

  const formatEuro = (v) => {
    if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M€`;
    if (v >= 1_000)     return `${(v / 1_000).toFixed(0)}k€`;
    return `${Math.round(v)}€`;
  };

  const colLabel = (stageIdx) => config?.cols?.[stageIdx] || ['Col 1', 'Col 2', 'Col 3'][stageIdx];
  // Label court par stage — prend le mot-clé avant " &" ou "(" pour tenir dans le résumé
  const shortCol = (stageIdx) => (config?.cols?.[stageIdx] || '').split(/\s*[&(]/)[0].trim().toLowerCase();
  const wonLabel = (config?.archiveLabels?.won  || 'gagné').toLowerCase();

  return (
    <div className="mb-6 p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
      {/* Metrics globales */}
      <div className="flex flex-wrap gap-3 mb-4">
        <MetricBlock
          icon={Trophy}
          label="Taux de succès"
          value={funnel.winRate !== null ? `${funnel.winRate}%` : '—'}
          sub={`${funnel.archived.won} ${wonLabel}${funnel.archived.won > 1 ? 's' : ''} / ${funnel.archived.total} clôturé${funnel.archived.total > 1 ? 's' : ''}`}
          color="emerald"
        />
        <MetricBlock
          icon={TrendingUp}
          label={`Volume ${wonLabel}`}
          value={formatEuro(totalWonValue)}
          sub="Sur l'ensemble des archives"
          color="indigo"
        />
        <MetricBlock
          icon={Target}
          label="Pipeline actif"
          value={funnel.active.total}
          sub={`${funnel.active.col1} ${shortCol(0)} · ${funnel.active.col2} ${shortCol(1)} · ${funnel.active.col3} ${shortCol(2)}`}
          color="slate"
        />
      </div>

      {/* Funnel visuel */}
      <div>
        <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">Funnel de conversion</p>
        <div className="grid grid-cols-3 gap-2">
          {[
            { idx: 0, stage: 'col1', count: funnel.active.col1, avgDays: avgDur.col1 },
            { idx: 1, stage: 'col2', count: funnel.active.col2, avgDays: avgDur.col2 },
            { idx: 2, stage: 'col3', count: funnel.active.col3, avgDays: avgDur.col3 },
          ].map((s, i, arr) => (
            <div key={s.stage} className="relative p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700/50">
              <p className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400 truncate">{colLabel(s.idx)}</p>
              <p className="text-2xl font-black text-slate-800 dark:text-slate-100 leading-tight mt-1">{s.count}</p>
              <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 flex items-center gap-1">
                <Clock size={9} /> {s.avgDays > 0 ? `~${s.avgDays}j en moyenne` : 'Pas de donnée'}
              </p>
              {/* Taux de conversion vers le stage suivant */}
              {i < arr.length - 1 && (
                <div className="absolute -right-1 top-1/2 -translate-y-1/2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-full px-1.5 py-0.5 text-[9px] font-black text-slate-500 dark:text-slate-400 z-10">
                  {s.idx === 0 && funnel.conversion.col1to2 !== null ? `${funnel.conversion.col1to2}%` : null}
                  {s.idx === 1 && funnel.conversion.col2to3 !== null ? `${funnel.conversion.col2to3}%` : null}
                  {(s.idx === 0 && funnel.conversion.col1to2 === null) || (s.idx === 1 && funnel.conversion.col2to3 === null) ? '—' : ''}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default CareerAnalytics;

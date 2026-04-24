import React, { useState, useMemo, useCallback, useEffect } from 'react';
import {
  ChevronLeft, TrendingUp, TrendingDown, Minus,
  Calendar, Download, BarChart2, Dot,
} from 'lucide-react';
import { formatPrice } from '../../lib/helpers';
import { toNum }       from '../../lib/helpers';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { useCloudSyncedValue } from '../../hooks/useCloudSyncedValue';
import { revenusHistorySync, subsHistorySync, chargesHistorySync, revenusSync } from '../../lib/financeCloudSync';
import { STORAGE_KEYS } from '../../constants/storageKeys';

// ── Helpers ───────────────────────────────────────────────────────────────────
const MONTH_SHORT = ['Jan','Fév','Mar','Avr','Mai','Juin','Juil','Août','Sep','Oct','Nov','Déc'];
const MONTH_FULL  = ['Janvier','Février','Mars','Avril','Mai','Juin',
                     'Juillet','Août','Septembre','Octobre','Novembre','Décembre'];

const keyFull  = (key) => { const [y,m] = key.split('-'); return `${MONTH_FULL[parseInt(m,10)-1]} ${y}`; };
const keyShort = (key) => { const [y,m] = key.split('-'); return `${MONTH_SHORT[parseInt(m,10)-1]} ${y.slice(2)}`; };

const PERIODS = [
  { id: '6',   label: '6 mois'  },
  { id: '12',  label: '12 mois' },
  { id: 'all', label: 'Tout'    },
];

// ── Graphique SVG ─────────────────────────────────────────────────────────────
const BarChart = ({ data }) => {
  if (!data || data.length < 1) return null;

  const W = 720, H = 180;
  const PL = 54, PB = 34, PT = 24, PR = 10;
  const cW = W - PL - PR;
  const cH = H - PT - PB;

  const maxVal    = Math.max(...data.map(d => d.rev), 1);
  const magnitude = Math.pow(10, Math.floor(Math.log10(maxVal)));
  const niceMax   = (Math.ceil(maxVal / magnitude) * magnitude) || 1;
  const TICKS     = 4;
  const tickStep  = niceMax / TICKS;
  const groupW    = cW / Math.max(data.length, 1);
  const barW      = Math.min(groupW * 0.50, 28);
  const toY       = (v) => cH - Math.max(0, (v / niceMax)) * cH;

  const C = {
    grid:   'rgba(100,116,139,0.1)',
    label:  'rgba(100,116,139,0.65)',
    rev:    '#10b981',
    revOld: '#10b98155',
    net:    '#6366f1',
    line:   '#94a3b8',
    dot:    '#64748b',
  };

  return (
    <div style={{ width: '100%', height: 190 }}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="xMidYMid meet"
        style={{ width: '100%', height: '100%', display: 'block' }}
      >
        {/* Grille + labels Y */}
        {Array.from({ length: TICKS + 1 }, (_, i) => {
          const v = tickStep * i;
          const y = PT + toY(v);
          return (
            <g key={i}>
              <line x1={PL} y1={y} x2={W - PR} y2={y} stroke={C.grid} strokeWidth={1} />
              <text x={PL - 7} y={y + 3.5} textAnchor="end" fontSize={9.5}
                fill={C.label} fontWeight="600">
                {v >= 1000 ? `${(v/1000).toFixed(v%1000===0?0:1)}k` : Math.round(v)}
              </text>
            </g>
          );
        })}

        {/* Barres + courbe net */}
        {data.map((d, i) => {
          const cx    = PL + i * groupW + groupW / 2;
          const hRev  = Math.max((d.rev / niceMax) * cH, 0);
          const yRev  = PT + toY(d.rev);
          const yNet  = PT + toY(Math.max(d.net, 0));
          const isLast = i === data.length - 1;

          return (
            <g key={d.key}>
              {hRev >= 1 && (
                <rect x={cx - barW / 2} y={yRev} width={barW} height={hRev}
                  rx={4} ry={4} fill={isLast ? C.rev : C.revOld} />
              )}
              {i < data.length - 1 && data[i+1].net > 0 && d.net > 0 && (
                <line
                  x1={cx} y1={yNet}
                  x2={PL + (i+1) * groupW + groupW / 2}
                  y2={PT + toY(Math.max(data[i+1].net, 0))}
                  stroke={C.net} strokeWidth={1.5} strokeDasharray="4 2" opacity={0.7}
                />
              )}
              {d.net > 0 && (
                <circle cx={cx} cy={yNet} r={isLast ? 3.5 : 2.5}
                  fill={isLast ? C.net : C.dot} opacity={isLast ? 1 : 0.6} />
              )}
              <text x={cx} y={H - 10} textAnchor="middle"
                fontSize={data.length > 9 ? 7.5 : 9}
                fill={C.label} fontWeight={isLast ? '800' : '600'}
                opacity={isLast ? 1 : 0.75}>
                {keyShort(d.key)}
              </text>
            </g>
          );
        })}

        {/* Légende */}
        <g transform={`translate(${PL}, 9)`}>
          <rect x={0} y={0} width={9} height={9} rx={2} fill={C.rev} opacity={0.9} />
          <text x={13} y={8} fontSize={9} fill={C.label} fontWeight="700">Revenus bruts</text>
          <line x1={92} y1={4.5} x2={106} y2={4.5}
            stroke={C.net} strokeWidth={1.5} strokeDasharray="4 2" opacity={0.8} />
          <circle cx={99} cy={4.5} r={2.5} fill={C.net} />
          <text x={110} y={8} fontSize={9} fill={C.label} fontWeight="700">Revenu net</text>
        </g>
      </svg>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
const RevenusHistory = ({ setActiveView }) => {
  const [revHistory]     = useCloudSyncedValue(STORAGE_KEYS.REVENUS_HISTORY, {}, revenusHistorySync);
  const [subsHistory]    = useCloudSyncedValue(STORAGE_KEYS.SUBS_HISTORY, {}, subsHistorySync);
  const [chargesHistory] = useCloudSyncedValue(STORAGE_KEYS.CHARGES_HISTORY, {}, chargesHistorySync);
  const [revenus]        = useCloudSyncedValue(STORAGE_KEYS.REVENUS, [], revenusSync);
  const [period, setPeriod] = useState('12');

  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') setActiveView('revenus'); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [setActiveView]);

  const allKeys = useMemo(() =>
    Object.keys(revHistory).sort()
  , [revHistory]);

  const getCharges = useCallback((key) =>
    (subsHistory[key] ?? 0) + (chargesHistory[key] ?? 0)
  , [subsHistory, chargesHistory]);

  const { curKey, curRev, showCurrent } = useMemo(() => {
    const now    = new Date();
    const curKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const curRev = revenus.reduce((acc, r) => {
      const freq  = r.freq ?? 'monthly';
      const coeff = freq === 'annual' ? 1/12 : freq === 'weekly' ? 52/12 : 1;
      return acc + toNum(r.amount) * coeff;
    }, 0);
    const lastKey     = allKeys[allKeys.length - 1];
    const showCurrent = curKey !== lastKey && curRev > 0;
    return { curKey, curRev, showCurrent };
  }, [revenus, allKeys]);

  const filteredKeys = useMemo(() => {
    if (period === 'all') return allKeys;
    return allKeys.slice(-parseInt(period));
  }, [allKeys, period]);

  const chartData = useMemo(() =>
    filteredKeys.map(k => ({
      key: k,
      rev: revHistory[k] ?? 0,
      net: (revHistory[k] ?? 0) - getCharges(k),
    }))
  , [filteredKeys, revHistory, getCharges]);

  const stats = useMemo(() => {
    if (allKeys.length < 2) return null;
    const entries = allKeys.map(k => ({
      key: k,
      rev: revHistory[k] ?? 0,
      net: (revHistory[k] ?? 0) - getCharges(k),
    }));
    const revs     = entries.map(e => e.rev);
    const delta    = revs[revs.length - 1] - revs[0];
    const deltaPct = revs[0] > 0 ? (delta / revs[0]) * 100 : 0;
    const avg      = revs.reduce((a, v) => a + v, 0) / revs.length;
    const peakVal  = Math.max(...revs);
    const lowVal   = Math.min(...revs);
    const peakKey  = entries.find(e => e.rev === peakVal)?.key;
    const lowKey   = entries.find(e => e.rev === lowVal)?.key;
    const avgNet   = entries.reduce((a, e) => a + e.net, 0) / entries.length;
    return { delta, deltaPct, avg, peakVal, lowVal, peakKey, lowKey, avgNet };
  }, [allKeys, revHistory, getCharges]);

  // BUG CORRIGÉ 5 : même bug que ChargesHistory.exportCSV
  // a) Firefox : l'<a> doit être dans le DOM pour que click() déclenche le dl
  // b) URL.revokeObjectURL appelé immédiatement → blob révoqué avant lecture
  const exportCSV = useCallback(() => {
    const header = ['Mois','Revenus bruts (€)','Charges (€)','Revenu net (€)'];
    const rows   = [...allKeys].reverse().map(key => {
      const rev = revHistory[key] ?? 0;
      const ch  = getCharges(key);
      return [keyFull(key), rev.toFixed(2), ch.toFixed(2), (rev - ch).toFixed(2)];
    });
    const csv  = [header, ...rows].map(r => r.join(';')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `historique_revenus_${new Date().toISOString().slice(0,10)}.csv`;
    document.body.appendChild(a);   // ← attaché au DOM (fix Firefox)
    a.click();
    document.body.removeChild(a);   // ← nettoyage immédiat
    setTimeout(() => URL.revokeObjectURL(url), 100); // ← révocation différée
  }, [allKeys, revHistory, getCharges]);

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 flex flex-col gap-6">

      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => setActiveView('revenus')}
            title="Retour (Échap)"
            className="p-2 rounded-xl text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer">
            <ChevronLeft size={20} />
          </button>
          <div>
            <h2 className="font-black text-slate-800 dark:text-slate-200 text-xl flex items-center gap-2">
              <BarChart2 size={20} className="text-emerald-500 dark:text-emerald-400" />
              Historique des revenus
            </h2>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
              {allKeys.length === 0
                ? 'Aucune donnée'
                : allKeys.length === 1
                ? `1 mois · ${keyShort(allKeys[0])}`
                : `${allKeys.length} mois · ${keyShort(allKeys[0])} → ${keyShort(allKeys[allKeys.length-1])}`}
            </p>
          </div>
        </div>
        {allKeys.length > 0 && (
          <button type="button" onClick={exportCSV}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-400 dark:text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/10 border border-slate-200 dark:border-slate-700 transition-all cursor-pointer">
            <Download size={13} /> Export CSV
          </button>
        )}
      </div>

      {/* ── État vide ── */}
      {allKeys.length === 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 p-12 text-center">
          <Calendar size={36} className="mx-auto mb-4 text-slate-300 dark:text-slate-600" />
          <p className="text-sm font-bold text-slate-400 dark:text-slate-500 mb-2">
            Aucun historique de revenus
          </p>
          <p className="text-xs text-slate-400 dark:text-slate-500 max-w-xs mx-auto">
            Ajoutez des sources de revenus — les données sont enregistrées automatiquement chaque mois.
          </p>
        </div>
      )}

      {allKeys.length > 0 && (
        <>
          {/* ── Résumé 1 mois ── */}
          {!stats && allKeys.length === 1 && (() => {
            const k   = allKeys[0];
            const rev = revHistory[k] ?? 0;
            const ch  = getCharges(k);
            return (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-emerald-50 dark:bg-emerald-900/10 rounded-2xl p-4 border border-slate-100 dark:border-slate-800 text-center">
                  <div className="text-[9px] font-bold text-emerald-500 uppercase tracking-widest mb-1">Revenus bruts</div>
                  <div className="text-lg font-black text-emerald-600 dark:text-emerald-400">+{formatPrice(rev)} €</div>
                </div>
                <div className="bg-rose-50 dark:bg-rose-900/10 rounded-2xl p-4 border border-slate-100 dark:border-slate-800 text-center">
                  <div className="text-[9px] font-bold text-rose-500 uppercase tracking-widest mb-1">Charges</div>
                  <div className="text-lg font-black text-rose-600 dark:text-rose-400">−{formatPrice(ch)} €</div>
                </div>
                <div className={`rounded-2xl p-4 border border-slate-100 dark:border-slate-800 text-center ${
                  rev - ch >= 0 ? 'bg-indigo-50 dark:bg-indigo-900/10' : 'bg-rose-50 dark:bg-rose-900/10'
                }`}>
                  <div className="text-[9px] font-bold text-indigo-500 uppercase tracking-widest mb-1">Net</div>
                  <div className={`text-lg font-black ${rev-ch >= 0 ? 'text-indigo-600 dark:text-indigo-400' : 'text-rose-600'}`}>
                    {rev-ch >= 0 ? '+' : ''}{formatPrice(rev-ch)} €
                  </div>
                </div>
              </div>
            );
          })()}

          {/* ── 4 Cartes stats ── */}
          {stats && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className={`rounded-2xl p-4 border border-slate-100 dark:border-slate-800 ${
                stats.delta > 0.5 ? 'bg-emerald-50 dark:bg-emerald-900/10'
                : stats.delta < -0.5 ? 'bg-rose-50 dark:bg-rose-900/10'
                : 'bg-slate-50 dark:bg-slate-800/50'
              }`}>
                {stats.delta > 0.5
                  ? <TrendingUp  size={14} className="text-emerald-500 mb-2" />
                  : stats.delta < -0.5
                  ? <TrendingDown size={14} className="text-rose-500 mb-2" />
                  : <Minus size={14} className="text-slate-400 mb-2" />}
                <div className={`text-lg font-black ${
                  stats.delta > 0.5 ? 'text-emerald-500' : stats.delta < -0.5 ? 'text-rose-500' : 'text-slate-400'
                }`}>
                  {stats.delta > 0 ? '+' : ''}{formatPrice(stats.delta)} €
                </div>
                <div className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mt-0.5">Évolution totale</div>
                <div className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">
                  {stats.deltaPct > 0 ? '+' : ''}{stats.deltaPct.toFixed(1)}% sur {allKeys.length} mois
                </div>
              </div>

              <div className="bg-indigo-50 dark:bg-indigo-900/10 rounded-2xl p-4 border border-slate-100 dark:border-slate-800">
                <Calendar size={14} className="text-indigo-500 dark:text-indigo-400 mb-2" />
                <div className="text-lg font-black text-indigo-500 dark:text-indigo-400">{formatPrice(stats.avg)} €</div>
                <div className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mt-0.5">Moyenne mensuelle</div>
                <div className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">
                  Net moy. {formatPrice(stats.avgNet)} €
                </div>
              </div>

              <div className="bg-emerald-50 dark:bg-emerald-900/10 rounded-2xl p-4 border border-slate-100 dark:border-slate-800">
                <TrendingUp size={14} className="text-emerald-500 dark:text-emerald-400 mb-2" />
                <div className="text-lg font-black text-emerald-500 dark:text-emerald-400">{formatPrice(stats.peakVal)} €</div>
                <div className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mt-0.5">Record</div>
                <div className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">
                  {stats.peakKey ? keyShort(stats.peakKey) : '—'}
                </div>
              </div>

              <div className="bg-rose-50 dark:bg-rose-900/10 rounded-2xl p-4 border border-slate-100 dark:border-slate-800">
                <TrendingDown size={14} className="text-rose-500 dark:text-rose-400 mb-2" />
                <div className="text-lg font-black text-rose-500 dark:text-rose-400">{formatPrice(stats.lowVal)} €</div>
                <div className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mt-0.5">Plancher</div>
                <div className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">
                  {stats.lowKey ? keyShort(stats.lowKey) : '—'}
                </div>
              </div>
            </div>
          )}

          {/* ── Graphique ── */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300">Évolution graphique</h3>
              {allKeys.length >= 6 && (
                <div className="flex p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg">
                  {PERIODS
                    .filter(p => p.id === 'all' || parseInt(p.id) <= allKeys.length)
                    .map(p => (
                      <button key={p.id} type="button" onClick={() => setPeriod(p.id)}
                        className={`px-3 py-1 rounded-md text-[10px] font-bold transition-all cursor-pointer ${
                          period === p.id
                            ? 'bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200 shadow-sm'
                            : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'
                        }`}>
                        {p.label}
                      </button>
                    ))}
                </div>
              )}
            </div>
            {chartData.length >= 2 ? (
              <BarChart data={chartData} />
            ) : (
              <div className="flex items-center gap-4 py-4 px-2">
                <BarChart2 size={24} className="text-slate-300 dark:text-slate-600 shrink-0" />
                <div>
                  <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
                    +{formatPrice(chartData[0]?.rev ?? 0)} € ce mois-ci
                  </p>
                  <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">
                    Le graphique comparatif apparaîtra dès le 2ème mois enregistré.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* ── Tableau détaillé ── */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300">Détail mois par mois</h3>
            </div>

            <div className="flex items-center gap-4 px-5 py-2.5 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800 text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
              <div className="w-28 sm:w-40 shrink-0">Mois</div>
              <div className="flex-1 text-right hidden sm:block text-emerald-500 dark:text-emerald-400">Revenus bruts</div>
              <div className="flex-1 text-right hidden sm:block text-rose-500 dark:text-rose-400">Charges</div>
              <div className="w-24 sm:w-28 text-right shrink-0 text-indigo-500 dark:text-indigo-400">Net</div>
              {allKeys.length > 1 && <div className="w-14 text-right shrink-0">Δ</div>}
            </div>

            <div className="divide-y divide-slate-50 dark:divide-slate-800">

              {/* Mois en cours */}
              {showCurrent && (() => {
                const ch      = getCharges(curKey);
                const net     = curRev - ch;
                const lastKey = allKeys[allKeys.length - 1];
                const lastRev = revHistory[lastKey] ?? 0;
                const diff    = lastRev > 0 ? curRev - lastRev : null;
                return (
                  <div className="flex items-center gap-4 px-5 py-3.5 bg-emerald-50/50 dark:bg-emerald-900/10">
                    <div className="w-28 sm:w-40 shrink-0">
                      <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                        <span className="flex items-center gap-1.5">{keyFull(curKey)} <Dot size={14} className="text-current opacity-50" /></span>
                      </div>
                      <div className="text-[9px] text-emerald-400 dark:text-emerald-500 mt-0.5">En cours</div>
                    </div>
                    <div className="flex-1 text-right hidden sm:block">
                      <span className="text-sm font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                        +{formatPrice(curRev)} €
                      </span>
                    </div>
                    <div className="flex-1 text-right hidden sm:block">
                      <span className="text-sm font-bold tabular-nums text-rose-500">
                        {ch > 0 ? `−${formatPrice(ch)} €` : '—'}
                      </span>
                    </div>
                    <div className="flex-1 flex flex-col sm:hidden gap-0.5">
                      <span className="text-[10px] text-emerald-500">+{formatPrice(curRev)} €</span>
                      {ch > 0 && <span className="text-[10px] text-rose-500">−{formatPrice(ch)} €</span>}
                    </div>
                    <div className="w-24 sm:w-28 text-right shrink-0">
                      <span className={`text-sm font-black tabular-nums ${net >= 0 ? 'text-indigo-600 dark:text-indigo-400' : 'text-rose-500'}`}>
                        {net >= 0 ? '+' : ''}{formatPrice(net)} €
                      </span>
                    </div>
                    {allKeys.length > 1 && (
                      <div className="w-14 text-right shrink-0">
                        {diff !== null && Math.abs(diff) > 0.01 ? (
                          <span className={`text-[9px] font-black ${diff > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {diff > 0 ? '+' : ''}{formatPrice(diff)}
                          </span>
                        ) : <span className="text-[9px] text-slate-300 dark:text-slate-600">—</span>}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Mois snapshotés */}
              {[...allKeys].reverse().map((key, revIdx) => {
                const origIdx = allKeys.length - 1 - revIdx;
                const rev     = revHistory[key] ?? 0;
                const ch      = getCharges(key);
                const net     = rev - ch;
                const prevKey = origIdx > 0 ? allKeys[origIdx - 1] : null;
                const prevRev = prevKey ? (revHistory[prevKey] ?? 0) : null;
                const diff    = prevRev !== null ? rev - prevRev : null;

                const isRecord = stats && rev === stats.peakVal;
                const isLow    = stats && rev === stats.lowVal && allKeys.length > 1;
                const isFirst  = origIdx === 0;

                return (
                  <div key={key}
                    style={{ animationDelay: `${revIdx * 25}ms` }}
                    className="flex items-center gap-4 px-5 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors animate-in fade-in slide-in-from-bottom-1 [animation-fill-mode:both]">

                    <div className="w-28 sm:w-40 shrink-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                          {keyFull(key)}
                        </span>
                        {isRecord && (
                          <span className="text-[8px] font-black px-1.5 py-0.5 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 rounded-full">RECORD</span>
                        )}
                        {isLow && !isRecord && (
                          <span className="text-[8px] font-black px-1.5 py-0.5 bg-rose-100 dark:bg-rose-900/30 text-rose-500 rounded-full">BAS</span>
                        )}
                      </div>
                      {isFirst && (
                        <div className="text-[9px] text-slate-400 dark:text-slate-500 mt-0.5">Premier mois</div>
                      )}
                    </div>

                    <div className="flex-1 text-right hidden sm:block">
                      <span className="text-sm font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                        +{formatPrice(rev)} €
                      </span>
                    </div>
                    <div className="flex-1 text-right hidden sm:block">
                      <span className="text-sm font-bold tabular-nums text-rose-600 dark:text-rose-400">
                        {ch > 0 ? `−${formatPrice(ch)} €` : '—'}
                      </span>
                    </div>
                    <div className="flex-1 flex flex-col sm:hidden gap-0.5">
                      <span className="text-[10px] text-emerald-500">+{formatPrice(rev)} €</span>
                      {ch > 0 && <span className="text-[10px] text-rose-500">−{formatPrice(ch)} €</span>}
                    </div>
                    <div className="w-24 sm:w-28 text-right shrink-0">
                      <span className={`text-sm font-black tabular-nums ${net >= 0 ? 'text-indigo-600 dark:text-indigo-400' : 'text-rose-500'}`}>
                        {net >= 0 ? '+' : ''}{formatPrice(net)} €
                      </span>
                    </div>
                    {allKeys.length > 1 && (
                      <div className="w-14 text-right shrink-0">
                        {diff !== null && Math.abs(diff) > 0.01 ? (
                          <span className={`text-[9px] font-black ${diff > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {diff > 0 ? '+' : ''}{formatPrice(diff)}
                          </span>
                        ) : <span className="text-[9px] text-slate-300 dark:text-slate-600">—</span>}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default RevenusHistory;
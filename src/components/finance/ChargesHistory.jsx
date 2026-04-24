import React, { useState, useMemo, useCallback, useEffect } from 'react';
import {
  ChevronLeft, TrendingUp, TrendingDown, Minus,
  Calendar, Download, BarChart2, Dot,
} from 'lucide-react';
import { formatPrice } from '../../lib/helpers';
import { toNum }       from '../../lib/helpers';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { useCloudSyncedValue } from '../../hooks/useCloudSyncedValue';
import { subsHistorySync, chargesHistorySync, subsSync } from '../../lib/financeCloudSync';
import { STORAGE_KEYS } from '../../constants/storageKeys';

// ── Helpers ───────────────────────────────────────────────────────────────────
const MONTH_SHORT = ['Jan','Fév','Mar','Avr','Mai','Juin','Juil','Août','Sep','Oct','Nov','Déc'];
const MONTH_FULL  = ['Janvier','Février','Mars','Avril','Mai','Juin',
                     'Juillet','Août','Septembre','Octobre','Novembre','Décembre'];

const keyFull  = (key) => {
  const [y, m] = key.split('-');
  return `${MONTH_FULL[parseInt(m, 10) - 1]} ${y}`;
};
const keyShort = (key) => {
  const [y, m] = key.split('-');
  return `${MONTH_SHORT[parseInt(m, 10) - 1]} ${y.slice(2)}`;
};

const PERIODS = [
  { id: '6',   label: '6 mois'  },
  { id: '12',  label: '12 mois' },
  { id: 'all', label: 'Tout'    },
];

// BUG CORRIGÉ 2 (suite) : même table de conversion que dans Charges.jsx
// pour calculer correctement le montant mensuel de chaque abonnement.
const FREQ_TO_MONTHLY = {
  monthly: (v) => v,
  annual:  (v) => v / 12,
  weekly:  (v) => (v * 52) / 12,
};
const monthlyAmt = (s) => (FREQ_TO_MONTHLY[s.freq] ?? FREQ_TO_MONTHLY.monthly)(toNum(s.cost));

// ── Graphique SVG barres groupées ─────────────────────────────────────────────
const BarChart = ({ data }) => {
  if (!data || data.length === 0) return null;

  const W = 720, H = 180;
  const PL = 54, PB = 34, PT = 24, PR = 10;
  const cW = W - PL - PR;
  const cH = H - PT - PB;

  const maxVal    = Math.max(...data.map(d => d.total), 1);
  const magnitude = Math.pow(10, Math.floor(Math.log10(maxVal)));
  const niceMax   = (Math.ceil(maxVal / magnitude) * magnitude) || 1;
  const TICKS     = 4;
  const tickStep  = niceMax / TICKS;
  const groupW    = cW / Math.max(data.length, 1);
  const barW      = Math.min(groupW * 0.30, 22);
  const gap       = barW * 0.5;
  const toY       = (v) => cH - Math.max(0, (v / niceMax)) * cH;

  const C = {
    grid:  'rgba(100,116,139,0.12)',
    label: 'rgba(100,116,139,0.7)',
    subs:  '#6366f1',
    charg: '#f43f5e',
    line:  '#94a3b8',
    dot:   '#64748b',
  };

  return (
    <div style={{ width: '100%', height: 190, position: 'relative' }}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="xMidYMid meet"
        style={{ width: '100%', height: '100%', display: 'block' }}
      >
        {/* Grille horizontale + labels Y */}
        {Array.from({ length: TICKS + 1 }, (_, i) => {
          const v = tickStep * i;
          const y = PT + toY(v);
          return (
            <g key={i}>
              <line x1={PL} y1={y} x2={W - PR} y2={y}
                stroke={C.grid} strokeWidth={i === 0 ? 1.5 : 1} />
              <text x={PL - 7} y={y + 3.5}
                textAnchor="end" fontSize={9.5}
                fill={C.label} fontWeight="600">
                {v >= 1000
                  ? `${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}k`
                  : Math.round(v)}
              </text>
            </g>
          );
        })}

        {/* Barres + courbe totale */}
        {data.map((d, i) => {
          const cx     = PL + i * groupW + groupW / 2;
          const xSubs  = cx - gap / 2 - barW;
          const xCharg = cx + gap / 2;
          const hSubs  = Math.max((d.subs    / niceMax) * cH, 0);
          const hCharg = Math.max((d.charges / niceMax) * cH, 0);
          const ySubs  = PT + toY(d.subs);
          const yCharg = PT + toY(d.charges);
          const yTotal = PT + toY(d.total);
          const isLast = i === data.length - 1;
          const alpha  = isLast ? '1' : '0.5';

          return (
            <g key={d.key}>
              {hSubs >= 1 && (
                <rect x={xSubs} y={ySubs} width={barW} height={hSubs}
                  rx={3} ry={3} fill={C.subs} opacity={alpha} />
              )}
              {hCharg >= 1 && (
                <rect x={xCharg} y={yCharg} width={barW} height={hCharg}
                  rx={3} ry={3} fill={C.charg} opacity={alpha} />
              )}
              {i < data.length - 1 && (
                <line
                  x1={cx} y1={yTotal}
                  x2={PL + (i + 1) * groupW + groupW / 2}
                  y2={PT + toY(data[i + 1].total)}
                  stroke={C.line} strokeWidth={1.5}
                  strokeDasharray="4 2" opacity={0.7}
                />
              )}
              <circle cx={cx} cy={yTotal}
                r={isLast ? 4 : 3}
                fill={isLast ? C.subs : C.dot}
                opacity={isLast ? 1 : 0.6} />
              <text x={cx} y={H - 10}
                textAnchor="middle"
                fontSize={data.length > 9 ? 7.5 : 9}
                fill={C.label}
                fontWeight={isLast ? '800' : '600'}
                opacity={isLast ? 1 : 0.75}>
                {keyShort(d.key)}
              </text>
            </g>
          );
        })}

        {/* Légende */}
        <g transform={`translate(${PL}, 9)`}>
          <rect x={0} y={0} width={9} height={9} rx={2} fill={C.subs} />
          <text x={13} y={8} fontSize={9} fill={C.label} fontWeight="700">Coûts fixes</text>
          <rect x={82} y={0} width={9} height={9} rx={2} fill={C.charg} />
          <text x={95} y={8} fontSize={9} fill={C.label} fontWeight="700">Charges sociales</text>
          <line x1={194} y1={4.5} x2={208} y2={4.5}
            stroke={C.line} strokeWidth={1.5} strokeDasharray="4 2" opacity={0.7} />
          <circle cx={201} cy={4.5} r={2.5} fill={C.subs} />
          <text x={212} y={8} fontSize={9} fill={C.label} fontWeight="700">Total</text>
        </g>
      </svg>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
const ChargesHistory = ({ setActiveView }) => {
  const [subsHistory]    = useCloudSyncedValue(STORAGE_KEYS.SUBS_HISTORY,    {}, subsHistorySync);
  const [chargesHistory] = useCloudSyncedValue(STORAGE_KEYS.CHARGES_HISTORY, {}, chargesHistorySync);

  // BUG CORRIGÉ 1 : la clé était STORAGE_KEYS.SUBS (périmée) au lieu de
  // STORAGE_KEYS.SUBS (clé réelle définie dans useFinanceEngine).
  // Conséquence : subs = [] en permanence → curSubs = 0 → la ligne "En cours"
  // n'affichait jamais les coûts fixes du mois courant.
  const [subs] = useCloudSyncedValue(STORAGE_KEYS.SUBS, [], subsSync);

  const [period, setPeriod] = useState('12');

  // Escape → retour
  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') setActiveView('charges'); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [setActiveView]);

  // Union de toutes les clés triées chronologiquement
  const allKeys = useMemo(() => {
    const keys = new Set([
      ...Object.keys(subsHistory),
      ...Object.keys(chargesHistory),
    ]);
    return [...keys].sort();
  }, [subsHistory, chargesHistory]);

  // Mois en cours
  const { curKey, curSubs, showCurrent } = useMemo(() => {
    const now    = new Date();
    const curKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    // BUG CORRIGÉ 2 : toNum(s.cost) ne tenait pas compte de la fréquence.
    // Un abonnement annuel de 120 € était compté 120 €/mois au lieu de 10 €.
    // On utilise maintenant monthlyAmt() qui applique la même conversion que
    // dans Charges.jsx (mensuel × 1, annuel ÷ 12, hebdo × 52/12).
    const curSubs   = subs.reduce((acc, s) => acc + monthlyAmt(s), 0);
    const lastKey   = allKeys[allKeys.length - 1];
    const showCurrent = curKey !== lastKey &&
      (curSubs > 0 || chargesHistory[curKey] != null);
    return { curKey, curSubs, showCurrent };
  }, [subs, allKeys, chargesHistory]);

  // Clés filtrées par période
  const filteredKeys = useMemo(() => {
    if (period === 'all') return allKeys;
    return allKeys.slice(-parseInt(period));
  }, [allKeys, period]);

  // Données du graphique
  const chartData = useMemo(() =>
    filteredKeys.map(k => ({
      key:     k,
      subs:    subsHistory[k]    ?? 0,
      charges: chargesHistory[k] ?? 0,
      total:   (subsHistory[k]   ?? 0) + (chargesHistory[k] ?? 0),
    }))
  , [filteredKeys, subsHistory, chargesHistory]);

  // Stats globales
  const stats = useMemo(() => {
    if (allKeys.length < 2) return null;
    const entries = allKeys.map(k => ({
      key:   k,
      total: (subsHistory[k] ?? 0) + (chargesHistory[k] ?? 0),
    }));
    const totals   = entries.map(e => e.total);
    const delta    = totals[totals.length - 1] - totals[0];
    const deltaPct = totals[0] > 0 ? (delta / totals[0]) * 100 : 0;
    const avg      = totals.reduce((a, v) => a + v, 0) / totals.length;
    const peakVal  = Math.max(...totals);
    const lowVal   = Math.min(...totals);
    const peakKey  = entries.find(e => e.total === peakVal)?.key;
    const lowKey   = entries.find(e => e.total === lowVal)?.key;
    return { delta, deltaPct, avg, peakVal, lowVal, peakKey, lowKey };
  }, [allKeys, subsHistory, chargesHistory]);

  // BUG CORRIGÉ 3 : exportCSV — deux problèmes corrigés :
  // a) Firefox exige que l'<a> soit attaché au DOM pour déclencher le
  //    téléchargement (click() sur un élément hors DOM est silencieux).
  // b) URL.revokeObjectURL était appelé immédiatement après a.click(),
  //    avant que le navigateur ait commencé à lire le blob. Le délai de
  //    100 ms laisse le temps au navigateur d'initier le téléchargement.
  const exportCSV = useCallback(() => {
    const header = ['Mois','Coûts fixes (€)','Charges sociales (€)','Total (€)'];
    const rows   = [...allKeys].reverse().map(key => {
      const s = subsHistory[key]    ?? 0;
      const c = chargesHistory[key] ?? 0;
      return [keyFull(key), s.toFixed(2), c.toFixed(2), (s + c).toFixed(2)];
    });
    const csv  = [header, ...rows].map(r => r.join(';')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `historique_charges_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);   // ← attaché au DOM (fix Firefox)
    a.click();
    document.body.removeChild(a);   // ← nettoyage immédiat
    setTimeout(() => URL.revokeObjectURL(url), 100); // ← révocation différée
  }, [allKeys, subsHistory, chargesHistory]);

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 flex flex-col gap-6">

      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setActiveView('charges')}
            title="Retour (Échap)"
            className="p-2 rounded-xl text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer"
          >
            <ChevronLeft size={20} />
          </button>
          <div>
            <h2 className="font-black text-slate-800 dark:text-slate-200 text-xl flex items-center gap-2">
              <BarChart2 size={20} className="text-indigo-500 dark:text-indigo-400" />
              Historique des charges
            </h2>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
              {allKeys.length === 0
                ? 'Aucune donnée'
                : allKeys.length === 1
                ? `1 mois · ${keyShort(allKeys[0])}`
                : `${allKeys.length} mois · ${keyShort(allKeys[0])} → ${keyShort(allKeys[allKeys.length - 1])}`}
            </p>
          </div>
        </div>
        {allKeys.length > 0 && (
          <button
            type="button"
            onClick={exportCSV}
            title="Exporter en CSV"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-400 dark:text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/10 border border-slate-200 dark:border-slate-700 transition-all cursor-pointer"
          >
            <Download size={13} /> Export CSV
          </button>
        )}
      </div>

      {/* ── État vide ── */}
      {allKeys.length === 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 p-12 text-center">
          <Calendar size={36} className="mx-auto mb-4 text-slate-300 dark:text-slate-600" />
          <p className="text-sm font-bold text-slate-400 dark:text-slate-500 mb-2">
            Aucun historique disponible
          </p>
          <p className="text-xs text-slate-400 dark:text-slate-500 max-w-xs mx-auto">
            Les données sont enregistrées automatiquement à chaque visite de la page Charges.
          </p>
        </div>
      )}

      {allKeys.length > 0 && (
        <>
          {/* Carte résumé — 1 seul mois */}
          {!stats && allKeys.length === 1 && (() => {
            const k   = allKeys[0];
            const sub = subsHistory[k]    ?? 0;
            const ch  = chargesHistory[k] ?? 0;
            return (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-indigo-50 dark:bg-indigo-900/10 rounded-2xl p-4 border border-slate-100 dark:border-slate-800 text-center">
                  <div className="text-[9px] font-bold text-indigo-500 dark:text-indigo-400 uppercase tracking-widest mb-1">Coûts fixes</div>
                  <div className="text-lg font-black text-indigo-600 dark:text-indigo-400">{formatPrice(sub)} €</div>
                </div>
                <div className="bg-rose-50 dark:bg-rose-900/10 rounded-2xl p-4 border border-slate-100 dark:border-slate-800 text-center">
                  <div className="text-[9px] font-bold text-rose-500 dark:text-rose-400 uppercase tracking-widest mb-1">Charges soc.</div>
                  <div className="text-lg font-black text-rose-600 dark:text-rose-400">{formatPrice(ch)} €</div>
                </div>
                <div className="bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-4 border border-slate-100 dark:border-slate-800 text-center">
                  <div className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-1">Total</div>
                  <div className="text-lg font-black text-slate-800 dark:text-slate-200">{formatPrice(sub + ch)} €</div>
                </div>
              </div>
            );
          })()}

          {/* Cartes stats — dès 2 mois */}
          {stats && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className={`rounded-2xl p-4 border border-slate-100 dark:border-slate-800 ${
                stats.delta > 0.5 ? 'bg-rose-50 dark:bg-rose-900/10'
                : stats.delta < -0.5 ? 'bg-emerald-50 dark:bg-emerald-900/10'
                : 'bg-slate-50 dark:bg-slate-800/50'
              }`}>
                {stats.delta > 0.5
                  ? <TrendingUp  size={14} className="text-rose-500 mb-2" />
                  : stats.delta < -0.5
                  ? <TrendingDown size={14} className="text-emerald-500 mb-2" />
                  : <Minus size={14} className="text-slate-400 mb-2" />}
                <div className={`text-lg font-black ${
                  stats.delta > 0.5 ? 'text-rose-500'
                  : stats.delta < -0.5 ? 'text-emerald-500' : 'text-slate-400'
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
                <div className="text-lg font-black text-indigo-500 dark:text-indigo-400">
                  {formatPrice(stats.avg)} €
                </div>
                <div className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mt-0.5">Moyenne mensuelle</div>
                <div className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">sur {allKeys.length} mois</div>
              </div>

              <div className="bg-rose-50 dark:bg-rose-900/10 rounded-2xl p-4 border border-slate-100 dark:border-slate-800">
                <TrendingUp size={14} className="text-rose-500 dark:text-rose-400 mb-2" />
                <div className="text-lg font-black text-rose-500 dark:text-rose-400">
                  {formatPrice(stats.peakVal)} €
                </div>
                <div className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mt-0.5">Pic</div>
                <div className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">
                  {stats.peakKey ? keyShort(stats.peakKey) : '—'}
                </div>
              </div>

              <div className="bg-emerald-50 dark:bg-emerald-900/10 rounded-2xl p-4 border border-slate-100 dark:border-slate-800">
                <TrendingDown size={14} className="text-emerald-500 dark:text-emerald-400 mb-2" />
                <div className="text-lg font-black text-emerald-500 dark:text-emerald-400">
                  {formatPrice(stats.lowVal)} €
                </div>
                <div className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mt-0.5">Plancher</div>
                <div className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">
                  {stats.lowKey ? keyShort(stats.lowKey) : '—'}
                </div>
              </div>
            </div>
          )}

          {/* Graphique */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300">
                Évolution graphique
              </h3>
              {allKeys.length >= 6 && (
                <div className="flex p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg">
                  {PERIODS
                    .filter(p => p.id === 'all' || parseInt(p.id) <= allKeys.length)
                    .map(p => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setPeriod(p.id)}
                        className={`px-3 py-1 rounded-md text-[10px] font-bold transition-all cursor-pointer ${
                          period === p.id
                            ? 'bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200 shadow-sm'
                            : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                </div>
              )}
            </div>

            {chartData.length >= 2 ? (
              <BarChart data={chartData} />
            ) : (
              <div className="flex items-center gap-4 py-4 px-2 text-left">
                <BarChart2 size={24} className="text-slate-300 dark:text-slate-600 shrink-0" />
                <div>
                  <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
                    {formatPrice(chartData[0]?.total ?? 0)} € ce mois-ci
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
              <div className="flex-1 text-right hidden sm:block text-indigo-500 dark:text-indigo-400">Coûts fixes</div>
              <div className="flex-1 text-right hidden sm:block text-rose-500 dark:text-rose-400">Charges soc.</div>
              <div className="w-24 sm:w-28 text-right shrink-0">Total</div>
              {allKeys.length > 1 && <div className="w-14 text-right shrink-0">Δ mois</div>}
            </div>

            <div className="divide-y divide-slate-50 dark:divide-slate-800">

              {/* Mois en cours */}
              {showCurrent && (() => {
                const chargesCur = chargesHistory[curKey] ?? 0;
                const totalCur   = curSubs + chargesCur;
                const lastKey    = allKeys[allKeys.length - 1];
                const lastTotal  = lastKey
                  ? (subsHistory[lastKey] ?? 0) + (chargesHistory[lastKey] ?? 0)
                  : null;
                const diff = lastTotal !== null ? totalCur - lastTotal : null;
                return (
                  <div className="flex items-center gap-4 px-5 py-3.5 bg-indigo-50/60 dark:bg-indigo-900/10">
                    <div className="w-28 sm:w-40 shrink-0">
                      <div className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                        <span className="flex items-center gap-1.5">{keyFull(curKey)} <Dot size={14} className="text-current opacity-50" /></span>
                      </div>
                      <div className="text-[9px] text-indigo-400 mt-0.5">En cours</div>
                    </div>
                    <div className="flex-1 text-right hidden sm:block">
                      <span className="text-sm font-bold tabular-nums text-indigo-500 dark:text-indigo-400">
                        {formatPrice(curSubs)} €
                      </span>
                    </div>
                    <div className="flex-1 text-right hidden sm:block">
                      <span className="text-sm font-bold tabular-nums text-rose-400">
                        {formatPrice(chargesCur)} €
                      </span>
                    </div>
                    <div className="flex-1 flex flex-col sm:hidden gap-0.5">
                      <span className="text-[10px] text-indigo-400">CF {formatPrice(curSubs)} €</span>
                      <span className="text-[10px] text-rose-400">CS {formatPrice(chargesCur)} €</span>
                    </div>
                    <div className="w-24 sm:w-28 text-right shrink-0">
                      <span className="text-sm font-black tabular-nums text-slate-800 dark:text-slate-200">
                        {formatPrice(totalCur)} €
                      </span>
                    </div>
                    {allKeys.length > 1 && (
                      <div className="w-14 text-right shrink-0">
                        {diff !== null && Math.abs(diff) > 0.01 ? (
                          <span className={`text-[9px] font-black ${diff > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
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
                const origIdx    = allKeys.length - 1 - revIdx;
                const subsVal    = subsHistory[key]    ?? 0;
                const chargesVal = chargesHistory[key] ?? 0;
                const total      = subsVal + chargesVal;
                const prevKey    = origIdx > 0 ? allKeys[origIdx - 1] : null;
                const prevTotal  = prevKey
                  ? (subsHistory[prevKey] ?? 0) + (chargesHistory[prevKey] ?? 0)
                  : null;
                const diff    = prevTotal !== null ? total - prevTotal : null;
                const isPeak  = stats && total === stats.peakVal;
                const isLow   = stats && total === stats.lowVal && allKeys.length > 1;
                const isFirst = origIdx === 0;

                return (
                  <div
                    key={key}
                    style={{ animationDelay: `${revIdx * 25}ms` }}
                    className="flex items-center gap-4 px-5 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors animate-in fade-in slide-in-from-bottom-1 [animation-fill-mode:both]"
                  >
                    <div className="w-28 sm:w-40 shrink-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                          {keyFull(key)}
                        </span>
                        {isPeak && (
                          <span className="text-[8px] font-black px-1.5 py-0.5 bg-rose-100 dark:bg-rose-900/30 text-rose-500 rounded-full">PIC</span>
                        )}
                        {isLow && !isPeak && (
                          <span className="text-[8px] font-black px-1.5 py-0.5 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-500 rounded-full">BAS</span>
                        )}
                      </div>
                      {isFirst && (
                        <div className="text-[9px] text-slate-400 dark:text-slate-500 mt-0.5">Premier mois</div>
                      )}
                    </div>
                    <div className="flex-1 text-right hidden sm:block">
                      <span className="text-sm font-bold tabular-nums text-slate-600 dark:text-slate-400">
                        {formatPrice(subsVal)} €
                      </span>
                    </div>
                    <div className="flex-1 text-right hidden sm:block">
                      <span className="text-sm font-bold tabular-nums text-rose-600 dark:text-rose-400">
                        {formatPrice(chargesVal)} €
                      </span>
                    </div>
                    <div className="flex-1 flex flex-col sm:hidden gap-0.5">
                      <span className="text-[10px] text-slate-500">CF {formatPrice(subsVal)} €</span>
                      <span className="text-[10px] text-rose-500">CS {formatPrice(chargesVal)} €</span>
                    </div>
                    <div className="w-24 sm:w-28 text-right shrink-0">
                      <span className="text-sm font-black tabular-nums text-slate-800 dark:text-slate-200">
                        {formatPrice(total)} €
                      </span>
                    </div>
                    {allKeys.length > 1 && (
                      <div className="w-14 text-right shrink-0">
                        {diff !== null && Math.abs(diff) > 0.01 ? (
                          <span className={`text-[9px] font-black ${diff > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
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

export default ChargesHistory;
import React, { useState, useMemo, useCallback, useEffect, useRef, memo } from 'react';
import {
  ChevronLeft, Download, Building2, TrendingUp, TrendingDown,
  Calendar, BarChart2, X, ShoppingCart, ArrowUpDown,
} from 'lucide-react';
import { formatPrice, toNum } from '../../lib/helpers';
import { useLocalStorage }    from '../../hooks/useLocalStorage';
import { useCloudSyncedValue } from '../../hooks/useCloudSyncedValue';
import { assetTransactionsSync } from '../../lib/financeCloudSync';
import { downloadCSV }        from '../../lib/finance';
import { STORAGE_KEYS }       from '../../constants/storageKeys';

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────────────────
const MONTH_SHORT = ['Jan','Fév','Mar','Avr','Mai','Juin','Juil','Août','Sep','Oct','Nov','Déc'];
const MONTH_FULL  = ['Janvier','Février','Mars','Avril','Mai','Juin',
                     'Juillet','Août','Septembre','Octobre','Novembre','Décembre'];

// Format pour clés mensuelles YYYY-MM
const fmtMonthShort = (key) => {
  if (!key || !key.includes('-')) return key ?? '—';
  const [y, m] = key.split('-');
  return `${MONTH_SHORT[parseInt(m, 10) - 1] ?? '?'} ${y.slice(2)}`;
};
const fmtMonthFull = (key) => {
  if (!key || !key.includes('-')) return key ?? '—';
  const [y, m] = key.split('-');
  return `${MONTH_FULL[parseInt(m, 10) - 1] ?? '?'} ${y}`;
};
// Format pour clés journalières YYYY-MM-DD
const fmtDayShort = (key) => {
  if (!key) return '—';
  const [, m, d] = key.split('-');
  return `${d}/${m}`;
};
const fmtDayFull = (key) => {
  if (!key) return '—';
  const [y, m, d] = key.split('-');
  return `${d} ${MONTH_SHORT[parseInt(m, 10) - 1] ?? '?'} ${y}`;
};

const LS_DAILY_SNAP = STORAGE_KEYS.DAILY_SNAP;

// Périodes journalières (utilisées si snapshots journaliers disponibles)
const DAILY_PERIODS = [
  { id: '30',  label: '30 j'  },
  { id: '90',  label: '3 mois' },
  { id: '180', label: '6 mois' },
  { id: '365', label: '1 an'   },
  { id: 'all', label: 'Tout'   },
];
// Périodes mensuelles (fallback)
const MONTHLY_PERIODS = [
  { id: '6',   label: '6 mois'  },
  { id: '12',  label: '12 mois' },
  { id: 'all', label: 'Tout'    },
];

// ─────────────────────────────────────────────────────────────────────────────
// GRAPHIQUE SVG — ÉVOLUTION DU PATRIMOINE
// ─────────────────────────────────────────────────────────────────────────────
const NetWorthChart = memo(({ points }) => {
  const [hovered, setHovered] = useState(null); // index du point survolé
  const svgRef = useRef(null);

  if (!points || points.length < 2) return null;

  const W = 720, H = 180;
  const PL = 64, PB = 34, PT = 20, PR = 16;
  const cW  = W - PL - PR;
  const cH  = H - PT - PB;

  const values   = points.map(p => p.v);
  const rawMin   = Math.min(...values);
  const rawMax   = Math.max(...values);
  const rawRange = rawMax - rawMin || rawMax || 1;

  // Axe Y "nice"
  const magnitude = Math.pow(10, Math.floor(Math.log10(rawMax || 1)));
  const niceMax   = Math.ceil(rawMax / magnitude) * magnitude;
  const niceMin   = Math.max(0, Math.floor((rawMin - rawRange * 0.12) / magnitude) * magnitude);
  const niceRange = niceMax - niceMin || 1;
  const TICKS     = 4;
  const tickStep  = (niceMax - niceMin) / TICKS;

  const toX = (i) => PL + (i / Math.max(points.length - 1, 1)) * cW;
  const toY = (v) => PT + cH - ((v - niceMin) / niceRange) * cH;

  const pts  = points.map((p, i) => ({ x: toX(i), y: toY(p.v) }));
  const lineD = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const areaD = `${lineD} L${pts[pts.length - 1].x.toFixed(1)},${(PT + cH).toFixed(1)} L${PL},${(PT + cH).toFixed(1)} Z`;

  const isUp  = values[values.length - 1] >= values[0];
  const color = isUp ? '#10b981' : '#f43f5e';

  // Densité des labels X : max 8
  const labelStep = Math.ceil(points.length / 8);

  const C = { grid: 'rgba(100,116,139,0.12)', label: 'rgba(100,116,139,0.70)' };

  return (
    <div style={{ width: '100%', height: 190, position: 'relative' }}>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet"
           style={{ width: '100%', height: '100%', display: 'block' }}>
        <defs>
          <linearGradient id="phGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%"  stopColor={color} stopOpacity="0.22" />
            <stop offset="95%" stopColor={color} stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* Grille + labels Y */}
        {Array.from({ length: TICKS + 1 }, (_, i) => {
          const v = niceMin + tickStep * i;
          const y = toY(v);
          return (
            <g key={i}>
              <line x1={PL} y1={y} x2={W - PR} y2={y} stroke={C.grid} strokeWidth="1" />
              <text x={PL - 6} y={y + 4} fontSize="9" fill={C.label} textAnchor="end">
                {v >= 1000 ? `${(v / 1000).toFixed(v >= 10000 ? 0 : 1)}k` : v.toFixed(0)}
              </text>
            </g>
          );
        })}

        {/* Axe X */}
        <line x1={PL} y1={PT + cH} x2={W - PR} y2={PT + cH} stroke={C.grid} strokeWidth="1" />

        {/* Aire */}
        <path d={areaD} fill="url(#phGrad)" />

        {/* Ligne */}
        <path d={lineD} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" />

        {/* Points */}
        {pts.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r="3.5" fill={color} stroke="white" strokeWidth="2" />
        ))}

        {/* Labels X */}
        {points.map((p, i) => {
          if (i !== 0 && i !== points.length - 1 && i % labelStep !== 0) return null;
          return (
            <text key={i} x={toX(i)} y={H - 8} fontSize="9" fill={C.label} textAnchor="middle">
              {p.label}
            </text>
          );
        })}

        {/* Valeur du dernier point */}
        {(() => {
          const last = pts[pts.length - 1];
          const val  = points[points.length - 1].v;
          return (
            <text x={last.x} y={last.y - 10} fontSize="10" fontWeight="bold" fill={color}
                  textAnchor={last.x > W * 0.75 ? 'end' : 'middle'}>
              {formatPrice(val)} €
            </text>
          );
        })()}

        {/* Ligne verticale de survol */}
        {hovered !== null && (
          <line
            x1={pts[hovered].x} y1={PT}
            x2={pts[hovered].x} y2={PT + cH}
            stroke={color} strokeWidth="1" strokeDasharray="3 2" opacity="0.5"
          />
        )}

        {/* Point agrandi au survol */}
        {hovered !== null && (
          <circle cx={pts[hovered].x} cy={pts[hovered].y} r="5.5"
            fill={color} stroke="white" strokeWidth="2.5" />
        )}

        {/* Overlay transparent pour capturer le survol */}
        <rect
          x={PL} y={PT} width={cW} height={cH}
          fill="transparent"
          onMouseMove={e => {
            const rect = svgRef.current?.getBoundingClientRect();
            if (!rect) return;
            const ratio = (e.clientX - rect.left - PL * (rect.width / W)) / (cW * (rect.width / W));
            const idx   = Math.round(ratio * (points.length - 1));
            setHovered(Math.max(0, Math.min(points.length - 1, idx)));
          }}
          onMouseLeave={() => setHovered(null)}
        />
      </svg>

      {/* Tooltip positionné en CSS au survol */}
      {hovered !== null && (() => {
        const s   = points[hovered];
        const p   = pts[hovered];
        const pct = W > 0 ? (p.x / W) : 0;
        const prev = hovered > 0 ? points[hovered - 1] : null;
        const delta = prev ? s.v - prev.v : null;
        return (
          <div
            style={{
              position: 'absolute',
              top: Math.max(4, (p.y / H) * 190 - 52),
              left: pct > 0.65 ? 'auto' : `${(p.x / W) * 100}%`,
              right: pct > 0.65 ? `${(1 - p.x / W) * 100}%` : 'auto',
              transform: pct > 0.65 ? 'none' : 'translateX(-50%)',
              pointerEvents: 'none',
            }}
            className="bg-slate-900 text-white text-[10px] font-bold px-2.5 py-1.5 rounded-xl shadow-lg z-10 whitespace-nowrap border border-slate-700"
          >
            <div className="text-slate-300 font-medium mb-0.5">{s.labelFull}</div>
            <div className="text-white">{formatPrice(s.v)} €</div>
            {delta !== null && (
              <div className={delta >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                {delta >= 0 ? '+' : ''}{formatPrice(delta)} €
              </div>
            )}
          </div>
        );
      })()}
    </div>
  );
});
NetWorthChart.displayName = 'NetWorthChart';

// ─────────────────────────────────────────────────────────────────────────────
// COMPOSANT PRINCIPAL
// ─────────────────────────────────────────────────────────────────────────────
const PatrimoineHistory = ({ setActiveView, assets = [] }) => {

  // ── Données ──────────────────────────────────────────────────────────────
  const [transactions] = useCloudSyncedValue(STORAGE_KEYS.TRANSACTIONS_PATRIMOINE, [], assetTransactionsSync);

  // Snapshots mensuels (Finance.jsx écrit via localStorage.setItem directement)
  const snapshots = useMemo(() => {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.SNAPSHOTS) ?? '[]'); }
    catch { return []; }
  }, []);

  // Snapshots journaliers — format { d: 'YYYY-MM-DD', v: number }
  const dailySnapshots = useMemo(() => {
    try { return JSON.parse(localStorage.getItem(LS_DAILY_SNAP) ?? '[]'); }
    catch { return []; }
  }, []);

  // Mode actif : journalier si des données existent, mensuel sinon
  const hasDaily = dailySnapshots.length >= 2;

  // ── Filtres ───────────────────────────────────────────────────────────────
  // Période par défaut : '90' jours si données journalières, '6' mois sinon
  const [period, setPeriod] = useState('90');
  const [filterAsset, setFilterAsset] = useState('Tous');
  const [filterType,  setFilterType]  = useState('Tous');
  const [sortDesc,    setSortDesc]    = useState(true);

  // Escape → retour
  useEffect(() => {
    const fn = (e) => { if (e.key === 'Escape') setActiveView('assets'); };
    document.addEventListener('keydown', fn);
    return () => document.removeEventListener('keydown', fn);
  }, [setActiveView]);

  // ── Données du graphique (journalier ou mensuel) ─────────────────────────
  // Normalise les deux formats → { key: string, label: string, v: number }
  const chartPoints = useMemo(() => {
    if (hasDaily) {
      const src = period === 'all' ? dailySnapshots : dailySnapshots.slice(-parseInt(period));
      return src.map(s => ({ key: s.d, label: fmtDayShort(s.d), labelFull: fmtDayFull(s.d), v: s.v }));
    }
    const src = period === 'all' ? snapshots : snapshots.slice(-parseInt(period));
    return src.map(s => ({ key: s.m, label: fmtMonthShort(s.m), labelFull: fmtMonthFull(s.m), v: s.v }));
  }, [hasDaily, dailySnapshots, snapshots, period]);

  // Snapshots filtrés (format original, pour la table mensuelle et les stats)
  const filteredSnapshots = useMemo(() => {
    if (period === 'all') return snapshots;
    // En mode journalier, on montre tous les snapshots mensuels dans la table
    if (hasDaily) return snapshots;
    return snapshots.slice(-parseInt(period));
  }, [snapshots, period, hasDaily]);

  // ── Stats snapshots ───────────────────────────────────────────────────────
  const snapStats = useMemo(() => {
    if (chartPoints.length < 2) return null;
    const vals  = chartPoints.map(p => p.v);
    const first = vals[0], last = vals[vals.length - 1];
    const delta = last - first;
    const deltaPct = first > 0 ? (delta / first) * 100 : 0;
    const peak  = Math.max(...vals), low = Math.min(...vals);
    const peakLabel = chartPoints.find(p => p.v === peak)?.labelFull;
    const lowLabel  = chartPoints.find(p => p.v === low)?.labelFull;
    return { first, last, delta, deltaPct, peak, low, peakLabel, lowLabel };
  }, [chartPoints]);

  // ── Valeur actuelle du portfolio ──────────────────────────────────────────
  const currentValue = useMemo(
    () => assets.reduce((acc, a) => acc + toNum(a.qty) * toNum(a.price), 0),
    [assets],
  );

  // ── Transactions ──────────────────────────────────────────────────────────
  const assetNames = useMemo(
    () => ['Tous', ...new Set(transactions.map(t => t.assetName))],
    [transactions],
  );

  const filteredTx = useMemo(() => {
    let list = [...transactions];
    if (filterAsset !== 'Tous') list = list.filter(t => t.assetName === filterAsset);
    if (filterType  !== 'Tous') list = list.filter(t => t.type === filterType);
    list.sort((a, b) => {
      const cmp = b.date.localeCompare(a.date);
      return sortDesc ? cmp : -cmp;
    });
    return list;
  }, [transactions, filterAsset, filterType, sortDesc]);

  // Stats transactions
  const txStats = useMemo(() => {
    const buys  = transactions.filter(t => t.type === 'buy');
    const sells = transactions.filter(t => t.type === 'sell');
    const totalInvested  = buys.reduce((acc, t) => acc + toNum(t.total), 0);
    const totalSold      = sells.reduce((acc, t) => acc + toNum(t.total), 0);
    const avgBuy  = buys.length  > 0 ? totalInvested / buys.length  : 0;
    const uniqueAssets = new Set(transactions.map(t => t.assetName)).size;
    return { totalInvested, totalSold, buyCount: buys.length, sellCount: sells.length, avgBuy, uniqueAssets };
  }, [transactions]);

  // ── P&L par actif (transactions × prix actuels) ──────────────────────────
  const pnlByAsset = useMemo(() => {
    if (!assets.length && !transactions.length) return [];
    // Coût net par actif depuis les transactions
    const costMap = {};
    transactions.forEach(tx => {
      if (!costMap[tx.assetName]) costMap[tx.assetName] = { invested: 0, short: tx.assetShort };
      if (tx.type === 'buy')  costMap[tx.assetName].invested += toNum(tx.total);
      if (tx.type === 'sell') costMap[tx.assetName].invested -= toNum(tx.total);
    });
    // Valeur actuelle depuis les assets
    return Object.entries(costMap).map(([name, { invested, short }]) => {
      const asset      = assets.find(a => a.name === name);
      const currentVal = asset ? toNum(asset.qty) * toNum(asset.price) : 0;
      const pnl        = currentVal - invested;
      const pnlPct     = invested > 0 ? (pnl / invested) * 100 : 0;
      return { name, short, invested, currentVal, pnl, pnlPct, hasAsset: !!asset };
    }).sort((a, b) => b.pnlPct - a.pnlPct);
  }, [transactions, assets]);

  // Groupement par mois pour l'affichage
  const groupedTx = useMemo(() => {
    const groups = {};
    filteredTx.forEach(tx => {
      const key = tx.date.slice(0, 7);
      if (!groups[key]) groups[key] = [];
      groups[key].push(tx);
    });
    return Object.entries(groups).sort(([a], [b]) => sortDesc ? b.localeCompare(a) : a.localeCompare(b));
  }, [filteredTx, sortDesc]);

  const hasActiveFilter = filterAsset !== 'Tous' || filterType !== 'Tous';

  // ── Exports ───────────────────────────────────────────────────────────────
  const exportSnapshotsCSV = useCallback(() => {
    const header = ['Mois','Valeur nette (€)','Évolution (€)','Évolution (%)'];
    const rows = [...snapshots].reverse().map((s, i, arr) => {
      const prev  = arr[i + 1];
      const delta = prev ? s.v - prev.v : null;
      const pct   = prev && prev.v > 0 ? ((s.v - prev.v) / prev.v) * 100 : null;
      return [
        fmtMonthFull(s.m),
        s.v.toFixed(2),
        delta !== null ? delta.toFixed(2) : '',
        pct   !== null ? pct.toFixed(2)   : '',
      ];
    });
    downloadCSV(`snapshots_patrimoine_${new Date().toISOString().slice(0, 10)}.csv`, header, rows);
  }, [snapshots]);

  const exportTransactionsCSV = useCallback(() => {
    const header = ['Date','Actif','Type','Quantité','Prix unitaire (€)','Total (€)','Plateforme'];
    const rows = filteredTx.map(tx => [
      tx.date,
      tx.assetName,
      tx.type === 'buy' ? 'Achat' : 'Vente',
      tx.qty,
      tx.price,
      tx.total,
      tx.platform ?? '',
    ]);
    downloadCSV(`transactions_patrimoine_${new Date().toISOString().slice(0, 10)}.csv`, header, rows);
  }, [filteredTx]);

  // ─────────────────────────────────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 flex flex-col gap-6">

      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => setActiveView('assets')}
            title="Retour (Échap)"
            className="p-2 rounded-xl text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer">
            <ChevronLeft size={20} />
          </button>
          <div>
            <h2 className="font-black text-slate-800 dark:text-slate-200 text-xl flex items-center gap-2">
              <Building2 size={20} className="text-blue-500 dark:text-blue-400" />
              Historique du patrimoine
            </h2>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
              {snapshots.length === 0
                ? 'Aucun snapshot'
                : snapshots.length === 1
                ? `1 snapshot · ${fmtMonthShort(snapshots[0].m)}`
                : `${hasDaily ? dailySnapshots.length + ' jours' : snapshots.length + ' snapshots'} · ${hasDaily ? fmtDayFull(dailySnapshots[0]?.d) : fmtMonthShort(snapshots[0].m)} → ${hasDaily ? fmtDayFull(dailySnapshots[dailySnapshots.length-1]?.d) : fmtMonthShort(snapshots[snapshots.length-1].m)}`}
              {transactions.length > 0 && ` · ${transactions.length} transaction${transactions.length > 1 ? 's' : ''}`}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {snapshots.length > 0 && (
            <button type="button" onClick={exportSnapshotsCSV}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-400 dark:text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/10 border border-slate-200 dark:border-slate-700 transition-all cursor-pointer">
              <Download size={13} /> Snapshots
            </button>
          )}
          {transactions.length > 0 && (
            <button type="button" onClick={exportTransactionsCSV}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-400 dark:text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/10 border border-slate-200 dark:border-slate-700 transition-all cursor-pointer">
              <Download size={13} /> Transactions
            </button>
          )}
        </div>
      </div>

      {/* ── État vide total ── */}
      {snapshots.length === 0 && transactions.length === 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 p-12 text-center">
          <Calendar size={36} className="mx-auto mb-4 text-slate-300 dark:text-slate-600" />
          <p className="text-sm font-bold text-slate-400 dark:text-slate-500 mb-2">Aucun historique disponible</p>
          <p className="text-xs text-slate-400 dark:text-slate-500 max-w-xs mx-auto">
            Les snapshots mensuels sont créés automatiquement. Ajoutez des actifs pour générer votre premier historique.
          </p>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          SECTION 1 — ÉVOLUTION DU PATRIMOINE (snapshots)
      ══════════════════════════════════════════════════════════════════════ */}
      {snapshots.length > 0 && (
        <>
          {/* Sélecteur de période — journalier ou mensuel selon les données */}
          <div className="flex items-center gap-1.5">
            {(hasDaily ? DAILY_PERIODS : MONTHLY_PERIODS).map(p => {
              const available = p.id === 'all'
                || (hasDaily ? dailySnapshots.length >= parseInt(p.id) : snapshots.length >= parseInt(p.id));
              const disabledTitle = `Pas assez de données`;
              return (
                <button key={p.id} type="button"
                  onClick={() => available ? setPeriod(p.id) : undefined}
                  title={available ? undefined : disabledTitle}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    period === p.id
                      ? 'bg-blue-600 text-white shadow-sm cursor-pointer'
                      : available
                        ? 'bg-white dark:bg-slate-900 text-slate-400 dark:text-slate-500 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer'
                        : 'bg-white dark:bg-slate-900 text-slate-200 dark:text-slate-700 border border-slate-100 dark:border-slate-800 cursor-not-allowed opacity-50'
                  }`}>
                  {p.label}
                </button>
              );
            })}
          </div>

          {/* Stats cards snapshots */}
          {snapStats ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {/* Évolution */}
              <div className={`rounded-2xl p-4 border border-slate-100 dark:border-slate-800 ${
                snapStats.delta >= 0 ? 'bg-emerald-50 dark:bg-emerald-900/10' : 'bg-rose-50 dark:bg-rose-900/10'
              }`}>
                {snapStats.delta >= 0
                  ? <TrendingUp  size={14} className="text-emerald-500 dark:text-emerald-400 mb-2" />
                  : <TrendingDown size={14} className="text-rose-500 dark:text-rose-400 mb-2" />}
                <div className={`text-lg font-black ${snapStats.delta >= 0 ? 'text-emerald-500 dark:text-emerald-400' : 'text-rose-500 dark:text-rose-400'}`}>
                  {snapStats.delta >= 0 ? '+' : ''}{formatPrice(snapStats.delta)} €
                </div>
                <div className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mt-0.5">Évolution</div>
                <div className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">
                  {snapStats.deltaPct >= 0 ? '+' : ''}{snapStats.deltaPct.toFixed(1)}% sur {chartPoints.length} {hasDaily ? 'jours' : 'mois'}
                </div>
              </div>

              {/* Valeur actuelle */}
              <div className="bg-blue-50 dark:bg-blue-900/10 rounded-2xl p-4 border border-slate-100 dark:border-slate-800">
                <Building2 size={14} className="text-blue-500 dark:text-blue-400 mb-2" />
                <div className="text-lg font-black text-blue-600 dark:text-blue-400">
                  {formatPrice(currentValue > 0 ? currentValue : snapStats.last)} €
                </div>
                <div className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mt-0.5">Valeur actuelle</div>
                <div className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">
                  {assets.length > 0 ? `${assets.length} actif${assets.length > 1 ? 's' : ''}` : 'Dernier snapshot'}
                </div>
              </div>

              {/* Pic */}
              <div className="bg-amber-50 dark:bg-amber-900/10 rounded-2xl p-4 border border-slate-100 dark:border-slate-800">
                <TrendingUp size={14} className="text-amber-500 dark:text-amber-400 mb-2" />
                <div className="text-lg font-black text-amber-500 dark:text-amber-400">{formatPrice(snapStats.peak)} €</div>
                <div className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mt-0.5">Pic historique</div>
                <div className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">
                  {snapStats.peakLabel ?? '—'}
                </div>
              </div>

              {/* Plancher */}
              <div className="bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-4 border border-slate-100 dark:border-slate-800">
                <TrendingDown size={14} className="text-slate-400 dark:text-slate-500 mb-2" />
                <div className="text-lg font-black text-slate-600 dark:text-slate-300">{formatPrice(snapStats.low)} €</div>
                <div className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mt-0.5">Plancher</div>
                <div className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">
                  {snapStats.lowLabel ?? '—'}
                </div>
              </div>
            </div>
          ) : snapshots.length === 1 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-blue-50 dark:bg-blue-900/10 rounded-2xl p-4 border border-slate-100 dark:border-slate-800 text-center">
                <div className="text-[9px] font-bold text-blue-500 uppercase tracking-widest mb-1">Premier snapshot</div>
                <div className="text-xl font-black text-blue-600 dark:text-blue-400">{formatPrice(snapshots[0].v)} €</div>
                <div className="text-[10px] text-slate-400 mt-0.5">{fmtMonthFull(snapshots[0].m)}</div>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-4 border border-slate-100 dark:border-slate-800 text-center flex flex-col justify-center">
                <div className="text-[10px] font-bold text-slate-400 dark:text-slate-500">Prochain snapshot dans</div>
                <div className="text-sm font-black text-slate-500 dark:text-slate-400 mt-1">
                  {(() => {
                    // Basé sur le DERNIER snapshot, pas le premier
                    const lastSnap = snapshots[snapshots.length - 1];
                    const [y, m] = lastSnap.m.split('-').map(Number);
                    const nextMonth = new Date(y, m, 1); // 1er du mois suivant
                    const now = new Date();
                    const days = Math.ceil((nextMonth - now) / (1000 * 60 * 60 * 24));
                    return days > 0 ? `${days} jour${days > 1 ? 's' : ''}` : 'Ce mois-ci';
                  })()}
                </div>
              </div>
            </div>
          )}

          {/* Graphique */}
          {chartPoints.length >= 2 && (
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                  <BarChart2 size={16} className="text-blue-500 dark:text-blue-400" />
                  {hasDaily ? 'Évolution journalière' : 'Évolution mensuelle'}
                </h3>
                <div className="flex items-center gap-2">
                  {hasDaily && (
                    <span className="text-[9px] font-bold px-1.5 py-0.5 bg-blue-50 dark:bg-blue-900/20 text-blue-500 dark:text-blue-400 rounded-full uppercase tracking-wide">Jour par jour</span>
                  )}
                  <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500">
                    {chartPoints[0]?.labelFull} → {chartPoints[chartPoints.length - 1]?.labelFull}
                  </span>
                </div>
              </div>
              <NetWorthChart points={chartPoints} />
            </div>
          )}

          {/* Table snapshots */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300">Snapshots mensuels</h3>
            </div>

            <div className="flex items-center gap-4 px-5 py-2.5 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800 text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
              <div className="w-36 shrink-0">Mois</div>
              <div className="flex-1 text-right">Valeur nette</div>
              <div className="w-28 text-right shrink-0">Évolution (€)</div>
              <div className="w-20 text-right shrink-0">Évolution (%)</div>
            </div>

            <div className="divide-y divide-slate-50 dark:divide-slate-800/60">
              {[...filteredSnapshots].reverse().map((s, revIdx, arr) => {
                const prev     = arr[revIdx + 1];
                const delta    = prev ? s.v - prev.v : null;
                const deltaPct = prev && prev.v > 0 ? ((s.v - prev.v) / prev.v) * 100 : null;
                const isPeak   = snapStats && s.v === snapStats.peak;
                const isLow    = snapStats && s.v === snapStats.low && filteredSnapshots.length > 1;
                const isLast   = revIdx === arr.length - 1;

                return (
                  <div key={s.m}
                    style={{ animationDelay: `${revIdx * 20}ms` }}
                    className="flex items-center gap-4 px-5 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors animate-in fade-in slide-in-from-bottom-1 [animation-fill-mode:both]">
                    <div className="w-36 shrink-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                          {fmtMonthFull(s.m)}
                        </span>
                        {isPeak && <span className="text-[8px] font-black px-1.5 py-0.5 bg-amber-100 dark:bg-amber-900/30 text-amber-600 rounded-full">PIC</span>}
                        {isLow && !isPeak && <span className="text-[8px] font-black px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-500 rounded-full">BAS</span>}
                      </div>
                      {isLast && <div className="text-[9px] text-slate-400 dark:text-slate-500 mt-0.5">Premier snapshot</div>}
                    </div>

                    <div className="flex-1 text-right">
                      <span className="text-sm font-black tabular-nums text-slate-800 dark:text-slate-200">
                        {formatPrice(s.v)} €
                      </span>
                    </div>

                    <div className="w-28 text-right shrink-0">
                      {delta !== null ? (
                        <span className={`text-xs font-black tabular-nums ${delta >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                          {delta >= 0 ? '+' : ''}{formatPrice(delta)} €
                        </span>
                      ) : <span className="text-[9px] text-slate-300 dark:text-slate-600">—</span>}
                    </div>

                    <div className="w-20 text-right shrink-0">
                      {deltaPct !== null ? (
                        <span className={`text-xs font-black tabular-nums ${deltaPct >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                          {deltaPct >= 0 ? '+' : ''}{deltaPct.toFixed(1)}%
                        </span>
                      ) : <span className="text-[9px] text-slate-300 dark:text-slate-600">—</span>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          SECTION 1b — P&L PAR ACTIF
      ══════════════════════════════════════════════════════════════════════ */}
      {pnlByAsset.length > 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300 flex items-center gap-2">
              <TrendingUp size={15} className="text-slate-400 dark:text-slate-500" />
              Performance par actif
            </h3>
            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500">{pnlByAsset.length} actif{pnlByAsset.length > 1 ? 's' : ''}</span>
          </div>

          {/* Header colonnes */}
          <div className="flex items-center gap-3 px-5 py-2.5 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800 text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
            <div className="flex-1">Actif</div>
            <div className="w-28 text-right shrink-0">Investi</div>
            <div className="w-28 text-right shrink-0">Valeur actuelle</div>
            <div className="w-28 text-right shrink-0">P&L</div>
            <div className="w-16 text-right shrink-0">Perf.</div>
          </div>

          <div className="divide-y divide-slate-50 dark:divide-slate-800/60">
            {pnlByAsset.map((item, i) => (
              <div key={item.name}
                style={{ animationDelay: `${i * 25}ms` }}
                className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors animate-in fade-in [animation-fill-mode:both]">
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{item.name}</div>
                  <div className="text-[9px] font-bold text-slate-400 dark:text-slate-500">{item.short}</div>
                </div>
                <div className="w-28 text-right shrink-0">
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                    {formatPrice(item.invested)} €
                  </span>
                </div>
                <div className="w-28 text-right shrink-0">
                  {item.hasAsset ? (
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300 tabular-nums">
                      {formatPrice(item.currentVal)} €
                    </span>
                  ) : (
                    <span className="text-[10px] text-slate-300 dark:text-slate-600 italic">soldé</span>
                  )}
                </div>
                <div className="w-28 text-right shrink-0">
                  <span className={`text-xs font-black tabular-nums ${item.pnl >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                    {item.pnl >= 0 ? '+' : ''}{formatPrice(item.pnl)} €
                  </span>
                </div>
                <div className="w-16 text-right shrink-0">
                  <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-lg tabular-nums ${
                    item.pnlPct >= 0
                      ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400'
                      : 'bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400'
                  }`}>
                    {item.pnlPct >= 0 ? '+' : ''}{item.pnlPct.toFixed(1)}%
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Total P&L */}
          {(() => {
            const totalInvested = pnlByAsset.reduce((a, i) => a + i.invested, 0);
            const totalCurrent  = pnlByAsset.reduce((a, i) => a + i.currentVal, 0);
            const totalPnl      = totalCurrent - totalInvested;
            const totalPct      = totalInvested > 0 ? (totalPnl / totalInvested) * 100 : 0;
            return (
              <div className="flex items-center gap-3 px-5 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/20">
                <div className="flex-1 text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest">Total</div>
                <div className="w-28 text-right shrink-0">
                  <span className="text-xs font-black text-slate-600 dark:text-slate-300 tabular-nums">{formatPrice(totalInvested)} €</span>
                </div>
                <div className="w-28 text-right shrink-0">
                  <span className="text-xs font-black text-slate-700 dark:text-slate-200 tabular-nums">{formatPrice(totalCurrent)} €</span>
                </div>
                <div className="w-28 text-right shrink-0">
                  <span className={`text-xs font-black tabular-nums ${totalPnl >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                    {totalPnl >= 0 ? '+' : ''}{formatPrice(totalPnl)} €
                  </span>
                </div>
                <div className="w-16 text-right shrink-0">
                  <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-lg tabular-nums ${
                    totalPct >= 0
                      ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400'
                      : 'bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400'
                  }`}>
                    {totalPct >= 0 ? '+' : ''}{totalPct.toFixed(1)}%
                  </span>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          SECTION 2 — HISTORIQUE DES TRANSACTIONS
      ══════════════════════════════════════════════════════════════════════ */}
      {transactions.length > 0 && (
        <>
          {/* Stats transactions */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-emerald-50 dark:bg-emerald-900/10 rounded-2xl p-4 border border-slate-100 dark:border-slate-800">
              <ShoppingCart size={14} className="text-emerald-500 dark:text-emerald-400 mb-2" />
              <div className="text-lg font-black text-emerald-600 dark:text-emerald-400">
                {formatPrice(txStats.totalInvested)} €
              </div>
              <div className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mt-0.5">Total investi</div>
              <div className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">{txStats.buyCount} achat{txStats.buyCount > 1 ? 's' : ''}</div>
            </div>

            <div className="bg-rose-50 dark:bg-rose-900/10 rounded-2xl p-4 border border-slate-100 dark:border-slate-800">
              <TrendingDown size={14} className="text-rose-500 dark:text-rose-400 mb-2" />
              <div className="text-lg font-black text-rose-600 dark:text-rose-400">
                {formatPrice(txStats.totalSold)} €
              </div>
              <div className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mt-0.5">Total cédé</div>
              <div className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">
                {txStats.sellCount > 0 ? `${txStats.sellCount} vente${txStats.sellCount > 1 ? 's' : ''}` : 'Aucune vente'}
              </div>
            </div>

            <div className="bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-4 border border-slate-100 dark:border-slate-800">
              <BarChart2 size={14} className="text-slate-400 dark:text-slate-500 mb-2" />
              <div className="text-lg font-black text-slate-700 dark:text-slate-300">
                {formatPrice(txStats.avgBuy)} €
              </div>
              <div className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mt-0.5">Montant moyen</div>
              <div className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">par achat</div>
            </div>

            <div className="bg-blue-50 dark:bg-blue-900/10 rounded-2xl p-4 border border-slate-100 dark:border-slate-800">
              <TrendingUp size={14} className="text-blue-500 dark:text-blue-400 mb-2" />
              <div className="text-lg font-black text-blue-600 dark:text-blue-400">
                {transactions.length}
              </div>
              <div className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mt-0.5">Total opérations</div>
              <div className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">
                {txStats.uniqueAssets} actif{txStats.uniqueAssets > 1 ? 's' : ''} différent{txStats.uniqueAssets > 1 ? 's' : ''}
              </div>
            </div>
          </div>

          {/* Table transactions */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden">

            {/* Header table + filtres */}
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 flex-wrap">
              <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                <ShoppingCart size={15} className="text-slate-400 dark:text-slate-500" />
                Journal des opérations
                {filteredTx.length !== transactions.length && (
                  <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500">
                    ({filteredTx.length}/{transactions.length})
                  </span>
                )}
              </h3>
              <div className="flex items-center gap-2 flex-wrap">
                {/* Filtre type */}
                <div className="flex items-center gap-1 bg-slate-50 dark:bg-slate-800 rounded-lg p-0.5">
                  {['Tous', 'buy', 'sell'].map(t => (
                    <button key={t} type="button" onClick={() => setFilterType(t)}
                      className={`px-2.5 py-1 rounded-md text-[10px] font-bold transition-all cursor-pointer ${
                        filterType === t
                          ? t === 'buy' ? 'bg-emerald-500 text-white' : t === 'sell' ? 'bg-rose-500 text-white' : 'bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-300 shadow-sm'
                          : 'text-slate-400 dark:text-slate-500 hover:text-slate-600'
                      }`}>
                      {t === 'Tous' ? 'Tous' : t === 'buy' ? 'Achats' : 'Ventes'}
                    </button>
                  ))}
                </div>

                {/* Filtre actif */}
                {assetNames.length > 1 && (  // Affiche le select dès qu'il y a au moins 1 actif filtrable
                  <select value={filterAsset} onChange={e => setFilterAsset(e.target.value)}
                    className="text-[10px] font-bold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1.5 text-slate-600 dark:text-slate-300 outline-none cursor-pointer">
                    {assetNames.map(n => <option key={n} value={n}>{n}</option>)}
                  </select>
                )}

                {/* Tri date */}
                <button type="button" onClick={() => setSortDesc(v => !v)}
                  title={sortDesc ? 'Plus récent en premier' : 'Plus ancien en premier'}
                  className="flex items-center gap-1 px-2 py-1.5 rounded-lg text-[10px] font-bold text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer">
                  <ArrowUpDown size={11} /> {sortDesc ? '↓ Récent' : '↑ Ancien'}
                </button>

                {/* Reset filtres */}
                {hasActiveFilter && (
                  <button type="button" onClick={() => { setFilterAsset('Tous'); setFilterType('Tous'); }}
                    className="flex items-center gap-1 px-2 py-1.5 rounded-lg text-[10px] font-bold text-rose-500 bg-rose-50 dark:bg-rose-900/20 hover:bg-rose-100 transition-colors cursor-pointer">
                    <X size={11} /> Effacer
                  </button>
                )}
              </div>
            </div>

            {/* Colonnes header */}
            <div className="flex items-center gap-3 px-5 py-2.5 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800 text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
              <div className="w-8 shrink-0" />
              <div className="w-24 shrink-0">Date</div>
              <div className="flex-1">Actif</div>
              <div className="w-20 text-right shrink-0">Quantité</div>
              <div className="w-24 text-right shrink-0 hidden sm:block">Prix unit.</div>
              <div className="w-24 text-right shrink-0">Total</div>
              <div className="w-20 text-right shrink-0 hidden sm:block">Plateforme</div>
            </div>

            {filteredTx.length === 0 ? (
              <div className="py-10 text-center text-sm font-bold text-slate-400 dark:text-slate-500">
                Aucune opération ne correspond aux filtres
              </div>
            ) : (
              <div className="divide-y divide-slate-50 dark:divide-slate-800/60">
                {groupedTx.map(([monthKey, txs]) => (
                  <div key={monthKey}>
                    {/* Entête de groupe mois */}
                    <div className="px-5 py-2 bg-slate-50/80 dark:bg-slate-800/30 flex items-center justify-between">
                      <span className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest">
                        {fmtMonthFull(monthKey)}
                      </span>
                      <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500">
                        {txs.length} opération{txs.length > 1 ? 's' : ''} · {formatPrice(txs.reduce((a, t) => a + toNum(t.total), 0))} €
                      </span>
                    </div>

                    {txs.map((tx, i) => (
                      <div key={tx.id}
                        style={{ animationDelay: `${i * 20}ms` }}
                        className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors animate-in fade-in [animation-fill-mode:both]">

                        {/* Badge type */}
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 text-[8px] font-black ${
                          tx.type === 'buy'
                            ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400'
                            : 'bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400'
                        }`}>
                          {tx.type === 'buy' ? 'ACH' : 'VTE'}
                        </div>

                        <div className="w-24 shrink-0">
                          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                            {tx.date.slice(8, 10)}/{tx.date.slice(5, 7)}/{tx.date.slice(2, 4)}
                          </span>
                        </div>

                        <div className="flex-1 min-w-0">
                          <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate block">{tx.assetName}</span>
                          <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500">{tx.assetShort}</span>
                        </div>

                        <div className="w-20 text-right shrink-0">
                          <span className="text-xs font-bold text-slate-600 dark:text-slate-300 tabular-nums">
                            {typeof tx.qty === 'number' ? tx.qty.toLocaleString('fr-FR', { maximumFractionDigits: 6 }) : tx.qty}
                          </span>
                        </div>

                        <div className="w-24 text-right shrink-0 hidden sm:block">
                          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                            {formatPrice(tx.price)} €
                          </span>
                        </div>

                        <div className="w-24 text-right shrink-0">
                          <span className={`text-xs font-black tabular-nums ${
                            tx.type === 'buy' ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'
                          }`}>
                            {tx.type === 'buy' ? '−' : '+'}{formatPrice(tx.total)} €
                          </span>
                        </div>

                        <div className="w-20 text-right shrink-0 hidden sm:block">
                          <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 truncate block text-right">
                            {tx.platform ?? '—'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default PatrimoineHistory;
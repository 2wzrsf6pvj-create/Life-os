import React, { useMemo, useState, useRef, useEffect } from 'react';
import {
  History, ChevronLeft, LayoutGrid, BarChart2, List,
  TrendingUp, TrendingDown, Wallet, Building2, Receipt, ArrowRight,
  Filter, Activity, Calendar,
} from 'lucide-react';
import {
  AreaChart, Area, ComposedChart, Line, XAxis, YAxis,
  Tooltip as RTooltip, ResponsiveContainer, Legend, CartesianGrid,
} from 'recharts';

import { buildTimeline, buildActivityFeed } from '../../utils/financeTimeline';
import Money      from '../ui/Money';
import EmptyState from '../ui/EmptyState';
import { getFinanceColor } from '../../utils/financeColors';

/**
 * <FinanceTimeline /> — Vue historique unifiée.
 *
 * Remplace conceptuellement les 4 composants history séparés
 * (LiquiditesHistory, PatrimoineHistory, ChargesHistory, RevenusHistory)
 * par une seule chronologie avec 3 modes :
 *
 *   - 'months'   : cartes mensuelles avec KPI (vue par défaut)
 *   - 'chart'    : graphique composé (revenus/charges/net worth) sur 24 mois
 *   - 'activity' : flux chronologique de transactions
 *
 * Filtres par domaine (All / Cash / Patrimoine / Charges / Revenus) + période.
 */

const VIEW_MODES = [
  { id: 'months',   label: 'Mois',     icon: LayoutGrid },
  { id: 'chart',    label: 'Courbes',  icon: BarChart2  },
  { id: 'activity', label: 'Activité', icon: List       },
];

const PERIOD_OPTIONS = [
  { id: '6',  label: '6 mois'  },
  { id: '12', label: '12 mois' },
  { id: '24', label: '24 mois' },
  { id: 'all', label: 'Tout'   },
];

const DOMAIN_FILTERS = [
  { id: 'all',        label: 'Toutes',     icon: Activity,  color: 'slate'      },
  { id: 'revenus',    label: 'Revenus',    icon: TrendingUp, color: 'emerald'    },
  { id: 'charges',    label: 'Charges',    icon: TrendingDown, color: 'rose'     },
  { id: 'patrimoine', label: 'Patrimoine', icon: Building2, color: 'indigo'     },
  { id: 'cash',       label: 'Cash',       icon: Wallet,    color: 'blue'       },
];

const TX_COLOR = {
  revenus: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20',
  cash:    'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-900/20',
};

// ─────────────────────────────────────────────────────────────────────────────
// SOUS-COMPOSANT : CARTE MOIS
// ─────────────────────────────────────────────────────────────────────────────
const MonthCard = ({ month, expanded, onToggle }) => {
  const hasData = month.netWorth !== null
    || month.revenus > 0
    || month.totalEngagements > 0
    || month.txCount > 0;

  if (!hasData && !month.isCurrent) return null;

  const netPositive = month.net !== null && month.net >= 0;
  const deltaPositive = (month.deltaNetWorth ?? 0) >= 0;

  return (
    <div
      className={`
        rounded-2xl border transition-all
        ${month.isCurrent
          ? 'border-indigo-300 dark:border-indigo-700 bg-indigo-50/40 dark:bg-indigo-900/10 ring-1 ring-indigo-200 dark:ring-indigo-900/40'
          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
        }
      `}
    >
      {/* Header — toujours visible */}
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center gap-3 p-4 text-left cursor-pointer"
        aria-expanded={expanded}
      >
        {/* Label mois */}
        <div className="shrink-0 w-16">
          <div className="text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500">
            {month.isCurrent ? 'En cours' : ''}
          </div>
          <div className="text-sm font-black text-slate-800 dark:text-slate-200 capitalize">
            {month.label}
          </div>
        </div>

        {/* KPI compacts */}
        <div className="flex-1 grid grid-cols-2 md:grid-cols-4 gap-3 min-w-0">
          <Kpi
            label="Revenus"
            value={month.revenus}
            color={month.revenus > 0 ? 'emerald' : 'neutral'}
          />
          <Kpi
            label="Charges"
            value={month.totalEngagements}
            color={month.totalEngagements > 0 ? 'rose' : 'neutral'}
            negative
          />
          <Kpi
            label="Net"
            value={month.net}
            color={month.net === null ? 'neutral' : netPositive ? 'emerald' : 'rose'}
            sign
          />
          <Kpi
            label="Patrimoine"
            value={month.netWorth}
            color="indigo"
            delta={month.deltaNetWorth}
            deltaPositive={deltaPositive}
          />
        </div>

        {/* Flag estimé */}
        {month.isEstimate && (
          <span className="shrink-0 text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/50">
            estimé
          </span>
        )}

        <ArrowRight
          size={14}
          className={`shrink-0 text-slate-400 transition-transform duration-200 ${expanded ? 'rotate-90' : ''}`}
        />
      </button>

      {/* Détails expansés */}
      {expanded && (
        <div className="px-4 pb-4 pt-0 border-t border-slate-100 dark:border-slate-800/60 animate-in fade-in slide-in-from-top-1 duration-200">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4 text-[11px]">
            <DetailRow label="Abonnements"       value={month.subs}             />
            <DetailRow label="Charges sociales"  value={month.charges}          />
            <DetailRow label="Cash flow (txs)"   value={month.cashFlow ?? 0}    sign />
            <DetailRow label="Transactions"      value={month.txCount} raw     />
          </div>
        </div>
      )}
    </div>
  );
};

const Kpi = ({ label, value, color = 'neutral', sign = false, negative = false, delta, deltaPositive }) => {
  const theme = getFinanceColor(color);
  const display = value === null || value === undefined
    ? '—'
    : null;

  return (
    <div className="min-w-0">
      <div className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest truncate">
        {label}
      </div>
      <div className={`text-xs font-black truncate ${theme.text}`}>
        {display !== null
          ? <span className="text-slate-400">—</span>
          : (
              <Money
                value={negative ? -Math.abs(value) : value}
                smart
                sign={sign}
                color="none"
                decimals={0}
              />
            )}
      </div>
      {delta !== undefined && delta !== null && (
        <div className={`text-[9px] font-bold mt-0.5 ${deltaPositive ? 'text-emerald-500' : 'text-rose-500'}`}>
          {deltaPositive ? '+' : ''}
          <Money value={delta} smart color="none" decimals={0} />
        </div>
      )}
    </div>
  );
};

const DetailRow = ({ label, value, sign = false, raw = false }) => (
  <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50/60 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/60">
    <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">
      {label}
    </span>
    {raw
      ? <span className="text-xs font-black text-slate-700 dark:text-slate-300 tabular-nums">{value}</span>
      : <Money value={value} sign={sign} decimals={0} color="auto" className="text-xs font-black" />}
  </div>
);

// ─────────────────────────────────────────────────────────────────────────────
// SOUS-COMPOSANT : GRAPHIQUE COMPOSÉ
// ─────────────────────────────────────────────────────────────────────────────
const TimelineChart = ({ months, activeDomains }) => {
  const data = useMemo(() =>
    months.map((m) => ({
      name:     m.label,
      revenus:  m.revenus || 0,
      charges:  m.totalEngagements || 0,
      net:      m.net ?? 0,
      netWorth: m.netWorth,
    })),
  [months]);

  if (data.length < 2) {
    return (
      <div className="h-64 flex items-center justify-center bg-slate-50 dark:bg-slate-800/30 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700">
        <p className="text-xs font-bold text-slate-400">Pas assez de données pour tracer une courbe (min. 2 mois)</p>
      </div>
    );
  }

  const showRevenus    = activeDomains === 'all' || activeDomains === 'revenus';
  const showCharges    = activeDomains === 'all' || activeDomains === 'charges';
  const showPatrimoine = activeDomains === 'all' || activeDomains === 'patrimoine';
  const showCash       = activeDomains === 'cash';

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
      <div className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="tlRevenus" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#10b981" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0}    />
              </linearGradient>
              <linearGradient id="tlCharges" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#f43f5e" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#f43f5e" stopOpacity={0}    />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" strokeOpacity={0.4} vertical={false} />
            <XAxis
              dataKey="name"
              tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 700 }}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 700 }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v) => {
                const abs = Math.abs(v);
                if (abs >= 1000) return `${(v / 1000).toFixed(0)}k`;
                return v;
              }}
            />
            <RTooltip
              contentStyle={{
                backgroundColor: '#0f172a',
                borderRadius: '10px',
                border: 'none',
                color: '#fff',
                fontSize: '11px',
                fontWeight: 'bold',
                padding: '10px 12px',
              }}
              formatter={(v, name) => {
                const labels = {
                  revenus:  'Revenus',
                  charges:  'Charges',
                  netWorth: 'Patrimoine',
                  net:      'Net',
                };
                return [`${Math.round(v).toLocaleString('fr-FR')} €`, labels[name] || name];
              }}
              labelStyle={{ color: '#94a3b8', marginBottom: 4 }}
            />
            <Legend
              iconType="circle"
              wrapperStyle={{ fontSize: '10px', fontWeight: 700, paddingTop: '8px' }}
            />
            {showRevenus && (
              <Area type="monotone" dataKey="revenus" stroke="#10b981" strokeWidth={2} fill="url(#tlRevenus)" name="Revenus" />
            )}
            {showCharges && (
              <Area type="monotone" dataKey="charges" stroke="#f43f5e" strokeWidth={2} fill="url(#tlCharges)" name="Charges" />
            )}
            {showPatrimoine && (
              <Line type="monotone" dataKey="netWorth" stroke="#6366f1" strokeWidth={2.5} dot={{ r: 3 }} activeDot={{ r: 5 }} name="Patrimoine" connectNulls />
            )}
            {showCash && (
              <Line type="monotone" dataKey="net" stroke="#3b82f6" strokeWidth={2.5} dot={{ r: 3 }} name="Net mensuel" />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// SOUS-COMPOSANT : FLUX D'ACTIVITÉ
// ─────────────────────────────────────────────────────────────────────────────
const ActivityFeed = ({ domains }) => {
  const events = useMemo(() => buildActivityFeed({
    limit: 200,
    domains: domains === 'all' ? undefined : [domains],
  }), [domains]);

  if (events.length === 0) {
    return (
      <EmptyState
        icon={Activity}
        title="Aucune activité"
        description="Ajoute des transactions dans Liquidités pour voir le flux chronologique."
        color="slate"
      />
    );
  }

  // Grouper par jour
  const byDay = new Map();
  events.forEach((e) => {
    if (!byDay.has(e.dateKey)) byDay.set(e.dateKey, []);
    byDay.get(e.dateKey).push(e);
  });
  const days = [...byDay.entries()];

  return (
    <div className="space-y-4">
      {days.map(([dayKey, dayEvents]) => {
        const date = new Date(dayKey);
        const dayLabel = date.toLocaleDateString('fr-FR', {
          weekday: 'short', day: 'numeric', month: 'short',
        });
        const dayTotal = dayEvents.reduce((s, e) => s + e.amount, 0);

        return (
          <div key={dayKey} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2.5 bg-slate-50/60 dark:bg-slate-800/40 border-b border-slate-100 dark:border-slate-800/60">
              <div className="flex items-center gap-2">
                <Calendar size={11} className="text-slate-400" />
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 capitalize">
                  {dayLabel}
                </span>
              </div>
              <Money value={dayTotal} smart sign color="auto" className="text-[11px] font-black" />
            </div>
            <div>
              {dayEvents.map((e) => (
                <div key={e.id} className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors border-b border-slate-100 dark:border-slate-800/40 last:border-b-0">
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${TX_COLOR[e.domain] || TX_COLOR.cash}`}>
                    {e.amount >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-bold text-slate-700 dark:text-slate-200 truncate">
                      {e.title}
                    </div>
                    <div className="text-[10px] text-slate-400 dark:text-slate-500 font-medium uppercase tracking-wider">
                      {e.subtitle}
                    </div>
                  </div>
                  <Money
                    value={e.amount}
                    sign
                    color="auto"
                    decimals={2}
                    className="text-xs font-black shrink-0"
                  />
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// COMPOSANT PRINCIPAL
// ─────────────────────────────────────────────────────────────────────────────
const FinanceTimeline = ({ setActiveView }) => {
  const [mounted, setMounted]           = useState(false);
  const [viewMode, setViewMode]         = useState('months');
  const [period, setPeriod]             = useState('12');
  const [domainFilter, setDomainFilter] = useState('all');
  const [expandedKey, setExpandedKey]   = useState(null);

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 60);
    return () => clearTimeout(t);
  }, []);

  const maxMonths = period === 'all' ? 120 : parseInt(period, 10);

  // Recharge les données à chaque montage — les snapshots sont dans localStorage
  // donc on peut relancer l'agrégation à la volée
  const { months, metrics } = useMemo(
    () => buildTimeline({ maxMonths }),
    [maxMonths, viewMode, domainFilter], // re-build si la vue change (lecture fresh)
  );

  // Filtre domaine pour les cartes mensuelles : on masque les colonnes non pertinentes
  // mais on garde toutes les lignes (un mois reste un mois).

  const hasAnyData = months.some(
    (m) => m.netWorth !== null || m.revenus > 0 || m.totalEngagements > 0 || m.txCount > 0
  );

  return (
    <div className={`space-y-5 transition-all duration-500 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'}`}>

      {/* ── Header ── */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setActiveView?.('dashboard')}
            className="p-2 bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-all active:scale-95 cursor-pointer"
            aria-label="Retour au dashboard"
          >
            <ChevronLeft size={16} strokeWidth={2.5} />
          </button>
          <div>
            <h2 className="flex items-center gap-2 text-slate-800 dark:text-slate-200 font-black text-lg tracking-tight">
              <History size={18} className="text-indigo-500" />
              Timeline
            </h2>
            <p className="text-[11px] font-bold text-slate-400 dark:text-slate-500">
              Vue historique unifiée — revenus, charges, patrimoine, activité
            </p>
          </div>
        </div>

        {/* View mode toggle */}
        <div className="flex items-center bg-slate-100 dark:bg-slate-800 rounded-xl p-1 gap-0.5 shrink-0">
          {VIEW_MODES.map(({ id, label, icon: Icon }) => {
            const isActive = viewMode === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setViewMode(id)}
                aria-pressed={isActive}
                title={label}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all cursor-pointer active:scale-95 ${
                  isActive
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                }`}
              >
                <Icon size={12} />
                <span className="hidden sm:inline">{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Filtres (période + domaine) ── */}
      <div className="flex flex-wrap items-center gap-2">
        {/* Période */}
        <div className="flex items-center gap-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-0.5">
          {PERIOD_OPTIONS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPeriod(p.id)}
              aria-pressed={period === p.id}
              className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all cursor-pointer active:scale-95 ${
                period === p.id
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Domaines */}
        <div className="flex items-center gap-1 flex-wrap">
          <Filter size={11} className="text-slate-400 mx-1" aria-hidden="true" />
          {DOMAIN_FILTERS.map(({ id, label, icon: Icon, color }) => {
            const isActive = domainFilter === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setDomainFilter(id)}
                aria-pressed={isActive}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all cursor-pointer active:scale-95 border ${
                  isActive
                    ? `bg-${color}-600 text-white border-${color}-600 shadow-sm`
                    : 'bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                <Icon size={11} />
                <span className="hidden sm:inline">{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Métriques résumé ── */}
      {hasAnyData && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <MetricCard label="Mois analysés"  rawValue={metrics.count}  icon={Calendar}   color="slate" />
          <MetricCard label="Net mensuel moy." value={metrics.avgNet}   icon={Wallet}     color="auto"  sign />
          <MetricCard label="Δ Patrimoine"    value={metrics.deltaNw}   icon={Building2}  color="auto"  sign />
          <MetricCard label="Patrimoine actuel" value={metrics.lastNw}  icon={TrendingUp} color="indigo" />
        </div>
      )}

      {/* ── Contenu ── */}
      {!hasAnyData ? (
        <EmptyState
          icon={History}
          title="Pas d'historique"
          description="Ajoute des revenus, charges ou transactions pour voir la timeline se remplir."
          ctaLabel="Retour au dashboard"
          onCta={() => setActiveView?.('dashboard')}
          color="indigo"
        />
      ) : viewMode === 'months' ? (
        <div className="space-y-2">
          {[...months].reverse().map((m) => (
            <MonthCard
              key={m.key}
              month={m}
              expanded={expandedKey === m.key}
              onToggle={() => setExpandedKey((k) => (k === m.key ? null : m.key))}
            />
          ))}
        </div>
      ) : viewMode === 'chart' ? (
        <TimelineChart months={months} activeDomains={domainFilter} />
      ) : (
        <ActivityFeed domains={domainFilter} />
      )}

      {/* ── Liens vers les vues legacy ── */}
      <div className="flex flex-wrap items-center gap-2 pt-4 border-t border-slate-100 dark:border-slate-800">
        <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500">
          Vues détaillées
        </span>
        <LegacyLink label="Patrimoine"  onClick={() => setActiveView?.('patrimoine-history')} />
        <LegacyLink label="Liquidités"  onClick={() => setActiveView?.('liquidites-history')} />
        <LegacyLink label="Charges"     onClick={() => setActiveView?.('charges-history')}    />
        <LegacyLink label="Revenus"     onClick={() => setActiveView?.('revenus-history')}    />
      </div>
    </div>
  );
};

const MetricCard = ({ label, value, rawValue, icon: Icon, color, sign }) => {
  const theme = getFinanceColor(color === 'auto' ? 'neutral' : color);
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
      <div className="flex items-center gap-2 mb-2">
        <div className={`p-1.5 rounded-lg ${theme.bg} ${theme.text}`}>
          <Icon size={12} />
        </div>
        <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500">
          {label}
        </span>
      </div>
      {rawValue !== undefined ? (
        <div className="text-xl font-black text-slate-900 dark:text-white tabular-nums">
          {rawValue}
        </div>
      ) : (
        <Money
          value={value}
          smart
          sign={sign}
          color={color === 'auto' ? 'auto' : 'none'}
          decimals={0}
          className="text-xl font-black"
        />
      )}
    </div>
  );
};

const LegacyLink = ({ label, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
  >
    {label}
  </button>
);

export default FinanceTimeline;

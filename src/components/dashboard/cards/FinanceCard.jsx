import React, { useMemo } from 'react';
import { Wallet, TrendingUp, TrendingDown, Heart } from 'lucide-react';
import Card from '../../ui/Card';
import { useFinanceEngine }  from '../../../hooks/useFinanceEngine';
import {
  computeHealthScore,
  scoreColor, scoreBg, scoreLabel, scorePillCn,
} from '../../../lib/financialHealth';
import { STORAGE_KEYS } from '../../../constants/storageKeys';

const formatCurrency = (value) => {
  const num = parseFloat(value) || 0;
  return num.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

// ── Sparkline ──────────────────────────────────────────────────────────────
const Sparkline = ({ data }) => {
  if (!data || data.length < 2) return null;
  const W = 72, H = 24;
  const vals  = data.map((d) => d.v);
  const min   = Math.min(...vals);
  const max   = Math.max(...vals);
  const range = max - min || 1;
  const pts   = vals
    .map((v, i) => {
      const x = (i / (vals.length - 1)) * W;
      const y = H - ((v - min) / range) * (H - 4) - 2;
      return `${x},${y}`;
    })
    .join(' ');
  const up = vals[vals.length - 1] >= vals[0];
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} fill="none" className="shrink-0">
      <polyline
        points={pts}
        stroke={up ? '#10b981' : '#f43f5e'}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx={pts.split(' ').pop().split(',')[0]}
        cy={pts.split(' ').pop().split(',')[1]}
        r="2.5"
        fill={up ? '#10b981' : '#f43f5e'}
      />
    </svg>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
export const FinanceCard = ({ data = {}, progress = 0, goal = 10000 }) => {
  const formattedGoal = goal >= 1000 ? `${goal / 1000}k` : goal;

  const { netWorth = 0, totalEngagements = 0 } = useFinanceEngine();

  // FIX : utilise computeHealthScore (source unique) → score identique à Finance.jsx
  // Avant : FinanceCard calculait 40+25 = max 65 pts, Finance.jsx calculait 40+35+25 = 100 pts
  const intelligence = useMemo(() => {
    const health = computeHealthScore({ totalEngagements });

    let snapshots = [];
    try {
      snapshots = JSON.parse(localStorage.getItem(STORAGE_KEYS.SNAPSHOTS) || '[]');
    } catch {}

    const patriTrend =
      snapshots.length >= 2
        ? snapshots[snapshots.length - 1].v - snapshots[snapshots.length - 2].v
        : null;

    return { ...health, snapshots, patriTrend };
  }, [totalEngagements]);

  const trendUp = intelligence.patriTrend === null ? null : intelligence.patriTrend >= 0;

  return (
    <Card title="Finance" icon={<Wallet />} color="emerald" to="/finance">

      {/* Liquidités disponibles */}
      <div className="flex justify-between items-start mb-4">
        <div>
          <div className="text-2xl font-bold text-slate-900 dark:text-slate-100 transition-colors duration-300">
            {formatCurrency(data?.current)} €
          </div>
          <div className="text-[10px] text-slate-400 dark:text-slate-500 uppercase font-bold mt-0.5 transition-colors duration-300">
            Liquidités Disponibles
          </div>
        </div>

        {intelligence.healthScore > 0 && (
          <div className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wide transition-colors duration-300 ${scorePillCn(intelligence.healthScore)}`}>
            <Heart size={8} />
            {intelligence.healthScore}
          </div>
        )}
      </div>

      {/* Jauge trésorerie */}
      <div className="mb-4">
        <div className="flex justify-between text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500 mb-1 transition-colors duration-300">
          <span>Trésorerie vs Obj. ({formattedGoal})</span>
          <span className="text-emerald-600 dark:text-emerald-400 transition-colors duration-300">{progress}%</span>
        </div>
        <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800/50 rounded-full overflow-hidden transition-colors duration-300">
          <div
            className="h-full bg-emerald-500 rounded-full transition-all duration-500"
            style={{ width: `${Math.max(progress, 0)}%` }}
          />
        </div>
      </div>

      {/* Patrimoine net + sparkline */}
      {netWorth > 0 && (
        <div className="mb-3 flex items-center justify-between px-2 py-1.5 bg-slate-50 dark:bg-slate-800/30 rounded-lg border border-slate-100 dark:border-slate-700/40 transition-colors duration-300">
          <div>
            <div className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-0.5">
              Patrimoine net
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-black text-slate-800 dark:text-slate-100">
                {formatCurrency(netWorth)} €
              </span>
              {intelligence.patriTrend !== null && (
                <span className={`flex items-center gap-0.5 text-[10px] font-bold ${trendUp ? 'text-emerald-500 dark:text-emerald-400' : 'text-rose-500 dark:text-rose-400'}`}>
                  {trendUp ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
                  {trendUp ? '+' : ''}{formatCurrency(intelligence.patriTrend)} €
                </span>
              )}
            </div>
          </div>
          <Sparkline data={intelligence.snapshots} />
        </div>
      )}

      {/* Score santé barre */}
      {intelligence.healthScore > 0 && (
        <div className="mb-3">
          <div className="flex items-center justify-between text-[9px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-1 transition-colors duration-300">
            <span className={`flex items-center gap-1 ${scoreColor(intelligence.healthScore)}`}>
              <Heart size={8} /> Santé financière
            </span>
            <span className={scoreColor(intelligence.healthScore)}>
              {intelligence.healthScore}/100 · {scoreLabel(intelligence.healthScore)}
            </span>
          </div>
          <div className="h-1 w-full bg-slate-100 dark:bg-slate-800/50 rounded-full overflow-hidden transition-colors duration-300">
            <div
              className={`h-full rounded-full transition-all duration-500 ${scoreBg(intelligence.healthScore)}`}
              style={{ width: `${intelligence.healthScore}%` }}
            />
          </div>
        </div>
      )}

      {/* Patrimoine investi */}
      <div className="mt-auto p-2 bg-slate-50 dark:bg-slate-800/40 rounded-lg border border-dashed border-slate-200 dark:border-slate-700/50 flex justify-between items-center hover:bg-emerald-50/50 dark:hover:bg-emerald-900/20 hover:border-emerald-200 dark:hover:border-emerald-800/50 transition-colors duration-300">
        <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase transition-colors duration-300">
          Patrimoine Investi
        </span>
        <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 transition-colors duration-300">
          {formatCurrency(data?.invested)} €
        </span>
      </div>

    </Card>
  );
};
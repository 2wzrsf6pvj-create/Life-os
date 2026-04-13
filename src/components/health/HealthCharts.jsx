import React, { useState, useRef, useEffect } from 'react';
import { TrendingUp, TrendingDown, Minus as MinusIcon, Scale, Flame, Dumbbell, Droplets } from 'lucide-react';

// ─── HELPERS ─────────────────────────────────────────────────────────────────
const formatDateShort = (isoDate) => {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
};

// CORRECTION : Un vrai nettoyeur de décimales (Force 1 chiffre après la virgule max)
const safeRound = (val) => {
  if (val == null) return null;
  return Number(Math.round(val * 10) / 10);
};

// ─── GRAPHIQUE SVG PUR ───────────────────────────────────────────────────────
const LineChart = ({ data, color, unit, target }) => {
  const svgRef   = useRef(null);
  const pathRef  = useRef(null);
  const [hovered, setHovered] = useState(null);

  const W = 600; const H = 160; const PAD = { t: 16, r: 16, b: 32, l: 40 };
  const cW = W - PAD.l - PAD.r;
  const cH = H - PAD.t - PAD.b;

  const values = data.map(d => d.value).filter(v => v != null && v > 0);
  const hasData = values.length >= 2;

  const minV = hasData ? Math.min(...values) * 0.95 : 0;
  const maxV = hasData ? Math.max(...values) * 1.05 : 1;
  const range = maxV - minV || 1;

  const toX = (i) => PAD.l + (i / Math.max(data.length - 1, 1)) * cW;
  const toY = (v) => PAD.t + cH - ((v - minV) / range) * cH;

  const points = hasData ? data.map((d, i) => ({ x: toX(i), y: toY(d.value || minV), ...d })) : [];
  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaPath = points.length > 1
    ? `${linePath} L ${points[points.length-1].x} ${PAD.t + cH} L ${points[0].x} ${PAD.t + cH} Z`
    : '';

  useEffect(() => {
    if (!hasData) return;
    const el = pathRef.current;
    if (!el) return;
    const len = el.getTotalLength();
    el.style.strokeDasharray = len;
    el.style.strokeDashoffset = len;
    el.style.transition = 'stroke-dashoffset 1.2s cubic-bezier(0.4, 0, 0.2, 1)';
    requestAnimationFrame(() => { el.style.strokeDashoffset = 0; });
  }, [data, hasData]);

  const gridLines = [0, 0.5, 1].map(t => ({
    y: PAD.t + cH * (1 - t),
    val: safeRound(minV + range * t) // Sécurisé
  }));

  if (!hasData) return (
    <div className="flex items-center justify-center h-40 text-sm font-bold text-slate-400">
      Pas encore assez de données — revenez dans quelques jours !
    </div>
  );

  return (
    <div className="relative w-full">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        onMouseLeave={() => setHovered(null)}
      >
        {gridLines.map(({ y, val }) => (
          <g key={val}>
            <line x1={PAD.l} y1={y} x2={W - PAD.r} y2={y} stroke="#f1f5f9" strokeWidth="1" />
            <text x={PAD.l - 6} y={y + 4} textAnchor="end" fontSize="9" fill="#94a3b8" fontWeight="600">{val}</text>
          </g>
        ))}

        {target && target >= minV && target <= maxV && (
          <line
            x1={PAD.l} y1={toY(target)} x2={W - PAD.r} y2={toY(target)}
            stroke={color} strokeWidth="1" strokeDasharray="4 3" opacity="0.4"
          />
        )}

        <path d={areaPath} fill={color} opacity="0.06" />

        <path
          ref={pathRef}
          d={linePath}
          fill="none"
          stroke={color}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {points.map((p, i) => (
          <g key={i} onMouseEnter={() => setHovered(i)}>
            <circle cx={p.x} cy={p.y} r="12" fill="transparent" />
            <circle
              cx={p.x} cy={p.y} r={hovered === i ? 5 : 3}
              fill={p.value ? color : '#e2e8f0'}
              stroke="white" strokeWidth="2"
              style={{ transition: 'r 0.15s ease' }}
            />
          </g>
        ))}

        {points.filter((_, i) => i % Math.max(1, Math.floor(points.length / 5)) === 0).map((p, i) => (
          <text key={i} x={p.x} y={H - 4} textAnchor="middle" fontSize="9" fill="#94a3b8" fontWeight="600">
            {formatDateShort(p.date)}
          </text>
        ))}
      </svg>

      {hovered !== null && points[hovered]?.value != null && (
        <div
          className="absolute bg-slate-900 text-white px-3 py-2 rounded-xl text-xs font-bold shadow-xl pointer-events-none animate-in zoom-in-90 duration-100"
          style={{
            left: `${(points[hovered].x / W) * 100}%`,
            top: `${(points[hovered].y / H) * 100}%`,
            transform: 'translate(-50%, -130%)'
          }}
        >
          <div className="text-slate-400 text-[10px]">{formatDateShort(points[hovered].date)}</div>
          <div>{safeRound(points[hovered].value)}{unit}</div>
        </div>
      )}
    </div>
  );
};

// ─── STATISTIQUES RAPIDES ─────────────────────────────────────────────────────
const StatCard = ({ label, value, unit, trend, color, delay }) => {
  const TrendIcon = trend > 0 ? TrendingUp : trend < 0 ? TrendingDown : MinusIcon;
  const trendColor = trend > 0 ? 'text-emerald-500' : trend < 0 ? 'text-red-400' : 'text-slate-400';

  return (
    <div
      style={{ animationDelay: `${delay}ms` }}
      className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col gap-1 animate-in fade-in slide-in-from-bottom-2 duration-300"
    >
      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{label}</span>
      <div className="flex items-end gap-1.5">
        {/* CORRECTION : L'affichage est sécurisé pour éviter le NaN */}
        <span className="text-2xl font-black tabular-nums" style={{ color }}>{value != null ? value : '—'}</span>
        <span className="text-xs font-bold text-slate-400 mb-1">{unit}</span>
      </div>
      {trend !== null && (
        <div className={`flex items-center gap-1 text-[10px] font-bold ${trendColor}`}>
          <TrendIcon size={11} />
          {/* CORRECTION : Trend sécurisé */}
          {Math.abs(safeRound(trend))}{unit} / 7j
        </div>
      )}
    </div>
  );
};

// ─── COMPOSANT PRINCIPAL ──────────────────────────────────────────────────────
const METRICS = [
  { key: 'weight',   label: 'Poids',     icon: Scale,    color: '#6366f1', unit: 'kg',   target: null },
  { key: 'calories', label: 'Calories',  icon: Flame,    color: '#f97316', unit: 'kcal', target: null },
  { key: 'protein',  label: 'Protéines', icon: Dumbbell, color: '#ef4444', unit: 'g',    target: null },
  { key: 'water',    label: 'Eau',       icon: Droplets, color: '#3b82f6', unit: 'L',    target: null },
];

const HealthCharts = ({ healthData }) => {
  const [activeMetric, setActiveMetric] = useState('weight');
  const history = healthData?.history || [];
  const n       = healthData?.nutrition || {};

  const today = new Date().toLocaleDateString('en-CA');
  const todaySnap = {
    date:     today,
    weight:   safeRound(healthData?.weight), // On sécurise le poids en cours
    calories: n.calories  || null,
    protein:  n.protein   || null,
    water:    n.water     || null,
  };

  const allData = [...history, todaySnap].slice(-30);

  const metric   = METRICS.find(m => m.key === activeMetric);
  const Icon     = metric.icon;
  // On sécurise chaque point d'entrée pour le graphique
  const chartData = allData.map(d => ({ date: d.date, value: safeRound(d[activeMetric]) || null }));

  // Statistiques avec safeRound
  const vals = allData.map(d => d[activeMetric]).filter(v => v != null && v > 0);
  const avg  = vals.length ? safeRound(vals.reduce((a, b) => a + b, 0) / vals.length) : null;
  const best = vals.length ? safeRound(activeMetric === 'weight' ? Math.min(...vals) : Math.max(...vals)) : null;

  const last7 = allData.slice(-7).map(d => d[activeMetric]).filter(v => v != null && v > 0);
  const prev7 = allData.slice(-14, -7).map(d => d[activeMetric]).filter(v => v != null && v > 0);
  const trend  = (last7.length && prev7.length)
    ? safeRound((last7.reduce((a,b)=>a+b,0)/last7.length) - (prev7.reduce((a,b)=>a+b,0)/prev7.length))
    : null;

  const targetMap = {
    calories: n.targetCalories,
    protein:  n.targetProtein,
    water:    n.targetWater,
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-400">

      <div className="flex gap-2 flex-wrap">
        {METRICS.map((m, i) => {
          const MIcon = m.icon;
          const isActive = activeMetric === m.key;
          return (
            <button
              key={m.key}
              onClick={() => setActiveMetric(m.key)}
              style={{ animationDelay: `${i * 40}ms`, borderColor: isActive ? m.color : undefined, color: isActive ? m.color : undefined }}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold border transition-all duration-200 active:scale-95 animate-in fade-in ${
                isActive ? 'bg-white shadow-sm' : 'border-slate-200 text-slate-500 hover:border-slate-300 hover:text-slate-700'
              }`}
            >
              <MIcon size={14} />
              {m.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-3 gap-3">
        <StatCard label="Moyenne" value={avg} unit={metric.unit} trend={null} color={metric.color} delay={0} />
        <StatCard label="Meilleur" value={best} unit={metric.unit} trend={null} color={metric.color} delay={60} />
        <StatCard
          label="Tendance 7j"
          value={trend != null ? (trend > 0 ? `+${trend}` : trend) : null}
          unit={metric.unit}
          trend={trend}
          color={metric.color}
          delay={120}
        />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ backgroundColor: metric.color + '20' }}>
              <Icon size={14} style={{ color: metric.color }} />
            </div>
            <span className="text-sm font-black text-slate-800">{metric.label} — 30 derniers jours</span>
          </div>
          {targetMap[activeMetric] && (
            <div className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
              <div className="w-4 h-px border-t-2 border-dashed" style={{ borderColor: metric.color, opacity: 0.5 }} />
              Objectif : {targetMap[activeMetric]}{metric.unit}
            </div>
          )}
        </div>
        <LineChart
          data={chartData}
          color={metric.color}
          unit={metric.unit}
          target={targetMap[activeMetric]}
        />
      </div>

      {allData.length >= 7 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm animate-in fade-in duration-500" style={{ animationDelay: '200ms' }}>
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-4">
            Moyenne hebdomadaire
          </span>
          <div className="flex items-end gap-2 h-20">
            {Array.from({ length: Math.min(8, Math.ceil(allData.length / 7)) }, (_, wi) => {
              const week  = allData.slice(wi * 7, wi * 7 + 7);
              const wVals = week.map(d => d[activeMetric]).filter(v => v != null && v > 0);
              const wAvg  = wVals.length ? wVals.reduce((a,b)=>a+b,0)/wVals.length : 0;
              const maxAvg = Math.max(...Array.from({ length: Math.ceil(allData.length / 7) }, (_, i) => {
                const w = allData.slice(i*7, i*7+7).map(d => d[activeMetric]).filter(v=>v!=null&&v>0);
                return w.length ? w.reduce((a,b)=>a+b,0)/w.length : 0;
              })) || 1;
              const height = Math.max(4, (wAvg / maxAvg) * 100);
              const isLast = wi === Math.ceil(allData.length / 7) - 1;
              return (
                <div key={wi} className="flex-1 flex flex-col items-center gap-1">
                  <div
                    className="w-full rounded-t-lg transition-all duration-700"
                    style={{
                      height: `${height}%`,
                      backgroundColor: isLast ? metric.color : metric.color + '40',
                      animationDelay: `${wi * 80}ms`
                    }}
                  />
                  <span className="text-[9px] font-bold text-slate-400">S{wi + 1}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default HealthCharts;
import React, { useMemo } from 'react';
import { Treemap, ResponsiveContainer } from 'recharts';
import { toNum } from '../../utils/helpers';
import Money from '../ui/Money';

/**
 * <PatrimoineTreemap /> — Vue alternative en treemap proportionnel.
 *
 * Montre visuellement la répartition du patrimoine par type puis par actif.
 * Utile pour détecter d'un coup d'œil une concentration > 60%.
 */

const TYPE_COLORS = {
  crypto:     '#f59e0b',
  stock:      '#3b82f6',
  realestate: '#10b981',
  commodity:  '#a855f7',
  other:      '#64748b',
};

const TYPE_LABELS = {
  crypto:     'Crypto',
  stock:      'Actions',
  realestate: 'Immobilier',
  commodity:  'Matières',
  other:      'Autres',
};

// Custom content — affiche nom + valeur avec couleur type
const TreemapCell = ({ x, y, width, height, value, name, root, payload }) => {
  if (!width || !height || width < 1 || height < 1) return null;
  const showLabel = width > 60 && height > 30;
  const showValue = width > 80 && height > 50;
  const fill = payload?.fill || '#64748b';

  return (
    <g>
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        fill={fill}
        stroke="#fff"
        strokeWidth={2}
        strokeOpacity={0.9}
        rx={6}
        ry={6}
        style={{ transition: 'opacity 0.2s' }}
      />
      {showLabel && (
        <text
          x={x + width / 2}
          y={y + height / 2 - (showValue ? 6 : 0)}
          textAnchor="middle"
          fill="#fff"
          fontSize={Math.min(14, Math.max(10, width / 10))}
          fontWeight={800}
          style={{ pointerEvents: 'none' }}
        >
          {name}
        </text>
      )}
      {showValue && (
        <text
          x={x + width / 2}
          y={y + height / 2 + 12}
          textAnchor="middle"
          fill="#fff"
          fontSize={11}
          fontWeight={600}
          opacity={0.85}
          style={{ pointerEvents: 'none' }}
        >
          {Math.round(value).toLocaleString('fr-FR')} €
        </text>
      )}
    </g>
  );
};

const PatrimoineTreemap = ({ assets = [] }) => {
  const data = useMemo(() => {
    // Groupe par type
    const byType = new Map();
    assets.forEach(a => {
      const val  = toNum(a.qty) * toNum(a.price);
      if (val <= 0) return;
      const type = a.type || 'other';
      if (!byType.has(type)) byType.set(type, []);
      byType.get(type).push({
        name: a.short || a.name,
        size: val,
        fill: TYPE_COLORS[type] || TYPE_COLORS.other,
      });
    });

    const result = [];
    byType.forEach((children, type) => {
      const sum = children.reduce((s, c) => s + c.size, 0);
      result.push({
        name: TYPE_LABELS[type] || type,
        fill: TYPE_COLORS[type] || TYPE_COLORS.other,
        children,
        size: sum,
      });
    });

    return result.sort((a, b) => b.size - a.size);
  }, [assets]);

  const total = data.reduce((s, d) => s + d.size, 0);

  if (data.length === 0) {
    return (
      <div className="h-56 flex items-center justify-center bg-slate-50 dark:bg-slate-800/30 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700">
        <p className="text-xs font-bold text-slate-400">Aucun actif à visualiser</p>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
      <div className="flex items-center justify-between mb-3">
        <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">
          Répartition visuelle
        </p>
        <Money value={total} smart className="text-xs font-black text-slate-700 dark:text-slate-300" />
      </div>
      <div className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <Treemap
            data={data}
            dataKey="size"
            stroke="#fff"
            content={<TreemapCell />}
            isAnimationActive
            animationDuration={400}
          />
        </ResponsiveContainer>
      </div>

      {/* Légende type + % */}
      <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t border-slate-100 dark:border-slate-800">
        {data.map(d => (
          <div key={d.name} className="flex items-center gap-1.5 text-[10px] font-bold text-slate-500 dark:text-slate-400">
            <span className="w-2 h-2 rounded-full" style={{ background: d.fill }} />
            <span>{d.name}</span>
            <span className="text-slate-400 dark:text-slate-500">
              {Math.round((d.size / total) * 100)}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default PatrimoineTreemap;

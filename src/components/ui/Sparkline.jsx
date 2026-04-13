import React, { memo } from 'react';

/**
 * <Sparkline /> — Mini graphique ligne réutilisable.
 *
 * Accepte soit un tableau de nombres (ex: [12, 15, 14, 18])
 * soit un tableau d'objets avec un champ `v` (ex: [{ m: '2025-01', v: 100 }]).
 *
 * Props :
 *   - data        : number[] | { v: number }[]
 *   - width       : largeur SVG (défaut 72)
 *   - height      : hauteur SVG (défaut 24)
 *   - stroke      : couleur — si 'auto', vert/rouge selon trend
 *   - className   : wrapper
 */
const Sparkline = memo(({
  data,
  width = 72,
  height = 24,
  stroke = 'auto',
  strokeWidth = 1.5,
  showDot = true,
  className = '',
}) => {
  const values = Array.isArray(data)
    ? data.map(d => (typeof d === 'number' ? d : d?.v ?? 0))
    : [];

  if (values.length < 2) return null;

  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;

  const W = width;
  const H = height;
  const pts = values.map((v, i) => {
    const x = (i / (values.length - 1)) * W;
    const y = H - ((v - min) / range) * (H - 4) - 2;
    return [x, y];
  });

  const polyline = pts.map(([x, y]) => `${x},${y}`).join(' ');
  const up = values[values.length - 1] >= values[0];

  const color = stroke === 'auto'
    ? (up ? '#10b981' : '#f43f5e')
    : stroke;

  const [lastX, lastY] = pts[pts.length - 1];

  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} fill="none" className={`shrink-0 ${className}`}>
      <polyline
        points={polyline}
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {showDot && (
        <circle cx={lastX} cy={lastY} r="2.5" fill={color} />
      )}
    </svg>
  );
});

Sparkline.displayName = 'Sparkline';
export default Sparkline;

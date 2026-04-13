import React, { useRef, useState, useEffect, useMemo, useCallback } from 'react';
import { Network, RefreshCw, ZoomIn, ZoomOut, Maximize2 } from 'lucide-react';
import { getStatusConf } from './gardenUtils';

const STATUS_COLOR = {
  seed:    '#f59e0b',
  sapling: '#34d399',
  tree:    '#8b5cf6',
};
const getColor = (s) => STATUS_COLOR[s] || STATUS_COLOR.seed;

// ─── HELPERS ─────────────────────────────────────────────────────────────────
const buildInitialNodes = (gardenNotes) => {
  const cx = 400, cy = 300;
  const r  = Math.min(220, gardenNotes.length * 22);
  return gardenNotes.map((note, i) => {
    const angle = (2 * Math.PI * i) / gardenNotes.length;
    return {
      id:     note.id,
      title:  note.title,
      status: note.status,
      x:  cx + r * Math.cos(angle) + (Math.random() - 0.5) * 30,
      y:  cy + r * Math.sin(angle) + (Math.random() - 0.5) * 30,
      vx: 0, vy: 0,
    };
  });
};

const buildEdges = (gardenNotes) => {
  const edgeMap = {};
  gardenNotes.forEach(note => {
    const matches = [...(note.content || '').matchAll(/\[\[(.+?)\]\]/g)];
    matches.forEach(m => {
      const target = gardenNotes.find(n => n.title.toLowerCase() === m[1].toLowerCase());
      if (!target) return;
      const key = `${note.id}→${target.id}`;
      edgeMap[key] = { source: note.id, target: target.id, count: (edgeMap[key]?.count || 0) + 1 };
    });
  });
  return Object.values(edgeMap);
};

const buildBacklinkCounts = (gardenNotes) => {
  const counts = {};
  gardenNotes.forEach(note => {
    const matches = [...(note.content || '').matchAll(/\[\[(.+?)\]\]/g)];
    matches.forEach(m => {
      const target = gardenNotes.find(n => n.title.toLowerCase() === m[1].toLowerCase());
      if (target) counts[target.id] = (counts[target.id] || 0) + 1;
    });
  });
  return counts;
};

// ─── COMPOSANT ───────────────────────────────────────────────────────────────
const GardenGraph = ({ gardenNotes, onNavigate }) => {
  const svgRef         = useRef(null);
  const frameRef       = useRef(null);
  const currentRef     = useRef([]);

  const [nodes,          setNodes]          = useState([]);
  const [edges,          setEdges]          = useState([]);
  const [backlinkCounts, setBacklinkCounts] = useState({});
  const [tooltip,        setTooltip]        = useState(null);
  const [hoveredId,      setHoveredId]      = useState(null);
  const [isRunning,      setIsRunning]      = useState(false);
  const [vb,             setVb]             = useState({ x: 0, y: 0, w: 800, h: 600 });

  const dragRef = useRef(null);
  const panRef  = useRef(null);

  useEffect(() => {
    if (!gardenNotes.length) return;
    const n = buildInitialNodes(gardenNotes);
    setNodes(n);
    currentRef.current = n.map(x => ({ ...x }));
  }, [gardenNotes.length]);

  useEffect(() => {
    if (!gardenNotes.length) return;
    setEdges(buildEdges(gardenNotes));
    setBacklinkCounts(buildBacklinkCounts(gardenNotes));
  }, [gardenNotes]);

  const runSimulation = useCallback(() => {
    if (frameRef.current) cancelAnimationFrame(frameRef.current);
    setIsRunning(true);

    const tick = () => {
      const nextMap = new Map(currentRef.current.map(n => [n.id, { ...n, vx: n.vx * 0.82, vy: n.vy * 0.82 }]));
      const next    = [...nextMap.values()];

      for (let i = 0; i < next.length; i++)
        for (let j = i + 1; j < next.length; j++) {
          const a = next[i], b = next[j];
          const dx = a.x - b.x, dy = a.y - b.y;
          const d  = Math.max(Math.sqrt(dx*dx + dy*dy), 1);
          const ra = 8 + (backlinkCounts[a.id] || 0) * 2;
          const rb = 8 + (backlinkCounts[b.id] || 0) * 2;
          const f  = (2000 + ra * rb * 20) / (d * d);
          a.vx += (dx/d)*f; a.vy += (dy/d)*f;
          b.vx -= (dx/d)*f; b.vy -= (dy/d)*f;
        }

      edges.forEach(e => {
        const s = nextMap.get(e.source);
        const t = nextMap.get(e.target);
        if (!s || !t) return;
        const dx = t.x - s.x, dy = t.y - s.y;
        const d  = Math.max(Math.sqrt(dx*dx + dy*dy), 1);
        const f  = (d - 100) * 0.03 * Math.sqrt(e.count);
        s.vx += (dx/d)*f; s.vy += (dy/d)*f;
        t.vx -= (dx/d)*f; t.vy -= (dy/d)*f;
      });

      let energy = 0;
      next.forEach(n => {
        n.vx += (400 - n.x) * 0.005;
        n.vy += (300 - n.y) * 0.005;
        n.x   = Math.max(40, Math.min(760, n.x + n.vx));
        n.y   = Math.max(30, Math.min(570, n.y + n.vy));
        energy += n.vx * n.vx + n.vy * n.vy;
      });

      currentRef.current = next;
      setNodes([...next]);

      if (energy > 0.5) {
        frameRef.current = requestAnimationFrame(tick);
      } else {
        setIsRunning(false);
      }
    };

    frameRef.current = requestAnimationFrame(tick);
  }, [edges, backlinkCounts]);

  useEffect(() => {
    if (!edges.length && !nodes.length) return;
    runSimulation();
    return () => { if (frameRef.current) cancelAnimationFrame(frameRef.current); };
  }, [edges]); // eslint-disable-line react-hooks/exhaustive-deps

  // ─── Drag & Drop ──────────────────────────────────────────────────────────
  const svgPoint = (e) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect   = svg.getBoundingClientRect();
    const scaleX = vb.w / rect.width;
    const scaleY = vb.h / rect.height;
    return { x: (e.clientX - rect.left) * scaleX + vb.x, y: (e.clientY - rect.top) * scaleY + vb.y };
  };

  const onNodeMouseDown = (e, nodeId) => {
    e.stopPropagation();
    const pt   = svgPoint(e);
    const node = currentRef.current.find(n => n.id === nodeId);
    if (!node) return;
    dragRef.current = { nodeId, startX: pt.x, startY: pt.y, nodeStartX: node.x, nodeStartY: node.y, moved: false };
  };

  const onSvgMouseMove = (e) => {
    if (dragRef.current) {
      const pt = svgPoint(e);
      const dx = pt.x - dragRef.current.startX;
      const dy = pt.y - dragRef.current.startY;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) dragRef.current.moved = true;
      currentRef.current = currentRef.current.map(n =>
        n.id === dragRef.current.nodeId
          ? { ...n, x: dragRef.current.nodeStartX + dx, y: dragRef.current.nodeStartY + dy, vx: 0, vy: 0 }
          : n
      );
      setNodes([...currentRef.current]);
      return;
    }
    if (panRef.current) {
      const rect   = svgRef.current.getBoundingClientRect();
      const dx     = (e.clientX - panRef.current.startX) * (vb.w / rect.width);
      const dy     = (e.clientY - panRef.current.startY) * (vb.h / rect.height);
      setVb(prev => ({ ...prev, x: panRef.current.vbX - dx, y: panRef.current.vbY - dy }));
    }
  };

  const onSvgMouseUp  = () => { dragRef.current = null; panRef.current = null; };
  const onNodeClick   = (nodeId, title) => { if (!dragRef.current?.moved) onNavigate(title); };

  // FIX : pan étendu à tous les éléments SVG, sauf les nœuds interactifs (g[role="button"])
  // Avant : seuls svg et line déclenchaient le pan — les cercles et textes ne le permettaient pas
  const onSvgMouseDown = (e) => {
    if (e.target.closest && e.target.closest('g[role="button"]')) return;
    panRef.current = { startX: e.clientX, startY: e.clientY, vbX: vb.x, vbY: vb.y };
  };

  const onWheel = (e) => {
    e.preventDefault();
    const factor = e.deltaY > 0 ? 1.1 : 0.9;
    const pt     = svgPoint(e);
    setVb(prev => {
      const nw = Math.max(300, Math.min(1600, prev.w * factor));
      const nh = Math.max(200, Math.min(1200, prev.h * factor));
      return { x: pt.x - (pt.x - prev.x) * (nw / prev.w), y: pt.y - (pt.y - prev.y) * (nh / prev.h), w: nw, h: nh };
    });
  };

  const zoomIn    = () => setVb(p => ({ x: p.x+p.w*0.1,   y: p.y+p.h*0.1,   w: p.w*0.8,  h: p.h*0.8  }));
  const zoomOut   = () => setVb(p => ({ x: p.x-p.w*0.125, y: p.y-p.h*0.125, w: p.w*1.25, h: p.h*1.25 }));
  const resetView = () => setVb({ x: 0, y: 0, w: 800, h: 600 });

  const relayout = () => {
    const n = buildInitialNodes(gardenNotes);
    currentRef.current = n.map(x => ({ ...x }));
    setNodes(n);
    setTimeout(runSimulation, 50);
  };

  if (!gardenNotes.length) return null;

  return (
    <div className="bg-white dark:bg-slate-900 rounded-[2rem] border border-slate-200/60 dark:border-slate-800 shadow-sm overflow-hidden relative animate-in fade-in slide-in-from-bottom-4 duration-500">

      <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
        <div className="text-sm font-black text-slate-800 dark:text-slate-200 uppercase tracking-widest flex items-center gap-3">
          <div className="p-2 bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400 rounded-xl">
            <Network size={18} strokeWidth={2.5} />
          </div>
          Graphe de Connaissances
          {isRunning && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse ml-1" />}
        </div>
        <div className="flex items-center gap-2">
          <div className="text-[10px] uppercase tracking-widest text-slate-400 dark:text-slate-500 font-black bg-slate-50 dark:bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-100 dark:border-slate-700">
            {gardenNotes.length} notes · {edges.length} liens
          </div>
          <div className="flex items-center bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-1 gap-1">
            <button type="button" onClick={zoomIn}    className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-white dark:hover:bg-slate-700 rounded-lg transition-all"><ZoomIn  size={14} /></button>
            <button type="button" onClick={zoomOut}   className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-white dark:hover:bg-slate-700 rounded-lg transition-all"><ZoomOut size={14} /></button>
            <button type="button" onClick={resetView} className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-white dark:hover:bg-slate-700 rounded-lg transition-all"><Maximize2 size={14} /></button>
          </div>
          <button
            type="button"
            onClick={relayout}
            className={`flex items-center gap-1.5 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:text-purple-600 dark:hover:text-purple-400 hover:border-purple-200 dark:hover:border-purple-700 hover:bg-purple-50 dark:hover:bg-purple-900/20 rounded-xl text-xs font-bold transition-all ${isRunning ? 'opacity-50 pointer-events-none' : ''}`}
          >
            <RefreshCw size={13} className={isRunning ? 'animate-spin' : ''} /> Relayout
          </button>
        </div>
      </div>

      <div className="flex items-center gap-4 px-6 py-2.5 bg-slate-50/50 dark:bg-slate-800/30 border-b border-slate-100 dark:border-slate-800">
        {Object.entries(STATUS_COLOR).map(([key, color]) => (
          <span key={key} className="flex items-center gap-1.5 text-[10px] font-bold text-slate-500 dark:text-slate-400">
            <span className="w-2.5 h-2.5 rounded-full" style={{ background: color }} />
            {getStatusConf(key).label}
          </span>
        ))}
        <span className="text-[10px] text-slate-400 dark:text-slate-500 ml-auto">Molette = zoom · Glisser fond = pan · Glisser nœud = repositionner</span>
      </div>

      <svg
        ref={svgRef}
        viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`}
        className="w-full h-[480px] bg-slate-50/20 dark:bg-slate-800/10 select-none"
        style={{ cursor: panRef.current ? 'grabbing' : 'grab' }}
        onMouseDown={onSvgMouseDown}
        onMouseMove={onSvgMouseMove}
        onMouseUp={onSvgMouseUp}
        onMouseLeave={onSvgMouseUp}
        onWheel={onWheel}
      >
        <defs>
          <marker id="arrowhead" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
            <path d="M0,0 L0,6 L6,3 z" fill="#cbd5e1" />
          </marker>
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>

        {edges.map((e, i) => {
          const s = currentRef.current.find(n => n.id === e.source);
          const t = currentRef.current.find(n => n.id === e.target);
          if (!s || !t) return null;
          const isActive = hoveredId === e.source || hoveredId === e.target;
          return (
            <line key={i} x1={s.x} y1={s.y} x2={t.x} y2={t.y}
              stroke={isActive ? '#a78bfa' : '#e2e8f0'}
              strokeWidth={Math.min(1 + e.count, 4)}
              strokeOpacity={isActive ? 1 : 0.7}
              markerEnd="url(#arrowhead)"
              style={{ transition: 'stroke 0.2s, stroke-opacity 0.2s' }}
            />
          );
        })}

        {nodes.map(node => {
          const isHovered = hoveredId === node.id;
          const color     = getColor(node.status);
          const r         = 8 + (backlinkCounts[node.id] || 0) * 2.5;
          const scale     = isHovered ? 1.25 : 1;
          return (
            <g key={node.id}
              role="button"
              aria-label={`Note : ${node.title} (${getStatusConf(node.status).label})`}
              tabIndex={0}
              style={{ cursor: 'pointer', outline: 'none' }}
              transform={`translate(${node.x},${node.y}) scale(${scale}) translate(${-node.x},${-node.y})`}
              onMouseDown={(e) => onNodeMouseDown(e, node.id)}
              onClick={() => onNodeClick(node.id, node.title)}
              onMouseEnter={() => { setHoveredId(node.id); setTooltip(node); }}
              onMouseLeave={() => { setHoveredId(null);    setTooltip(null); }}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onNavigate(node.title); } }}
              onFocus={() => setTooltip(node)}
              onBlur={() => setTooltip(null)}
            >
              <circle cx={node.x} cy={node.y} r={r + 10} fill={color} opacity={isHovered ? 0.2 : 0.08} style={{ transition: 'opacity 0.2s' }} />
              <circle cx={node.x} cy={node.y} r={r} fill={color} stroke="#ffffff" strokeWidth="2.5" filter={isHovered ? 'url(#glow)' : ''} />
              {(backlinkCounts[node.id] || 0) >= 2 && (
                <text x={node.x} y={node.y + 4} textAnchor="middle" fontSize={8} fontWeight="900" fill="#ffffff" style={{ pointerEvents: 'none' }}>
                  {backlinkCounts[node.id]}
                </text>
              )}
              <text x={node.x} y={node.y + r + 14} textAnchor="middle"
                fontSize={isHovered ? 12 : 10} fontWeight="800"
                fill={isHovered ? '#1e293b' : '#64748b'}
                style={{ pointerEvents: 'none', transition: 'font-size 0.15s, fill 0.15s' }}
              >
                {node.title.length > 15 ? node.title.slice(0, 13) + '…' : node.title}
              </text>
            </g>
          );
        })}
      </svg>

      {tooltip && (
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 bg-slate-900/90 backdrop-blur-sm text-white text-xs font-black uppercase tracking-widest px-4 py-2.5 rounded-2xl pointer-events-none shadow-xl border border-slate-700 animate-in fade-in duration-150 flex items-center gap-3">
          <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: getColor(tooltip.status) }} />
          {tooltip.title}
          <span className="opacity-40">·</span>
          {getStatusConf(tooltip.status).label}
          {(backlinkCounts[tooltip.id] || 0) > 0 && (
            <span className="opacity-60">· {backlinkCounts[tooltip.id]} lien{backlinkCounts[tooltip.id] > 1 ? 's' : ''} entrant{backlinkCounts[tooltip.id] > 1 ? 's' : ''}</span>
          )}
        </div>
      )}
    </div>
  );
};

export default GardenGraph;
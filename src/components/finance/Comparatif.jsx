import React, { useState, useMemo, useCallback, useEffect } from 'react';
import {
  TrendingUp, TrendingDown, Minus, ArrowLeftRight,
  Scale, Target, PiggyBank, AlertTriangle,
  Plus, X, Check, Trash2, CalendarPlus,
  ChevronLeft, ChevronRight,
} from 'lucide-react';
import { toast } from '../../hooks/useToast';
import { formatPrice } from '../../lib/helpers';
import { toNum }       from '../../lib/helpers';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { useCloudSyncedValue } from '../../hooks/useCloudSyncedValue';
import { revenusSync, chargesSync, subsSync, revenusHistorySync, subsHistorySync, chargesHistorySync } from '../../lib/financeCloudSync';
import { STORAGE_KEYS } from '../../constants/storageKeys';

// ── Helpers fréquences ────────────────────────────────────────────────────────
const FREQ_COEFF = { monthly: 1, annual: 1 / 12, weekly: 52 / 12 };

// Pour les revenus (champ: .amount)
const toMonthly = (r) => toNum(r.amount) * (FREQ_COEFF[r.freq ?? 'monthly'] ?? 1);

// BUG CORRIGÉ 3 : les abonnements utilisent .cost (pas .amount)
// toMonthly(sub) retournait toujours 0 car sub.amount est undefined
const subMonthly = (s) => toNum(s.cost) * (FREQ_COEFF[s.freq ?? 'monthly'] ?? 1);

// BUG CORRIGÉ 2 : charges — remplace le ternaire manuel par FREQ_COEFF
// Avant : (freq === 'annual') ? /12 : amount  → 'weekly' traité comme mensuel
const chargeMonthly = (c) => toNum(c.amount) * (FREQ_COEFF[c.freq ?? 'monthly'] ?? 1);

// ── Graphique SVG comparatif ──────────────────────────────────────────────────
const MONTH_FULL_CHART = ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];

const CompChart = ({ data }) => {
  if (!data || data.length < 1) return null;

  const [hovered, setHovered] = React.useState(null); // key du mois survolé

  const W = 720, H = 220;
  const PL = 56, PB = 34, PT = 36, PR = 10;
  const cW = W - PL - PR;
  const cH = H - PT - PB;

  const maxVal    = Math.max(...data.map(d => Math.max(d.rev, d.dep)), 1);
  const magnitude = Math.pow(10, Math.floor(Math.log10(maxVal)));
  const niceMax   = (Math.ceil(maxVal / magnitude) * magnitude) || 1;
  const TICKS     = 4;
  const tickStep  = niceMax / TICKS;
  const groupW    = cW / Math.max(data.length, 1);
  // Barres plus larges quand peu de mois, plus petites quand beaucoup
  const barW      = Math.min(Math.max(groupW * 0.32, 12), data.length <= 4 ? 32 : 20);
  const gap       = barW * 0.35;
  const toY       = (v) => cH - Math.max(0, (v / niceMax)) * cH;

  const fmtShort  = (v) => v >= 1000 ? `${(v/1000).toFixed(1)}k` : Math.round(v);

  const C = {
    grid:    'rgba(100,116,139,0.08)',
    gridAlt: 'rgba(100,116,139,0.04)',
    label:   'rgba(100,116,139,0.7)',
    rev:     '#10b981',
    revMuted:'#10b98199',   // 60% — anciens mois lisibles mais différenciés
    dep:     '#f43f5e',
    depMuted:'#f43f5e99',
    net:     '#818cf8',     // indigo plus lumineux
    netBg:   'rgba(129,140,248,0.12)',
  };

  const MONTH_SHORT = ['Jan','Fév','Mar','Avr','Mai','Juin','Juil','Août','Sep','Oct','Nov','Déc'];
  const keyShort = (key) => {
    const [y, m] = key.split('-');
    return `${MONTH_SHORT[parseInt(m,10)-1]} ${y.slice(2)}`;
  };
  const keyFull = (key) => {
    const [y, m] = key.split('-');
    return `${MONTH_FULL_CHART[parseInt(m,10)-1]} ${y}`;
  };

  // Points de la ligne Net pour le fond de zone
  const netPoints = data
    .filter(d => d.net > 0)
    .map((d, _, arr) => {
      const i = data.indexOf(d);
      const cx = PL + i * groupW + groupW / 2;
      return `${cx},${PT + toY(d.net)}`;
    });

  return (
    <div style={{ width: '100%', height: 220 }}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet"
        style={{ width: '100%', height: '100%', display: 'block' }}>

        {/* Grille */}
        {Array.from({ length: TICKS + 1 }, (_, i) => {
          const v = tickStep * i;
          const y = PT + toY(v);
          return (
            <g key={i}>
              <line x1={PL} y1={y} x2={W - PR} y2={y}
                stroke={i === 0 ? 'rgba(100,116,139,0.2)' : C.grid} strokeWidth={i === 0 ? 1 : 1} />
              <text x={PL - 8} y={y + 3.5} textAnchor="end" fontSize={9} fill={C.label} fontWeight="600">
                {v >= 1000 ? `${(v/1000).toFixed(v%1000===0?0:1)}k` : Math.round(v)}
              </text>
            </g>
          );
        })}

        {/* Barres + labels valeurs + ligne Net */}
        {data.map((d, i) => {
          const cx    = PL + i * groupW + groupW / 2;
          const xRev  = cx - gap / 2 - barW;
          const xDep  = cx + gap / 2;
          const hRev  = Math.max((d.rev / niceMax) * cH, 0);
          const hDep  = Math.max((d.dep / niceMax) * cH, 0);
          const yRev  = PT + toY(d.rev);
          const yDep  = PT + toY(d.dep);
          const yNet  = PT + toY(Math.max(d.net, 0));
          const isLast  = i === data.length - 1;
          const isHov   = hovered === d.key;
          const isDimmed = hovered !== null && !isHov;
          const revFill = isLast ? C.rev : C.revMuted;
          const depFill = isLast ? C.dep : C.depMuted;

          return (
            <g key={d.key}
              onMouseEnter={() => setHovered(d.key)}
              onMouseLeave={() => setHovered(null)}
              style={{ cursor: 'pointer' }}>
              {/* Zone hover invisible */}
              <rect x={cx - groupW / 2} y={PT} width={groupW} height={cH}
                fill={isHov ? 'rgba(129,140,248,0.06)' : 'transparent'} rx={6} />
              {/* Barre Revenus */}
              {hRev >= 1 && (
                <g opacity={isDimmed ? 0.35 : 1} style={{ transition: 'opacity 0.15s' }}>
                  <rect x={xRev} y={yRev} width={barW} height={hRev} rx={4} fill={isHov ? C.rev : revFill} />
                  {/* Valeur sur la barre si assez haute */}
                  {hRev > 22 && (
                    <text x={xRev + barW / 2} y={yRev + 13} textAnchor="middle"
                      fontSize={8} fill="white" fontWeight="800" opacity={0.9}>
                      {fmtShort(d.rev)}
                    </text>
                  )}
                </g>
              )}
              {/* Barre Dépenses */}
              {hDep >= 1 && (
                <g opacity={isDimmed ? 0.35 : 1} style={{ transition: 'opacity 0.15s' }}>
                  <rect x={xDep} y={yDep} width={barW} height={hDep} rx={4} fill={isHov ? C.dep : depFill} />
                  {hDep > 22 && (
                    <text x={xDep + barW / 2} y={yDep + 13} textAnchor="middle"
                      fontSize={8} fill="white" fontWeight="800" opacity={0.9}>
                      {fmtShort(d.dep)}
                    </text>
                  )}
                </g>
              )}

              {/* Ligne Net entre points */}
              {i < data.length - 1 && d.net !== 0 && data[i+1].net !== 0 && (
                <line
                  x1={cx} y1={PT + toY(Math.max(d.net, 0))}
                  x2={PL + (i+1)*groupW + groupW/2} y2={PT + toY(Math.max(data[i+1].net, 0))}
                  stroke={C.net} strokeWidth={2} strokeDasharray="5 3" opacity={0.85} />
              )}

              {/* Point Net */}
              {d.net !== 0 && (
                <g opacity={isDimmed ? 0.3 : 1} style={{ transition: 'opacity 0.15s' }}>
                  <circle cx={cx} cy={yNet} r={isLast ? 5 : 4}
                    fill={C.net} opacity={isLast ? 1 : 0.75} />
                  <circle cx={cx} cy={yNet} r={isLast ? 8 : 6}
                    fill={C.net} opacity={isLast ? 0.15 : 0.08} />
                  {/* Valeur net au-dessus du point */}
                  <text x={cx} y={yNet - 10} textAnchor="middle"
                    fontSize={8} fill={C.net} fontWeight="800" opacity={isLast ? 1 : 0.8}>
                    {d.net >= 0 ? '+' : ''}{fmtShort(d.net)}
                  </text>
                </g>
              )}

              {/* Label mois */}
              <text x={cx} y={H - 10} textAnchor="middle"
                fontSize={data.length > 9 ? 7.5 : 9} fill={C.label}
                fontWeight={isLast ? '800' : '600'} opacity={isLast ? 1 : 0.85}>
                {keyShort(d.key)}
              </text>
            </g>
          );
        })}

        {/* ── Tooltip ── */}
        {hovered && (() => {
          const d   = data.find(x => x.key === hovered);
          if (!d) return null;
          const i   = data.indexOf(d);
          const cx  = PL + i * groupW + groupW / 2;
          const TW  = 164, TH = 86, TR = 8;
          // tx : centré sur cx, jamais hors du SVG
          const tx  = Math.max(PL, Math.min(cx - TW / 2, W - PR - TW));
          // ty : top du tooltip, toujours à l'intérieur du viewBox (part du haut vers le bas)
          const ty  = 4;
          const rate = d.rev > 0 ? Math.round((d.net / d.rev) * 100) : null;
          const fmtVal = (v, sign = '') => `${sign}${v >= 1000 ? (v/1000).toFixed(1) + 'k' : Math.round(v)} €`;
          return (
            <g style={{ pointerEvents: 'none' }}>
              {/* Ligne verticale sur toute la hauteur du chart */}
              <line x1={cx} y1={PT} x2={cx} y2={PT + cH}
                stroke={C.net} strokeWidth={1} strokeDasharray="3 3" opacity={0.4} />
              {/* Fond tooltip — part de ty vers le bas */}
              <rect x={tx} y={ty} width={TW} height={TH} rx={TR}
                fill="#1e293b" opacity={0.97} />
              <rect x={tx} y={ty} width={TW} height={TH} rx={TR}
                fill="none" stroke="rgba(129,140,248,0.35)" strokeWidth={1} />
              {/* Titre : mois */}
              <text x={tx + TW/2} y={ty + 16} textAnchor="middle"
                fontSize={10} fill="white" fontWeight="800">
                {keyFull(hovered)}
              </text>
              {/* Séparateur */}
              <line x1={tx + 10} y1={ty + 22} x2={tx + TW - 10} y2={ty + 22}
                stroke="rgba(255,255,255,0.1)" strokeWidth={1} />
              {/* Revenus */}
              <circle cx={tx + 14} cy={ty + 35} r={4} fill={C.rev} />
              <text x={tx + 23} y={ty + 38.5} fontSize={9} fill="rgba(255,255,255,0.65)" fontWeight="600">Revenus</text>
              <text x={tx + TW - 8} y={ty + 38.5} textAnchor="end" fontSize={9} fill={C.rev} fontWeight="800">
                {fmtVal(d.rev, '+')}
              </text>
              {/* Dépenses */}
              <circle cx={tx + 14} cy={ty + 52} r={4} fill={C.dep} />
              <text x={tx + 23} y={ty + 55.5} fontSize={9} fill="rgba(255,255,255,0.65)" fontWeight="600">Dépenses</text>
              <text x={tx + TW - 8} y={ty + 55.5} textAnchor="end" fontSize={9} fill={C.dep} fontWeight="800">
                {fmtVal(d.dep, '−')}
              </text>
              {/* Net */}
              <circle cx={tx + 14} cy={ty + 69} r={4} fill={C.net} />
              <text x={tx + 23} y={ty + 72.5} fontSize={9} fill="rgba(255,255,255,0.65)" fontWeight="600">
                Net{rate !== null ? ` · ${rate}% épargne` : ''}
              </text>
              <text x={tx + TW - 8} y={ty + 72.5} textAnchor="end" fontSize={9}
                fill={d.net >= 0 ? C.net : '#f59e0b'} fontWeight="800">
                {fmtVal(Math.abs(d.net), d.net >= 0 ? '+' : '−')}
              </text>
            </g>
          );
        })()}

        {/* Légende */}
        <g transform={`translate(${PL}, 12)`}>
          <rect x={0} y={0} width={9} height={9} rx={2} fill={C.rev} />
          <text x={13} y={8} fontSize={9} fill={C.label} fontWeight="700">Revenus</text>
          <rect x={68} y={0} width={9} height={9} rx={2} fill={C.dep} />
          <text x={81} y={8} fontSize={9} fill={C.label} fontWeight="700">Dépenses</text>
          <circle cx={159} cy={4.5} r={3.5} fill={C.net} opacity={0.9} />
          <line x1={150} y1={4.5} x2={168} y2={4.5} stroke={C.net} strokeWidth={2} strokeDasharray="5 3" opacity={0.8} />
          <text x={172} y={8} fontSize={9} fill={C.label} fontWeight="700">Net</text>
        </g>
      </svg>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
const Comparatif = ({ setActiveView }) => {
  const [mounted, setMounted] = useState(false);

  const [revenus]        = useCloudSyncedValue(STORAGE_KEYS.REVENUS,          [], revenusSync);
  const [charges]        = useCloudSyncedValue(STORAGE_KEYS.CHARGES,           [], chargesSync);
  // BUG CORRIGÉ 1 : STORAGE_KEYS.SUBS → STORAGE_KEYS.SUBS
  // L'ancienne clé ne correspondait pas à celle de useFinanceEngine
  // → subs = [] en permanence → abonnements jamais comptés dans totalDepenses
  const [subs]           = useCloudSyncedValue(STORAGE_KEYS.SUBS,             [], subsSync);
  const [revHistory,     setRevHistory]     = useCloudSyncedValue(STORAGE_KEYS.REVENUS_HISTORY,   {}, revenusHistorySync);
  const [subsHistory]                       = useCloudSyncedValue(STORAGE_KEYS.SUBS_HISTORY,      {}, subsHistorySync);
  const [chargesHistory, setChargesHistory] = useCloudSyncedValue(STORAGE_KEYS.CHARGES_HISTORY,   {}, chargesHistorySync);

  // ── Saisie mois précédents ────────────────────────────────────────────────
  const [showAddMonth, setShowAddMonth] = useState(false);
  const [newMonthKey,  setNewMonthKey]  = useState('');
  const [newRev,       setNewRev]       = useState('');
  const [newDep,       setNewDep]       = useState('');
  const [confirmDelKey, setConfirmDelKey] = useState(null);

  // Mois courant + mois précédent (défaut du formulaire)
  const currentMonthKey = useMemo(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  }, []);

  const prevMonthKey = useMemo(() => {
    const now = new Date();
    const d = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }, []);

  // Navigation custom du sélecteur de mois
  const navigateMonth = useCallback((dir) => {
    if (!newMonthKey) return;
    const [y, m] = newMonthKey.split('-').map(Number);
    const d = new Date(y, m - 1 + dir, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (key <= prevMonthKey) setNewMonthKey(key);
  }, [newMonthKey, prevMonthKey]);

  // Valeurs dérivées du formulaire (recalculées en temps réel)
  const MONTH_FULL_FR = ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];
  const formMonthLabel = useMemo(() => {
    if (!newMonthKey) return null;
    const [y, m] = newMonthKey.split('-');
    return `${MONTH_FULL_FR[parseInt(m, 10) - 1]} ${y}`;
  }, [newMonthKey]);

  const formRev     = useMemo(() => parseFloat(newRev) || 0,  [newRev]);
  const formDep     = useMemo(() => parseFloat(newDep) || 0,  [newDep]);
  const formNet     = formRev - formDep;
  const formValid   = newMonthKey && (formRev > 0 || formDep > 0);

  const monthExists = useMemo(() => {
    if (!newMonthKey) return false;
    return newMonthKey in revHistory || newMonthKey in chargesHistory;
  }, [newMonthKey, revHistory, chargesHistory]);

  const saveMonth = useCallback(() => {
    if (!newMonthKey) return;
    const rev = parseFloat(newRev) || 0;
    const dep = parseFloat(newDep) || 0;
    if (rev <= 0 && dep <= 0) return;
    setRevHistory(prev     => ({ ...prev, [newMonthKey]: rev }));
    setChargesHistory(prev => ({ ...prev, [newMonthKey]: dep }));
    const MONTH_FULL = ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];
    const [y, m] = newMonthKey.split('-');
    toast.success(`${MONTH_FULL[parseInt(m,10)-1]} ${y} enregistré`);
    // Avancer automatiquement au mois suivant pour saisie rapide de plusieurs mois
    const d = new Date(parseInt(y), parseInt(m) - 1 - 1, 1); // mois d'avant
    if (d >= new Date(2000, 0)) {
      const nextKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      setNewMonthKey(nextKey);
    } else {
      setNewMonthKey('');
    }
    setNewRev(''); setNewDep('');
  }, [newMonthKey, newRev, newDep, setRevHistory, setChargesHistory]);

  const deleteMonth = useCallback((key) => {
    setRevHistory(prev => { const n = { ...prev }; delete n[key]; return n; });
    setChargesHistory(prev => { const n = { ...prev }; delete n[key]; return n; });
    setConfirmDelKey(null);
    toast.success('Mois supprimé');
  }, [setRevHistory, setChargesHistory]);

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 60);
    return () => clearTimeout(t);
  }, []);

  // ── Calculs du mois courant ────────────────────────────────────────────────
  const totalRevenus = useMemo(
    () => revenus.reduce((acc, r) => acc + toMonthly(r), 0),
    [revenus],
  );

  const totalDepenses = useMemo(() => {
    const soc = charges.reduce((acc, c) => acc + chargeMonthly(c), 0);
    const fix = subs.reduce((acc, s) => acc + subMonthly(s), 0);
    return soc + fix;
  }, [charges, subs]);

  const net          = totalRevenus - totalDepenses;
  const tauxEpargne  = totalRevenus > 0 ? (net / totalRevenus) * 100 : 0;
  const tauxDepenses = totalRevenus > 0 ? (totalDepenses / totalRevenus) * 100 : 0;

  // ── Catégories de dépenses ────────────────────────────────────────────────
  const depBreakdown = useMemo(() => {
    const socTotal = charges.reduce((acc, c) => acc + chargeMonthly(c), 0);
    const fixTotal = subs.reduce((acc, s) => acc + subMonthly(s), 0);
    return [
      { label: 'Charges sociales', amount: socTotal, color: 'bg-rose-400',   text: 'text-rose-500'   },
      { label: 'Coûts fixes',      amount: fixTotal, color: 'bg-orange-400', text: 'text-orange-500' },
    ].filter(d => d.amount > 0);
  }, [charges, subs]);

  // ── Catégories de revenus ─────────────────────────────────────────────────
  const revBreakdown = useMemo(() => {
    const CAT_COLORS = {
      salaire:       { color: 'bg-blue-400',    text: 'text-blue-500',    label: 'Salaire'         },
      prime:         { color: 'bg-amber-400',   text: 'text-amber-500',   label: 'Primes & Bonus'  },
      complementaire:{ color: 'bg-purple-400',  text: 'text-purple-500',  label: 'Complémentaire'  },
      passif:        { color: 'bg-emerald-400', text: 'text-emerald-500', label: 'Revenus passifs' },
      autre:         { color: 'bg-slate-400',   text: 'text-slate-500',   label: 'Autres'          },
    };
    const map = {};
    revenus.forEach(r => {
      const cat = r.cat ?? 'autre';
      map[cat] = (map[cat] ?? 0) + toMonthly(r);
    });
    return Object.entries(map)
      .map(([cat, amount]) => ({ ...(CAT_COLORS[cat] ?? CAT_COLORS.autre), amount }))
      .filter(d => d.amount > 0)
      .sort((a, b) => b.amount - a.amount);
  }, [revenus]);

  // ── Historique combiné ────────────────────────────────────────────────────
  const allKeys = useMemo(() => {
    const keys = new Set([
      ...Object.keys(revHistory),
      ...Object.keys(subsHistory),
      ...Object.keys(chargesHistory),
    ]);
    return [...keys].sort();
  }, [revHistory, subsHistory, chargesHistory]);

  const chartData = useMemo(() =>
    allKeys.slice(-12).map(k => ({
      key: k,
      rev: revHistory[k]    ?? 0,
      dep: (subsHistory[k]  ?? 0) + (chargesHistory[k] ?? 0),
      net: (revHistory[k]   ?? 0) - ((subsHistory[k] ?? 0) + (chargesHistory[k] ?? 0)),
    }))
  , [allKeys, revHistory, subsHistory, chargesHistory]);

  const hasHistory = allKeys.length >= 2;
  const hasData    = totalRevenus > 0 || totalDepenses > 0;

  return (
    <div className={`flex flex-col gap-6 transition-all duration-500 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>

      {/* Toggle 3 options */}
      <div className="flex justify-center">
        <div className="flex p-1 bg-slate-100 dark:bg-slate-800 rounded-2xl gap-1">
          <button type="button" onClick={() => setActiveView?.('revenus')}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all cursor-pointer">
            <TrendingUp size={15} /> Revenus
          </button>
          <button type="button"
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold bg-indigo-600 text-white shadow-sm cursor-pointer">
            <Scale size={15} /> Comparatif
          </button>
          <button type="button" onClick={() => setActiveView?.('charges')}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all cursor-pointer">
            <TrendingDown size={15} /> Dépenses
          </button>
        </div>
      </div>

      {/* État vide */}
      {!hasData && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 p-12 text-center">
          <Scale size={36} className="mx-auto mb-4 text-slate-300 dark:text-slate-600" />
          <p className="text-sm font-bold text-slate-400 dark:text-slate-500 mb-2">Aucune donnée à comparer</p>
          <p className="text-xs text-slate-400 dark:text-slate-500 max-w-xs mx-auto">
            Ajoutez vos sources de revenus et configurez vos dépenses pour voir le comparatif.
          </p>
          <div className="flex items-center justify-center gap-3 mt-4">
            <button type="button" onClick={() => setActiveView?.('revenus')}
              className="px-4 py-2 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 rounded-xl text-xs font-bold hover:bg-emerald-100 cursor-pointer transition-colors">
              Saisir des revenus
            </button>
            <button type="button" onClick={() => setActiveView?.('charges')}
              className="px-4 py-2 bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 rounded-xl text-xs font-bold hover:bg-rose-100 cursor-pointer transition-colors">
              Configurer les dépenses
            </button>
          </div>
        </div>
      )}

      {hasData && (
        <>
          {/* ── 4 KPI cartes — entrée échelonnée ── */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className={`bg-emerald-50 dark:bg-emerald-900/10 rounded-3xl p-5 border border-slate-100 dark:border-slate-800 transition-all duration-500 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`} style={{ transitionDelay: '60ms' }}>
              <div className="flex items-center justify-between mb-3">
                <div className="p-2.5 bg-emerald-100 dark:bg-emerald-900/40 rounded-2xl">
                  <TrendingUp size={18} className="text-emerald-500 dark:text-emerald-400" />
                </div>
                <span className="text-[9px] font-black text-emerald-500 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-900/40 px-2 py-0.5 rounded-full">Entrées</span>
              </div>
              <div className="text-2xl font-black text-emerald-700 dark:text-emerald-400">
                +{formatPrice(totalRevenus)} €
              </div>
              <div className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mt-1">
                / mois
              </div>
              {totalRevenus === 0 && (
                <p className="text-[9px] text-slate-400 italic mt-1">Non renseigné</p>
              )}
            </div>
            <div className={`bg-rose-50 dark:bg-rose-900/10 rounded-3xl p-5 border border-slate-100 dark:border-slate-800 transition-all duration-500 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`} style={{ transitionDelay: '130ms' }}>
              <div className="flex items-center justify-between mb-3">
                <div className="p-2.5 bg-rose-100 dark:bg-rose-900/40 rounded-2xl">
                  <TrendingDown size={18} className="text-rose-500 dark:text-rose-400" />
                </div>
                <span className="text-[9px] font-black text-rose-500 dark:text-rose-400 bg-rose-100 dark:bg-rose-900/40 px-2 py-0.5 rounded-full">Sorties</span>
              </div>
              <div className="text-2xl font-black text-rose-700 dark:text-rose-400">
                −{formatPrice(totalDepenses)} €
              </div>
              <div className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mt-1">
                / mois
              </div>
            </div>
            <div className={`rounded-3xl p-5 border border-slate-100 dark:border-slate-800 transition-all duration-500 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'} ${
              net >= 0 ? 'bg-indigo-50 dark:bg-indigo-900/10' : 'bg-amber-50 dark:bg-amber-900/10'
            }`} style={{ transitionDelay: '200ms' }}>
              <div className="flex items-center justify-between mb-3">
                <div className={`p-2.5 rounded-2xl ${net >= 0 ? 'bg-indigo-100 dark:bg-indigo-900/40' : 'bg-amber-100 dark:bg-amber-900/40'}`}>
                  {net >= 0
                    ? <PiggyBank size={18} className="text-indigo-500 dark:text-indigo-400" />
                    : <AlertTriangle size={18} className="text-amber-500 dark:text-amber-400" />}
                </div>
                <span className={`text-[9px] font-black px-2 py-0.5 rounded-full ${net >= 0 ? 'text-indigo-500 dark:text-indigo-400 bg-indigo-100 dark:bg-indigo-900/40' : 'text-amber-500 dark:text-amber-400 bg-amber-100 dark:bg-amber-900/40'}`}>
                  {net >= 0 ? 'Surplus' : 'Déficit'}
                </span>
              </div>
              <div className={`text-2xl font-black ${net >= 0 ? 'text-indigo-700 dark:text-indigo-400' : 'text-amber-700 dark:text-amber-400'}`}>
                {net >= 0 ? '+' : ''}{formatPrice(net)} €
              </div>
              <div className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mt-1">
                / mois
              </div>
            </div>
            <div className={`bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-100 dark:border-slate-800 shadow-sm transition-all duration-500 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`} style={{ transitionDelay: '270ms' }}>
              <div className="flex items-center justify-between mb-3">
                <div className={`p-2.5 rounded-2xl ${tauxEpargne >= 20 ? 'bg-emerald-100 dark:bg-emerald-900/40' : tauxEpargne >= 10 ? 'bg-amber-100 dark:bg-amber-900/40' : 'bg-rose-100 dark:bg-rose-900/40'}`}>
                  <Target size={18} className={tauxEpargne >= 20 ? 'text-emerald-500' : tauxEpargne >= 10 ? 'text-amber-500' : 'text-rose-500'} />
                </div>
                <span className={`text-[9px] font-black px-2 py-0.5 rounded-full ${tauxEpargne >= 20 ? 'text-emerald-500 bg-emerald-100 dark:bg-emerald-900/40' : tauxEpargne >= 10 ? 'text-amber-500 bg-amber-100 dark:bg-amber-900/40' : 'text-rose-500 bg-rose-100 dark:bg-rose-900/40'}`}>
                  {tauxEpargne >= 20 ? 'Excellent' : tauxEpargne >= 10 ? 'Correct' : tauxEpargne > 0 ? 'Insuffisant' : '—'}
                </span>
              </div>
              <div className={`text-2xl font-black ${tauxEpargne >= 20 ? 'text-emerald-600 dark:text-emerald-400' : tauxEpargne >= 10 ? 'text-amber-600 dark:text-amber-400' : 'text-rose-600 dark:text-rose-400'}`}>
                {totalRevenus > 0 ? `${tauxEpargne.toFixed(0)}%` : '—'}
              </div>
              <div className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mt-1">
                Taux d'épargne
              </div>
            </div>
          </div>

          {/* ── Répartition visuelle ── */}
          <div className={`bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm p-5 transition-all duration-500 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`} style={{ transitionDelay: '340ms' }}>
            <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300 mb-4">
              Répartition du revenu mensuel
            </h3>
            {totalRevenus > 0 ? (
              <>
                <div className="flex h-4 rounded-full overflow-hidden mb-3 gap-0.5">
                  {revBreakdown.map((r, i) => (
                    <div key={i} className={`${r.color} transition-all duration-700`}
                      style={{ width: `${(r.amount / totalRevenus) * 100}%` }}
                      title={`${r.label}: ${formatPrice(r.amount)} €`} />
                  ))}
                  {depBreakdown.map((d, i) => (
                    <div key={`d-${i}`} className={`${d.color} transition-all duration-700`}
                      style={{ width: `${(d.amount / totalRevenus) * 100}%` }}
                      title={`${d.label}: ${formatPrice(d.amount)} €`} />
                  ))}
                  {net > 0 && (
                    <div className="bg-indigo-200 dark:bg-indigo-800 flex-1 min-w-0 transition-all duration-700"
                      title={`Épargne: ${formatPrice(net)} €`} />
                  )}
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-2 text-[10px] font-bold">
                  {revBreakdown.map((r, i) => (
                    <div key={i} className={`flex items-center gap-1.5 ${r.text}`}>
                      <div className={`w-2.5 h-2.5 rounded-full ${r.color}`} />
                      {r.label} — {formatPrice(r.amount)} €
                    </div>
                  ))}
                  {depBreakdown.map((d, i) => (
                    <div key={`d-${i}`} className={`flex items-center gap-1.5 ${d.text}`}>
                      <div className={`w-2.5 h-2.5 rounded-full ${d.color}`} />
                      {d.label} — {formatPrice(d.amount)} €
                    </div>
                  ))}
                  {net > 0 && (
                    <div className="flex items-center gap-1.5 text-indigo-500 dark:text-indigo-400">
                      <div className="w-2.5 h-2.5 rounded-full bg-indigo-200 dark:bg-indigo-800" />
                      Épargne — {formatPrice(net)} €
                    </div>
                  )}
                </div>
                <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex justify-between text-[9px] font-bold text-slate-400 dark:text-slate-500 mb-1.5">
                    <span>Taux de dépenses</span>
                    <span className={tauxDepenses > 90 ? 'text-rose-500' : tauxDepenses > 70 ? 'text-amber-500' : 'text-emerald-500'}>
                      {tauxDepenses.toFixed(0)}%
                    </span>
                  </div>
                  <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-700 ${tauxDepenses > 90 ? 'bg-rose-500' : tauxDepenses > 70 ? 'bg-amber-400' : 'bg-emerald-500'}`}
                      style={{ width: `${Math.min(tauxDepenses, 100)}%` }}
                    />
                  </div>
                </div>
              </>
            ) : (
              <div className="text-center py-6 text-xs text-slate-400 dark:text-slate-500">
                Ajoutez des revenus pour voir la répartition
              </div>
            )}
          </div>

          {/* ── Graphique historique ── */}
          {hasHistory && (
            <div className={`bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm p-5 transition-all duration-500 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`} style={{ transitionDelay: '420ms' }}>
              <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300 mb-4">
                Évolution comparative
              </h3>
              <CompChart data={chartData} />
            </div>
          )}

          {/* ── Tableau mensuel + ajout mois précédents ── */}
          <div className={`bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden transition-all duration-500 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`} style={{ transitionDelay: '500ms' }}>
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300">Historique mensuel</h3>
              <button type="button" onClick={() => { setShowAddMonth(v => !v); if (!showAddMonth) { setNewMonthKey(prevMonthKey); setNewRev(''); setNewDep(''); } }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[10px] font-bold transition-all cursor-pointer ${showAddMonth ? 'bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 hover:text-indigo-500'}`}>
                <CalendarPlus size={12} /> Ajouter un mois
              </button>
            </div>

            {/* Formulaire ajout mois — version améliorée */}
            {showAddMonth && (
              <div className="border-b border-indigo-100 dark:border-indigo-900/30 animate-in fade-in slide-in-from-top-2 duration-200">
                {/* Header du formulaire */}
                <div className="flex items-center justify-between px-5 pt-4 pb-3">
                  <div className="flex items-center gap-2">
                    <CalendarPlus size={14} className="text-indigo-500" />
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      {formMonthLabel ? formMonthLabel : 'Sélectionnez un mois'}
                    </span>
                    {monthExists && (
                      <span className="text-[8px] font-black px-2 py-0.5 bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 rounded-full">
                        ⚠ Données existantes — sera écrasé
                      </span>
                    )}
                  </div>
                  {/* Pré-remplir avec config actuelle */}
                  {totalRevenus > 0 && (
                    <button type="button"
                      onClick={() => { setNewRev(String(totalRevenus)); setNewDep(String(totalDepenses)); }}
                      className="text-[9px] font-bold text-indigo-500 dark:text-indigo-400 hover:underline cursor-pointer flex items-center gap-1">
                      ↙ Config actuelle
                    </button>
                  )}
                </div>

                {/* Champs */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 px-5 pb-3">
                  {/* Mois — sélecteur custom avec flèches */}
                  <div>
                    <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1.5">Mois</label>
                    <div className="flex items-center gap-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
                      <button type="button" onClick={() => navigateMonth(-1)}
                        className="p-2.5 text-slate-400 hover:text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-colors cursor-pointer flex-shrink-0">
                        <ChevronLeft size={14} />
                      </button>
                      <div className="flex-1 text-center">
                        <span className="text-sm font-black text-slate-900 dark:text-white leading-none">
                          {formMonthLabel ?? '—'}
                        </span>
                      </div>
                      <button type="button" onClick={() => navigateMonth(1)}
                        disabled={newMonthKey >= prevMonthKey}
                        className="p-2.5 text-slate-400 hover:text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer flex-shrink-0">
                        <ChevronRight size={14} />
                      </button>
                    </div>
                  </div>
                  {/* Revenus */}
                  <div>
                    <label className="block text-[9px] font-bold text-emerald-500 uppercase tracking-widest mb-1.5">Revenus</label>
                    <div className="relative">
                      <input type="text" inputMode="decimal" placeholder="0" value={newRev} autoFocus
                        onChange={e => setNewRev(e.target.value)}
                        onKeyDown={e => { if (e.key === 'Enter') saveMonth(); if (e.key === 'Escape') { setShowAddMonth(false); } }}
                        className="w-full pl-3 pr-8 py-2.5 text-sm font-bold bg-white dark:bg-slate-800 border border-emerald-200 dark:border-emerald-800/50 rounded-xl outline-none focus:border-emerald-400 text-slate-900 dark:text-white transition-colors" />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">€</span>
                    </div>
                  </div>
                  {/* Dépenses */}
                  <div>
                    <label className="block text-[9px] font-bold text-rose-500 uppercase tracking-widest mb-1.5">Dépenses</label>
                    <div className="relative">
                      <input type="text" inputMode="decimal" placeholder="0" value={newDep}
                        onChange={e => setNewDep(e.target.value)}
                        onKeyDown={e => { if (e.key === 'Enter') saveMonth(); if (e.key === 'Escape') { setShowAddMonth(false); } }}
                        className="w-full pl-3 pr-8 py-2.5 text-sm font-bold bg-white dark:bg-slate-800 border border-rose-200 dark:border-rose-800/50 rounded-xl outline-none focus:border-rose-400 text-slate-900 dark:text-white transition-colors" />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">€</span>
                    </div>
                  </div>
                </div>

                {/* Preview net + actions */}
                <div className="flex items-center justify-between px-5 pb-4 gap-4">
                  {/* Preview net temps réel */}
                  <div className="flex items-center gap-3">
                    {(formRev > 0 || formDep > 0) && (
                      <div className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-black transition-all ${formNet >= 0 ? 'bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400' : 'bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400'}`}>
                        <span className="text-[9px] font-bold text-slate-400 uppercase">Net</span>
                        {formNet >= 0 ? '+' : ''}{formatPrice(formNet)} €
                        {formRev > 0 && (
                          <span className="text-[9px] text-slate-400 font-normal">
                            · épargne {Math.round((formNet / formRev) * 100)}%
                          </span>
                        )}
                      </div>
                    )}
                    {!newMonthKey && (
                      <p className="text-[9px] text-slate-400 dark:text-slate-500">Entrez Entrée pour valider · Échap pour fermer</p>
                    )}
                  </div>

                  {/* Boutons */}
                  <div className="flex items-center gap-2">
                    <button type="button"
                      onClick={() => { setShowAddMonth(false); setNewMonthKey(''); setNewRev(''); setNewDep(''); }}
                      className="px-3 py-1.5 text-[10px] font-bold text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-xl transition-colors cursor-pointer">
                      Annuler
                    </button>
                    <button type="button" onClick={saveMonth}
                      disabled={!formValid}
                      className="flex items-center gap-1.5 px-4 py-1.5 bg-indigo-600 text-white rounded-xl text-[10px] font-bold hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer">
                      <Check size={11} /> {monthExists ? 'Écraser' : 'Enregistrer'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {hasHistory ? (
              <>
                <div className="flex items-center gap-4 px-5 py-2.5 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800 text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                  <div className="w-36 shrink-0">Mois</div>
                  <div className="flex-1 text-right text-emerald-500">Revenus</div>
                  <div className="flex-1 text-right text-rose-500">Dépenses</div>
                  <div className="flex-1 text-right text-indigo-500">Net</div>
                  <div className="w-8 shrink-0" />
                </div>
                <div className="divide-y divide-slate-50 dark:divide-slate-800">
                  {[...chartData].reverse().map((d, i) => {
                    const MONTH_FULL = ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];
                    const [y, m] = d.key.split('-');
                    const label = `${MONTH_FULL[parseInt(m,10)-1]} ${y}`;
                    const isCurrent = d.key === currentMonthKey;
                    return (
                      <div key={d.key}
                        style={{ animationDelay: `${i * 25}ms` }}
                        className="flex items-center gap-4 px-5 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors animate-in fade-in slide-in-from-bottom-1 [animation-fill-mode:both] group">
                        <div className="w-36 shrink-0 flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{label}</span>
                          {isCurrent && <span className="text-[8px] font-black px-1.5 py-0.5 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-500 rounded-full">En cours</span>}
                        </div>
                        <div className="flex-1 text-right">
                          <span className="text-sm font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                            {d.rev > 0 ? `+${formatPrice(d.rev)} €` : '—'}
                          </span>
                        </div>
                        <div className="flex-1 text-right">
                          <span className="text-sm font-bold tabular-nums text-rose-600 dark:text-rose-400">
                            {d.dep > 0 ? `−${formatPrice(d.dep)} €` : '—'}
                          </span>
                        </div>
                        <div className="flex-1 text-right">
                          <span className={`text-sm font-black tabular-nums ${d.net >= 0 ? 'text-indigo-600 dark:text-indigo-400' : 'text-amber-600 dark:text-amber-400'}`}>
                            {d.rev > 0 || d.dep > 0 ? `${d.net >= 0 ? '+' : ''}${formatPrice(d.net)} €` : '—'}
                          </span>
                        </div>
                        <div className="w-8 shrink-0 flex justify-end">
                          {!isCurrent && (
                            confirmDelKey === d.key ? (
                              <div className="flex items-center gap-1">
                                <button type="button" onClick={() => deleteMonth(d.key)}
                                  className="p-0.5 bg-red-500 text-white rounded cursor-pointer"><Check size={9} /></button>
                                <button type="button" onClick={() => setConfirmDelKey(null)}
                                  className="p-0.5 text-slate-400 hover:text-slate-600 cursor-pointer"><X size={9} /></button>
                              </div>
                            ) : (
                              <button type="button" onClick={() => setConfirmDelKey(d.key)}
                                className="opacity-0 group-hover:opacity-100 p-1 text-slate-300 dark:text-slate-600 hover:text-red-500 transition-all cursor-pointer">
                                <Trash2 size={11} />
                              </button>
                            )
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="px-5 py-8 text-center text-xs text-slate-400 dark:text-slate-500">
                Ajoutez vos mois précédents pour voir l'évolution comparative.
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default Comparatif;
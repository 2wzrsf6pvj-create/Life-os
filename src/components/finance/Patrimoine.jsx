import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Building2, Plus, Check, RefreshCw, ChevronDown, Pencil,
  Trash2, TrendingUp, TrendingDown, Filter, X, Download,
  AlertTriangle, Clock, MapPin, Search, ArrowDownUp,
  Target, Receipt, Zap, Bell, FileText, LayoutGrid, Squircle,
  ArrowRight, Shield, History, BarChart2, BookOpen,
} from 'lucide-react';
import { formatPrice, toNum } from '../../lib/helpers';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { useCloudSyncedValue } from '../../hooks/useCloudSyncedValue';
import { assetTransactionsSync, revenusSync } from '../../lib/financeCloudSync';
import { toast }           from '../../hooks/useToast';
import { getRelativeTime } from '../../lib/formatters';
import { downloadCSV }     from '../../lib/finance';
import { STORAGE_KEYS }    from '../../constants/storageKeys';
import { useAppContext }   from '../../context/AppContext';
import { fetchWithRetry }  from '../../lib/fetchWithRetry';
import { fetchCryptoPrices } from '../../lib/coinGeckoClient';
import { AreaChart, Area, Tooltip, ResponsiveContainer, XAxis, YAxis } from 'recharts';
import { KNOWN_ASSETS }    from '../../data/cryptoList';
// #3 + #16 + #28 — primitives UI
import FreshnessDot        from '../ui/FreshnessDot';
import PatrimoineTreemap   from './PatrimoineTreemap';

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────────────────
const assetValue   = (a) => toNum(a.qty) * toNum(a.price);
const assetCost    = (a) => toNum(a.qty) * toNum(a.avgPrice);
const assetPerfPct = (a) => {
  const pru = toNum(a.avgPrice);
  return pru > 0 ? ((toNum(a.price) - pru) / pru) * 100 : 0;
};

// ─────────────────────────────────────────────────────────────────────────────
// CONSTANTES
// ─────────────────────────────────────────────────────────────────────────────
const TYPE_COLORS = {
  crypto:     { bg: 'bg-orange-50 dark:bg-orange-900/20',  text: 'text-orange-600 dark:text-orange-400',  border: 'border-orange-200 dark:border-orange-800/30',  bar: 'bg-orange-500',  label: 'Cryptomonnaies'     },
  stock:      { bg: 'bg-blue-50 dark:bg-blue-900/20',      text: 'text-blue-600 dark:text-blue-400',      border: 'border-blue-200 dark:border-blue-800/30',      bar: 'bg-blue-500',    label: 'Bourse & Actions'   },
  commodity:  { bg: 'bg-yellow-50 dark:bg-yellow-900/20',  text: 'text-yellow-600 dark:text-yellow-400',  border: 'border-yellow-300 dark:border-yellow-800/30',  bar: 'bg-yellow-500',  label: 'Matières Premières' },
  realestate: { bg: 'bg-indigo-50 dark:bg-indigo-900/20',  text: 'text-indigo-600 dark:text-indigo-400',  border: 'border-indigo-200 dark:border-indigo-800/30',  bar: 'bg-indigo-500',  label: 'Immobilier'         },
  other:      { bg: 'bg-slate-100 dark:bg-slate-800',      text: 'text-slate-600 dark:text-slate-400',    border: 'border-slate-200 dark:border-slate-700',       bar: 'bg-slate-400',   label: 'Divers'             },
};
const getTypeColors  = (type) => TYPE_COLORS[type] ?? TYPE_COLORS.other;
const DISPLAY_ORDER  = ['realestate', 'stock', 'crypto', 'commodity', 'other'];
const DROPDOWN_ORDER = ['stock', 'realestate', 'commodity', 'crypto', 'other'];

// Fonctionnalité 6 — API stocks via Yahoo Finance + proxy CORS
const CORS_PROXY   = 'https://corsproxy.io/?';
const YF_BASE      = 'https://query1.finance.yahoo.com/v7/finance/quote?fields=regularMarketPrice&symbols=';
const STOCK_TYPES  = ['stock', 'realestate', 'commodity'];

// Fonctionnalité 8 — Score de risque (1 = très défensif, 10 = très agressif)
const RISK_WEIGHTS = { realestate: 3, stock: 5, commodity: 6, crypto: 9, other: 4 };
const riskLabel    = (s) => s < 4 ? 'Défensif' : s < 7 ? 'Équilibré' : 'Agressif';
const riskColor    = (s) => s < 4 ? 'text-emerald-600 dark:text-emerald-400' : s < 7 ? 'text-amber-500 dark:text-amber-400' : 'text-rose-600 dark:text-rose-400';
const riskBg       = (s) => s < 4 ? 'bg-emerald-500' : s < 7 ? 'bg-amber-500' : 'bg-rose-500';

// Fonctionnalité 4 — PFU France (flat tax 30% = 12,8% IR + 17,2% CSG)
const FLAT_TAX = 0.30;

// Fonctionnalité 5 — Allocation cible par défaut
const DEFAULT_TARGETS = { realestate: 20, stock: 40, crypto: 25, commodity: 5, other: 10 };

// CoinGecko
const SYNC_COOLDOWN_MS  = 60_000;
const SYNC_COOLDOWN_SEC  = SYNC_COOLDOWN_MS / 1000;
// Délai minimum entre deux syncs automatiques au montage.
// Si les prix ont été mis à jour il y a moins de STALE_THRESHOLD_MS,
// le sync au montage est ignoré → zéro appel API si on navigue entre pages.
const STALE_THRESHOLD_MS = 5 * 60 * 1_000; // 5 minutes
const CG_KEY = import.meta.env.VITE_COINGECKO_KEY ?? '';

// Alertes de concentration
const CONCENTRATION_WARN   = 60;
const CONCENTRATION_DANGER = 80;

// Tri
const SORT_OPTIONS = [
  { id: 'value', label: 'Valeur' },
  { id: 'perf',  label: 'Perf'   },
  { id: 'name',  label: 'Nom'    },
];
const sortAssets = (list, by) => [...list].sort((a, b) => {
  if (by === 'perf') return assetPerfPct(b) - assetPerfPct(a);
  if (by === 'name') return a.name.localeCompare(b.name);
  return assetValue(b) - assetValue(a);
});

// fetchWithRetry centralisé — voir src/lib/fetchWithRetry.js
// (backoff exponentiel + timeout 15s par tentative)

// ─────────────────────────────────────────────────────────────────────────────
// SOUS-COMPOSANTS
// ─────────────────────────────────────────────────────────────────────────────
const CountdownArc = ({ remaining, total = SYNC_COOLDOWN_SEC }) => {
  const R = 7, CIRC = 2 * Math.PI * R, pct = remaining / Math.max(total, 1);
  return (
    <div className="relative flex items-center justify-center" style={{ width: 28, height: 28 }}>
      <svg width="28" height="28" style={{ transform: 'rotate(-90deg)' }} className="absolute inset-0">
        <circle cx="14" cy="14" r={R} fill="none" stroke="currentColor" strokeWidth="2" className="text-slate-200 dark:text-slate-700" />
        <circle cx="14" cy="14" r={R} fill="none" stroke="currentColor" strokeWidth="2"
          strokeDasharray={CIRC} strokeDashoffset={CIRC * (1 - pct)} strokeLinecap="round"
          className="text-slate-400 dark:text-slate-500" style={{ transition: 'stroke-dashoffset 1s linear' }} />
      </svg>
      <span className="text-[8px] font-black text-slate-400 dark:text-slate-500 relative z-10 tabular-nums">{remaining}</span>
    </div>
  );
};

const EmptyState = ({ onAdd, mounted }) => (
  <div className={`flex flex-col items-center justify-center py-14 px-6 text-center transition-all duration-500 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
    <div className="w-16 h-16 rounded-2xl bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center mb-5">
      <Building2 size={28} className="text-blue-400 dark:text-blue-500" />
    </div>
    <p className="text-base font-black text-slate-700 dark:text-slate-300 mb-2">Portfolio vide</p>
    <p className="text-sm text-slate-400 dark:text-slate-500 max-w-[220px] leading-relaxed mb-6">
      Ajoutez votre premier actif pour commencer à suivre votre patrimoine.
    </p>
    <button type="button" onClick={onAdd}
      className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-bold hover:bg-blue-700 active:scale-95 transition-all shadow-md shadow-blue-200 dark:shadow-none cursor-pointer">
      <Plus size={16} /> Ajouter un actif
    </button>
  </div>
);

// Fonctionnalité 8 — Jauge de risque
const RiskGauge = ({ score }) => (
  <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-100 dark:border-slate-800">
    <div className="flex items-center justify-between mb-3">
      <div className="flex items-center gap-2">
        <Shield size={14} className={riskColor(score)} />
        <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">Risque portfolio</span>
      </div>
      <span className={`text-xs font-black ${riskColor(score)}`}>{riskLabel(score)}</span>
    </div>
    <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mb-1.5">
      <div className={`h-full rounded-full transition-all duration-700 ${riskBg(score)}`} style={{ width: `${(score / 10) * 100}%` }} />
    </div>
    <div className="flex justify-between text-[9px] font-bold text-slate-300 dark:text-slate-600">
      <span>Défensif</span><span>Équilibré</span><span>Agressif</span>
    </div>
    <div className={`text-lg font-black mt-1 ${riskColor(score)}`}>{score.toFixed(1)}<span className="text-xs font-bold text-slate-400 dark:text-slate-500">/10</span></div>
  </div>
);

// Fonctionnalité 4 — Panel fiscal
const FiscalPanel = ({ totalPnL, totalInvest, perAsset }) => {
  const [expanded, setExpanded] = useState(false);
  const tax        = Math.max(totalPnL, 0) * FLAT_TAX;
  const netAfterTx = totalInvest - tax;
  if (totalPnL <= 0) return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-100 dark:border-slate-800">
      <div className="flex items-center gap-2 mb-1">
        <Receipt size={14} className="text-slate-400 dark:text-slate-500" />
        <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">Fiscalité (PFU 30%)</span>
      </div>
      <p className="text-[11px] text-slate-400 dark:text-slate-500 italic">Aucune plus-value latente imposable.</p>
    </div>
  );
  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-100 dark:border-slate-800">
      <button type="button" onClick={() => setExpanded(v => !v)}
        className="w-full flex items-center justify-between cursor-pointer">
        <div className="flex items-center gap-2">
          <Receipt size={14} className="text-rose-500 dark:text-rose-400" />
          <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">Fiscalité (PFU 30%)</span>
        </div>
        <ChevronDown size={13} className={`text-slate-400 transition-transform ${expanded ? 'rotate-180' : ''}`} />
      </button>
      <div className="mt-3 space-y-2">
        <div className="flex justify-between items-center">
          <span className="text-[11px] text-slate-500 dark:text-slate-400">Plus-value latente</span>
          <span className="text-sm font-black text-emerald-500">+{formatPrice(totalPnL)} €</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-[11px] text-slate-500 dark:text-slate-400">Impôt estimé (30%)</span>
          <span className="text-sm font-black text-rose-500">−{formatPrice(tax)} €</span>
        </div>
        <div className="h-px bg-slate-100 dark:bg-slate-800" />
        <div className="flex justify-between items-center">
          <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">Net après imposition</span>
          <span className="text-sm font-black text-slate-800 dark:text-slate-200">{formatPrice(netAfterTx)} €</span>
        </div>
      </div>
      {expanded && perAsset.length > 0 && (
        <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1.5 animate-in fade-in duration-200">
          <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-2">Détail par actif</p>
          {perAsset.map(a => (
            <div key={a.id} className="flex justify-between items-center">
              <span className="text-[10px] font-bold text-slate-600 dark:text-slate-400">{a.name}</span>
              <div className="flex gap-3">
                <span className="text-[10px] text-emerald-500">+{formatPrice(a.gain)} €</span>
                <span className="text-[10px] text-rose-400">−{formatPrice(a.tax)} €</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// Fonctionnalité 5 — Panel allocation cible
const AllocationPanel = ({ pcts, targets, setTargets, totalInvest }) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft]     = useState(targets);
  const [sumError, setSumError] = useState(false);

  // Synchronise draft si targets change depuis l'extérieur (ex: reset global)
  useEffect(() => {
    if (!editing) setDraft(targets);
  }, [targets, editing]);

  const saveTargets = () => {
    const total = Object.values(draft).reduce((a, v) => a + (parseInt(v) || 0), 0);
    if (total > 100) { setSumError(true); return; }
    setSumError(false);
    setTargets(draft);
    setEditing(false);
  };

  const suggestions = useMemo(() => DISPLAY_ORDER.map(type => {
    const cur    = pcts[type] ?? 0;
    const tgt    = targets[type] ?? 0;
    const delta  = tgt - cur;
    const deltaE = (delta / 100) * totalInvest;
    return { type, cur, tgt, delta, deltaE };
  }).filter(s => Math.abs(s.delta) > 0.5), [pcts, targets, totalInvest]);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-100 dark:border-slate-800">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Target size={14} className="text-indigo-500 dark:text-indigo-400" />
          <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">Allocation cible</span>
        </div>
        <div className="flex items-center gap-2">
          {sumError && <span className="text-[9px] font-bold text-rose-500">Total &gt; 100%</span>}
          <button type="button" onClick={() => editing ? saveTargets() : (setEditing(true), setSumError(false))}
            className={`text-[10px] font-bold px-2 py-1 rounded-lg cursor-pointer transition-colors ${editing ? 'bg-indigo-600 text-white' : 'text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-900/20'}`}>
            {editing ? 'Sauvegarder' : 'Modifier'}
          </button>
        </div>
      </div>
      <div className="space-y-2">
        {DISPLAY_ORDER.map(type => {
          const info = getTypeColors(type);
          const cur  = pcts[type] ?? 0;
          const tgt  = editing ? (draft[type] ?? 0) : (targets[type] ?? 0);
          const delta = tgt - cur;
          return (
            <div key={type}>
              <div className="flex items-center justify-between mb-0.5">
                <span className={`text-[10px] font-bold ${info.text}`}>{info.label}</span>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-slate-400 dark:text-slate-500 tabular-nums">{cur.toFixed(0)}%</span>
                  <ArrowRight size={10} className="text-slate-300 dark:text-slate-600" />
                  {editing ? (
                    <input type="number" min="0" max="100" value={draft[type] ?? 0}
                      onChange={e => setDraft(d => ({ ...d, [type]: parseInt(e.target.value) || 0 }))}
                      className="w-10 text-[10px] font-black text-indigo-600 dark:text-indigo-400 text-right bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-200 dark:border-indigo-800/30 rounded outline-none px-1" />
                  ) : (
                    <span className={`text-[10px] font-black tabular-nums ${Math.abs(delta) > 0.5 ? (delta > 0 ? 'text-emerald-500' : 'text-rose-500') : 'text-slate-400'}`}>
                      {tgt.toFixed(0)}%
                    </span>
                  )}
                </div>
              </div>
              {/* Barre actuelle + marqueur vertical pour la cible */}
              <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden relative">
                {/* Barre actuelle */}
                <div className={`h-full rounded-l-full transition-all duration-500 ${info.bar}`} style={{ width: `${cur}%` }} />
                {/* Marqueur cible : ligne blanche toujours visible */}
                {tgt > 0 && (
                  <div className="absolute top-0 h-full w-0.5 bg-white dark:bg-slate-200 opacity-90 z-10 transition-all duration-500"
                       style={{ left: `calc(${Math.min(tgt, 99)}% - 1px)` }} />
                )}
              </div>
            </div>
          );
        })}
      </div>
      {/* Suggestions de rééquilibrage */}
      {!editing && suggestions.length > 0 && totalInvest > 0 && (
        <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800">
          <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-2">Rééquilibrage suggéré</p>
          {suggestions.map(({ type, delta, deltaE }) => {
            const info = getTypeColors(type);
            return (
              <div key={type} className="flex items-center justify-between text-[10px] py-0.5">
                <span className={`font-bold ${info.text}`}>{info.label}</span>
                <span className={`font-black ${delta > 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                  {delta > 0 ? '+' : ''}{formatPrice(deltaE)} €
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// Fonctionnalité 1 — Historique des transactions
const TransactionHistory = ({ transactions, onDelete }) => {
  const [expanded, setExpanded] = useState(false);
  if (transactions.length === 0) return null;
  return (
    <div className="border-t border-slate-100 dark:border-slate-800 pt-4 mt-4">
      <button type="button" onClick={() => setExpanded(v => !v)}
        className="w-full flex items-center justify-between mb-3 cursor-pointer group">
        <div className="flex items-center gap-2">
          <History size={14} className="text-slate-400 dark:text-slate-500" />
          <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
            Historique transactions ({transactions.length})
          </span>
        </div>
        <ChevronDown size={13} className={`text-slate-400 transition-transform ${expanded ? 'rotate-180' : ''}`} />
      </button>
      {expanded && (
        <div className="space-y-1.5 animate-in fade-in duration-200 max-h-72 overflow-y-auto pr-1">
          {transactions.map(tx => (
            <div key={tx.id}
              className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 group/tx">
              <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 text-[9px] font-black ${tx.type === 'buy' ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400' : 'bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400'}`}>
                {tx.type === 'buy' ? 'ACH' : 'VTE'}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 truncate">{tx.assetName}</span>
                  <span className="text-[9px] text-slate-400 dark:text-slate-500 shrink-0">{tx.platform}</span>
                </div>
                <div className="text-[9px] text-slate-400 dark:text-slate-500">
                  {tx.qty} × {formatPrice(tx.price)} € · {tx.date}
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className={`text-[11px] font-black ${tx.type === 'buy' ? 'text-rose-500' : 'text-emerald-500'}`}>
                  {tx.type === 'buy' ? '−' : '+'}{formatPrice(tx.total)} €
                </div>
              </div>
              <button type="button" onClick={() => onDelete(tx.id)}
                className="opacity-0 group-hover/tx:opacity-100 p-1 rounded text-slate-300 hover:text-red-500 transition-all cursor-pointer">
                <X size={11} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// COMPOSANT PRINCIPAL
// ─────────────────────────────────────────────────────────────────────────────
const Patrimoine = ({ assets, setAssets, setActiveView }) => {
  const {
    advancedFeatures,
    financeTargets, setFinanceTargets,
  } = useAppContext();
  // Alias pour minimiser l'impact sur le code existant qui lit `targets`/`setTargets`.
  const targets    = financeTargets;
  const setTargets = setFinanceTargets;

  // ── State UI ─────────────────────────────────────────────────────────────
  const [mounted, setMounted]                   = useState(false);
  const [isAdding, setIsAdding]                 = useState(false);
  const [isSyncing, setIsSyncing]               = useState(false);
  const [syncError, setSyncError]               = useState(false);
  const [lastSync, setLastSync]                 = useState(null);
  const [syncCooldown, setSyncCooldown]         = useState(false);
  const [cooldownRemaining, setCooldownRemaining] = useState(0);
  const [cooldownDuration, setCooldownDuration]   = useState(SYNC_COOLDOWN_SEC); // durée réelle (varie selon Retry-After)
  const [relativeTime, setRelativeTime]         = useState(null);
  const [isDropdownOpen, setIsDropdownOpen]     = useState(false);
  const [dropdownSearch, setDropdownSearch]     = useState('');
  const [activePlatformFilter, setActivePlatformFilter] = useState('Toutes');
  const [confirmDeleteId, setConfirmDeleteId]   = useState(null);
  // isFirstSync = true uniquement si portfolio vide ET sync en cours (premier chargement).
  // Si assets existent déjà (chargés depuis localStorage), le skeleton ne doit pas masquer la liste.
  const [isFirstSync, setIsFirstSync]           = useState(() => assets.length === 0);
  const [sortBy, setSortBy]                     = useState('value');
  // Compteur pour forcer la relecture des snapshots après que Finance.jsx
  // ait eu le temps d'écrire son snapshot dans son propre useEffect.
  const [chartTick, setChartTick]               = useState(0);
  const [editingAssetId, setEditingAssetId]     = useState(null);
  const [editData, setEditData]                 = useState(null);
  const [newAsset, setNewAsset] = useState({ apiId: 'bitcoin', qty: '', avgPrice: '', customPrice: '', platform: '', ticker: '' });

  // #16 — Vue alternative : 'list' (cartes classiques) | 'treemap' (répartition visuelle)
  const [assetsViewMode, setAssetsViewMode] = useLocalStorage(STORAGE_KEYS.PATRIMOINE_VIEW_MODE, 'list');

  // ── Données persistées (cloud-synced) ────────────────────────────────────
  // Transactions d'actifs → table dédiée.
  const [transactions, setTransactions] = useCloudSyncedValue(STORAGE_KEYS.TRANSACTIONS_PATRIMOINE, [], assetTransactionsSync);
  // Allocation cible (singleton) → user_profiles.finance_targets via AppContext.
  // Note : on lit/écrit via le context ci-dessous pour éviter une 2e source.
  // Revenus (bridge passif : patrimoine peut injecter des revenus locatifs p.ex.)
  const [, setRevenus]         = useCloudSyncedValue(STORAGE_KEYS.REVENUS, [], revenusSync);

  // ── Refs ─────────────────────────────────────────────────────────────────
  const abortRef         = useRef(null);
  const cooldownTimerRef = useRef(null); // ref pour cleanup setTimeout cooldown
  const assetsRef   = useRef(assets);
  const cooldownRef = useRef(syncCooldown);
  const lastSyncRef = useRef(lastSync);
  // Assignation directe pendant le render — plus fiable et synchrone que useEffect
  assetsRef.current   = assets;
  cooldownRef.current = syncCooldown;
  lastSyncRef.current = lastSync;

  const selectedTemplate = useMemo(
    () => KNOWN_ASSETS.find(a => a.apiId === newAsset.apiId) ?? KNOWN_ASSETS[0],
    [newAsset.apiId],
  );

  // ── Effects ───────────────────────────────────────────────────────────────
  useEffect(() => { const t = setTimeout(() => setMounted(true), 60); return () => clearTimeout(t); }, []);

  useEffect(() => {
    if (!lastSync) return;
    setRelativeTime(getRelativeTime(lastSync));
    const iv = setInterval(() => setRelativeTime(getRelativeTime(lastSync)), 30_000);
    return () => clearInterval(iv);
  }, [lastSync]);

  useEffect(() => {
    if (!syncCooldown) { setCooldownRemaining(0); return; }
    setCooldownRemaining(cooldownDuration);
    const iv = setInterval(() => {
      setCooldownRemaining(prev => { if (prev <= 1) { clearInterval(iv); return 0; } return prev - 1; });
    }, 1000);
    return () => clearInterval(iv);
  }, [syncCooldown, cooldownDuration]);

  // ── Calculs ───────────────────────────────────────────────────────────────
  const totalInvest = useMemo(() => assets.reduce((acc, a) => acc + assetValue(a), 0), [assets]);
  const totalCost   = useMemo(() => assets.reduce((acc, a) => acc + assetCost(a), 0), [assets]);

  // useEffect ici, APRÈS totalInvest et totalCost (évite la TDZ JavaScript)
  // Décalage 100ms pour laisser Finance.jsx écrire son snapshot dans son useEffect.
  useEffect(() => {
    const t = setTimeout(() => setChartTick(v => v + 1), 100);
    return () => clearTimeout(t);
  }, [totalInvest]);
  const totalPnL    = useMemo(() => totalInvest - totalCost, [totalInvest, totalCost]);
  const totalPnLPct = useMemo(() => totalCost > 0 ? (totalPnL / totalCost) * 100 : 0, [totalPnL, totalCost]);

  const groupStats = useMemo(() => DISPLAY_ORDER.reduce((acc, type) => {
    const g = assets.filter(a => (a.type ?? 'other') === type);
    const value = g.reduce((s, a) => s + assetValue(a), 0);
    const cost  = g.reduce((s, a) => s + assetCost(a), 0);
    acc[type] = { value, cost, pnl: value - cost, pnlPct: cost > 0 ? ((value - cost) / cost) * 100 : 0 };
    return acc;
  }, {}), [assets]);

  const concentrationAlerts = useMemo(() => {
    if (totalInvest === 0) return {};
    return assets.reduce((acc, a) => {
      const pct = (assetValue(a) / totalInvest) * 100;
      if (pct >= CONCENTRATION_WARN) acc[a.id] = { pct, level: pct >= CONCENTRATION_DANGER ? 'danger' : 'warning' };
      return acc;
    }, {});
  }, [assets, totalInvest]);
  const hasConcentrationIssue = Object.keys(concentrationAlerts).length > 0;

  const pcts = useMemo(() => {
    if (totalInvest === 0) return { crypto: 0, stock: 0, commodity: 0, realestate: 0, other: 0 };
    const sum = (t) => assets.filter(a => a.type === t).reduce((acc, a) => acc + assetValue(a), 0);
    return Object.fromEntries(['crypto','stock','commodity','realestate','other'].map(t => [t, (sum(t) / totalInvest) * 100]));
  }, [assets, totalInvest]);

  // Fonctionnalité 8 — score de risque
  const riskScore = useMemo(() => {
    if (totalInvest === 0) return 0;
    return Object.entries(RISK_WEIGHTS).reduce((acc, [type, w]) => acc + (pcts[type] / 100) * w, 0);
  }, [pcts, totalInvest]);

  // Fonctionnalité 4 — estimation fiscale
  const fiscalEstimate = useMemo(() => {
    const perAsset = assets
      .filter(a => assetValue(a) > assetCost(a))
      .map(a => ({ ...a, gain: assetValue(a) - assetCost(a), tax: (assetValue(a) - assetCost(a)) * FLAT_TAX }))
      .sort((a, b) => b.gain - a.gain);
    return { perAsset };
  }, [assets]);

  // Fonctionnalité 3 — revenus passifs estimés depuis yields
  const monthlyPassiveIncome = useMemo(() =>
    assets.reduce((acc, a) => {
      if (!a.yieldAnnual || toNum(a.yieldAnnual) <= 0) return acc;
      return acc + (assetValue(a) * toNum(a.yieldAnnual) / 100) / 12;
    }, 0),
  [assets]);

  // Finance.jsx écrit les snapshots via localStorage.setItem directement
  // (pas via useLocalStorage) → on relit depuis localStorage dans le useMemo.
  // totalInvest sert de dépendance proxy : quand les prix changent, totalInvest
  // change → le memo se relance → les snapshots frais sont relus.
  const { chartData, realPerfPct, hasEnoughData, snapshotsCount } = useMemo(() => {
    let snapshots = [];
    try { snapshots = JSON.parse(localStorage.getItem(STORAGE_KEYS.SNAPSHOTS) ?? '[]'); }
    catch { snapshots = []; }

    if (snapshots.length >= 2) {
      // const hors du return{} — un littéral objet n'accepte pas de déclarations
      const costRatio = totalInvest > 0 ? totalCost / totalInvest : 1;
      return {
        chartData: snapshots.map(s => ({
          name:  s.m,
          value: s.v,
          cost:  Math.round(s.v * costRatio),
        })),
        realPerfPct:    ((snapshots[snapshots.length - 1].v - snapshots[0].v) / snapshots[0].v) * 100,
        hasEnoughData:  true,
        snapshotsCount: snapshots.length,
      };
    }
    return { chartData: [], realPerfPct: null, hasEnoughData: false, snapshotsCount: snapshots.length };
  }, [totalInvest, totalCost, chartTick]); // chartTick force la relecture post-snapshot

  const filteredDropdownAssets = useMemo(() => {
    if (!dropdownSearch.trim()) return KNOWN_ASSETS;
    const q = dropdownSearch.toLowerCase();
    return KNOWN_ASSETS.filter(a => a.name.toLowerCase().includes(q) || a.short.toLowerCase().includes(q));
  }, [dropdownSearch]);

  const platforms = useMemo(
    () => ['Toutes', ...new Set(assets.map(a => a.platform).filter(p => p?.trim()))],
    [assets],
  );

  // Reset du filtre si la plateforme sélectionnée n'existe plus (actifs supprimés)
  useEffect(() => {
    if (!platforms.includes(activePlatformFilter)) setActivePlatformFilter('Toutes');
  }, [platforms, activePlatformFilter]);

  const filteredAssets = useMemo(
    () => activePlatformFilter === 'Toutes' ? assets : assets.filter(a => a.platform === activePlatformFilter),
    [assets, activePlatformFilter],
  );

  const groupedAssets = useMemo(() => filteredAssets.reduce((groups, asset) => {
    const type = asset.type ?? 'other';
    if (!groups[type]) groups[type] = [];
    groups[type].push(asset);
    return groups;
  }, {}), [filteredAssets]);

  // ── Fonctionnalité 6 — Sync Yahoo Finance (stocks/ETF/immobilier/matières) ─
  const syncStockPrices = useCallback(async (list, signal) => {
    const stockAssets = list.filter(a => STOCK_TYPES.includes(a.type) && a.ticker?.trim());
    if (!stockAssets.length) return {};
    const tickers = stockAssets.map(a => a.ticker.trim()).join(',');
    try {
      const url = `${CORS_PROXY}${encodeURIComponent(`${YF_BASE}${tickers}`)}`;
      const res = await fetchWithRetry(url, { signal });
      if (!res.ok) return {};
      const json   = await res.json();
      const quotes = json?.quoteResponse?.result ?? [];
      return Object.fromEntries(quotes.map(q => [q.symbol, q.regularMarketPrice]));
    } catch { return {}; }
  }, []);

  // ── Sync prix ─────────────────────────────────────────────────────────────
  const syncPrices = useCallback(async (currentAssets, showToast = true) => {
    const list = currentAssets ?? assetsRef.current;
    if (cooldownRef.current) {
      const elapsed   = Date.now() - (lastSyncRef.current?.getTime() ?? Date.now());
      const remaining = Math.max(1, Math.ceil((SYNC_COOLDOWN_MS - elapsed) / 1000));
      toast.warning(`Prochain sync dans ${remaining} s`);
      return;
    }
    abortRef.current?.abort();
    abortRef.current = new AbortController();
    setIsSyncing(true);
    setSyncError(false);

    try {
      // Crypto — CoinGecko via client dédié (src/lib/coinGeckoClient.js)
      // Les prix sont aplatis en { apiId: price } — pas de { eur } intermédiaire.
      const cryptoIds = list.filter(a => a.apiId && !a.apiId.startsWith('manual')).map(a => a.apiId);
      const cgResult = await fetchCryptoPrices(cryptoIds, {
        signal: abortRef.current.signal,
        apiKey: CG_KEY,
      });

      if (cgResult.type === 'rate-limit') {
        toast.warning(`Rate limit CoinGecko — réessai dans ${cgResult.retryAfter} s`);
        setCooldownDuration(cgResult.retryAfter);
        setSyncCooldown(true);
        clearTimeout(cooldownTimerRef.current);
        cooldownTimerRef.current = setTimeout(() => setSyncCooldown(false), cgResult.retryAfter * 1_000);
        return;
      }
      if (cgResult.type === 'auth-error') {
        toast.error(CG_KEY
          ? 'Clé CoinGecko invalide — vérifie VITE_COINGECKO_KEY'
          : 'CoinGecko a rejeté la requête (authentification)');
        setSyncError(true);
        return;
      }
      if (cgResult.type === 'aborted') return;
      if (cgResult.type === 'unexpected') {
        console.warn('[CoinGecko] Réponse inattendue', cgResult.status);
      }
      if (cgResult.type === 'network-error') {
        throw cgResult.error; // géré par le catch plus bas
      }
      const cryptoPrices = cgResult.type === 'ok' ? cgResult.prices : {};

      // Fonctionnalité 6 — Actions/ETF — Yahoo Finance
      const stockAssetCount = list.filter(a => STOCK_TYPES.includes(a.type) && a.ticker?.trim()).length;
      const stockPrices = await syncStockPrices(list, abortRef.current.signal);
      // Avertissement si des tickers étaient attendus mais aucun prix n'a été reçu
      if (stockAssetCount > 0 && Object.keys(stockPrices).length === 0) {
        toast.warning('Prix boursiers indisponibles (proxy Yahoo Finance inaccessible)');
      }

      // Application des nouveaux prix
      const prevPrices = Object.fromEntries(list.map(a => [a.id, toNum(a.price)]));
      setAssets(prev => prev.map(a => {
        let newPrice = null;
        if (!a.apiId?.startsWith('manual') && cryptoPrices[a.apiId]) newPrice = cryptoPrices[a.apiId];
        if (a.ticker && stockPrices[a.ticker]) newPrice = stockPrices[a.ticker];
        return newPrice ? { ...a, price: newPrice } : a;
      }));

      // Fonctionnalité 2 — Vérification des alertes de prix
      list.forEach(a => {
        const oldPrice = prevPrices[a.id];
        let newPrice = null;
        if (!a.apiId?.startsWith('manual') && cryptoPrices[a.apiId]) newPrice = cryptoPrices[a.apiId];
        if (a.ticker && stockPrices[a.ticker]) newPrice = stockPrices[a.ticker];
        if (!newPrice || !oldPrice) return;

        if (a.alertHigh && toNum(a.alertHigh) > 0 && newPrice >= toNum(a.alertHigh) && oldPrice < toNum(a.alertHigh)) {
          toast.success(`🎯 ${a.name} a franchi ${formatPrice(toNum(a.alertHigh))} € → ${formatPrice(newPrice)} €`);
        }
        if (a.alertLow && toNum(a.alertLow) > 0 && newPrice <= toNum(a.alertLow) && oldPrice > toNum(a.alertLow)) {
          toast.warning(`⚠️ ${a.name} est passé sous ${formatPrice(toNum(a.alertLow))} € → ${formatPrice(newPrice)} €`);
        }
      });

      const now = new Date();
      setLastSync(now);
      setRelativeTime("à l'instant");
      // Persistance du timestamp pour le contrôle de fraîcheur au prochain montage
      try { localStorage.setItem(STORAGE_KEYS.LAST_SYNC, String(now.getTime())); } catch {}
      setCooldownDuration(SYNC_COOLDOWN_SEC); // reset à la durée standard
      setSyncCooldown(true);
      clearTimeout(cooldownTimerRef.current);
      cooldownTimerRef.current = setTimeout(() => setSyncCooldown(false), SYNC_COOLDOWN_MS);
      if (showToast) toast.success('Prix mis à jour');
      setIsFirstSync(false);
    } catch (e) {
      if (e.name !== 'AbortError') { setSyncError(true); toast.error('Impossible de récupérer les prix'); }
    } finally {
      setIsSyncing(false);
    }
  }, [setAssets, syncStockPrices]);

  useEffect(() => {
    // Lecture directe du localStorage (hors état React) pour ne pas créer
    // de dépendance cyclique dans le useEffect.
    const lastSyncTs = (() => {
      try { return parseInt(localStorage.getItem(STORAGE_KEYS.LAST_SYNC) ?? '0', 10); }
      catch { return 0; }
    })();
    const isStale = Date.now() - lastSyncTs > STALE_THRESHOLD_MS;

    // Sync uniquement si les prix sont périmés — évite les appels inutiles
    // quand l'utilisateur navigue entre pages sans quitter le site.
    if (isStale) syncPrices(undefined, false);

    return () => { abortRef.current?.abort(); clearTimeout(cooldownTimerRef.current); };
  }, [syncPrices]);

  // ── Actions ───────────────────────────────────────────────────────────────
  const handleAdd = useCallback((e) => {
    e.preventDefault();
    const addedQty = toNum(newAsset.qty);
    if (addedQty <= 0) return;
    const addedPru     = toNum(newAsset.avgPrice);
    const customPrice  = toNum(newAsset.customPrice);
    const platformName = newAsset.platform.trim() || 'Autre';
    const template     = KNOWN_ASSETS.find(a => a.apiId === newAsset.apiId) ?? KNOWN_ASSETS[0];
    const isManual     = template.apiId.startsWith('manual');
    const current      = assetsRef.current;
    const existingIdx  = current.findIndex(a => a.short === template.short && a.platform === platformName);

    let updated;
    if (existingIdx >= 0) {
      const ex = current[existingIdx], oldQty = toNum(ex.qty), oldPru = toNum(ex.avgPrice);
      const newQty = oldQty + addedQty;
      const newPru = newQty > 0 ? (oldQty * oldPru + addedQty * addedPru) / newQty : 0;
      updated = current.map((a, i) => i === existingIdx
        ? { ...a, qty: newQty, avgPrice: parseFloat(newPru.toFixed(4)), price: isManual ? customPrice : a.price }
        : a);
      toast.success(`${template.name} renforcé (+${addedQty} unités)`);
    } else {
      updated = [...current, {
        id: Date.now() + Math.random(), name: template.name, short: template.short,
        qty: addedQty, avgPrice: addedPru,
        price: isManual ? customPrice : addedPru,
        type: template.type,
        apiId: isManual ? null : template.apiId,
        platform: platformName,
        ticker: newAsset.ticker.trim() || null,  // null sérialisé en JSON
      }];
      toast.success(`${template.name} ajouté au portefeuille`);
    }
    setAssets(updated);
    // Fonctionnalité 1 — Enregistrement après setAssets pour garantir la cohérence
    // (si setAssets échoue, la transaction n'est pas créée)
    const transaction = {
      id:         Date.now(),
      assetShort: template.short,
      assetName:  template.name,
      type:       'buy',
      qty:        addedQty,
      price:      addedPru,
      total:      parseFloat((addedQty * addedPru).toFixed(2)),
      date:       new Date().toISOString().slice(0, 10),
      platform:   platformName,
    };
    setTransactions(prev => [transaction, ...prev].slice(0, 200));
    setIsAdding(false);
    setNewAsset({ apiId: 'bitcoin', qty: '', avgPrice: '', customPrice: '', platform: '', ticker: '' });
    if (!isManual) syncPrices(updated, false);
  }, [syncPrices, setAssets, setTransactions, newAsset]); // newAsset requis : sans lui, closure stale

  const closeDropdown = useCallback(() => { setIsDropdownOpen(false); setDropdownSearch(''); }, []);

  // Fonctionnalité 4 édition inline étendue
  const startEditAsset = useCallback((asset) => {
    setEditingAssetId(asset.id);
    setEditData({
      qty:        String(asset.qty),
      avgPrice:   String(asset.avgPrice),
      price:      String(asset.price),
      platform:   asset.platform ?? '',
      ticker:     asset.ticker ?? '',       // Fonctionnalité 6
      yieldAnnual: String(asset.yieldAnnual ?? ''), // Fonctionnalité 3
      alertHigh:  String(asset.alertHigh ?? ''),    // Fonctionnalité 2
      alertLow:   String(asset.alertLow ?? ''),     // Fonctionnalité 2
      memo:       asset.memo ?? '',                 // Fonctionnalité 7
    });
    setConfirmDeleteId(null);
  }, []);

  const saveEditAsset = useCallback((asset) => {
    if (!editData) return;
    setAssets(prev => prev.map(a => a.id === asset.id ? {
      ...a,
      qty:         toNum(editData.qty),
      avgPrice:    toNum(editData.avgPrice),
      price:       (!asset.apiId || asset.apiId.startsWith('manual')) ? toNum(editData.price) : a.price,
      platform:    editData.platform.trim() || a.platform || 'Autre',
      ticker:      editData.ticker.trim() || null,  // null sérialisé en JSON, undefined non
      yieldAnnual: editData.yieldAnnual ? toNum(editData.yieldAnnual) : null,
      alertHigh:   editData.alertHigh   ? toNum(editData.alertHigh)   : null,
      alertLow:    editData.alertLow    ? toNum(editData.alertLow)    : null,
      memo:        editData.memo.trim() || null,
    } : a));
    setEditingAssetId(null);
    setEditData(null);
    toast.success(`${asset.name} mis à jour`);
  }, [editData, setAssets]);

  const cancelEdit = useCallback(() => { setEditingAssetId(null); setEditData(null); }, []);

  const deleteAsset = useCallback((id) => {
    const asset = assetsRef.current.find(a => a.id === id);
    setAssets(prev => prev.filter(a => a.id !== id));
    setConfirmDeleteId(null);
    if (asset) toast.success(`${asset.name} supprimé`);
  }, [setAssets]);

  const deleteTransaction = useCallback((id) => {
    const tx = transactions.find(t => t.id === id);
    setTransactions(prev => prev.filter(t => t.id !== id));
    toast.success(tx ? `Transaction ${tx.assetName} supprimée` : 'Transaction supprimée');
  }, [transactions, setTransactions]);

  // Fonctionnalité 3 — Injection revenus passifs dans Revenus.jsx
  const injectPassiveIncome = useCallback(() => {
    if (monthlyPassiveIncome <= 0) {
      toast.warning('Aucun rendement configuré. Renseignez un taux annuel (%) sur vos actifs en les éditant.');
      return;
    }
    setRevenus(prev => {
      const entry = {
        id:      'patrimoine_yield_auto',
        name:    'Revenus patrimoniaux (auto)',
        amount:  parseFloat(monthlyPassiveIncome.toFixed(2)),
        freq:    'monthly',
        cat:     'passif',
        addedAt: Date.now(),
      };
      const idx = prev.findIndex(r => r.id === 'patrimoine_yield_auto');
      return idx >= 0 ? prev.map(r => r.id === 'patrimoine_yield_auto' ? entry : r) : [...prev, entry];
    });
    toast.success(`Revenus patrimoniaux mis à jour : +${formatPrice(monthlyPassiveIncome)} €/mois`);
  }, [monthlyPassiveIncome, setRevenus]);

  const exportCSV = useCallback(() => {
    const header = ['Nom','Ticker','Type','Quantité','PRU (€)','Prix (€)','Valeur (€)','P&L (€)','Perf (%)','Rendement (%)','Plateforme','Alerte haute','Alerte basse'];
    const rows   = assetsRef.current.map(a => {
      const qty = toNum(a.qty), pru = toNum(a.avgPrice), price = toNum(a.price);
      const val  = qty * price;
      const pnl  = val - qty * pru;
      const perf = pru > 0 ? (((price - pru) / pru) * 100).toFixed(2) : 'N/A';
      return [a.name, a.ticker ?? a.short, a.type, qty, pru, price, val.toFixed(2), pnl.toFixed(2), perf, a.yieldAnnual ?? '', a.platform ?? '', a.alertHigh ?? '', a.alertLow ?? ''];
    });
    downloadCSV(`patrimoine_${new Date().toISOString().slice(0, 10)}.csv`, header, rows);
    toast.success('Export CSV téléchargé');
  }, []);

  // ─────────────────────────────────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className={`bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-800 flex flex-col relative overflow-hidden transition-all duration-500 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>

      {/* ── Header ── */}
      <div className="flex justify-between items-start mb-6 z-10 relative">
        <div>
          <h3 className="flex items-center gap-2 text-slate-800 dark:text-slate-200 font-bold text-lg">
            <Building2 size={20} className="text-blue-500 dark:text-blue-400" /> Patrimoine
          </h3>
          <p className="text-sm text-slate-400 dark:text-slate-500 font-medium mt-0.5">Valorisation en temps réel</p>
        </div>
        <div className="flex items-center gap-1">
          {/* Fonctionnalité 3 — bouton injection revenus passifs */}
          {monthlyPassiveIncome > 0 && (
            <button type="button" onClick={injectPassiveIncome}
              title={`Injecter ${formatPrice(monthlyPassiveIncome)} €/mois dans Revenus`}
              className="flex items-center gap-1 px-2 py-1.5 rounded-lg text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 transition-colors cursor-pointer mr-1">
              <Zap size={11} /> +{formatPrice(monthlyPassiveIncome)} €/m
            </button>
          )}
          {relativeTime && !syncCooldown && (
            <div className={`flex items-center gap-1.5 text-[10px] font-bold px-2 py-1 rounded-lg mr-1 ${syncError ? 'text-amber-500 bg-amber-50 dark:bg-amber-900/20' : 'text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-800'}`}>
              {/* #3 — dot de fraîcheur indiquant si les prix sont live, récents ou périmés */}
              <FreshnessDot timestamp={lastSync} size={6} />
              <Clock size={10} />{syncError ? 'Erreur — ' : ''}{relativeTime}
            </div>
          )}
          {/* #16 — Toggle vue liste ↔ treemap */}
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 rounded-lg p-0.5 mr-1">
            <button
              type="button"
              onClick={() => setAssetsViewMode('list')}
              aria-pressed={assetsViewMode === 'list'}
              title="Vue liste"
              className={`p-1.5 rounded-md transition-all cursor-pointer ${
                assetsViewMode === 'list'
                  ? 'bg-white dark:bg-slate-900 text-blue-500 shadow-sm'
                  : 'text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              <LayoutGrid size={13} />
            </button>
            <button
              type="button"
              onClick={() => setAssetsViewMode('treemap')}
              aria-pressed={assetsViewMode === 'treemap'}
              title="Vue treemap"
              className={`p-1.5 rounded-md transition-all cursor-pointer ${
                assetsViewMode === 'treemap'
                  ? 'bg-white dark:bg-slate-900 text-blue-500 shadow-sm'
                  : 'text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              <Squircle size={13} />
            </button>
          </div>
          {syncCooldown ? <CountdownArc remaining={cooldownRemaining} total={cooldownDuration} /> : (
            <button type="button" onClick={() => syncPrices(undefined)} disabled={isSyncing}
              className={`p-2 rounded-lg transition-colors cursor-pointer ${isSyncing ? 'animate-spin text-blue-500' : syncError ? 'text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/20' : 'text-slate-400 dark:text-slate-500 hover:text-blue-500 hover:bg-slate-50 dark:hover:bg-slate-800'}`}>
              <RefreshCw size={16} />
            </button>
          )}
          {/* Bouton historique → PatrimoineHistory */}
          {(transactions.length > 0 || true) && (
            <button type="button" onClick={() => setActiveView?.('timeline')}
              title="Historique & transactions"
              className="p-2 rounded-lg text-slate-400 dark:text-slate-500 hover:text-blue-500 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer">
              <BookOpen size={16} />
            </button>
          )}
          <button type="button" onClick={() => { setIsAdding(v => !v); setEditingAssetId(null); }}
            className={`p-2 rounded-lg transition-colors cursor-pointer ${isAdding ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500 hover:text-blue-500 hover:bg-slate-50 dark:hover:bg-slate-800'}`}>
            <Plus size={16} />
          </button>
          {assets.length > 0 && (
            <button type="button" onClick={exportCSV}
              className="p-2 rounded-lg text-slate-400 dark:text-slate-500 hover:text-emerald-500 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer">
              <Download size={16} />
            </button>
          )}
        </div>
      </div>

      {/* Empty state */}
      {assets.length === 0 && !isAdding && <EmptyState onAdd={() => setIsAdding(true)} mounted={mounted} />}

      {/* ── Formulaire d'ajout ── */}
      {isAdding && (
        <div className="bg-slate-50 dark:bg-slate-800/50 p-5 rounded-2xl border border-blue-100 dark:border-blue-900/30 shadow-inner mb-6 relative overflow-visible animate-in slide-in-from-top-2 duration-200">
          <div className="absolute top-0 left-0 w-1.5 h-full bg-blue-500 rounded-l-2xl" />
          <form onSubmit={handleAdd} className="flex flex-col gap-3 relative z-10">
            {/* Dropdown filtrable */}
            <div className="relative z-50">
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Actif à Ajouter / Renforcer</label>
              <button type="button" onClick={() => setIsDropdownOpen(v => !v)}
                className={`w-full p-3 bg-white dark:bg-slate-900 border rounded-xl text-sm font-bold flex justify-between items-center transition-all ${isDropdownOpen ? 'border-blue-400 ring-4 ring-blue-500/10' : 'border-slate-200 dark:border-slate-700 hover:border-blue-300'}`}>
                <span className="text-slate-700 dark:text-slate-300">{selectedTemplate.name} <span className="text-slate-400 font-medium ml-1">({selectedTemplate.short})</span></span>
                <ChevronDown size={16} className={`text-blue-500 transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`} />
              </button>
              {isDropdownOpen && (
                <>
                  <div className="fixed inset-0 z-40 cursor-pointer" onClick={closeDropdown} />
                  <div className="absolute z-50 top-[calc(100%+8px)] left-0 w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-100">
                    <div className="sticky top-0 z-10 p-2 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border-b border-slate-100 dark:border-slate-800">
                      <div className="relative">
                        <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input autoFocus type="text" placeholder="Nom ou ticker…" value={dropdownSearch}
                          onChange={e => setDropdownSearch(e.target.value)}
                          className="w-full pl-8 pr-3 py-1.5 text-xs font-bold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg outline-none focus:border-blue-400 placeholder:text-slate-400 text-slate-700 dark:text-slate-300" />
                        {dropdownSearch && <button type="button" onClick={() => setDropdownSearch('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer"><X size={11} /></button>}
                      </div>
                    </div>
                    <div className="max-h-64 overflow-y-auto">
                      {DROPDOWN_ORDER.map(type => {
                        const typeAssets = filteredDropdownAssets.filter(a => a.type === type);
                        if (!typeAssets.length) return null;
                        const info = getTypeColors(type);
                        return (
                          <div key={type}>
                            <div className="sticky top-0 bg-slate-100/95 dark:bg-slate-800/95 backdrop-blur-sm px-3 py-1.5 text-[10px] font-bold text-slate-500 uppercase tracking-widest border-y border-slate-200 dark:border-slate-700 z-10 flex items-center gap-1.5">
                              <div className={`w-1.5 h-1.5 rounded-full ${info.bar}`} />{info.label}
                            </div>
                            {typeAssets.map(a => (
                              <button key={a.apiId} type="button" onClick={() => { setNewAsset(n => ({ ...n, apiId: a.apiId })); closeDropdown(); }}
                                className={`w-full p-3 text-sm font-bold text-left flex justify-between items-center transition-colors ${newAsset.apiId === a.apiId ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/80'}`}>
                                <span>{a.name}</span>
                                <span className={`text-[10px] px-2 py-1 rounded-md ${info.bg} ${info.text}`}>{a.short}</span>
                              </button>
                            ))}
                          </div>
                        );
                      })}
                      {filteredDropdownAssets.length === 0 && <div className="py-8 text-center text-sm text-slate-400 font-bold">Aucun actif trouvé</div>}
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="flex gap-2">
              <div className="flex-1">
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Plateforme</label>
                <input type="text" placeholder="Kraken, Trade Republic…" value={newAsset.platform}
                  onChange={e => setNewAsset(n => ({ ...n, platform: e.target.value }))}
                  className="w-full p-3 bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder:text-slate-400 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-bold outline-none focus:border-blue-400 transition-all" />
              </div>
              {/* Fonctionnalité 6 — Ticker Yahoo Finance pour non-crypto */}
              {STOCK_TYPES.includes(selectedTemplate.type) && (
                <div className="flex-1">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Ticker Yahoo Finance</label>
                  <input type="text" placeholder="ex: CW8.PA, AAPL, GC=F" value={newAsset.ticker}
                    onChange={e => setNewAsset(n => ({ ...n, ticker: e.target.value }))}
                    className="w-full p-3 bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder:text-slate-400 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-bold outline-none focus:border-blue-400 transition-all" />
                </div>
              )}
            </div>

            <div className="flex gap-2">
              <div className="flex-1">
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Nouveau lot</label>
                <input type="text" inputMode="decimal" placeholder="Qté" value={newAsset.qty}
                  onChange={e => setNewAsset(n => ({ ...n, qty: e.target.value }))}
                  className="w-full p-3 bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder:text-slate-400 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-bold outline-none focus:border-blue-400 transition-all" />
              </div>
              <div className="flex-1">
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Prix d'Achat Unit.</label>
                <input type="text" inputMode="decimal" placeholder="€" value={newAsset.avgPrice}
                  onChange={e => setNewAsset(n => ({ ...n, avgPrice: e.target.value }))}
                  className="w-full p-3 bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder:text-slate-400 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-bold outline-none focus:border-blue-400 transition-all" />
              </div>
            </div>

            {selectedTemplate.apiId.startsWith('manual') && (
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Prix Actuel Marché</label>
                <input type="text" inputMode="decimal" placeholder="Prix de valorisation (€)" value={newAsset.customPrice}
                  onChange={e => setNewAsset(n => ({ ...n, customPrice: e.target.value }))}
                  className="w-full p-3 bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder:text-slate-400 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-bold outline-none focus:border-blue-400 transition-all" />
              </div>
            )}
            <div className="flex gap-2 mt-1">
              <button type="button" onClick={() => setIsAdding(false)} className="flex-1 py-3 rounded-xl text-xs font-bold text-slate-500 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer">Annuler</button>
              <button type="submit" disabled={!newAsset.qty || toNum(newAsset.qty) <= 0}
                className="flex-2 py-3 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700 active:scale-[0.98] shadow-md shadow-blue-200 dark:shadow-none transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer">
                Valider Transaction
              </button>
            </div>
          </form>
        </div>
      )}

      {assets.length > 0 && (
        <>
          {/* Chart */}
          {hasEnoughData ? (
            <div style={{ width: "100%", height: 128, marginLeft: -8 }} className="mb-0 z-0">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="#3B82F6" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="name" hide />
                  <YAxis hide domain={[
                    dataMin => Math.floor(dataMin * 0.90),
                    dataMax => Math.ceil(dataMax * 1.05),
                  ]} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#1e293b', borderRadius: '8px', border: 'none', color: '#fff', fontSize: '11px', fontWeight: 'bold' }}
                    formatter={(v, name) => [`${formatPrice(v)} €`, name === 'value' ? 'Patrimoine net' : "Coût investissements"]}
                    labelStyle={{ display: 'none' }}
                  />
                  <Area type="linear" dataKey="cost" stroke="#94a3b8" strokeWidth={1.5} strokeDasharray="4 3" fill="transparent" fillOpacity={0} dot={false} activeDot={false} />
                  <Area type="monotone" dataKey="value" stroke="#3B82F6" strokeWidth={2.5} fillOpacity={1} fill="url(#colorValue)" dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-28 w-full mb-2 flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-800/30 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700">
              <TrendingUp size={18} className="text-slate-300 dark:text-slate-600 mb-1.5" />
              <p className="text-[11px] font-bold text-slate-400 dark:text-slate-500">{snapshotsCount === 0 ? 'Aucune donnée historique' : `Encore ${2 - snapshotsCount} mois pour la courbe`}</p>
            </div>
          )}

          {/* Total + P&L */}
          <div className="flex justify-between items-end mb-5 px-1 mt-2">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">TOTAL ACTIFS</span>
              <div className="text-3xl font-bold text-slate-900 dark:text-white tracking-tight">{formatPrice(totalInvest)} €</div>
              {totalCost > 0 && (
                <div className="flex items-center gap-2 mt-1">
                  <span className={`text-sm font-black ${totalPnL >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                    {totalPnL >= 0 ? '+' : ''}{formatPrice(totalPnL)} €
                  </span>
                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${totalPnL >= 0 ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400' : 'bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400'}`}>
                    {totalPnL >= 0 ? '+' : ''}{totalPnLPct.toFixed(1)}%
                  </span>
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">P&L latent</span>
                </div>
              )}
            </div>
            {realPerfPct !== null ? (
              <div className={`flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-lg ${realPerfPct >= 0 ? 'text-emerald-500 bg-emerald-50 dark:bg-emerald-900/20' : 'text-rose-500 bg-rose-50 dark:bg-rose-900/20'}`}>
                {realPerfPct >= 0 ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
                {realPerfPct > 0 ? '+' : ''}{realPerfPct.toFixed(1)}%
                <span className="text-[9px] opacity-60 font-normal ml-1">snapshot</span>
              </div>
            ) : <div className="text-[10px] text-slate-400 italic">En attente</div>}
          </div>

          {/* Filtres plateformes */}
          {platforms.length > 1 && (
            <div className="flex items-center gap-2 mb-5 overflow-x-auto pb-1.5 border-b border-slate-100 dark:border-slate-800">
              <Filter size={13} className="text-slate-400 shrink-0" />
              {platforms.map(plat => (
                <button key={plat} type="button" onClick={() => setActivePlatformFilter(plat)}
                  className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${activePlatformFilter === plat ? 'bg-blue-600 text-white border-blue-600' : 'bg-white dark:bg-slate-900 text-slate-500 border-slate-200 dark:border-slate-700 hover:bg-slate-50'}`}>
                  {plat}
                </button>
              ))}
            </div>
          )}

          {/* Fonctionnalité 8 + 4 — Risk gauge & Fiscal (2 colonnes) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
            <RiskGauge score={riskScore} />
            <FiscalPanel totalPnL={totalPnL} totalInvest={totalInvest} perAsset={fiscalEstimate.perAsset} />
          </div>

          {/* Diversification + concentration */}
          <div className="mb-4">
            <div className="flex items-center justify-between mb-2.5">
              <div className="text-[9px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">DIVERSIFICATION</div>
              {hasConcentrationIssue && (
                <div className="flex items-center gap-1 text-[9px] font-bold text-amber-500">
                  <AlertTriangle size={11} /> Concentration élevée
                </div>
              )}
            </div>
            <div className={`flex h-3 w-full rounded-full overflow-hidden mb-3 ${hasConcentrationIssue ? 'bg-amber-100 dark:bg-amber-900/20' : 'bg-slate-100 dark:bg-slate-800'}`}>
              {pcts.realestate > 0 && <div style={{ width: `${pcts.realestate}%` }} className="bg-indigo-500 transition-all duration-500" />}
              {pcts.stock      > 0 && <div style={{ width: `${pcts.stock}%`      }} className="bg-blue-500   transition-all duration-500" />}
              {pcts.crypto     > 0 && <div style={{ width: `${pcts.crypto}%`     }} className="bg-orange-500 transition-all duration-500" />}
              {pcts.commodity  > 0 && <div style={{ width: `${pcts.commodity}%`  }} className="bg-yellow-500 transition-all duration-500" />}
              {pcts.other      > 0 && <div style={{ width: `${pcts.other}%`      }} className="bg-slate-400  transition-all duration-500" />}
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[10px] font-bold text-slate-600 dark:text-slate-400">
              {pcts.realestate > 0 && <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-indigo-500 inline-block" /> Immo {pcts.realestate.toFixed(0)}%</span>}
              {pcts.stock      > 0 && <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-blue-500   inline-block" /> Actions {pcts.stock.toFixed(0)}%</span>}
              {pcts.crypto     > 0 && <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-orange-500 inline-block" /> Crypto {pcts.crypto.toFixed(0)}%</span>}
              {pcts.commodity  > 0 && <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-yellow-500 inline-block" /> Or {pcts.commodity.toFixed(0)}%</span>}
              {pcts.other      > 0 && <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-slate-400  inline-block" /> Divers {pcts.other.toFixed(0)}%</span>}
            </div>
          </div>

          {/* Fonctionnalité 5 — Allocation cible (feature avancée) */}
          {advancedFeatures?.financePatrimoine !== false && (
            <div className="mb-5">
              <AllocationPanel pcts={pcts} targets={targets} setTargets={setTargets} totalInvest={totalInvest} />
            </div>
          )}

          {/* Skeleton */}
          {isSyncing && isFirstSync && (
            <div className="space-y-3 animate-pulse mb-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-slate-100 dark:bg-slate-800/50">
                  <div className="w-11 h-11 rounded-xl bg-slate-200 dark:bg-slate-700 shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 bg-slate-200 dark:bg-slate-700 rounded-full w-1/3" />
                    <div className="h-2.5 bg-slate-200 dark:bg-slate-700 rounded-full w-1/2" />
                  </div>
                  <div className="space-y-2">
                    <div className="h-3 bg-slate-200 dark:bg-slate-700 rounded-full w-16" />
                    <div className="h-2 bg-slate-200 dark:bg-slate-700 rounded-full w-10 ml-auto" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* #16 — Vue treemap alternative (rendue à la place de la liste) */}
          {assetsViewMode === 'treemap' && assets.length > 0 && (
            <div className="animate-in fade-in duration-300">
              <PatrimoineTreemap assets={assets} />
            </div>
          )}

          {/* Liste des actifs */}
          <div className={`space-y-6 overflow-y-auto max-h-[600px] pr-1 z-0 transition-opacity duration-300 ${isSyncing && isFirstSync ? 'opacity-0 pointer-events-none absolute' : 'opacity-100'} ${assetsViewMode === 'treemap' ? 'hidden' : ''}`}>

            {/* Tri */}
            <div className="flex items-center gap-1.5 pb-3 border-b border-slate-100 dark:border-slate-800">
              <ArrowDownUp size={12} className="text-slate-400 shrink-0" />
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mr-1">Tri</span>
              {SORT_OPTIONS.map(opt => (
                <button key={opt.id} type="button" onClick={() => setSortBy(opt.id)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${sortBy === opt.id ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'}`}>
                  {opt.label}
                </button>
              ))}
            </div>

            {DISPLAY_ORDER.map(type => {
              const typeAssets = groupedAssets[type];
              if (!typeAssets?.length) return null;
              const info  = getTypeColors(type);
              const stats = groupStats[type];
              return (
                <div key={type} className="animate-in fade-in duration-300">
                  <div className="flex justify-between items-end mb-3 px-1 border-b border-slate-100 dark:border-slate-800 pb-2">
                    <h4 className={`text-xs font-bold uppercase tracking-wider flex items-center gap-2 ${info.text}`}>
                      <span className={`w-2 h-2 rounded-full ${info.bar} inline-block`} />{info.label}
                    </h4>
                    <div className="flex items-center gap-3">
                      {stats?.cost > 0 && (
                        <span className={`text-[10px] font-bold ${stats.pnl >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                          {stats.pnl >= 0 ? '+' : ''}{formatPrice(stats.pnl)} € ({stats.pnlPct >= 0 ? '+' : ''}{stats.pnlPct.toFixed(1)}%)
                        </span>
                      )}
                      <span className="text-[10px] font-bold text-slate-400">{formatPrice(stats?.value ?? 0)} €</span>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {sortAssets(typeAssets, sortBy).map((asset, i) => {
                      const safeQty   = toNum(asset.qty);
                      const safePru   = toNum(asset.avgPrice);
                      const safePrice = toNum(asset.price);
                      const totalVal  = safeQty * safePrice;
                      const pnlAmt    = totalVal - safeQty * safePru;
                      const perfPct   = safePru > 0 ? ((safePrice - safePru) / safePru) * 100 : 0;
                      const style     = getTypeColors(asset.type);
                      const isEditing = editingAssetId === asset.id;
                      const isManual  = !asset.apiId || asset.apiId.startsWith('manual');
                      const alert     = concentrationAlerts[asset.id];

                      return (
                        <div key={asset.id} style={{ animationDelay: `${i * 40}ms` }}
                          className={`rounded-2xl border transition-all animate-in fade-in slide-in-from-bottom-1 [animation-fill-mode:both] ${
                            alert
                              ? alert.level === 'danger'
                                ? 'border-red-200 dark:border-red-800/40 bg-red-50/40 dark:bg-red-900/10'
                                : 'border-amber-200 dark:border-amber-800/40 bg-amber-50/30 dark:bg-amber-900/10'
                              : 'border-slate-100 dark:border-slate-800/60 bg-slate-50/50 dark:bg-slate-800/30 hover:bg-white dark:hover:bg-slate-800 hover:border-blue-200 dark:hover:border-slate-700 hover:-translate-y-px hover:shadow-sm'
                          } group`}>

                          {isEditing ? (
                            /* Formulaire d'édition inline étendu */
                            <div className="p-4 space-y-3">
                              <div className="flex items-center gap-3 mb-1">
                                <div className={`w-9 h-9 rounded-xl border flex items-center justify-center font-bold text-[10px] shadow-sm shrink-0 ${style.bg} ${style.text} ${style.border}`}>{asset.short}</div>
                                <span className="font-bold text-sm text-slate-800 dark:text-slate-200">{asset.name}</span>
                                <div className="ml-auto flex gap-1.5">
                                  <button type="button" onClick={() => saveEditAsset(asset)}
                                    className="flex items-center gap-1 px-3 py-1.5 bg-emerald-500 text-white rounded-lg text-[10px] font-bold hover:bg-emerald-600 cursor-pointer">
                                    <Check size={12} /> Sauvegarder
                                  </button>
                                  <button type="button" onClick={cancelEdit}
                                    className="px-2.5 py-1.5 bg-slate-100 dark:bg-slate-800 text-slate-500 rounded-lg text-[10px] font-bold cursor-pointer">
                                    <X size={12} />
                                  </button>
                                </div>
                              </div>

                              {/* Champs de base */}
                              <div className="flex flex-wrap gap-2">
                                <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5">
                                  <input type="text" inputMode="decimal" value={editData.qty}
                                    onChange={e => setEditData(d => ({ ...d, qty: e.target.value }))}
                                    onKeyDown={e => { if (e.key === 'Enter') saveEditAsset(asset); if (e.key === 'Escape') cancelEdit(); }}
                                    className="w-16 text-xs font-bold text-blue-600 dark:text-blue-400 outline-none text-right bg-transparent" />
                                  <span className="text-[9px] text-slate-400 font-bold uppercase">unités</span>
                                </div>
                                <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5">
                                  <input type="text" inputMode="decimal" value={editData.avgPrice}
                                    onChange={e => setEditData(d => ({ ...d, avgPrice: e.target.value }))}
                                    onKeyDown={e => { if (e.key === 'Enter') saveEditAsset(asset); if (e.key === 'Escape') cancelEdit(); }}
                                    className="w-20 text-xs font-bold text-emerald-600 dark:text-emerald-400 outline-none text-right bg-transparent" />
                                  <span className="text-[9px] text-slate-400 font-bold uppercase">PRU €</span>
                                </div>
                                {isManual && (
                                  <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5">
                                    <input type="text" inputMode="decimal" value={editData.price}
                                      onChange={e => setEditData(d => ({ ...d, price: e.target.value }))}
                                      className="w-20 text-xs font-bold text-purple-600 dark:text-purple-400 outline-none text-right bg-transparent" />
                                    <span className="text-[9px] text-slate-400 font-bold uppercase">prix €</span>
                                  </div>
                                )}
                                <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 flex-1 min-w-[120px]">
                                  <input type="text" value={editData.platform}
                                    onChange={e => setEditData(d => ({ ...d, platform: e.target.value }))}
                                    placeholder="Plateforme"
                                    className="flex-1 text-xs font-bold text-slate-600 dark:text-slate-300 outline-none bg-transparent placeholder:text-slate-400" />
                                  <MapPin size={10} className="text-slate-300 shrink-0" />
                                </div>
                              </div>

                              {/* Fonctionnalité 6 — Ticker Yahoo Finance */}
                              {STOCK_TYPES.includes(asset.type) && (
                                <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5">
                                  <BarChart2 size={10} className="text-slate-400 shrink-0" />
                                  <input type="text" value={editData.ticker}
                                    onChange={e => setEditData(d => ({ ...d, ticker: e.target.value }))}
                                    placeholder="Ticker Yahoo Finance (ex: CW8.PA)"
                                    className="flex-1 text-xs font-bold text-slate-600 dark:text-slate-300 outline-none bg-transparent placeholder:text-slate-400" />
                                </div>
                              )}

                              {/* Fonctionnalité 3 — Rendement annuel */}
                              <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800/40 rounded-lg px-2.5 py-1.5">
                                <Zap size={10} className="text-emerald-500 shrink-0" />
                                <input type="text" inputMode="decimal" value={editData.yieldAnnual}
                                  onChange={e => setEditData(d => ({ ...d, yieldAnnual: e.target.value }))}
                                  placeholder="Rendement annuel % (dividendes, loyers, intérêts…)"
                                  className="flex-1 text-xs font-bold text-emerald-600 dark:text-emerald-400 outline-none bg-transparent placeholder:text-slate-400" />
                                <span className="text-[9px] text-slate-400 font-bold shrink-0">%/an</span>
                              </div>

                              {/* Fonctionnalité 2 — Alertes de prix */}
                              <div className="flex gap-2">
                                <div className="flex-1 flex items-center gap-1.5 bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800/40 rounded-lg px-2.5 py-1.5">
                                  <Bell size={10} className="text-emerald-500 shrink-0" />
                                  <input type="text" inputMode="decimal" value={editData.alertHigh}
                                    onChange={e => setEditData(d => ({ ...d, alertHigh: e.target.value }))}
                                    placeholder="Alerte haute (€)"
                                    className="flex-1 text-xs font-bold text-emerald-600 dark:text-emerald-400 outline-none bg-transparent placeholder:text-slate-400" />
                                </div>
                                <div className="flex-1 flex items-center gap-1.5 bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800/40 rounded-lg px-2.5 py-1.5">
                                  <Bell size={10} className="text-rose-500 shrink-0" />
                                  <input type="text" inputMode="decimal" value={editData.alertLow}
                                    onChange={e => setEditData(d => ({ ...d, alertLow: e.target.value }))}
                                    placeholder="Alerte basse (€)"
                                    className="flex-1 text-xs font-bold text-rose-600 dark:text-rose-400 outline-none bg-transparent placeholder:text-slate-400" />
                                </div>
                              </div>

                              {/* Fonctionnalité 7 — Mémo / thèse d'investissement */}
                              <div className="flex items-start gap-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5">
                                <FileText size={10} className="text-slate-400 mt-0.5 shrink-0" />
                                <textarea value={editData.memo}
                                  onChange={e => setEditData(d => ({ ...d, memo: e.target.value }))}
                                  placeholder="Thèse d'investissement, objectifs, notes…"
                                  rows={2}
                                  className="flex-1 text-xs font-bold text-slate-600 dark:text-slate-300 outline-none bg-transparent placeholder:text-slate-400 resize-none" />
                              </div>
                            </div>
                          ) : (
                            /* Affichage normal */
                            <div className="flex justify-between items-center p-3.5 cursor-pointer">
                              <div className="flex items-center gap-3 min-w-0">
                                <div className={`w-11 h-11 rounded-xl border flex items-center justify-center font-bold text-[11px] shadow-sm shrink-0 ${style.bg} ${style.text} ${style.border}`}>{asset.short}</div>
                                <div className="min-w-0">
                                  <div className="font-bold text-sm text-slate-800 dark:text-slate-200 flex items-center gap-1.5 flex-wrap">
                                    {asset.name}
                                    {!isManual && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" title="Prix en temps réel" />}
                                    {asset.ticker && <span className="text-[9px] font-bold px-1 py-0.5 bg-blue-50 dark:bg-blue-900/20 text-blue-500 rounded shrink-0">{asset.ticker}</span>}
                                    {/* Fonctionnalité 5 — badge concentration */}
                                    {alert && (
                                      <span className={`text-[8px] font-black px-1.5 py-0.5 rounded-full flex items-center gap-0.5 shrink-0 ${alert.level === 'danger' ? 'bg-red-100 dark:bg-red-900/30 text-red-600' : 'bg-amber-100 dark:bg-amber-900/30 text-amber-600'}`}>
                                        <AlertTriangle size={8} /> {alert.pct.toFixed(0)}%
                                      </span>
                                    )}
                                    {/* Fonctionnalité 3 — badge rendement */}
                                    {asset.yieldAnnual && toNum(asset.yieldAnnual) > 0 && (
                                      <span className="text-[8px] font-black px-1.5 py-0.5 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-full shrink-0">
                                        {toNum(asset.yieldAnnual)}% /an
                                      </span>
                                    )}
                                    {/* Fonctionnalité 2 — indicateurs d'alertes actives */}
                                    {(asset.alertHigh || asset.alertLow) && (
                                      <span className="text-[8px] font-black px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-500 rounded-full flex items-center gap-0.5 shrink-0">
                                        <Bell size={7} /> alerte
                                      </span>
                                    )}
                                  </div>
                                  {asset.platform && (
                                    <div className="flex items-center gap-1 text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">
                                      <MapPin size={9} />{asset.platform}
                                    </div>
                                  )}
                                  {/* Fonctionnalité 7 — mémo en aperçu */}
                                  {asset.memo && (
                                    <div className="text-[9px] text-slate-400 dark:text-slate-500 italic mt-0.5 truncate max-w-[200px]" title={asset.memo}>
                                      {asset.memo}
                                    </div>
                                  )}
                                  <div className="text-[10px] text-slate-400 dark:text-slate-500 font-bold mt-0.5">
                                    {safeQty} · PRU {formatPrice(safePru)} €
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                <div className="text-right">
                                  <div className="font-bold text-sm text-slate-900 dark:text-white">{formatPrice(totalVal)} €</div>
                                  <div className="flex items-center justify-end gap-1.5 mt-0.5">
                                    <span className="text-[10px] font-bold text-slate-400">{formatPrice(safePrice)} €</span>
                                    {safePru > 0 && <span className={`text-[10px] font-bold ${perfPct >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>{perfPct > 0 ? '+' : ''}{perfPct.toFixed(2)}%</span>}
                                  </div>
                                  {safePru > 0 && <div className={`text-[9px] font-bold mt-0.5 ${pnlAmt >= 0 ? 'text-emerald-500/70' : 'text-rose-500/70'}`}>{pnlAmt >= 0 ? '+' : ''}{formatPrice(pnlAmt)} €</div>}
                                </div>

                                <div className="flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <button type="button" onClick={() => startEditAsset(asset)}
                                    className="p-1.5 rounded-lg text-slate-400 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors cursor-pointer">
                                    <Pencil size={13} />
                                  </button>
                                  {confirmDeleteId === asset.id ? (
                                    <div className="flex gap-0.5">
                                      <button type="button" onClick={() => deleteAsset(asset.id)} className="p-1.5 bg-red-500 text-white rounded-lg cursor-pointer"><Check size={11} /></button>
                                      <button type="button" onClick={() => setConfirmDeleteId(null)} className="p-1.5 bg-slate-100 dark:bg-slate-800 text-slate-500 rounded-lg cursor-pointer"><X size={11} /></button>
                                    </div>
                                  ) : (
                                    <button type="button" onClick={() => setConfirmDeleteId(asset.id)}
                                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors cursor-pointer">
                                      <Trash2 size={13} />
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Légende chart */}
          {hasEnoughData && (
            <div className="flex items-center gap-4 mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 text-[9px] font-bold text-slate-400 uppercase tracking-widest">
              <span className="flex items-center gap-1.5"><span className="w-6 h-0.5 bg-blue-500 rounded-full inline-block" /> Valeur</span>
              <span className="flex items-center gap-1.5"><span className="w-4 border-t-2 border-dashed border-slate-400 inline-block" /><span className="w-2 border-t-2 border-dashed border-slate-400 inline-block" /> Coût investissements</span>
            </div>
          )}

          {/* Fonctionnalité 1 — Historique des transactions */}
          <TransactionHistory transactions={transactions} onDelete={deleteTransaction} />
        </>
      )}
    </div>
  );
};

export default Patrimoine;
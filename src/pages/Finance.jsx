import React, { useEffect, useRef, useState, useCallback, useMemo, memo } from 'react';
import {
  Wallet, RotateCw, LayoutDashboard, Activity, ArrowUpRight, ArrowDownRight, Minus,
  Building2, Landmark, ChevronDown, ChevronLeft,
  TrendingUp, TrendingDown, Heart, Lightbulb, Plus, Scale, Info, Sparkles, X,
  Eye, EyeOff,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { BalanceVisibilityContext } from '../context/BalanceVisibilityContext';

import { formatPrice }       from '../lib/helpers';
import { formatSmart, formatSmartWithSub } from '../lib/formatters';
import { computeHealthScore, scoreColor, scoreBg, scoreLabel } from '../lib/financialHealth';
import { generateFinanceAlerts, SEVERITY_STYLES } from '../lib/financeAlerts';
// #1, #5, #6, #11, #29 — nouvelles primitives UI réutilisables
import Money        from '../components/ui/Money';
import Tooltip      from '../components/ui/Tooltip';
import Skeleton     from '../components/ui/Skeleton';
import Liquidites            from '../components/finance/Liquidites';
import Patrimoine            from '../components/finance/Patrimoine';
import FinanceTimeline       from '../components/finance/FinanceTimeline';
import Charges               from '../components/finance/Charges';
import Revenus               from '../components/finance/Revenus';
import Comparatif            from '../components/finance/Comparatif';
import OnboardingWizard      from '../components/finance/OnboardingWizard';
import { useFinanceEngine }  from '../hooks/useFinanceEngine';
import FinanceResetModal     from '../components/finance/FinanceResetModal';
import useToast, { registerToast } from '../hooks/useToast';
import ToastContainer              from '../components/ui/ToastContainer';
import { STORAGE_KEYS } from '../constants/storageKeys';
import { monthKey }     from '../lib/finance';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { useModulePalette } from '../hooks/useModulePalette';
import { useCloudSyncedValue } from '../hooks/useCloudSyncedValue';
import { transactionsSync } from '../lib/financeCloudSync';

// ── Constantes stables hors composant ────────────────────────────────────────
// BUG CORRIGÉ 3 : VIEW_ORDER redéfini à chaque render → sorti du composant
// Clé localStorage pour les snapshots journaliers (max 365 jours)
const LS_DAILY_SNAP = STORAGE_KEYS.DAILY_SNAP;

const VIEW_ORDER = ['dashboard', 'timeline', 'cash', 'liquidites-history', 'assets', 'patrimoine-history', 'revenus', 'revenus-history', 'comparatif', 'charges', 'charges-history'];

// #18 — Timeline : 5e onglet qui remplace conceptuellement les 4 history.
// Les vues legacy restent accessibles pour compat, mais le bouton Historique
// du dashboard pointe désormais vers la timeline unifiée.
const TABS = [
  { id: 'dashboard', label: 'Bento Dashboard', icon: LayoutDashboard },
  { id: 'cash',      label: 'Liquidités',       icon: Landmark        },
  { id: 'assets',    label: 'Patrimoine',        icon: Building2       },
  { id: 'charges',   label: 'Budget',            icon: Scale           },
  { id: 'timeline',  label: 'Timeline',          icon: Activity        },
];

const BUDGET_VIEWS = ['charges', 'charges-history', 'revenus', 'revenus-history', 'comparatif'];
// Vues qui appartiennent à l'onglet "Patrimoine"
const ASSETS_VIEWS = ['assets', 'patrimoine-history'];
const CASH_VIEWS   = ['cash',   'liquidites-history'];

// ── BUG CORRIGÉ 1 : useCountUp sorti du composant + cleanup RAF ──────────────
// Avant : défini à l'intérieur de Finance → recréé à chaque render (violation
// Rules of Hooks) et le RAF n'était jamais annulé → fuite mémoire + setState
// sur composant démonté.
const useCountUp = (target, duration = 1200, active = true) => {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!active) {
      setValue(0);
      return;
    }
    let rafId;
    const start = performance.now();
    const tick = now => {
      const t = Math.min((now - start) / duration, 1);
      setValue(Math.round(target * (1 - Math.pow(1 - t, 4))));
      if (t < 1) rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    // Nettoyage : annule le RAF en cours si le composant démonte ou si les
    // dépendances changent avant la fin de l'animation.
    return () => cancelAnimationFrame(rafId);
  }, [target, active, duration]);
  return value;
};

// ── Sparkline mémoïsée ────────────────────────────────────────────────────────
const Sparkline = memo(({ data, width = 120, height = 36 }) => {
  if (!data || data.length < 2)
    return <span className="text-[10px] text-slate-400 italic">Données insuffisantes</span>;

  const vals = data.map(d => d.v);
  const min = Math.min(...vals), max = Math.max(...vals);
  const range = max - min || 1;
  const pts = vals.map((v, i) => {
    const x = (i / (vals.length - 1)) * width;
    const y = height - ((v - min) / range) * (height - 4) - 2;
    return `${x},${y}`;
  }).join(' ');

  // BUG CORRIGÉ 2 : le dernier point était parsé deux fois via deux appels
  // indépendants à .split(' ').pop().split(',') dans les attributs cx et cy.
  // On extrait le résultat une seule fois.
  const lastPt  = pts.split(' ').pop().split(',');
  const lastX   = lastPt[0];
  const lastY   = lastPt[1];
  const trend   = vals[vals.length - 1] >= vals[0];
  const color   = trend ? '#10b981' : '#f43f5e';

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} fill="none">
      <polyline
        points={pts}
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={lastX} cy={lastY} r="3" fill={color} />
    </svg>
  );
});
Sparkline.displayName = 'Sparkline';

// ── Insight actionnable ───────────────────────────────────────────────────────
const getInsight = (intelligence, setActiveView) => {
  const { chargesRatio, savingsRate, scoreDiversif, totalEngagements, estimatedIncome } = intelligence;

  if (chargesRatio > 0.6) {
    const excess = Math.round(totalEngagements - estimatedIncome * 0.4);
    return {
      text:     `Vos charges fixes représentent ${Math.round(chargesRatio * 100)}% de vos revenus estimés. Réduire de ${formatPrice(excess)} €/mois vous ferait gagner ~15 pts.`,
      action:   'Voir les charges',
      onAction: () => setActiveView('charges'),
      color:     'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800/30 text-amber-700 dark:text-amber-400',
      iconColor: 'text-amber-500',
    };
  }
  if (savingsRate < 0.1) {
    const gain = Math.round((0.1 - savingsRate) * 175);
    return {
      text:     `Votre taux d'épargne est de ${Math.round(savingsRate * 100)}%. Viser 10% de vos revenus vous apporterait +${gain} pts supplémentaires.`,
      action:   'Voir les liquidités',
      onAction: () => setActiveView('cash'),
      color:     'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800/30 text-blue-700 dark:text-blue-400',
      iconColor: 'text-blue-500',
    };
  }
  if (scoreDiversif < 16) {
    const missing = 2 - Math.floor(scoreDiversif / 8);
    return {
      text:     `Ajouter ${missing} type${missing > 1 ? 's' : ''} d'actif${missing > 1 ? 's' : ''} vous rapporterait +${missing * 8} pts de diversification.`,
      action:   'Voir le patrimoine',
      onAction: () => setActiveView('assets'),
      color:     'bg-indigo-50 dark:bg-indigo-900/20 border-indigo-200 dark:border-indigo-800/30 text-indigo-700 dark:text-indigo-400',
      iconColor: 'text-indigo-500',
    };
  }
  return {
    text:     'Votre santé financière est solide. Continuez à diversifier votre patrimoine pour atteindre le score maximum.',
    action:   null,
    onAction: null,
    color:    'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800/30 text-emerald-700 dark:text-emerald-400',
    iconColor:'text-emerald-500',
  };
};

// ─────────────────────────────────────────────────────────────────────────────
const Finance = () => {
  const palette = useModulePalette('finance');
  const {
    activeView, setActiveView, isNavOpen, setIsNavOpen,
    showResetModal, setShowResetModal, confirmReset,
    accounts, setAccounts, assets, setAssets, subs, setSubs,
    revenus, setRevenus,
    charges, setCharges, caMensuel, setCaMensuel, ca,
    totalCash, totalInvest, netWorth,
    provisionUrssaf, totalSubs, totalEngagements,
    totalRevenus, revenuNet,
    hideBalances, setHideBalances,
  } = useFinanceEngine();

  // ── Toasts ───────────────────────────────────────────────────────────────
  const { toasts, addToast, removeToast } = useToast();
  useEffect(() => { registerToast(addToast); }, [addToast]);

  // ── Count-up ──────────────────────────────────────────────────────────────
  const [dashboardMounted, setDashboardMounted] = useState(false);
  // Transition entre vues : displayView suit activeView avec un délai pour l'exit
  const [displayView, setDisplayView] = useState(activeView);
  const [isExiting,   setIsExiting]   = useState(false);
  // Transition fluide : fade-out → swap → fade-in
  useEffect(() => {
    if (activeView === displayView) return;
    setIsExiting(true);
    const t = setTimeout(() => {
      setDisplayView(activeView);
      setIsExiting(false);
    }, 180); // durée du fade-out
    return () => clearTimeout(t);
  }, [activeView]);

  useEffect(() => {
    if (activeView === 'dashboard') {
      const t = setTimeout(() => setDashboardMounted(true), 20);
      return () => clearTimeout(t);
    }
    setDashboardMounted(false);
  }, [activeView]);

  const animatedNetWorth = useCountUp(netWorth,    700, dashboardMounted);
  const animatedCash     = useCountUp(totalCash,   500, dashboardMounted);
  const animatedInvest   = useCountUp(totalInvest, 600, dashboardMounted);

  // Lecture réactive des transactions — utilisée par `intelligence` (score santé
  // + delta M/M-1) pour refléter en live les saisies faites dans Liquidités.
  const [txsLive] = useCloudSyncedValue(STORAGE_KEYS.TRANSACTIONS, [], transactionsSync);

  const total     = totalCash + totalInvest || 1;
  const cashPct   = Math.round((totalCash   / total) * 100);
  const investPct = Math.round((totalInvest / total) * 100);

  // ── Snapshots patrimoine (mensuel + journalier) ──────────────────────────
  // Les deux snapshots sont dans un useEffect unique pour éviter un double
  // déclenchement sur le même `netWorth` et garantir une timezone cohérente :
  // - monthKey() (utils/finance) en heure LOCALE → "YYYY-MM"
  // - dayKey  en heure LOCALE également → "YYYY-MM-DD"
  // Avant, dayKey utilisait toISOString() (UTC) et monthKey() la locale, ce
  // qui pouvait produire un snapshot mensuel de décembre avec un dayKey
  // de janvier pour un utilisateur soir du 31/12 en UTC+1.
  const [snapshots, setSnapshots] = useState(() => {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.SNAPSHOTS) || '[]'); } catch { return []; }
  });

  useEffect(() => {
    if (netWorth <= 0) return;

    const mKey = monthKey();
    const now  = new Date();
    const dKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

    // Mensuel — stratégie "toujours mettre à jour le mois courant", ring buffer 12 mois
    setSnapshots(prev => {
      const exists = prev.find(s => s.m === mKey);
      const next = exists
        ? prev.map(s => s.m === mKey ? { ...s, v: netWorth } : s)
        : [...prev.slice(-11), { m: mKey, v: netWorth }];
      // Optimisation : pas de re-write si valeur identique
      const last = exists ? exists.v : null;
      if (last === netWorth) return prev;
      try { localStorage.setItem(STORAGE_KEYS.SNAPSHOTS, JSON.stringify(next)); } catch {}
      return next;
    });

    // Journalier — max 365 entrées
    try {
      const prev   = JSON.parse(localStorage.getItem(LS_DAILY_SNAP) || '[]');
      const exists = prev.find(s => s.d === dKey);
      if (exists && exists.v === netWorth) return;
      const next   = exists
        ? prev.map(s => s.d === dKey ? { ...s, v: netWorth } : s)
        : [...prev.slice(-364), { d: dKey, v: netWorth }];
      localStorage.setItem(LS_DAILY_SNAP, JSON.stringify(next));
    } catch {}
  }, [netWorth]);

  const patriTrend = snapshots.length >= 2
    ? snapshots[snapshots.length - 1].v - snapshots[snapshots.length - 2].v
    : 0;

  // ── Intelligence financière ───────────────────────────────────────────────
  // Lecture réactive des transactions (via useLocalStorage) → quand l'utilisateur
  // ajoute une opération dans Liquidités, le score/dashboard se met à jour sans
  // démontage du composant. Avant : lecture statique dans le useMemo → stale.
  const intelligence = useMemo(() => {
    const health = computeHealthScore({ totalEngagements, totalRevenus, transactions: txsLive, assets });
    const txs = txsLive;
    const now  = new Date();
    const curM = now.getMonth(), curY = now.getFullYear();
    const prevM = curM === 0 ? 11 : curM - 1;
    const prevY = curM === 0 ? curY - 1 : curY;
    const parseDate = d => {
      if (!d || d === "Aujourd'hui") return new Date();
      if (d === 'Hier') { const y = new Date(); y.setDate(y.getDate() - 1); return y; }
      const [day, month, year] = d.split('/').map(Number);
      return new Date(year || curY, month - 1, day);
    };
    const inMonth = (tx, m, y) => {
      const d = parseDate(tx.date);
      return d && d.getMonth() === m && d.getFullYear() === y;
    };
    const prevTxs = txs.filter(tx => inMonth(tx, prevM, prevY));
    const prevIn  = prevTxs.filter(t => t.amount > 0).reduce((s, t) => s + t.amount, 0);
    const prevOut = prevTxs.filter(t => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0);
    return {
      ...health,
      totalEngagements,
      estimatedIncome: health.estimatedIncome,
      prevIn,
      prevOut,
      deltaIn:    health.curIn  - prevIn,
      deltaOut:   health.curOut - prevOut,
      snapshots,
      patriTrend,
    };
  }, [totalEngagements, totalRevenus, snapshots, patriTrend, txsLive, assets]);

  const insight = useMemo(
    () => getInsight(intelligence, setActiveView),
    [intelligence, setActiveView],
  );

  const hasTransactionData = intelligence.curIn  > 0 || intelligence.curOut > 0
                          || intelligence.prevIn > 0 || intelligence.prevOut > 0;
  const showIntelligence   = hasTransactionData || snapshots.length >= 2 || totalInvest > 0;

  // ── Hero formatage smart ──────────────────────────────────────────────────
  const netWorthSmart = formatSmartWithSub(animatedNetWorth);

  // ── Navigation ────────────────────────────────────────────────────────────
  const activeTabId = BUDGET_VIEWS.includes(activeView) ? 'charges'
                    : ASSETS_VIEWS.includes(activeView) ? 'assets'
                    : CASH_VIEWS.includes(activeView)   ? 'cash'
                    : activeView;
  const activeTab   = TABS.find(t => t.id === activeTabId) ?? TABS[0];
  const activeIdx   = TABS.findIndex(t => t.id === activeTabId);
  const ActiveIcon  = activeTab.icon;
  const prevIdxRef  = useRef(activeIdx);
  const prevViewRef = useRef(activeView);
  const [slideDir, setSlideDir] = useState('right');

  useEffect(() => {
    const prevIdx  = prevIdxRef.current;
    const prevView = prevViewRef.current;
    let dir;
    if (activeIdx !== prevIdx) {
      dir = activeIdx >= prevIdx ? 'right' : 'left';
    } else {
      const curr = VIEW_ORDER.indexOf(activeView);
      const prev = VIEW_ORDER.indexOf(prevView);
      dir = curr >= prev ? 'right' : 'left';
    }
    setSlideDir(dir);
    prevIdxRef.current  = activeIdx;
    prevViewRef.current = activeView;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeView, activeIdx]);

  // #12 — Raccourcis clavier globaux : 1-4 pour les tabs, g+d dashboard,
  // g+b budget, g+p patrimoine, g+l liquidités.
  const keyChordRef = useRef(null);
  useEffect(() => {
    const onKey = e => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable) return;
      const idx = parseInt(e.key) - 1;
      if (idx >= 0 && idx < TABS.length) { setActiveView(TABS[idx].id); return; }

      // Chord "g + X" pour naviguer rapidement
      if (e.key === 'g' && !e.ctrlKey && !e.metaKey) {
        keyChordRef.current = 'g';
        setTimeout(() => { keyChordRef.current = null; }, 800);
        return;
      }
      if (keyChordRef.current === 'g') {
        keyChordRef.current = null;
        if (e.key === 'd') { setActiveView('dashboard'); e.preventDefault(); }
        if (e.key === 'l') { setActiveView('cash'); e.preventDefault(); }
        if (e.key === 'p') { setActiveView('assets'); e.preventDefault(); }
        if (e.key === 'b') { setActiveView('comparatif'); e.preventDefault(); }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [setActiveView]);

  // #25 — Alertes proactives générées dynamiquement à chaque changement de state.
  // Lecture du snapshot charges du mois précédent pour détecter une hausse.
  const financeGoal = useMemo(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('userProfile') || '{}');
      return saved.financeGoal || 10000;
    } catch { return 10000; }
  }, []);

  const prevMonthlyEngagements = useMemo(() => {
    try {
      const subsHist    = JSON.parse(localStorage.getItem(STORAGE_KEYS.SUBS_HISTORY)    || '{}');
      const chargesHist = JSON.parse(localStorage.getItem(STORAGE_KEYS.CHARGES_HISTORY) || '{}');
      const now = new Date();
      const prevDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const prevKey  = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;
      return (subsHist[prevKey] || 0) + (chargesHist[prevKey] || 0) || null;
    } catch { return null; }
  }, []);

  const alerts = useMemo(() => {
    const raw = generateFinanceAlerts({
      netWorth,
      totalCash,
      totalInvest,
      totalRevenus,
      totalEngagements,
      totalChargesSoc: provisionUrssaf,
      financeGoal,
      charges,
      subs,
      prevMonthlyEngagements,
    });
    // Dédoublonnage sémantique : l'alerte "objectif atteint" fait double-emploi
    // avec la pill "Reste à vivre" sticky. On ne la garde que si les revenus
    // sont absents (donc pas de pill affichée).
    return raw.filter(a => {
      if (a.id === 'goal-reached' && totalRevenus > 0) return false;
      return true;
    });
  }, [netWorth, totalCash, totalInvest, totalRevenus, totalEngagements, provisionUrssaf, financeGoal, charges, subs, prevMonthlyEngagements]);

  // #26 — Digest mensuel : affiché une fois par mois au premier montage de Finance.
  const [digestDismissed, setDigestDismissed] = useState(() => {
    try {
      const dismissedKey = localStorage.getItem('life_os_digest_dismissed');
      return dismissedKey === monthKey();
    } catch { return false; }
  });
  const dismissDigest = useCallback(() => {
    setDigestDismissed(true);
    try { localStorage.setItem('life_os_digest_dismissed', monthKey()); } catch {}
  }, []);

  // Pour le digest : calcul rapide des deltas mois-courant vs mois-précédent
  const digestData = useMemo(() => {
    if (digestDismissed) return null;
    const now = new Date();
    // On affiche le digest seulement entre le 1er et le 5 du mois (early month)
    if (now.getDate() > 5) return null;
    try {
      const subsHist    = JSON.parse(localStorage.getItem(STORAGE_KEYS.SUBS_HISTORY)    || '{}');
      const chargesHist = JSON.parse(localStorage.getItem(STORAGE_KEYS.CHARGES_HISTORY) || '{}');
      const revHist     = JSON.parse(localStorage.getItem(STORAGE_KEYS.REVENUS_HISTORY) || '{}');
      const prevDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const prevKey  = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;
      const monthLabel = prevDate.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
      const prevRevenus     = revHist[prevKey] || 0;
      const prevEngagements = (subsHist[prevKey] || 0) + (chargesHist[prevKey] || 0);
      const prevNet         = prevRevenus - prevEngagements;
      if (prevRevenus <= 0 && prevEngagements <= 0) return null;
      return { monthLabel, prevRevenus, prevEngagements, prevNet };
    } catch { return null; }
  }, [digestDismissed]);

  // #5 — Skeleton initial : ~250 ms avant le first render du hero pour éviter
  // le flash "tout à 0".
  const [skeletonGone, setSkeletonGone] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setSkeletonGone(true), 250);
    return () => clearTimeout(t);
  }, []);

  return (
    <BalanceVisibilityContext.Provider value={hideBalances}>
    <div data-theme={palette} className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 text-slate-800 dark:text-slate-200 font-sans p-4 md:p-8 relative selection:bg-emerald-100 dark:selection:bg-emerald-900/50 transition-colors duration-150" translate="no">
      <div className="fixed inset-0 z-0 pointer-events-none opacity-40 dark:hidden bg-[radial-gradient(#CBD5E1_1px,transparent_1px)] bg-size-[24px_24px]" />
      <div className="fixed inset-0 z-0 pointer-events-none hidden dark:block opacity-40 bg-[radial-gradient(#1E293B_1px,transparent_1px)] bg-size-[24px_24px]" />

      <ToastContainer toasts={toasts} onDismiss={removeToast} />

      <FinanceResetModal
        isOpen={showResetModal}
        onClose={() => setShowResetModal(false)}
        onConfirm={confirmReset}
      />

      <div className="max-w-350 mx-auto relative z-10">

        {/* ── EN-TÊTE ── */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-8 gap-6 animate-in fade-in slide-in-from-top-4 duration-500">
          <div className="flex items-center gap-4">
            <Link
              to="/dashboard"
              className="p-3 bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:-translate-x-1 transition-all duration-300 active:scale-95 cursor-pointer"
              aria-label="Retour au dashboard"
            >
              <ChevronLeft size={20} strokeWidth={2.5} />
            </Link>
            <h1 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-white flex items-center gap-3 tracking-tight">
              <div className="p-2.5 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 rounded-2xl shadow-inner border border-emerald-100 dark:border-emerald-800/30">
                <Wallet size={24} strokeWidth={2.5} />
              </div>
              Finance
            </h1>
          </div>

          {/* Toggle masquer soldes */}
          <button
            type="button"
            onClick={() => setHideBalances(v => !v)}
            aria-label={hideBalances ? 'Afficher les soldes' : 'Masquer les soldes'}
            title={hideBalances ? 'Afficher les soldes' : 'Masquer les soldes'}
            className="p-3 bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors active:scale-95 cursor-pointer"
          >
            {hideBalances ? <EyeOff size={18} strokeWidth={2.5} /> : <Eye size={18} strokeWidth={2.5} />}
          </button>

          {/* Dropdown */}
          <div className="relative w-full lg:w-auto z-50">
            <button
              type="button"
              onClick={() => setIsNavOpen(v => !v)}
              aria-expanded={isNavOpen}
              aria-haspopup="listbox"
              className="w-full lg:w-auto flex items-center justify-between gap-3 px-6 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm rounded-2xl text-sm font-bold text-slate-800 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700 transition-all focus:outline-none active:scale-95 cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <ActiveIcon size={18} className="text-emerald-500 dark:text-emerald-400" strokeWidth={2.5} />
                {activeTab.label}
              </div>
              <ChevronDown size={16} strokeWidth={2.5} className={`text-slate-400 transition-transform duration-300 ${isNavOpen ? 'rotate-180' : ''}`} />
            </button>
            {isNavOpen && (
              <>
                <div className="fixed inset-0 z-40 cursor-pointer" onClick={() => setIsNavOpen(false)} />
                <div role="listbox" className="absolute right-0 top-[calc(100%+8px)] w-full lg:w-60 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-xl overflow-hidden z-50 p-2 animate-in fade-in zoom-in-95 duration-200">
                  {TABS.map(tab => {
                    const TabIcon  = tab.icon;
                    const isActive = activeTabId === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="option"
                        aria-selected={isActive}
                        onClick={() => { setActiveView(tab.id === 'charges' ? 'comparatif' : tab.id); setIsNavOpen(false); }}
                        className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all cursor-pointer ${isActive ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-200'}`}
                      >
                        <TabIcon size={18} strokeWidth={2.5} className={isActive ? 'text-emerald-500 dark:text-emerald-400' : 'text-slate-400 dark:text-slate-500'} />
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>

        {/* ── #8 STICKY RESTE À VIVRE ──
            Harmonisé dark-first avec ring emerald subtil pour matcher le hero. */}
        {totalRevenus > 0 && (
          <div className="sticky top-2 z-30 mb-4 flex justify-center pointer-events-none">
            <div className={`
              pointer-events-auto inline-flex items-center gap-2.5 px-4 py-2
              bg-white/90 dark:bg-slate-900/80 backdrop-blur-md
              rounded-full shadow-lg shadow-slate-900/5 dark:shadow-black/40
              border border-slate-200/80 dark:border-slate-700/60
              ring-1 ring-emerald-500/10 dark:ring-emerald-500/20
              animate-in fade-in slide-in-from-top-2 duration-300
            `}>
              <div className="p-1 rounded-full bg-emerald-50 dark:bg-emerald-900/30">
                <Wallet size={11} className="text-emerald-600 dark:text-emerald-400" />
              </div>
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">
                Reste à vivre
              </span>
              <Money
                value={revenuNet}
                color="auto"
                decimals={0}
                className="text-sm font-black"
              />
              <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500">
                /mois
              </span>
            </div>
          </div>
        )}

        {/* ── #26 DIGEST MENSUEL ── */}
        {digestData && (
          <div className="mb-4 p-4 bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-900/20 dark:to-purple-900/20 border border-indigo-200 dark:border-indigo-800/50 rounded-2xl animate-in fade-in slide-in-from-top-3 duration-300 relative">
            <button
              type="button"
              onClick={dismissDigest}
              className="absolute top-2 right-2 p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              aria-label="Masquer le digest"
            >
              <X size={14} />
            </button>
            <div className="flex items-start gap-3 pr-8">
              <div className="p-2 bg-indigo-100 dark:bg-indigo-900/40 rounded-xl text-indigo-600 dark:text-indigo-400">
                <Sparkles size={16} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest mb-1">
                  Résumé {digestData.monthLabel}
                </p>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs font-bold">
                  <span className="text-slate-700 dark:text-slate-200">
                    Revenus <Money value={digestData.prevRevenus} smart color="positive" className="ml-1" />
                  </span>
                  <span className="text-slate-700 dark:text-slate-200">
                    Charges <Money value={digestData.prevEngagements} smart color="negative" className="ml-1" />
                  </span>
                  <span className="text-slate-700 dark:text-slate-200">
                    Net <Money value={digestData.prevNet} smart color="auto" sign className="ml-1" />
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── #25 ALERTES PROACTIVES ──
            Thème dark-first cohérent avec le hero. Les cartes partagent
            le même padding, radius et ring subtil pour une grille homogène. */}
        {alerts.length > 0 && activeView === 'dashboard' && (
          <div className="mb-4 grid grid-cols-1 md:grid-cols-2 gap-3 animate-in fade-in duration-300">
            {alerts.slice(0, 4).map(alert => {
              const style = SEVERITY_STYLES[alert.severity] || SEVERITY_STYLES.info;
              return (
                <div
                  key={alert.id}
                  className={`
                    flex items-start gap-3 p-3.5 rounded-2xl border
                    ${style.bg} ${style.border}
                    ring-1 ${style.ring}
                  `}
                  role="alert"
                >
                  <div className={`shrink-0 w-8 h-8 rounded-xl flex items-center justify-center text-sm ${style.icon}`}>
                    <span aria-hidden="true">{alert.icon}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`text-xs font-black ${style.text} leading-tight`}>{alert.title}</p>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 font-medium mt-1 leading-relaxed">
                      {alert.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ── VUES ── */}
        <div
          className={`w-full relative z-0 transition-all duration-180 ${
            isExiting
              ? 'opacity-0 translate-y-1 pointer-events-none'
              : slideDir === 'right'
                ? 'animate-in fade-in slide-in-from-right-3 duration-300'
                : 'animate-in fade-in slide-in-from-left-3 duration-300'
          }`}
        >
          {displayView === 'dashboard' && (
            <div className="space-y-5">

              {/* Hero */}
              <div className={`bg-slate-900 dark:bg-slate-950/70 rounded-3xl p-8 shadow-xl relative overflow-hidden border border-slate-800/50 transition-all duration-300 ${dashboardMounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'}`}>
                <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-500/20 rounded-full blur-[70px] -mr-20 -mt-20 pointer-events-none animate-pulse" style={{ animationDuration: '4s' }} />
                <div className="absolute bottom-0 left-0 w-48 h-48 bg-blue-500/10 rounded-full blur-[50px] -ml-10 -mb-10 pointer-events-none" />
                <div className="relative z-10">
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                    <Building2 size={14} className="text-emerald-400" /> Patrimoine Net Total
                  </p>
                  <div className={`transition-all duration-500 ${dashboardMounted ? 'opacity-100' : 'opacity-0'}`}>
                    {/* #5 — Skeleton pendant 250 ms pour éviter le flash "0 €" au premier render */}
                    {!skeletonGone && netWorth === 0 ? (
                      <Skeleton className="h-14 md:h-16 w-64 rounded-2xl" />
                    ) : (
                      <>
                        <div className="text-5xl md:text-6xl font-black text-white tracking-tighter">
                          {netWorthSmart.main}
                        </div>
                        {netWorthSmart.sub && (
                          <div className="text-sm text-slate-500 font-medium mt-1">{netWorthSmart.sub}</div>
                        )}
                      </>
                    )}
                  </div>

                  <div className="mt-5 mb-5">
                    <div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">
                      <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-400 inline-block" />Cash {cashPct}%</span>
                      <span className="flex items-center gap-1">Investi {investPct}%<span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" /></span>
                    </div>
                    <div className="h-2 w-full bg-white/10 rounded-full overflow-hidden flex">
                      <div className="h-full bg-blue-400 rounded-l-full transition-all duration-500" style={{ width: dashboardMounted ? `${cashPct}%` : '0%', transitionDelay: '150ms' }} />
                      <div className="h-full bg-emerald-400 rounded-r-full transition-all duration-500" style={{ width: dashboardMounted ? `${investPct}%` : '0%', transitionDelay: '150ms' }} />
                    </div>
                  </div>

                  {/* Hero KPI chips — format unifié :
                      stocks → valeur absolue smart
                      flux   → valeur signée smart + suffixe /m */}
                  <div className="flex flex-wrap gap-3">
                    {[
                      { icon: Landmark,     color: 'text-blue-400',    label: 'Cash',     value: formatSmart(animatedCash),                                  view: 'cash',    delay: '60ms'  },
                      { icon: TrendingUp,   color: 'text-emerald-400', label: 'Investi',  value: formatSmart(animatedInvest),                                view: 'assets',  delay: '100ms' },
                      ...(totalRevenus > 0 ? [{ icon: Wallet,         color: 'text-teal-400', label: 'Revenus',  value: `+${formatSmart(totalRevenus)}/m`,    view: 'revenus', delay: '150ms' }] : []),
                      ...(totalEngagements > 0 ? [{ icon: TrendingDown, color: 'text-rose-400', label: 'Dépenses', value: `−${formatSmart(totalEngagements)}/m`, view: 'charges', delay: '200ms' }] : []),
                    ].map(({ icon: Icon, color, label, value, view, delay }) => (
                      <button
                        key={label}
                        type="button"
                        onClick={() => setActiveView(view)}
                        className={`flex items-center gap-2 bg-white/10 hover:bg-white/20 active:scale-95 px-4 py-2 rounded-2xl text-sm font-bold text-white border border-white/10 hover:border-white/25 transition-all duration-500 cursor-pointer ${dashboardMounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'}`}
                        style={{ transitionDelay: delay }}
                      >
                        <Icon size={15} className={color} />
                        <span className="text-slate-400 font-medium">{label}</span>
                        <span className="tabular-nums">{value}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Wizard onboarding */}
              <OnboardingWizard
                accounts={accounts}
                assets={assets}
                subs={subs}
                revenus={revenus}
                setActiveView={setActiveView}
              />

              {/* Intelligence financière */}
              {showIntelligence && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                  {/* Score santé */}
                  <div className={`bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/60 dark:border-slate-800 shadow-sm transition-all duration-300 ${dashboardMounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'}`} style={{ transitionDelay: '480ms' }}>
                    <div className="flex items-center justify-between mb-5">
                      <div className="flex items-center gap-2">
                        <Heart size={16} className={hasTransactionData ? scoreColor(intelligence.healthScore) : 'text-slate-300 dark:text-slate-600'} />
                        <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">Santé financière</span>
                      </div>
                      {hasTransactionData && (
                        <span className={`text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wide ${intelligence.healthScore >= 70 ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400' : intelligence.healthScore >= 45 ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400' : 'bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400'}`}>
                          {scoreLabel(intelligence.healthScore)}
                        </span>
                      )}
                    </div>

                    {hasTransactionData ? (
                      <>
                        <div className="flex items-end gap-4 mb-5">
                          {/* #6 — Tooltip décomposition du score (Charges / Épargne / Diversif) */}
                          <Tooltip
                            side="top"
                            align="start"
                            content={(
                              <div className="text-left space-y-1 py-1">
                                <div className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">
                                  Décomposition
                                </div>
                                <div className="flex justify-between gap-4">
                                  <span>Charges / Revenus</span>
                                  <span className="font-black">{intelligence.scoreCharges} / 40</span>
                                </div>
                                <div className="flex justify-between gap-4">
                                  <span>Taux d'épargne</span>
                                  <span className="font-black">{intelligence.scoreSavings} / 35</span>
                                </div>
                                <div className="flex justify-between gap-4">
                                  <span>Diversification</span>
                                  <span className="font-black">{intelligence.scoreDiversif} / 25</span>
                                </div>
                                <div className="mt-1 pt-1 border-t border-slate-700 flex justify-between gap-4">
                                  <span className="font-black">Total</span>
                                  <span className="font-black">{intelligence.healthScore} / 100</span>
                                </div>
                              </div>
                            )}
                          >
                            <div className={`text-5xl font-black tracking-tighter cursor-help ${scoreColor(intelligence.healthScore)}`}
                              aria-describedby="score-breakdown"
                              tabIndex={0}
                            >
                              {intelligence.healthScore}
                            </div>
                          </Tooltip>
                          <div className="flex-1 pb-2">
                            <div className="h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all duration-700 ${scoreBg(intelligence.healthScore)}`}
                                style={{ width: dashboardMounted ? `${intelligence.healthScore}%` : '0%', transitionDelay: '550ms' }}
                              />
                            </div>
                            <div className="flex justify-between text-[9px] text-slate-400 mt-1"><span>0</span><span>50</span><span>100</span></div>
                          </div>
                        </div>

                        {/* Détails du score — "Reste à vivre" retiré car déjà
                            affiché en sticky header pour éviter la duplication. */}
                        <div className="space-y-2.5 mb-4">
                          {[
                            { label: 'Ratio charges/revenus', val: Math.round(intelligence.chargesRatio * 100) + '%', good: intelligence.chargesRatio < 0.4, tip: intelligence.chargesRatio < 0.4 ? 'Excellent' : intelligence.chargesRatio < 0.6 ? 'Élevé' : 'Critique', note: totalRevenus > 0 ? null : '(estimé)' },
                            { label: "Taux d'épargne",         val: Math.round(intelligence.savingsRate  * 100) + '%', good: intelligence.savingsRate  > 0.2, tip: intelligence.savingsRate  > 0.2 ? 'Solide'    : intelligence.savingsRate  > 0.05 ? 'Faible' : 'Nul' },
                            { label: 'Diversification actifs', val: intelligence.scoreDiversif + '/25 pts',           good: intelligence.scoreDiversif >= 16, tip: intelligence.scoreDiversif >= 16 ? 'Diversifié' : 'À améliorer' },
                          ].map(({ label, val, good, tip, note }) => (
                            <div key={label} className="flex items-center gap-3">
                              <div className={`w-2 h-2 rounded-full shrink-0 ${good ? 'bg-emerald-400' : 'bg-amber-400'}`} />
                              <span className="text-[11px] text-slate-500 dark:text-slate-400 flex-1">
                                {label}{note && <span className="text-[9px] ml-1 opacity-60">{note}</span>}
                              </span>
                              <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300">{val}</span>
                              <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${good ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400' : 'bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400'}`}>{tip}</span>
                            </div>
                          ))}
                        </div>

                        <div className={`flex items-start gap-3 p-3 rounded-xl border text-xs leading-relaxed ${insight.color} animate-in fade-in duration-300`}>
                          <Lightbulb size={14} className={`${insight.iconColor} shrink-0 mt-0.5`} />
                          <div className="flex-1">
                            <span>{insight.text}</span>
                            {insight.action && (
                              <button
                                type="button"
                                onClick={insight.onAction}
                                className="block mt-1.5 text-[10px] font-black underline underline-offset-2 hover:no-underline opacity-80 hover:opacity-100 transition-opacity cursor-pointer"
                              >
                                {insight.action} →
                              </button>
                            )}
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="flex flex-col items-center justify-center py-6 text-center">
                        <div className="w-14 h-14 rounded-2xl bg-slate-50 dark:bg-slate-800 flex items-center justify-center mb-4">
                          <Heart size={24} className="text-slate-200 dark:text-slate-700" />
                        </div>
                        <p className="text-sm font-bold text-slate-600 dark:text-slate-300 mb-1">Score en attente</p>
                        <p className="text-xs text-slate-400 dark:text-slate-500 mb-5 max-w-[200px] leading-relaxed">
                          Saisissez vos revenus et dépenses de ce mois pour activer votre score santé financière.
                        </p>
                        <button
                          type="button"
                          onClick={() => setActiveView('cash')}
                          className="flex items-center gap-2 px-4 py-2 bg-slate-900 dark:bg-slate-700 text-white rounded-xl text-xs font-bold hover:bg-emerald-600 dark:hover:bg-emerald-600 transition-colors cursor-pointer active:scale-95"
                        >
                          <Plus size={13} /> Première transaction
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Comparaison M vs M-1 + sparkline */}
                  <div className="space-y-4">
                    <div className={`bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/60 dark:border-slate-800 shadow-sm transition-all duration-300 ${dashboardMounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'}`} style={{ transitionDelay: '540ms' }}>
                      <div className="flex items-center gap-2 mb-4">
                        <Activity size={16} className={hasTransactionData ? 'text-blue-500 dark:text-blue-400' : 'text-slate-300 dark:text-slate-600'} />
                        <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">Ce mois vs précédent</span>
                      </div>

                      {hasTransactionData ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {[
                            { label: 'Entrées',  cur: intelligence.curIn,  delta: intelligence.deltaIn,  up: intelligence.deltaIn  >= 0 },
                            { label: 'Dépenses', cur: intelligence.curOut, delta: intelligence.deltaOut, up: intelligence.deltaOut <= 0 },
                          ].map(({ label, cur, delta, up }) => (
                            <div key={label} className="bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-3">
                              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-1">{label}</p>
                              <p className="text-lg font-black text-slate-900 dark:text-white">{formatSmart(cur)}</p>
                              <div className={`flex items-center gap-1 mt-1 text-[10px] font-bold ${up ? 'text-emerald-500' : 'text-rose-500'}`}>
                                {delta === 0 ? <Minus size={10} /> : up ? <ArrowUpRight size={10} /> : <ArrowDownRight size={10} />}
                                <span>{delta === 0 ? '—' : (delta > 0 ? '+' : '') + formatSmart(Math.abs(delta))}</span>
                                {delta !== 0 && <span className="text-slate-400 font-normal ml-0.5">vs M-1</span>}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center py-5 text-center border-2 border-dashed border-slate-100 dark:border-slate-800 rounded-2xl">
                          <Activity size={20} className="text-slate-200 dark:text-slate-700 mb-2" />
                          <p className="text-[11px] font-bold text-slate-400 dark:text-slate-500">Aucune transaction saisie</p>
                          <p className="text-[10px] text-slate-300 dark:text-slate-600 mt-0.5">Les flux apparaîtront ici après votre première saisie</p>
                        </div>
                      )}
                    </div>

                    {/* Évolution patrimoine */}
                    <div className={`bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/60 dark:border-slate-800 shadow-sm transition-all duration-300 ${dashboardMounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'}`} style={{ transitionDelay: '600ms' }}>
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          {snapshots.length >= 2 && intelligence.patriTrend >= 0
                            ? <TrendingUp  size={16} className="text-emerald-500" />
                            : snapshots.length >= 2
                            ? <TrendingDown size={16} className="text-rose-500" />
                            : <TrendingUp  size={16} className="text-slate-300 dark:text-slate-600" />}
                          <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">Évolution patrimoine</span>
                        </div>
                        {snapshots.length >= 2 && intelligence.patriTrend !== 0 && (
                          <span className={`text-xs font-black ${intelligence.patriTrend > 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                            {intelligence.patriTrend > 0 ? '+' : ''}{formatSmart(intelligence.patriTrend)}
                          </span>
                        )}
                      </div>

                      {snapshots.length >= 2 ? (
                        <div className="flex items-end justify-between gap-4">
                          <div>
                            <p className="text-[10px] text-slate-400 dark:text-slate-500 mb-1">{snapshots.length} mois enregistré{snapshots.length > 1 ? 's' : ''}</p>
                            <p className="text-xs text-slate-400 dark:text-slate-500 italic leading-relaxed">
                              De {formatSmart(snapshots[0].v)} → {formatSmart(netWorth)}
                            </p>
                          </div>
                          <Sparkline data={snapshots} width={100} height={32} />
                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center py-4 text-center border-2 border-dashed border-slate-100 dark:border-slate-800 rounded-2xl">
                          <p className="text-[11px] font-bold text-slate-400 dark:text-slate-500">
                            {snapshots.length === 0 ? "Premier mois en cours d'enregistrement" : 'Encore 1 mois pour voir la courbe'}
                          </p>
                          <p className="text-[10px] text-slate-300 dark:text-slate-600 mt-0.5">
                            {snapshots.length === 0 ? 'Revenez le mois prochain' : `${snapshots.length}/2 snapshot${snapshots.length > 1 ? 's' : ''} enregistré${snapshots.length > 1 ? 's' : ''}`}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Vues individuelles */}
          {displayView !== 'dashboard' && (
            <div className="w-full">
              {displayView === 'cash'               && <Liquidites       accounts={accounts} setAccounts={setAccounts} subs={subs} setActiveView={setActiveView} totalRevenus={totalRevenus} totalEngagements={totalEngagements} revenuNet={revenuNet} />}
              {displayView === 'assets'             && <Patrimoine        assets={assets}    setAssets={setAssets} setActiveView={setActiveView} />}
              {displayView === 'charges'            && <Charges        subs={subs} setSubs={setSubs} charges={charges} setCharges={setCharges} caMensuel={caMensuel} setCaMensuel={setCaMensuel} setActiveView={setActiveView} />}
              {displayView === 'revenus'            && <Revenus        charges={charges} caMensuel={caMensuel} ca={ca} setActiveView={setActiveView} />}
              {displayView === 'comparatif'        && <Comparatif     setActiveView={setActiveView} />}
              {/* Les vues historiques individuelles redirigent vers la Timeline unifiée */}
              {['timeline', 'liquidites-history', 'patrimoine-history', 'charges-history', 'revenus-history'].includes(displayView)
                && <FinanceTimeline setActiveView={setActiveView} currentNetWorth={netWorth} />}
            </div>
          )}
        </div>

        {/* Reset + Crédits */}
        {!['charges-history', 'revenus-history', 'patrimoine-history', 'liquidites-history'].includes(activeView) && (
          <div className="mt-16 mb-8 flex flex-col items-center gap-4 animate-in fade-in duration-500 [animation-fill-mode:both]" style={{ animationDelay: '600ms' }}>
            <button
              type="button"
              onClick={() => setShowResetModal(true)}
              className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-slate-100/50 dark:bg-slate-900/50 border border-slate-200/50 dark:border-slate-800/50 text-xs font-bold text-slate-400 dark:text-slate-500 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-600 dark:hover:text-red-400 hover:border-red-200 dark:hover:border-red-900/50 transition-all active:scale-95 hover:shadow-sm cursor-pointer"
            >
              <RotateCw size={14} strokeWidth={2.5} /> Réinitialiser les données
            </button>

            {/* Crédits */}
            <div className="flex flex-col items-center gap-1.5">
              <p className="text-[10px] font-bold text-slate-300 dark:text-slate-700 tracking-widest uppercase">
                Life OS · Module Finance
              </p>
              <p className="text-[9px] text-slate-300 dark:text-slate-700">
                Données stockées localement · Aucun serveur · Aucune publicité
              </p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="w-1 h-1 rounded-full bg-slate-200 dark:bg-slate-800 inline-block" />
                <p className="text-[9px] text-slate-300 dark:text-slate-700">
                  Conçu et développé avec Claude Sonnet
                </p>
                <span className="w-1 h-1 rounded-full bg-slate-200 dark:bg-slate-800 inline-block" />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
    </BalanceVisibilityContext.Provider>
  );
};

export default Finance;
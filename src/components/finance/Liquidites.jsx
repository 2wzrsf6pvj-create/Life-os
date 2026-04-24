import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  Wallet, ArrowRightLeft, Plus, TrendingUp, TrendingDown, AlertCircle, Search, X, Building2, BarChart2,
  Trash2, ShoppingBag, Coffee, Home, Car, Briefcase, Zap, Gift, Plane,
  Edit3, Check, Landmark, Calendar, Pencil, Download,
} from 'lucide-react';
import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer } from 'recharts';

import { formatPrice, toNum }        from '../../lib/helpers';
import { useLocalStorage }           from '../../hooks/useLocalStorage';
import { useCloudSyncedValue }       from '../../hooks/useCloudSyncedValue';
import { transactionsSync }          from '../../lib/financeCloudSync';
import { useAppContext }             from '../../context/AppContext';
import { toast }                     from '../../hooks/useToast';
import { downloadCSV }               from '../../lib/finance';
import BankImporter                   from './BankImporter';
import SwipeToDelete                 from '../ui/SwipeToDelete';
// #11 — Undo snackbar réutilisable
import UndoSnackbar                  from '../ui/UndoSnackbar';
import EmptyState                    from '../ui/EmptyState';
import {
  isCurrentMonth, isPrevMonth, isLast3Months,
} from '../../lib/formatters';
import { STORAGE_KEYS } from '../../constants/storageKeys';

// ── Catégories dépenses ───────────────────────────────────────────────────────
const CATEGORIES = [
  { id: 'shopping',  label: 'Courses',    icon: ShoppingBag, color: 'text-emerald-500 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-900/20',  ring: 'ring-emerald-400 border-emerald-300' },
  { id: 'food',      label: 'Resto/Café', icon: Coffee,      color: 'text-amber-500 dark:text-amber-400',     bg: 'bg-amber-50 dark:bg-amber-900/20',      ring: 'ring-amber-400 border-amber-300'     },
  { id: 'housing',   label: 'Logement',   icon: Home,        color: 'text-indigo-500 dark:text-indigo-400',   bg: 'bg-indigo-50 dark:bg-indigo-900/20',    ring: 'ring-indigo-400 border-indigo-300'   },
  { id: 'transport', label: 'Transport',  icon: Car,         color: 'text-blue-500 dark:text-blue-400',       bg: 'bg-blue-50 dark:bg-blue-900/20',        ring: 'ring-blue-400 border-blue-300'       },
  { id: 'pro',       label: 'Business',   icon: Briefcase,   color: 'text-slate-500 dark:text-slate-400',     bg: 'bg-slate-100 dark:bg-slate-800',        ring: 'ring-slate-400 border-slate-300'     },
  { id: 'bills',     label: 'Factures',   icon: Zap,         color: 'text-yellow-500 dark:text-yellow-400',   bg: 'bg-yellow-50 dark:bg-yellow-900/20',    ring: 'ring-yellow-400 border-yellow-300'   },
  { id: 'fun',       label: 'Plaisir',    icon: Gift,        color: 'text-pink-500 dark:text-pink-400',       bg: 'bg-pink-50 dark:bg-pink-900/20',        ring: 'ring-pink-400 border-pink-300'       },
  { id: 'travel',    label: 'Voyage',     icon: Plane,       color: 'text-cyan-500 dark:text-cyan-400',       bg: 'bg-cyan-50 dark:bg-cyan-900/20',        ring: 'ring-cyan-400 border-cyan-300'       },
];

// ── Catégories revenus ────────────────────────────────────────────────────────
const INCOME_CATEGORIES = [
  { id: 'salary',    label: 'Salaire',   icon: Landmark,       color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-900/20',  ring: 'ring-emerald-400 border-emerald-300' },
  { id: 'freelance', label: 'Freelance', icon: Briefcase,      color: 'text-blue-600 dark:text-blue-400',       bg: 'bg-blue-50 dark:bg-blue-900/20',        ring: 'ring-blue-400 border-blue-300'       },
  { id: 'rental',    label: 'Loyer',     icon: Home,           color: 'text-indigo-600 dark:text-indigo-400',   bg: 'bg-indigo-50 dark:bg-indigo-900/20',    ring: 'ring-indigo-400 border-indigo-300'   },
  { id: 'transfer',  label: 'Virement',  icon: ArrowRightLeft, color: 'text-slate-600 dark:text-slate-400',     bg: 'bg-slate-100 dark:bg-slate-800',        ring: 'ring-slate-400 border-slate-300'     },
  { id: 'other_in',  label: 'Autre',     icon: Plus,           color: 'text-gray-500 dark:text-gray-400',       bg: 'bg-gray-50 dark:bg-gray-900/20',        ring: 'ring-gray-400 border-gray-300'       },
];

const ALL_CATS = [...CATEGORIES, ...INCOME_CATEGORIES];
const getCat   = (id) => ALL_CATS.find((c) => c.id === id) ?? CATEGORIES[0];

const DEFAULT_TRANSACTIONS = [
  { id: 1, name: 'Carrefour Market', date: "Aujourd'hui", amount: -145.50, category: 'shopping',  accountId: null },
  { id: 2, name: 'Virement Client',  date: 'Hier',        amount: 2450.00, category: 'freelance', accountId: null },
  { id: 3, name: 'Starbucks',        date: 'Hier',        amount: -12.40,  category: 'food',      accountId: null },
];

// Convertit YYYY-MM-DD (input[type=date]) → DD/MM/YYYY (fr-FR)
const isoToFr = (iso) => {
  if (!iso) return new Date().toLocaleDateString('fr-FR');
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
};
// Aujourd'hui en YYYY-MM-DD pour l'input date
const todayIso = () => new Date().toISOString().slice(0, 10);

// ── Filtres temporels ─────────────────────────────────────────────────────────
const TIME_FILTERS = [
  { id: 'month',   label: 'Ce mois',    fn: isCurrentMonth },
  { id: 'prev',    label: 'Mois préc.', fn: isPrevMonth    },
  { id: '3months', label: '3 mois',     fn: isLast3Months  },
  { id: 'all',     label: 'Tout',       fn: () => true     },
];

// ── Auto-import abonnements récurrents ────────────────────────────────────────
const importRecurringSubs = (subs, setTransactions) => {
  const now      = new Date();
  const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const lsKey    = `${STORAGE_KEYS.RECURRING_GENERATED}${monthKey}`;
  if (localStorage.getItem(lsKey)) return 0;

  const recurringSubs = (subs ?? []).filter((s) => s.recurring);
  if (!recurringSubs.length) return 0;

  const newTxs = recurringSubs.map((s) => ({
    id:        Date.now() + Math.random(),
    name:      s.name,
    date:      now.toLocaleDateString('fr-FR'),
    amount:    -toNum(s.cost),
    category:  'bills',
    accountId: null,
    auto:      true,
  }));

  setTransactions((prev) => [...newTxs, ...prev]);
  localStorage.setItem(lsKey, '1');
  return recurringSubs.length;
};

// ── Formatage date d'affichage ────────────────────────────────────────────────
// Les transactions stockent DD/MM/YYYY (ou "Aujourd'hui"/"Hier" pour les défauts).
// Au rendu on humanise : si la date correspond à aujourd'hui ou hier, on
// remplace par le libellé court — sinon on laisse la date brute.
const fmtTxDate = (d) => {
  if (!d) return '';
  if (d === "Aujourd'hui" || d === 'Hier') return d;
  const pad  = (n) => String(n).padStart(2, '0');
  const now  = new Date();
  const todayFr = `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()}`;
  if (d === todayFr) return "Aujourd'hui";
  const yest = new Date(now); yest.setDate(yest.getDate() - 1);
  const yesterdayFr = `${pad(yest.getDate())}/${pad(yest.getMonth() + 1)}/${yest.getFullYear()}`;
  if (d === yesterdayFr) return 'Hier';
  return d;
};

// ─────────────────────────────────────────────────────────────────────────────
const Liquidites = ({ accounts, setAccounts, subs, setActiveView, totalRevenus = 0, totalEngagements = 0, revenuNet = 0 }) => {
  // Singletons Finance remontés dans AppContext (user_profiles côté cloud).
  const {
    advancedFeatures,
    financeBudgetLimit, setFinanceBudgetLimit,
    financeCatBudgets,  setFinanceCatBudgets,
  } = useAppContext();
  const budgetLimit = financeBudgetLimit ?? 2000;
  const setBudgetLimit = setFinanceBudgetLimit;
  const catBudgets  = financeCatBudgets  ?? {};
  const setCatBudgets = setFinanceCatBudgets;
  const [mounted, setMounted]             = useState(false);
  const [isEditing, setIsEditing]         = useState(false);
  const [searchTerm, setSearchTerm]       = useState('');
  const [isAddingTx, setIsAddingTx]       = useState(false);
  const [timeFilter, setTimeFilter]       = useState('month');
  const [activeCatFilter, setActiveCatFilter] = useState(null);
  const [newTx, setNewTx]                 = useState({
    name: '', amount: '', type: 'out', category: 'shopping',
    incomeCategory: 'salary', date: todayIso(),
  });
  const [selectedAccountId, setSelectedAccountId] = useState(
    () => accounts?.[0]?.id ?? null,
  );
  const [editingTxId, setEditingTxId]     = useState(null);
  const [editingTxData, setEditingTxData] = useState({});
  const [confirmTxId, setConfirmTxId]     = useState(null);
  // #11 — Undo pending state + ref miroir pour éviter closures stales dans undoDelete
  const [pendingUndo, setPendingUndo]     = useState(null);
  const undoTimerRef                       = useRef(null);
  const pendingUndoRef                     = useRef(null);
  useEffect(() => { pendingUndoRef.current = pendingUndo; }, [pendingUndo]);
  useEffect(() => () => clearTimeout(undoTimerRef.current), []);
  const [showCatBudgets,  setShowCatBudgets]  = useState(false);  // budget par catégorie (carte budget)
  const [showImporter,    setShowImporter]    = useState(false);
  const [editingCatId,    setEditingCatId]    = useState(null);   // id catégorie en édition de budget
  const [catBudgetInput,  setCatBudgetInput]  = useState('');
  const [reconcilingId,   setReconcilingId]   = useState(null);   // id compte en réconciliation
  const [reconcileInput,  setReconcileInput]  = useState('');
  const addInputRef = useRef(null);

  const [transactions, setTransactions] = useCloudSyncedValue(STORAGE_KEYS.TRANSACTIONS, DEFAULT_TRANSACTIONS, transactionsSync);
  // budgetLimit + catBudgets remontés en AppContext (singletons, ci-dessus).
  const [isEditingBudget, setIsEditingBudget] = useState(false);
  const [budgetInput, setBudgetInput]   = useState('');

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 60);
    return () => clearTimeout(t);
  }, []);

  // Resync selectedAccountId si accounts change (reset…)
  useEffect(() => {
    if (!accounts?.length) { setSelectedAccountId(null); return; }
    const still = accounts.find((a) => a.id === selectedAccountId);
    if (!still) setSelectedAccountId(accounts[0].id);
  }, [accounts, selectedAccountId]);

  // Auto-import abonnements récurrents
  useEffect(() => {
    if (!subs) return;
    const count = importRecurringSubs(subs, setTransactions);
    // BUG CORRIGÉ : toast.info n'existe pas → toast.success
    if (count > 0)
      toast.success(`${count} abonnement${count > 1 ? 's' : ''} importé${count > 1 ? 's' : ''} automatiquement`);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Raccourci N — ouvrir la saisie rapide
  useEffect(() => {
    const handler = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        setIsAddingTx(true);
        setTimeout(() => addInputRef.current?.focus(), 50);
      }
      if (e.key === 'Escape') { setIsAddingTx(false); setEditingTxId(null); setShowImporter(false); }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, []);

  // ── Calculs mémoïsés ──────────────────────────────────────────────────────
  // BUG CORRIGÉ : totalCash/totalIn/totalOut/budgetPct non mémoïsés → recalculés à chaque render
  const totalCash = useMemo(
    () => (accounts ?? []).reduce((acc, a) => acc + toNum(a.balance), 0),
    [accounts],
  );

  const timeFn = useMemo(
    () => TIME_FILTERS.find((f) => f.id === timeFilter)?.fn ?? (() => true),
    [timeFilter],
  );

  const filteredByTime = useMemo(
    () => transactions.filter((t) => timeFn(t.date)),
    [transactions, timeFn],
  );

  const totalIn  = useMemo(() => filteredByTime.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0), [filteredByTime]);
  const totalOut = useMemo(() => filteredByTime.filter((t) => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0), [filteredByTime]);

  // Limite effective : si revenus + charges configurés → auto (revenuNet)
  // Sinon → limite manuelle stockée
  const isAutoLimit = totalRevenus > 0 && totalEngagements > 0 && revenuNet > 0;
  const effectiveBudgetLimit = useMemo(
    () => isAutoLimit ? parseFloat(revenuNet.toFixed(2)) : toNum(budgetLimit),
    [isAutoLimit, revenuNet, budgetLimit],
  );

  // BUG CORRIGÉ : division par zéro si budgetLimit = 0
  const budgetPct = useMemo(() => {
    if (!effectiveBudgetLimit) return 0;
    return Math.min((totalOut / effectiveBudgetLimit) * 100, 100);
  }, [totalOut, effectiveBudgetLimit]);

  const chartData = useMemo(
    () => [{ name: 'Flux', Entrées: totalIn, Sorties: totalOut }],
    [totalIn, totalOut],
  );

  // Répartition par catégorie (dépenses uniquement)
  const catBreakdown = useMemo(() => {
    const groups = {};
    filteredByTime
      .filter((t) => t.amount < 0)
      .forEach((t) => {
        const cat = getCat(t.category);
        if (!groups[t.category]) groups[t.category] = { ...cat, total: 0 };
        groups[t.category].total += Math.abs(t.amount);
      });
    return Object.values(groups).sort((a, b) => b.total - a.total);
  }, [filteredByTime]);

  // Dépenses du mois courant par catégorie — toujours mensuel pour les budgets
  // (indépendant du timeFilter, qui ne concerne que le graphique Flux)
  const catBreakdownMonthly = useMemo(() => {
    const monthFn = TIME_FILTERS.find((f) => f.id === 'month')?.fn ?? (() => true);
    const groups  = {};
    transactions
      .filter((t) => t.amount < 0 && monthFn(t.date))
      .forEach((t) => {
        const cat = getCat(t.category);
        if (!groups[t.category]) groups[t.category] = { ...cat, total: 0 };
        groups[t.category].total += Math.abs(t.amount);
      });
    return groups; // { catId: { total, ... } }
  }, [transactions]);

  const filtered = useMemo(
    () =>
      filteredByTime.filter((t) => {
        const matchSearch = t.name.toLowerCase().includes(searchTerm.toLowerCase());
        const matchCat =
          !activeCatFilter ||
          t.category === activeCatFilter ||
          (activeCatFilter === 'in' && t.amount > 0);
        return matchSearch && matchCat;
      }),
    [filteredByTime, searchTerm, activeCatFilter],
  );

  // ── Actions ────────────────────────────────────────────────────────────────
  const updateBalance = useCallback((id, val) => {
    setAccounts((prev) => prev.map((a) => (a.id === id ? { ...a, balance: val } : a)));
  }, [setAccounts]);

  const handleAddTx = useCallback(() => {
    if (!newTx.name.trim() || !toNum(newTx.amount)) return;
    const abs    = Math.abs(toNum(newTx.amount));
    const amount = newTx.type === 'out' ? -abs : abs;
    const cat    = newTx.type === 'out' ? newTx.category : (newTx.incomeCategory || 'other_in');

    // BUG CORRIGÉ : id: Date.now() → collision possible → + Math.random()
    setTransactions((prev) => [{
      id:        Date.now() + Math.random(),
      name:      newTx.name.trim(),
      date:      isoToFr(newTx.date),      // ← date picker
      amount,
      category:  cat,
      accountId: selectedAccountId,         // ← stocké pour delete/edit
    }, ...prev]);

    if (selectedAccountId) {
      setAccounts((prev) =>
        prev.map((a) =>
          a.id === selectedAccountId
            ? { ...a, balance: parseFloat((toNum(a.balance) + amount).toFixed(2)) }
            : a,
        ),
      );
      const accName = accounts.find((a) => a.id === selectedAccountId)?.name ?? '';
      toast.success(`"${newTx.name.trim()}" — ${accName} mis à jour`);
    } else {
      toast.success(`"${newTx.name.trim()}" ajouté`);
    }

    setNewTx({ name: '', amount: '', type: 'out', category: 'shopping', incomeCategory: 'salary', date: todayIso() });
    setIsAddingTx(false);
  }, [newTx, selectedAccountId, accounts, setTransactions, setAccounts]);

  // #11 — Undo sur suppression : snapshot de la tx + rollback du solde
  // stockés pendant 6 s, restaurables via UndoSnackbar.
  // BUG CORRIGÉ CRITIQUE : la suppression annule bien le solde du compte.
  const handleDeleteTx = useCallback((id, name) => {
    const tx = transactions.find((t) => t.id === id);
    if (!tx) return;

    if (tx.accountId) {
      setAccounts((prev) =>
        prev.map((a) =>
          a.id === tx.accountId
            ? { ...a, balance: parseFloat((toNum(a.balance) - tx.amount).toFixed(2)) }
            : a,
        ),
      );
    }
    setTransactions((prev) => prev.filter((t) => t.id !== id));
    setConfirmTxId(null);

    // Programme l'undo (snapshot complet de la tx)
    clearTimeout(undoTimerRef.current);
    setPendingUndo({ tx, label: 'transaction supprimée' });
    undoTimerRef.current = setTimeout(() => setPendingUndo(null), 6000);
  }, [transactions, setTransactions, setAccounts]);

  // #11 — Restauration d'une transaction supprimée
  const undoDelete = useCallback(() => {
    if (!pendingUndoRef.current) return;
    const snap = pendingUndoRef.current.tx;
    if (snap.accountId) {
      setAccounts((prev) =>
        prev.map((a) =>
          a.id === snap.accountId
            ? { ...a, balance: parseFloat((toNum(a.balance) + snap.amount).toFixed(2)) }
            : a,
        ),
      );
    }
    setTransactions((prev) => [snap, ...prev]);
    clearTimeout(undoTimerRef.current);
    setPendingUndo(null);
  }, [setAccounts, setTransactions]);

  const startEditTx = (tx) => {
    setEditingTxId(tx.id);
    setEditingTxData({
      name:     tx.name,
      amount:   String(Math.abs(tx.amount)),
      type:     tx.amount >= 0 ? 'in' : 'out',
      category: tx.category,
    });
  };

  // BUG CORRIGÉ CRITIQUE : la modification du montant ne touchait pas le solde
  const saveEditTx = useCallback(() => {
    if (!editingTxData.name.trim() || !toNum(editingTxData.amount)) return;
    const abs       = Math.abs(toNum(editingTxData.amount));
    const newAmount = editingTxData.type === 'out' ? -abs : abs;

    const oldTx = transactions.find((t) => t.id === editingTxId);
    if (oldTx?.accountId) {
      const delta = newAmount - oldTx.amount; // différence à appliquer
      if (delta !== 0) {
        setAccounts((prev) =>
          prev.map((a) =>
            a.id === oldTx.accountId
              ? { ...a, balance: parseFloat((toNum(a.balance) + delta).toFixed(2)) }
              : a,
          ),
        );
      }
    }

    setTransactions((prev) =>
      prev.map((t) =>
        t.id === editingTxId
          ? { ...t, name: editingTxData.name.trim(), amount: newAmount, category: editingTxData.category }
          : t,
      ),
    );
    toast.success('Transaction modifiée');
    setEditingTxId(null);
  }, [editingTxData, editingTxId, transactions, setTransactions, setAccounts]);

  const confirmBudget = () => {
    const v = toNum(budgetInput);
    if (v > 0) {
      setBudgetLimit(v);
      // BUG CORRIGÉ : toast.info → toast.success
      toast.success(`Budget fixé à ${formatPrice(v)} €`);
    }
    setIsEditingBudget(false);
  };

  // ── Budget par catégorie ────────────────────────────────────────────────
  const saveCatBudget = useCallback((catId) => {
    const v = parseFloat(catBudgetInput.replace(',', '.'));
    if (!isNaN(v) && v >= 0) {
      setCatBudgets((prev) => ({ ...prev, [catId]: v }));
    }
    setEditingCatId(null);
  }, [catBudgetInput, setCatBudgets]);

  // ── Réconciliation de solde ───────────────────────────────────────────────
  // Crée une transaction d'ajustement pour combler l'écart entre le solde
  // déclaré et le solde réel saisi par l'utilisateur.
  const handleReconcile = useCallback((acc) => {
    const realBalance = parseFloat(reconcileInput.replace(',', '.').replace(/\s/g, ''));
    if (isNaN(realBalance)) return;
    const delta = parseFloat((realBalance - toNum(acc.balance)).toFixed(2));
    if (Math.abs(delta) < 0.01) { setReconcilingId(null); return; }

    // Créer une transaction d'ajustement
    setTransactions((prev) => [{
      id:        Date.now() + Math.random(),
      name:      `Ajustement solde ${acc.name}`,
      date:      new Date().toLocaleDateString('fr-FR'),
      amount:    delta,
      category:  delta > 0 ? 'other_in' : 'bills',
      accountId: acc.id,
      auto:      true,
    }, ...prev]);

    // Mettre à jour le solde
    setAccounts((prev) =>
      prev.map((a) => a.id === acc.id ? { ...a, balance: realBalance } : a),
    );
    toast.success(`Solde "${acc.name}" réconcilié (${delta > 0 ? '+' : ''}${formatPrice(delta)} €)`);
    setReconcilingId(null);
  }, [reconcileInput, setTransactions, setAccounts]);

  const handleExportCSV = useCallback(() => {
    const header = ['Date', 'Libellé', 'Catégorie', 'Montant (€)', 'Type'];
    // Convertit DD/MM/YYYY → YYYYMMDD pour tri chronologique correct
    const toSortKey = (d) => {
      if (!d || d === "Aujourd'hui") return '99991231';
      if (d === 'Hier') return '99991230';
      const p = d.split('/');
      return p.length === 3 ? `${p[2]}${p[1]}${p[0]}` : d;
    };
    const rows = [...transactions]
      .sort((a, b) => toSortKey(b.date).localeCompare(toSortKey(a.date)))
      .map((t) => [
        t.date,
        t.name,
        getCat(t.category).label,
        t.amount.toFixed(2),
        t.amount > 0 ? 'Entrée' : 'Dépense',
      ]);
    downloadCSV(`liquidites_${new Date().toISOString().slice(0, 10)}.csv`, header, rows);
  }, [transactions]);

  // ── Import CSV/OFX ───────────────────────────────────────────────────────
  const handleBankImport = useCallback((importedTxs, accId) => {
    setTransactions((prev) => [...importedTxs, ...prev]);
    if (accId) {
      const delta = importedTxs.reduce((sum, t) => sum + t.amount, 0);
      setAccounts((prev) =>
        prev.map((a) =>
          a.id === accId
            ? { ...a, balance: parseFloat((toNum(a.balance) + delta).toFixed(2)) }
            : a,
        ),
      );
    }
    toast.success(`${importedTxs.length} transaction${importedTxs.length > 1 ? 's' : ''} importée${importedTxs.length > 1 ? 's' : ''}`);
  }, [setTransactions, setAccounts]);

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-6">

      {/* #11 — Undo snackbar global pour les suppressions de transaction */}
      <UndoSnackbar pending={pendingUndo} onUndo={undoDelete} icon={Trash2} />

      {/* ── 1. EN-TÊTE ── */}
      <div className={`bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-sm border border-slate-200/60 dark:border-slate-800 relative overflow-hidden transition-all duration-500 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-50 dark:bg-emerald-900/10 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none" />
        <div className="relative z-10">
          <p className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-1.5 mb-1">
            <Landmark size={14} /> Liquidités Disponibles
          </p>
          <div className="text-3xl font-black text-slate-900 dark:text-white tracking-tight mb-6">
            {formatPrice(totalCash)} €
          </div>
          <div className="flex flex-wrap gap-2">
            {/* Actions secondaires */}
            <div className="flex gap-2">
              <button type="button" onClick={handleExportCSV}
                className="flex items-center gap-1.5 px-3 py-2 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold transition-all active:scale-95 cursor-pointer">
                <Download size={13} /> Export
              </button>
              {advancedFeatures?.financeBankImport !== false && (
                <button type="button" onClick={() => setShowImporter(true)}
                  className="flex items-center gap-1.5 px-3 py-2 bg-blue-50 dark:bg-blue-900/20 hover:bg-blue-100 dark:hover:bg-blue-900/30 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800/30 rounded-xl text-xs font-bold transition-all active:scale-95 cursor-pointer">
                  <Building2 size={13} /> Importer
                </button>
              )}
              {setActiveView && (
                <button type="button" onClick={() => setActiveView('timeline')}
                  className="flex items-center gap-1.5 px-3 py-2 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold transition-all active:scale-95 cursor-pointer">
                  <BarChart2 size={13} /> Historique
                </button>
              )}
            </div>
            {/* Action principale */}
            <button type="button"
              onClick={() => { setIsAddingTx(true); setTimeout(() => addInputRef.current?.focus(), 50); }}
              className="flex-1 min-w-[140px] bg-slate-900 dark:bg-emerald-600 text-white hover:bg-emerald-600 dark:hover:bg-emerald-500 py-2 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all shadow-md active:scale-95 cursor-pointer"
            >
              <Plus size={14} /> Saisie Rapide
              <kbd className="hidden sm:inline ml-1 px-1 py-0.5 bg-white/20 rounded text-[9px] font-mono">N</kbd>
            </button>
          </div>
        </div>
      </div>

      {/* ── 2. STATS ── */}
      <div className={`grid grid-cols-1 md:grid-cols-2 gap-6 transition-all duration-500 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`} style={{ transitionDelay: '80ms' }}>

        {/* Flux */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-800 dark:text-slate-200 text-sm flex items-center gap-2">
              <TrendingUp size={16} className="text-blue-500 dark:text-blue-400" /> Flux
            </h3>
            <div className="flex items-center gap-1 p-1 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
              {TIME_FILTERS.map((f) => (
                <button key={f.id} type="button" onClick={() => setTimeFilter(f.id)}
                  className={`px-2.5 py-1 rounded-lg text-[9px] font-bold uppercase transition-all cursor-pointer ${timeFilter === f.id ? 'bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200 shadow-sm' : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-400'}`}>
                  {f.label}
                </button>
              ))}
            </div>
          </div>
          <div className="h-28 w-full mt-auto">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} barGap={10} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                <Tooltip cursor={{ fill: 'transparent' }} contentStyle={{ borderRadius: '12px', border: 'none', background: '#1e293b', color: '#fff', fontSize: '12px', fontWeight: 'bold' }} itemStyle={{ color: '#fff' }} />
                <XAxis dataKey="name" hide />
                <Bar dataKey="Entrées" fill="#10b981" radius={[6, 6, 6, 6]} barSize={40} />
                <Bar dataKey="Sorties" fill="#f43f5e" radius={[6, 6, 6, 6]} barSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-between mt-3 text-xs font-bold">
            <span className="text-emerald-500">+{formatPrice(totalIn)} €</span>
            <span className="text-rose-500">−{formatPrice(totalOut)} €</span>
          </div>
        </div>

        {/* Budget ── global + par catégorie ── */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm flex flex-col">
          {/* En-tête + budget global */}
          <div className="flex justify-between items-end mb-2">
            <h3 className="font-bold text-slate-800 dark:text-slate-200 text-sm">Budget</h3>
            <div className="text-[10px] text-slate-400 font-bold">
              {TIME_FILTERS.find((f) => f.id === timeFilter)?.label}
            </div>
          </div>
          {isAutoLimit ? (
            /* Limite auto : affichage lecture seule avec badge */
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                {formatPrice(totalOut)} / {formatPrice(effectiveBudgetLimit)} €
              </span>
              <span className="text-[8px] font-black px-1.5 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-500 dark:text-blue-400 rounded-full uppercase tracking-wide">
                auto
              </span>
            </div>
          ) : isEditingBudget ? (
            <div className="flex items-center gap-2 mb-2">
              <input autoFocus type="number" step="0.01" value={budgetInput}
                onChange={(e) => setBudgetInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') confirmBudget(); if (e.key === 'Escape') setIsEditingBudget(false); }}
                className="flex-1 text-right text-sm font-bold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg p-2 outline-none focus:border-blue-400 transition-colors" />
              <button type="button" onClick={confirmBudget} className="p-2 bg-blue-500 text-white rounded-lg cursor-pointer"><Check size={14} /></button>
              <button type="button" onClick={() => setIsEditingBudget(false)} className="p-2 text-slate-400 hover:text-slate-600 cursor-pointer"><X size={14} /></button>
            </div>
          ) : (
            <button type="button"
              onClick={() => { setBudgetInput(String(toNum(budgetLimit))); setIsEditingBudget(true); }}
              className="text-left text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-blue-500 dark:hover:text-blue-400 border-b border-dashed border-slate-300 dark:border-slate-600 transition-colors mb-2 pb-0.5 w-fit cursor-pointer">
              {formatPrice(totalOut)} / {formatPrice(effectiveBudgetLimit)} €
            </button>
          )}
          <div className="h-3 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mb-2">
            <div className={`h-full rounded-full transition-all duration-700 ${budgetPct > 90 ? 'bg-red-500' : budgetPct > 70 ? 'bg-amber-400' : 'bg-blue-500'}`}
              style={{ width: budgetPct + '%' }} />
          </div>
          <div className="flex items-start gap-2 mb-3">
            <AlertCircle size={14} className="text-slate-400 dark:text-slate-500 mt-0.5 shrink-0" />
            <p className="text-[10px] text-slate-400 dark:text-slate-500 leading-tight">
              {totalOut > effectiveBudgetLimit
                ? <span className="text-red-500 font-bold">Budget dépassé de {formatPrice(totalOut - effectiveBudgetLimit)} €</span>
                : <span>Reste <span className={`font-bold ${(effectiveBudgetLimit - totalOut) / effectiveBudgetLimit < 0.10 ? 'text-amber-500' : 'text-slate-700 dark:text-slate-300'}`}>{formatPrice(effectiveBudgetLimit - totalOut)} €</span> avant la limite.</span>
              }
            </p>
          </div>


          {/* ── Contexte financier (depuis Revenus + Charges) ── */}
          {(totalRevenus > 0 || totalEngagements > 0) && (
            <div className="border-t border-slate-100 dark:border-slate-800 pt-3 mt-3 space-y-2">
              <p className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                Modules configurés
              </p>
              {totalRevenus > 0 ? (
                <div className="flex items-center justify-between">
                  <button type="button" onClick={() => setActiveView?.('revenus')}
                    className="flex items-center gap-1.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer">
                    <TrendingUp size={11} /> Revenus
                  </button>
                  <span className="text-[10px] font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                    +{formatPrice(totalRevenus)} €/mois
                  </span>
                </div>
              ) : (
                <button type="button" onClick={() => setActiveView?.('revenus')}
                  className="flex items-center gap-1.5 text-[9px] font-bold text-slate-400 dark:text-slate-500 hover:text-emerald-500 dark:hover:text-emerald-400 transition-colors cursor-pointer">
                  <TrendingUp size={10} />
                  <span>Configurer les revenus →</span>
                </button>
              )}
              {totalEngagements > 0 && (
                <div className="flex items-center justify-between">
                  <button type="button" onClick={() => setActiveView?.('charges')}
                    className="flex items-center gap-1.5 text-[10px] font-bold text-rose-500 dark:text-rose-400 hover:underline cursor-pointer">
                    <TrendingDown size={11} /> Charges fixes
                  </button>
                  <span className="text-[10px] font-black text-rose-500 dark:text-rose-400 tabular-nums">
                    −{formatPrice(totalEngagements)} €/mois
                  </span>
                </div>
              )}
              {totalRevenus > 0 && totalEngagements > 0 && (
                <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-2 mt-1">
                  <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                    Reste théorique
                  </span>
                  <span className={`text-[10px] font-black tabular-nums ${revenuNet >= 0 ? 'text-blue-600 dark:text-blue-400' : 'text-red-500'}`}>
                    {revenuNet >= 0 ? '+' : ''}{formatPrice(revenuNet)} €/mois
                  </span>
                </div>
              )}

            </div>
          )}

          {/* ── Budget par catégorie ── */}
          <div className="border-t border-slate-100 dark:border-slate-800 pt-3 mt-1">
            <div className="flex items-center justify-between mb-3">
              <button type="button" onClick={() => { setShowCatBudgets((v) => !v); setEditingCatId(null); }}
                className="text-[10px] font-bold text-blue-500 dark:text-blue-400 hover:underline cursor-pointer text-left">
                {showCatBudgets ? '▲ Masquer les budgets par catégorie' : '▼ Budgets par catégorie'}
              </button>
              {showCatBudgets && timeFilter !== 'month' && (
                <span className="text-[9px] text-amber-500 dark:text-amber-400 font-bold">
                  ⚡ Dépenses du mois en cours
                </span>
              )}
            </div>
            {showCatBudgets && (
              <div className="space-y-2 animate-in fade-in slide-in-from-top-1 duration-200">
                {CATEGORIES.map((cat) => {
                  const Icon      = cat.icon;
                  const spent     = catBreakdownMonthly[cat.id]?.total ?? 0;
                  const limit     = toNum(catBudgets[cat.id] ?? 0);
                  const pct       = limit > 0 ? Math.min((spent / limit) * 100, 100) : 0;
                  const isOver    = limit > 0 && spent > limit;
                  const isEditing = editingCatId === cat.id;
                  return (
                    <div key={cat.id} className="flex items-center gap-2">
                      <div className={`p-1.5 rounded-lg shrink-0 ${cat.bg} ${cat.color}`}>
                        <Icon size={11} />
                      </div>
                      <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 w-16 shrink-0 truncate">
                        {cat.label}
                      </span>
                      <div className="flex-1 min-w-0">
                        {limit > 0 && (
                          <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mb-0.5">
                            <div className={`h-full rounded-full transition-all duration-500 ${isOver ? 'bg-red-500' : pct > 80 ? 'bg-amber-400' : 'bg-blue-400'}`}
                              style={{ width: `${pct}%` }} />
                          </div>
                        )}
                        <div className="flex items-center gap-1">
                          <span className={`text-[9px] font-bold tabular-nums ${isOver ? 'text-red-500' : 'text-slate-500 dark:text-slate-400'}`}>
                            {formatPrice(spent)} €
                          </span>
                          {limit > 0 && (
                            <span className="text-[9px] text-slate-300 dark:text-slate-600">
                              / {formatPrice(limit)} €
                            </span>
                          )}
                        </div>
                      </div>
                      {/* Édition du budget */}
                      {isEditing ? (
                        <div className="flex items-center gap-1 shrink-0">
                          <input autoFocus type="number" min="0" step="0.01" placeholder="0"
                            value={catBudgetInput}
                            onChange={(e) => setCatBudgetInput(e.target.value)}
                            onKeyDown={(e) => { if (e.key === 'Enter') saveCatBudget(cat.id); if (e.key === 'Escape') setEditingCatId(null); }}
                            className="w-20 p-1 text-right text-[10px] font-bold border border-blue-300 dark:border-blue-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg outline-none" />
                          <button type="button" onClick={() => saveCatBudget(cat.id)}
                            className="p-1 bg-blue-500 text-white rounded cursor-pointer"><Check size={10} /></button>
                          <button type="button" onClick={() => setEditingCatId(null)}
                            className="p-1 text-slate-400 cursor-pointer"><X size={10} /></button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1 shrink-0">
                          {limit > 0 && (
                            <button type="button"
                              onClick={() => setCatBudgets((prev) => { const n = { ...prev }; delete n[cat.id]; return n; })}
                              title="Supprimer la limite"
                              className="text-[9px] text-slate-300 dark:text-slate-600 hover:text-red-400 cursor-pointer px-0.5 transition-colors">
                              ✕
                            </button>
                          )}
                          <button type="button"
                            onClick={() => { setEditingCatId(cat.id); setCatBudgetInput(limit > 0 ? String(limit) : ''); }}
                            className={`text-[9px] font-bold px-1.5 py-0.5 rounded cursor-pointer transition-colors ${
                              isOver
                                ? 'text-red-500 bg-red-50 dark:bg-red-900/20 hover:bg-red-100'
                                : 'text-slate-300 dark:text-slate-600 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/10'
                            }`}>
                            {limit > 0 ? (isOver ? '⚠ dépassé' : '✎') : '+ limite'}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>


      {/* ── 3+4. COMPTES & HISTORIQUE ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Comptes */}
        <div className={`bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-800 relative transition-all duration-500 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`} style={{ transitionDelay: '160ms' }}>
          <button type="button" onClick={() => setIsEditing((v) => !v)}
            aria-label={isEditing ? "Terminer l'édition" : 'Modifier les soldes'}
            className={`absolute top-5 right-5 p-2 rounded-lg transition-colors cursor-pointer ${isEditing ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400' : 'text-slate-300 dark:text-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800'}`}>
            {isEditing ? <Check size={16} /> : <Edit3 size={16} />}
          </button>
          <h3 className="font-bold text-slate-800 dark:text-slate-200 mb-5 text-[11px] uppercase tracking-widest">COMPTES & LIVRETS</h3>
          <div className="space-y-4">
            {(accounts ?? []).map((acc, i) => (
              <React.Fragment key={acc.id}>
              <div className={`flex justify-between items-center group transition-all duration-300 ${mounted ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-4'}`} style={{ transitionDelay: (200 + i * 60) + 'ms' }}>
                <div className="flex items-center gap-3.5">
                  <div className={`w-10 h-10 flex items-center justify-center rounded-xl ${acc.color ?? 'bg-slate-100 dark:bg-slate-800'}`}><Wallet size={16} /></div>
                  <div>
                    <div className="font-bold text-sm text-slate-800 dark:text-slate-200">{acc.name}</div>
                    <div className="text-[9px] text-slate-400 dark:text-slate-500 uppercase font-bold tracking-wider mt-0.5">{acc.type}</div>
                  </div>
                </div>
                {isEditing ? (
                  <input type="text" inputMode="decimal" value={acc.balance}
                    onChange={(e) => updateBalance(acc.id, e.target.value)}
                    onBlur={() => toast.success(`Solde "${acc.name}" mis à jour`)}
                    className="w-24 p-1.5 text-right font-mono font-bold text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-lg outline-none focus:border-emerald-400 transition-colors" />
                ) : (
                  <div className="text-right">
                    <div className="font-mono font-bold text-slate-700 dark:text-slate-300">
                      {formatPrice(toNum(acc.balance))} €
                    </div>
                    {/* Indicateur de réconciliation */}
                    {(() => {
                      const linked = transactions.filter((t) => t.accountId === acc.id);
                      if (!linked.length) return null;
                      const txSum = linked.reduce((s, t) => s + t.amount, 0);
                      return (
                        <button type="button"
                          onClick={() => { setReconcilingId(acc.id); setReconcileInput(String(toNum(acc.balance))); }}
                          className="text-[9px] font-bold text-slate-400 dark:text-slate-500 hover:text-blue-500 dark:hover:text-blue-400 transition-colors cursor-pointer mt-0.5">
                          {linked.length} op. · {txSum >= 0 ? '+' : ''}{formatPrice(txSum)} € lié
                        </button>
                      );
                    })()}
                  </div>
                )}
              </div>
              {/* Formulaire de réconciliation inline */}
              {reconcilingId === acc.id && (
                <div className="mt-3 p-3 bg-blue-50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-800/30 rounded-xl animate-in fade-in duration-150">
                  <p className="text-[10px] font-bold text-blue-700 dark:text-blue-400 mb-2">
                    Solde réel (depuis votre banque)
                  </p>
                  <div className="flex items-center gap-2">
                    <input autoFocus type="number" step="0.01"
                      value={reconcileInput}
                      onChange={(e) => setReconcileInput(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') handleReconcile(acc); if (e.key === 'Escape') setReconcilingId(null); }}
                      className="flex-1 p-2 text-right text-sm font-bold border border-blue-200 dark:border-blue-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white rounded-lg outline-none" />
                    <span className="text-xs font-bold text-slate-400">€</span>
                    <button type="button" onClick={() => handleReconcile(acc)}
                      className="p-2 bg-blue-500 text-white rounded-lg cursor-pointer hover:bg-blue-600 transition-colors">
                      <Check size={14} />
                    </button>
                    <button type="button" onClick={() => setReconcilingId(null)}
                      className="p-2 text-slate-400 hover:text-slate-600 cursor-pointer">
                      <X size={14} />
                    </button>
                  </div>
                  {reconcileInput && !isNaN(parseFloat(reconcileInput)) && (
                    <p className="text-[9px] text-slate-400 dark:text-slate-500 mt-2">
                      {(() => {
                        const delta = parseFloat((parseFloat(reconcileInput) - toNum(acc.balance)).toFixed(2));
                        if (Math.abs(delta) < 0.01) return '✓ Solde déjà correct';
                        return `Ajustement de ${delta > 0 ? '+' : ''}${formatPrice(delta)} € — une transaction d'ajustement sera créée`;
                      })()}
                    </p>
                  )}
                </div>
              )}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Historique */}
        <div className={`bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-800 transition-all duration-500 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`} style={{ transitionDelay: '240ms' }}>

          {/* Header */}
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-bold text-slate-800 dark:text-slate-200 text-sm">
              Opérations
              {filtered.length > 0 && <span className="ml-2 text-[10px] font-normal text-slate-400">({filtered.length})</span>}
            </h3>
            {!isAddingTx && (
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                  <input type="text" placeholder="Rechercher…" value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-8 pr-3 py-1.5 bg-slate-50 dark:bg-slate-800 border-none rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 placeholder:text-slate-400 w-28 focus:w-40 transition-all outline-none" />
                </div>
                <button type="button"
                  onClick={() => { setIsAddingTx(true); setTimeout(() => addInputRef.current?.focus(), 50); }}
                  aria-label="Ajouter une transaction (N)"
                  className="p-1.5 bg-slate-900 dark:bg-emerald-600 text-white rounded-lg hover:bg-emerald-600 dark:hover:bg-emerald-500 transition-all active:scale-95 cursor-pointer">
                  <Plus size={14} />
                </button>
              </div>
            )}
          </div>

          {/* Filtres catégorie */}
          {!isAddingTx && !editingTxId && (
            <div className="mb-4">
              <div className="flex flex-wrap gap-1.5 py-1">
                <button type="button" onClick={() => setActiveCatFilter(null)}
                  className={`shrink-0 px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${!activeCatFilter ? 'bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-900' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'}`}>
                  Tout
                </button>
                <button type="button" onClick={() => setActiveCatFilter(activeCatFilter === 'in' ? null : 'in')}
                  className={`shrink-0 px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${activeCatFilter === 'in' ? 'bg-emerald-500 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'}`}>
                  ↑ Entrées
                </button>
                {CATEGORIES.map((cat) => {
                  const isActive = activeCatFilter === cat.id;
                  return (
                    <button key={cat.id} type="button" onClick={() => setActiveCatFilter(isActive ? null : cat.id)}
                      className={`shrink-0 flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${isActive ? cat.bg + ' ' + cat.color + ' ring-1 ' + cat.ring : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'}`}>
                      <cat.icon size={10} />{cat.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ── Formulaire saisie rapide ── */}
          {isAddingTx && (
            <div className="mb-5 bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-blue-100 dark:border-blue-900/30 animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="flex justify-between items-center mb-3">
                <span className="text-xs font-bold text-blue-600 dark:text-blue-400 uppercase">Saisie Rapide</span>
                <button type="button" onClick={() => setIsAddingTx(false)} aria-label="Annuler" className="cursor-pointer">
                  <X size={16} className="text-slate-400 hover:text-slate-600 transition-colors" />
                </button>
              </div>

              {/* Type */}
              <div className="flex gap-2 mb-3">
                {[['out', 'Dépense'], ['in', 'Entrée']].map(([type, label]) => (
                  <button key={type} type="button" onClick={() => setNewTx((t) => ({ ...t, type }))}
                    className={`flex-1 py-1.5 rounded-lg text-[10px] font-bold uppercase transition-colors cursor-pointer ${newTx.type === type ? (type === 'out' ? 'bg-rose-500 text-white' : 'bg-emerald-500 text-white') : 'bg-white dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700'}`}>
                    {label}
                  </button>
                ))}
              </div>

              {/* Date picker ← NOUVEAU */}
              <div className="mb-3">
                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 flex items-center gap-1">
                  <Calendar size={10} /> Date
                </p>
                <input type="date" value={newTx.date} max={todayIso()}
                  onChange={(e) => setNewTx((t) => ({ ...t, date: e.target.value }))}
                  className="w-full p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-bold outline-none focus:border-blue-400 transition-colors cursor-pointer" />
              </div>

              {/* Sélecteur de compte */}
              <div className="mb-3">
                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">
                  {newTx.type === 'out' ? 'Débiter depuis' : 'Créditer sur'}
                </p>
                <div className="flex gap-1.5 overflow-x-auto pb-1">
                  {(accounts ?? []).map((acc) => {
                    const isSel = selectedAccountId === acc.id;
                    return (
                      <button key={acc.id} type="button" onClick={() => setSelectedAccountId(acc.id)}
                        className={`shrink-0 px-3 py-1.5 rounded-xl text-[10px] font-bold border transition-all cursor-pointer ${isSel ? 'bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-900 border-slate-800 shadow-sm' : 'bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:border-slate-400'}`}>
                        {acc.name}
                        <span className={`ml-1.5 ${isSel ? 'opacity-70' : 'opacity-50'}`}>
                          {formatPrice(toNum(acc.balance))} €
                        </span>
                      </button>
                    );
                  })}
                  <button type="button" onClick={() => setSelectedAccountId(null)}
                    className={`shrink-0 px-3 py-1.5 rounded-xl text-[10px] font-bold border transition-all cursor-pointer ${selectedAccountId === null ? 'bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-900 border-slate-800 shadow-sm' : 'bg-white dark:bg-slate-800 text-slate-400 border-slate-200 dark:border-slate-700 hover:border-slate-400'}`}>
                    Sans compte
                  </button>
                </div>
              </div>

              {/* Libellé + montant */}
              <div className="flex gap-2 mb-3">
                <input ref={addInputRef} type="text" placeholder="Libellé" value={newTx.name}
                  onChange={(e) => setNewTx((t) => ({ ...t, name: e.target.value }))}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddTx()}
                  className="flex-1 p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder:text-slate-400 text-sm font-bold outline-none focus:border-blue-400 transition-colors" />
                <input type="text" inputMode="decimal" placeholder="€" value={newTx.amount}
                  onChange={(e) => setNewTx((t) => ({ ...t, amount: e.target.value }))}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddTx()}
                  className="w-24 p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder:text-slate-400 text-sm font-bold outline-none focus:border-blue-400 transition-colors" />
              </div>

              {/* Catégories dépenses */}
              {newTx.type === 'out' && (
                <div className="flex gap-2 overflow-x-auto pb-2 mb-3">
                  {CATEGORIES.map((cat) => {
                    const isActive = newTx.category === cat.id;
                    return (
                      <button key={cat.id} type="button" onClick={() => setNewTx((t) => ({ ...t, category: cat.id }))}
                        className={`flex flex-col items-center gap-1 min-w-[50px] p-2 rounded-xl border transition-all cursor-pointer ${isActive ? cat.ring + ' bg-white dark:bg-slate-800 shadow-sm ring-1' : 'border-transparent hover:bg-white dark:hover:bg-slate-800'}`}>
                        <div className={`p-1.5 rounded-full ${cat.bg} ${cat.color}`}><cat.icon size={14} /></div>
                        <span className="text-[9px] font-medium text-slate-500">{cat.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Catégories revenus ← NOUVEAU */}
              {newTx.type === 'in' && (
                <div className="mb-3">
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Catégorie du revenu</p>
                  <div className="flex gap-2 overflow-x-auto pb-2">
                    {INCOME_CATEGORIES.map((cat) => {
                      const isActive = newTx.incomeCategory === cat.id;
                      return (
                        <button key={cat.id} type="button"
                          onClick={() => setNewTx((t) => ({ ...t, incomeCategory: cat.id }))}
                          className={`flex flex-col items-center gap-1 min-w-[50px] p-2 rounded-xl border transition-all cursor-pointer ${isActive ? cat.ring + ' bg-white dark:bg-slate-800 shadow-sm ring-1' : 'border-transparent hover:bg-white dark:hover:bg-slate-800'}`}>
                          <div className={`p-1.5 rounded-full ${cat.bg} ${cat.color}`}><cat.icon size={14} /></div>
                          <span className="text-[9px] font-medium text-slate-500">{cat.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <button type="button" onClick={handleAddTx} disabled={!newTx.name.trim() || !toNum(newTx.amount)}
                className="w-full bg-slate-800 dark:bg-blue-600 text-white p-2.5 rounded-lg text-xs font-bold hover:bg-slate-700 active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer">
                Ajouter
              </button>
            </div>
          )}

          {/* Liste transactions */}
          <div className="space-y-2 overflow-y-auto max-h-[50vh] lg:max-h-none pr-1">
            {filtered.length === 0 ? (
              <div className="text-center text-xs text-slate-400 dark:text-slate-500 py-8 italic border-2 border-dashed border-slate-100 dark:border-slate-800 rounded-xl">
                <Calendar size={20} className="mx-auto mb-2 opacity-40" />
                Aucune transaction sur cette période
              </div>
            ) : (
              filtered.map((t, i) => {
                const cat  = getCat(t.category);
                const Icon = cat.icon;
                const isEditingThis = editingTxId === t.id;

                return (
                  <SwipeToDelete key={t.id} onDelete={() => handleDeleteTx(t.id, t.name)} disabled={!!editingTxId}>
                    {isEditingThis ? (
                      <div className="p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800/30 rounded-xl animate-in fade-in duration-150">
                        <div className="flex gap-2 mb-2">
                          <input autoFocus type="text" value={editingTxData.name}
                            onChange={(e) => setEditingTxData((d) => ({ ...d, name: e.target.value }))}
                            onKeyDown={(e) => { if (e.key === 'Enter') saveEditTx(); if (e.key === 'Escape') setEditingTxId(null); }}
                            className="flex-1 p-2 rounded-lg border border-blue-200 dark:border-blue-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-bold outline-none" />
                          <input type="text" value={editingTxData.amount}
                            onChange={(e) => setEditingTxData((d) => ({ ...d, amount: e.target.value }))}
                            onKeyDown={(e) => { if (e.key === 'Enter') saveEditTx(); if (e.key === 'Escape') setEditingTxId(null); }}
                            placeholder="€"
                            className="flex-1 p-2 rounded-lg border border-blue-200 dark:border-blue-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-bold outline-none" />
                        </div>
                        <div className="flex gap-2">
                          {[['out', '− Dépense'], ['in', '+ Entrée']].map(([type, sym]) => (
                            <button key={type} type="button"
                              onClick={() => setEditingTxData((d) => ({ ...d, type }))}
                              className={`flex-1 py-1 rounded-lg text-[10px] font-bold transition-colors cursor-pointer ${editingTxData.type === type ? (type === 'out' ? 'bg-rose-500 text-white' : 'bg-emerald-500 text-white') : 'bg-white dark:bg-slate-800 text-slate-500 border border-slate-200'}`}>
                              {sym}
                            </button>
                          ))}
                          <button type="button" onClick={saveEditTx} className="p-2 bg-blue-500 text-white rounded-lg cursor-pointer"><Check size={14} /></button>
                          <button type="button" onClick={() => setEditingTxId(null)} className="p-2 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"><X size={14} /></button>
                        </div>
                      </div>
                    ) : (
                      <div
                        style={{ animationDelay: i * 40 + 'ms' }}
                        className="flex justify-between items-center p-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-xl transition-all cursor-default group border border-transparent hover:border-slate-100 dark:hover:border-slate-700/50 animate-in fade-in slide-in-from-bottom-1 [animation-fill-mode:both]"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className={`p-2 rounded-lg shrink-0 ${cat.bg} ${cat.color}`}>
                            <Icon size={16} />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-700 dark:text-slate-200 truncate flex items-center gap-1">
                              {t.name}
                              {t.auto && <span className="text-[8px] px-1 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-500 rounded font-bold">AUTO</span>}
                            </div>
                            <div className="text-[10px] text-slate-400 dark:text-slate-500 capitalize">
                              {fmtTxDate(t.date)} · {cat.label}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className={`font-mono text-xs font-bold ${t.amount > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-800 dark:text-slate-300'}`}>
                            {t.amount > 0 ? '+' : ''}{formatPrice(t.amount)} €
                          </span>
                          <button type="button" onClick={() => startEditTx(t)} aria-label="Modifier"
                            className="text-slate-300 dark:text-slate-600 hover:text-blue-500 dark:hover:text-blue-400 opacity-0 group-hover:opacity-100 transition-opacity hidden sm:block cursor-pointer">
                            <Pencil size={13} />
                          </button>
                          {confirmTxId === t.id ? (
                            <div className="flex items-center gap-1 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/30 rounded-lg px-2 py-1 animate-in fade-in duration-150">
                              <span className="text-[10px] font-bold text-red-500">Sûr ?</span>
                              <button type="button" onClick={() => handleDeleteTx(t.id, t.name)} className="p-0.5 bg-red-500 text-white rounded cursor-pointer"><Check size={10} /></button>
                              <button type="button" onClick={() => setConfirmTxId(null)} className="p-0.5 text-slate-400 hover:text-slate-600 cursor-pointer"><X size={10} /></button>
                            </div>
                          ) : (
                            <button type="button" onClick={() => setConfirmTxId(t.id)} aria-label={`Supprimer ${t.name}`}
                              className="text-slate-300 dark:text-slate-600 hover:text-red-500 dark:hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity hidden sm:block cursor-pointer">
                              <Trash2 size={13} />
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </SwipeToDelete>
                );
              })
            )}
          </div>
        </div>
      </div>
      {/* ── Modal import CSV/OFX ── */}
      {showImporter && (
        <BankImporter
          existingTransactions={transactions}
          accounts={accounts}
          onImport={handleBankImport}
          onClose={() => setShowImporter(false)}
        />
      )}
    </div>
  );
};

export default Liquidites;
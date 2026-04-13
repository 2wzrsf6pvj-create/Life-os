import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Receipt, Plus, Trash2, Home, Sparkles, Briefcase,
  TrendingUp, TrendingDown, X, Check, Pencil, RefreshCw, Search, ChevronDown, ArrowLeftRight, Scale,
} from 'lucide-react';
import { formatPrice }     from '../../utils/helpers';
import { toNum }           from '../../utils/helpers';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { toast }           from '../../hooks/useToast';
import SwipeToDelete       from '../ui/SwipeToDelete';
import { STORAGE_KEYS } from '../../constants/storageKeys';
// Source unique : FREQUENCIES + helpers de conversion fréquence → mensuel.
// Charges.jsx dupliquait ce bloc ; tout passe désormais par utils/finance.js.
import { FREQUENCIES, getFreq, subMonthly as monthlyAmt, chargeMonthly } from '../../utils/finance';
// #17 — Calendrier des prélèvements
import ChargesCalendar from './ChargesCalendar';

// ── Trimestre dynamique ───────────────────────────────────────────────────────
const getQuarterLabel = () => {
  const now = new Date();
  return `PRÉVISIONNEL T${Math.ceil((now.getMonth() + 1) / 3)} ${now.getFullYear()}`;
};

const isValidPrice = (v) => {
  const n = toNum(String(v));
  return !isNaN(n) && n > 0;
};

// ── Constantes ────────────────────────────────────────────────────────────────
const DEFAULT_CHARGES = [
  { id: 'urssaf', label: 'URSSAF (22 %)', amount: 540,  freq: 'monthly', rate: 0.22 },
  { id: 'cfe',    label: 'CFE',           amount: 250,  freq: 'annual',  rate: null },
];

const TABS = [
  { id: 'Fixe',    label: 'Nécessité', icon: Home,      bar: 'bg-emerald-500', color: 'text-slate-600 dark:text-slate-400',   activeBg: 'bg-slate-700 dark:bg-slate-600 text-white',  desc: 'Impossible à couper : loyer bureau, assurances, hébergement.' },
  { id: 'Plaisir', label: 'Perso',     icon: Sparkles,  bar: 'bg-purple-500',  color: 'text-purple-600 dark:text-purple-400', activeBg: 'bg-purple-500 dark:bg-purple-600 text-white', desc: 'Loisirs et confort personnel : streaming, musique, gaming.'   },
  { id: 'Pro',     label: 'Pro',       icon: Briefcase, bar: 'bg-blue-500',    color: 'text-blue-600 dark:text-blue-400',     activeBg: 'bg-blue-600 dark:bg-blue-500 text-white',    desc: 'Outils métier potentiellement déductibles fiscalement.'      },
];

const NEW_SUB_DEFAULT = (type) => ({ name: '', cost: '', freq: 'monthly', type, recurring: false });

// ── Régimes sociaux ───────────────────────────────────────────────────────────
const PRESETS = [
  {
    id: 'ae_commerce',
    label: 'AE · Commerçant / Artisan',
    desc:  '22 % sur CA toutes charges comprises',
    charges: [
      { id: 'urssaf', label: 'URSSAF',  rate: 0.22,  amount: 0,   freq: 'monthly' },
      { id: 'cfe',    label: 'CFE',     rate: null,  amount: 120, freq: 'annual'  },
    ],
  },
  {
    id: 'ae_liberal',
    label: 'AE · Libéral non réglementé',
    desc:  '22 % sur recettes + CFE',
    charges: [
      { id: 'urssaf', label: 'URSSAF BNC', rate: 0.22,  amount: 0,   freq: 'monthly' },
      { id: 'cfe',    label: 'CFE',        rate: null,  amount: 120, freq: 'annual'  },
    ],
  },
  {
    id: 'ae_cipav',
    label: 'AE · Libéral réglementé (CIPAV)',
    desc:  '23,8 % sur recettes (CIPAV)',
    charges: [
      { id: 'cipav', label: 'CIPAV', rate: 0.238, amount: 0,   freq: 'monthly' },
      { id: 'cfe',   label: 'CFE',  rate: null,  amount: 120, freq: 'annual'  },
    ],
  },
  {
    id: 'custom',
    label: 'Personnalisé',
    desc:  'Saisir manuellement chaque charge',
    charges: [],
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// Charges reçoit charges/setCharges/caMensuel/setCaMensuel depuis Finance.jsx
// (via useFinanceEngine) → une seule source de vérité pour ces données.
const Charges = ({ subs, setSubs, charges, setCharges, caMensuel, setCaMensuel, setActiveView }) => {

  const [mounted, setMounted]     = useState(false);
  const [activeTab, setActiveTab] = useState('Fixe');
  const [searchTerm, setSearchTerm] = useState('');

  const [isCollapsed, setIsCollapsed] = useLocalStorage(STORAGE_KEYS.CHARGES_COLLAPSED, false);

  const [isAdding, setIsAdding]     = useState(false);
  const [newSub, setNewSub]         = useState(NEW_SUB_DEFAULT('Fixe'));
  const [confirmId, setConfirmId]   = useState(null);
  const [editingSub, setEditingSub] = useState(null);
  const [reCategId, setReCategId]   = useState(null);

  const [subsHistory,     setSubsHistory]     = useLocalStorage(STORAGE_KEYS.SUBS_HISTORY,     {});
  const [chargesHistory,  setChargesHistory]  = useLocalStorage(STORAGE_KEYS.CHARGES_HISTORY,  {});

  const [editingChargeId, setEditingChargeId]   = useState(null);
  const [editChargeData, setEditChargeData]     = useState({ amount: '', freq: 'monthly', rate: '' });
  const [isAddingCharge, setIsAddingCharge]     = useState(false);
  const [newCharge, setNewCharge]               = useState({ label: '', amount: '', freq: 'monthly' });
  const [confirmChargeId, setConfirmChargeId]   = useState(null);
  const [isChoosingRegime, setIsChoosingRegime] = useState(false);


  const subsRef    = useRef(subs);
  const chargesRef = useRef(charges);
  useEffect(() => { subsRef.current    = subs;    }, [subs]);
  useEffect(() => { chargesRef.current = charges; }, [charges]);

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 60);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const handler = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        setNewSub(NEW_SUB_DEFAULT(activeTab));
        setIsAdding(true);
        setEditingSub(null);
      }
      if (e.key === 'Escape') {
        setIsAdding(false);
        setEditingSub(null);
        setEditingChargeId(null);
        setIsAddingCharge(false);
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [activeTab]);

  // ── Navigation ────────────────────────────────────────────────────────────
  const switchTab = useCallback((id) => {
    setActiveTab(id);
    setIsAdding(false);
    setEditingSub(null);
    setSearchTerm('');
    setNewSub(NEW_SUB_DEFAULT(id));
    setConfirmId(null);
    setConfirmChargeId(null);
    setReCategId(null);
  }, []);

  const activeTabDef = useMemo(() => TABS.find((t) => t.id === activeTab), [activeTab]);

  // ── Calculs ───────────────────────────────────────────────────────────────
  const totalSubs = useMemo(
    () => subs.reduce((acc, s) => acc + monthlyAmt(s), 0),
    [subs],
  );

  const tabTotals = useMemo(
    () => Object.fromEntries(
      TABS.map((t) => [t.id, subs.filter((s) => s.type === t.id).reduce((acc, s) => acc + monthlyAmt(s), 0)])
    ),
    [subs],
  );

  const currentSubs = useMemo(() => {
    const base = subs
      .filter((s) => s.type === activeTab)
      .sort((a, b) => monthlyAmt(b) - monthlyAmt(a));
    if (!searchTerm.trim()) return base;
    return base.filter((s) => s.name.toLowerCase().includes(searchTerm.toLowerCase()));
  }, [subs, activeTab, searchTerm]);

  const activeTabTotal = useMemo(() => tabTotals[activeTab] ?? 0, [tabTotals, activeTab]);

  const ca = useMemo(() => toNum(caMensuel), [caMensuel]);

  const totalCharges = useMemo(
    () => charges.reduce((acc, c) => acc + chargeMonthly(c, ca), 0),
    [charges, ca],
  );

  const recurringCount = useMemo(() => subs.filter((s) => s.recurring).length, [subs]);

  // ── Snapshots mensuels ────────────────────────────────────────────────────
  useEffect(() => {
    if (totalSubs <= 0) return;
    const now = new Date();
    const key = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    setSubsHistory((prev) => {
      if (prev[key] != null) return prev;
      return { ...prev, [key]: Math.round(totalSubs * 100) / 100 };
    });
  }, [totalSubs, setSubsHistory]);

  useEffect(() => {
    if (totalCharges <= 0) return;
    const now = new Date();
    const key = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    setChargesHistory((prev) => {
      if (prev[key] != null) return prev;
      return { ...prev, [key]: Math.round(totalCharges * 100) / 100 };
    });
  }, [totalCharges, setChargesHistory]);

  const delta = useMemo(() => {
    const now  = new Date();
    const prev = now.getMonth() === 0
      ? `${now.getFullYear() - 1}-12`
      : `${now.getFullYear()}-${String(now.getMonth()).padStart(2, '0')}`;
    const prevTotal = subsHistory[prev] ?? null;
    return prevTotal !== null ? totalSubs - prevTotal : null;
  }, [totalSubs, subsHistory]);

  const historyPoints = useMemo(() => {
    return Object.entries(subsHistory)
      .map(([key, val]) => ({ key, val }))
      .sort((a, b) => a.key.localeCompare(b.key))
      .slice(-12);
  }, [subsHistory]);

  const isNew = useMemo(() => {
    const now = Date.now();
    return (s) => s.addedAt && (now - s.addedAt) < 30 * 24 * 60 * 60 * 1000;
  }, []);

  // ── Actions abonnements ───────────────────────────────────────────────────
  const handleAdd = useCallback(() => {
    if (!newSub.name.trim() || !isValidPrice(newSub.cost)) return;
    const item = {
      id:        Date.now() + Math.random(),
      name:      newSub.name.trim(),
      cost:      toNum(newSub.cost),
      freq:      newSub.freq,
      type:      activeTab,
      recurring: newSub.recurring,
      addedAt:   Date.now(),
    };
    setSubs((prev) => [...prev, item].sort((a, b) => monthlyAmt(b) - monthlyAmt(a)));
    toast.success(`"${item.name}" ajouté${item.recurring ? ' (récurrent)' : ''}`);
    setNewSub(NEW_SUB_DEFAULT(activeTab));
    setIsAdding(false);
  }, [newSub, activeTab, setSubs]);

  const handleDelete = useCallback((id) => {
    const sub = subsRef.current.find((s) => s.id === id);
    setSubs((prev) => prev.filter((s) => s.id !== id));
    setConfirmId(null);
    if (sub) toast.success(`"${sub.name}" supprimé`);
  }, [setSubs]);

  const toggleRecurring = useCallback((id) => {
    const sub = subsRef.current.find((s) => s.id === id);
    if (!sub) return;
    setSubs((prev) => prev.map((s) => s.id === id ? { ...s, recurring: !s.recurring } : s));
    // BUG CORRIGÉ : toast.info n'existe pas → toast.success
    toast.success(`"${sub.name}" ${sub.recurring ? 'ne sera plus importé' : 'sera importé chaque mois'}`);
  }, [setSubs]);

  const reCategorize = useCallback((id, newType) => {
    const sub = subsRef.current.find((s) => s.id === id);
    if (!sub) return;
    setSubs((prev) => prev.map((s) => s.id === id ? { ...s, type: newType } : s));
    setReCategId(null);
    toast.success(`"${sub.name}" déplacé vers ${TABS.find((t) => t.id === newType)?.label}`);
  }, [setSubs]);

  const startEditSub = useCallback((s) => {
    setEditingSub({ id: s.id, name: s.name, cost: String(s.cost), freq: s.freq ?? 'monthly' });
    setIsAdding(false);
  }, []);

  const saveEditSub = useCallback(() => {
    if (!editingSub || !editingSub.name.trim() || !isValidPrice(editingSub.cost)) return;
    setSubs((prev) =>
      prev
        .map((s) => s.id === editingSub.id
          ? { ...s, name: editingSub.name.trim(), cost: toNum(editingSub.cost), freq: editingSub.freq }
          : s
        )
        .sort((a, b) => monthlyAmt(b) - monthlyAmt(a)),
    );
    toast.success(`"${editingSub.name.trim()}" mis à jour`);
    setEditingSub(null);
  }, [editingSub, setSubs]);

  // ── Actions charges sociales ──────────────────────────────────────────────
  const startEditCharge = useCallback((c) => {
    setEditingChargeId(c.id);
    setEditChargeData({
      amount: String(c.amount),
      freq:   c.freq ?? 'monthly',
      rate:   c.rate != null ? String(Math.round(c.rate * 1000) / 10) : '',
    });
    setIsAddingCharge(false);
    setConfirmChargeId(null);
  }, []);

  const saveCharge = useCallback((id) => {
    const c      = chargesRef.current.find((ch) => ch.id === id);
    const amount = toNum(editChargeData.amount);

    if (editChargeData.rate !== '') {
      const rateVal = toNum(editChargeData.rate);
      if (rateVal <= 0 || rateVal > 100) {
        toast.error('Le taux doit être compris entre 0 et 100 (ex : "22" pour 22 %)');
        return;
      }
    }
    if (c?.rate == null && amount <= 0) {
      toast.error('Le montant doit être supérieur à 0 €');
      return;
    }

    setCharges((prev) => prev.map((ch) =>
      ch.id === id
        ? {
            ...ch,
            amount,
            freq: editChargeData.freq,
            rate: editChargeData.rate !== '' ? toNum(editChargeData.rate) / 100 : ch.rate,
          }
        : ch,
    ));
    toast.success('Charge mise à jour');
    setEditingChargeId(null);
  }, [editChargeData, setCharges]);

  const applyPreset = useCallback((preset) => {
    if (preset.id === 'custom') {
      setIsChoosingRegime(false);
      // BUG CORRIGÉ : toast.info n'existe pas → toast.success
      toast.success('Mode personnalisé — modifiez chaque charge individuellement.');
      return;
    }
    setCharges(preset.charges.map((c) => ({ ...c })));
    setIsChoosingRegime(false);
    toast.success(`Régime "${preset.label}" appliqué`);
    const hasRateBased = preset.charges.some((c) => c.rate && c.amount === 0);
    if (hasRateBased && ca <= 0) {
      setTimeout(() => toast.success('Saisissez votre CA mensuel pour calculer les cotisations URSSAF/CIPAV.'), 600);
    }
  }, [ca, setCharges]);

  const syncCharge = useCallback((id) => {
    const c = chargesRef.current.find((ch) => ch.id === id);
    if (!c || !c.rate || ca <= 0) return;
    const calculated = Math.round(ca * c.rate * 100) / 100;
    setCharges((prev) => prev.map((ch) => ch.id === id ? { ...ch, amount: calculated } : ch));
    toast.success(`${c.label} mis à jour : ${formatPrice(calculated)} €/mois`);
  }, [ca, setCharges]);

  const handleAddCharge = useCallback(() => {
    if (!newCharge.label.trim() || !isValidPrice(newCharge.amount)) return;
    const charge = {
      id:     'custom_' + Date.now(),
      label:  newCharge.label.trim(),
      amount: toNum(newCharge.amount),
      freq:   newCharge.freq,
    };
    setCharges((prev) => [...prev, charge]);
    toast.success(`"${charge.label}" ajouté`);
    setNewCharge({ label: '', amount: '', freq: 'monthly' });
    setIsAddingCharge(false);
  }, [newCharge, setCharges]);

  const cancelAddCharge = useCallback(() => {
    setIsAddingCharge(false);
    setNewCharge({ label: '', amount: '', freq: 'monthly' });
  }, []);

  const deleteCharge = useCallback((id) => {
    setCharges((prev) => prev.filter((c) => c.id !== id));
    setConfirmChargeId(null);
    toast.success('Charge supprimée');
  }, [setCharges]);

  const openAddCharge = useCallback(() => {
    setIsAddingCharge(true);
    setEditingChargeId(null);
    setConfirmChargeId(null);
  }, []);

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col gap-6">

      {/* ── Toggle Revenus / Charges + bouton Historique ── */}
      <div className="flex items-center justify-between">
        <div className="flex p-1 bg-slate-100 dark:bg-slate-800 rounded-2xl gap-1">
          <button type="button" onClick={() => setActiveView?.('revenus')}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all cursor-pointer">
            <TrendingUp size={15} /> Revenus
          </button>
          <button type="button" onClick={() => setActiveView?.('comparatif')}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all cursor-pointer">
            <Scale size={15} /> Comparatif
          </button>
          <button type="button"
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold bg-rose-600 text-white shadow-sm cursor-pointer">
            <TrendingDown size={15} /> Dépenses
          </button>
        </div>
        {(historyPoints.length >= 1 || Object.keys(chargesHistory).length >= 1) && (
          <button
            type="button"
            onClick={() => setActiveView?.('charges-history')}
            className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-slate-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/10 border border-slate-200 dark:border-slate-700 hover:border-rose-200 dark:hover:border-rose-800/50 transition-all cursor-pointer shadow-sm"
          >
            <ChevronDown size={13} className="-rotate-90" />
            Historique
          </button>
        )}
      </div>

      {/* #17 — Calendrier mensuel des prélèvements (charges + abonnements) */}
      {(charges.length > 0 || subs.length > 0) && (
        <ChargesCalendar charges={charges} subs={subs} />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">

      {/* ── CHARGES SOCIALES ── */}
      <div className="lg:sticky lg:top-6">
        <div className={`bg-rose-50 dark:bg-rose-900/10 border border-rose-100 dark:border-rose-900/30 p-6 rounded-3xl relative overflow-hidden transition-all duration-500 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
          <div className="absolute -right-6 -top-6 text-rose-100 dark:text-rose-900/20 opacity-50 pointer-events-none">
            <TrendingDown size={100} />
          </div>
          <div className="relative z-10">
            <div className="flex items-start justify-between mb-1.5">
              <h3 className="font-bold text-rose-800 dark:text-rose-400 flex items-center gap-2 text-base">
                <TrendingDown size={18} className="text-rose-600 dark:text-rose-500" /> Charges Sociales
              </h3>
              <button
                type="button"
                onClick={() => setIsChoosingRegime((v) => !v)}
                className="text-[9px] font-bold text-rose-400 hover:text-rose-600 dark:hover:text-rose-300 border border-rose-200 dark:border-rose-800/50 hover:border-rose-400 px-2 py-1 rounded-lg transition-colors cursor-pointer flex items-center gap-1"
              >
                Choisir un régime
              </button>
            </div>
            <p className="text-[9px] font-bold uppercase tracking-widest text-rose-500 dark:text-rose-500/80 mb-3">
              {getQuarterLabel()}
            </p>

            {isChoosingRegime && (
              <div className="mb-4 p-3 bg-white/70 dark:bg-slate-900/50 rounded-xl border border-rose-200/70 dark:border-rose-800/40 animate-in fade-in slide-in-from-top-1 duration-200 space-y-1.5">
                <p className="text-[9px] font-bold text-rose-500 dark:text-rose-400 uppercase tracking-widest mb-2">
                  Sélectionnez votre régime
                </p>
                {PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className="w-full text-left px-3 py-2 rounded-lg bg-white dark:bg-slate-800 border border-rose-100 dark:border-rose-900/30 hover:border-rose-300 dark:hover:border-rose-700 hover:bg-rose-50 dark:hover:bg-rose-900/20 transition-all cursor-pointer group"
                  >
                    <div className="text-xs font-bold text-rose-800 dark:text-rose-300 group-hover:text-rose-900 dark:group-hover:text-rose-200">
                      {preset.label}
                    </div>
                    <div className="text-[9px] text-rose-400 dark:text-rose-500 mt-0.5">{preset.desc}</div>
                  </button>
                ))}
                <button type="button" onClick={() => setIsChoosingRegime(false)}
                  className="w-full text-center text-[9px] text-rose-300 hover:text-rose-500 pt-1 cursor-pointer">
                  Annuler
                </button>
              </div>
            )}

            <div className="mb-5 p-3 bg-white/60 dark:bg-slate-900/40 rounded-xl border border-rose-200/60 dark:border-rose-800/40">
              <label className="block text-[9px] font-bold text-rose-500 dark:text-rose-400 uppercase tracking-widest mb-1.5">
                CA mensuel prévisionnel
              </label>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <input
                    type="number"
                    inputMode="numeric"
                    placeholder="ex : 3 000"
                    value={caMensuel}
                    onChange={(e) => setCaMensuel(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-bold bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800/50 rounded-lg outline-none focus:border-rose-400 text-rose-900 dark:text-rose-100 placeholder:text-rose-300 dark:placeholder:text-rose-700 transition-colors"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-rose-400">€</span>
                </div>
                {ca > 0 && (
                  <div className="text-[9px] font-bold text-rose-400 dark:text-rose-500 text-right shrink-0 leading-tight">
                    Cotisations<br />calculées ↓
                  </div>
                )}
              </div>
              {ca <= 0 && (
                <p className="text-[9px] text-rose-400 dark:text-rose-500 mt-1.5 leading-relaxed">
                  Renseignez votre CA pour calculer automatiquement les cotisations variables.
                </p>
              )}
            </div>

            <div className="space-y-2">
              {charges.map((c, i) => {
                const freq          = getFreq(c.freq ?? 'monthly');
                const isMonthly     = (c.freq ?? 'monthly') === 'monthly';
                const monthly       = chargeMonthly(c, ca);
                const calculated    = c.rate && ca > 0 ? Math.round(ca * c.rate * 100) / 100 : null;
                const storedMonthly = getFreq(c.freq ?? 'monthly').toMonthly(c.amount);
                const needsSync     = calculated !== null && Math.abs(calculated - storedMonthly) > 0.01;
                const isEditing     = editingChargeId === c.id;

                return (
                  <div
                    key={c.id}
                    className={`rounded-xl border transition-all duration-300 ${mounted ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-4'} ${isEditing ? 'border-rose-300 dark:border-rose-700 bg-white/70 dark:bg-slate-900/50' : 'border-transparent'}`}
                    style={{ transitionDelay: `${i * 60}ms` }}
                  >
                    <div className="flex items-center justify-between px-2 py-1.5">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-rose-800 dark:text-rose-300 font-medium text-sm">{c.label}</span>
                          {c.rate && (
                            <span className="text-[9px] font-bold text-rose-400 bg-rose-100 dark:bg-rose-900/30 px-1.5 py-0.5 rounded-full">
                              {(c.rate * 100).toFixed(1)}% du CA
                            </span>
                          )}
                          {!isMonthly && (
                            <span className="text-[9px] font-bold text-rose-400 dark:text-rose-500">
                              {freq.short}
                            </span>
                          )}
                        </div>
                        {!isMonthly && (
                          <div className="text-[9px] text-rose-400 dark:text-rose-500">
                            {formatPrice(c.amount)} € {freq.short} → {formatPrice(monthly)} €/mois
                          </div>
                        )}
                        {needsSync && (
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-[9px] text-amber-500">Stocké : {formatPrice(storedMonthly)} €</span>
                            <button type="button" onClick={() => syncCharge(c.id)}
                              className="text-[8px] font-black px-1.5 py-0.5 bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 rounded-full hover:bg-amber-200 transition-colors cursor-pointer">
                              → Sync {formatPrice(calculated)} €
                            </button>
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {monthly === 0 && c.rate && ca <= 0 ? (
                          <span className="text-[10px] text-rose-300 dark:text-rose-700 italic font-medium">
                            Saisir CA →
                          </span>
                        ) : (
                          <span className="font-bold text-rose-900 dark:text-rose-200 tabular-nums">
                            {formatPrice(monthly)} €
                          </span>
                        )}
                        <button type="button"
                          onClick={() => isEditing ? setEditingChargeId(null) : startEditCharge(c)}
                          className={`p-1.5 rounded-lg transition-all cursor-pointer text-xs font-bold ${isEditing ? 'text-rose-600 bg-rose-100 dark:bg-rose-900/30' : 'text-rose-300 dark:text-rose-700 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20'}`}>
                          {isEditing ? <X size={12} /> : <Pencil size={12} />}
                        </button>
                        {String(c.id).startsWith('custom_') && (
                          confirmChargeId === c.id ? (
                            <div className="flex items-center gap-1 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/30 rounded-lg px-1.5 py-0.5 animate-in fade-in duration-150">
                              <span className="text-[9px] font-bold text-red-500">Sûr ?</span>
                              <button type="button" onClick={() => deleteCharge(c.id)}
                                className="p-0.5 bg-red-500 text-white rounded cursor-pointer"><Check size={9} /></button>
                              <button type="button" onClick={() => setConfirmChargeId(null)}
                                className="p-0.5 text-slate-400 hover:text-slate-600 cursor-pointer"><X size={9} /></button>
                            </div>
                          ) : (
                            <button type="button" onClick={() => setConfirmChargeId(c.id)}
                              className="p-1.5 rounded-lg text-rose-200 dark:text-rose-800 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/10 transition-all cursor-pointer">
                              <Trash2 size={11} />
                            </button>
                          )
                        )}
                      </div>
                    </div>

                    {isEditing && (
                      <div className="px-2 pb-3 space-y-2 animate-in fade-in duration-150">
                        <div className="flex gap-2">
                          {c.rate == null && (
                            <div className="flex-1">
                              <label className="block text-[9px] font-bold text-rose-400 uppercase mb-1">Montant</label>
                              <input autoFocus type="text" value={editChargeData.amount}
                                onChange={(e) => setEditChargeData((d) => ({ ...d, amount: e.target.value }))}
                                onKeyDown={(e) => { if (e.key === 'Enter') saveCharge(c.id); if (e.key === 'Escape') setEditingChargeId(null); }}
                                className="w-full px-2 py-1.5 text-xs font-bold text-right bg-white dark:bg-slate-900 border border-rose-300 dark:border-rose-700 rounded-lg outline-none" />
                            </div>
                          )}
                          {c.rate != null && (
                            <div className="flex-1">
                              <label className="block text-[9px] font-bold text-rose-400 uppercase mb-1">Taux (%) — ex : "22" pour 22%</label>
                              <input type="text" value={editChargeData.rate}
                                placeholder="ex : 22"
                                onChange={(e) => setEditChargeData((d) => ({ ...d, rate: e.target.value }))}
                                onKeyDown={(e) => { if (e.key === 'Enter') saveCharge(c.id); if (e.key === 'Escape') setEditingChargeId(null); }}
                                className={`w-full px-2 py-1.5 text-xs font-bold text-right bg-white dark:bg-slate-900 border rounded-lg outline-none ${editChargeData.rate && (toNum(editChargeData.rate) <= 0 || toNum(editChargeData.rate) > 100) ? 'border-red-400' : 'border-rose-300 dark:border-rose-700'}`} />
                            </div>
                          )}
                        </div>
                        <div>
                          <label className="block text-[9px] font-bold text-rose-400 uppercase mb-1">Fréquence</label>
                          <div className="flex gap-1.5">
                            {FREQUENCIES.map((f) => (
                              <button key={f.id} type="button"
                                onClick={() => setEditChargeData((d) => ({ ...d, freq: f.id }))}
                                className={`flex-1 py-1 rounded-lg text-[9px] font-bold transition-colors cursor-pointer ${editChargeData.freq === f.id ? 'bg-rose-500 text-white' : 'bg-white dark:bg-slate-800 text-rose-500 dark:text-rose-400 border border-rose-200 dark:border-rose-800/50 hover:border-rose-400'}`}>
                                {f.label}
                              </button>
                            ))}
                          </div>
                        </div>
                        <button type="button" onClick={() => saveCharge(c.id)}
                          className="w-full py-1.5 bg-rose-500 text-white rounded-lg text-[10px] font-bold cursor-pointer hover:bg-rose-600 transition-colors">
                          Enregistrer
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}

              {isAddingCharge && (
                <div className="pt-2 space-y-2 animate-in fade-in slide-in-from-top-1 duration-200">
                  <div className="flex gap-2">
                    <input autoFocus type="text" placeholder="Libellé (ex: Mutuelle)" value={newCharge.label}
                      onChange={(e) => setNewCharge((n) => ({ ...n, label: e.target.value }))}
                      onKeyDown={(e) => { if (e.key === 'Enter') handleAddCharge(); if (e.key === 'Escape') cancelAddCharge(); }}
                      className="flex-1 px-2 py-1 text-xs font-bold bg-white dark:bg-slate-900 border border-rose-300 dark:border-rose-700 rounded-lg outline-none placeholder:text-rose-300" />
                    <input type="text" placeholder="Montant" value={newCharge.amount}
                      onChange={(e) => setNewCharge((n) => ({ ...n, amount: e.target.value }))}
                      onKeyDown={(e) => { if (e.key === 'Enter') handleAddCharge(); if (e.key === 'Escape') cancelAddCharge(); }}
                      className={`w-20 px-2 py-1 text-xs font-bold text-right bg-white dark:bg-slate-900 border rounded-lg outline-none placeholder:text-rose-300 ${newCharge.amount && !isValidPrice(newCharge.amount) ? 'border-red-400' : 'border-rose-300 dark:border-rose-700'}`} />
                  </div>
                  <div className="flex gap-1.5">
                    {FREQUENCIES.map((f) => (
                      <button key={f.id} type="button"
                        onClick={() => setNewCharge((n) => ({ ...n, freq: f.id }))}
                        className={`flex-1 py-1 rounded-lg text-[9px] font-bold transition-colors cursor-pointer ${newCharge.freq === f.id ? 'bg-rose-500 text-white' : 'bg-white dark:bg-slate-900 text-rose-500 border border-rose-200 dark:border-rose-800/50 hover:border-rose-400'}`}>
                        {f.label}
                      </button>
                    ))}
                  </div>
                  {newCharge.amount && isValidPrice(newCharge.amount) && newCharge.freq !== 'monthly' && (
                    <div className="text-[9px] text-rose-400 font-bold px-1">
                      ≈ {formatPrice(getFreq(newCharge.freq).toMonthly(toNum(newCharge.amount)))} € / mois
                    </div>
                  )}
                  <div className="flex gap-2">
                    <button type="button" onClick={handleAddCharge}
                      disabled={!newCharge.label.trim() || !isValidPrice(newCharge.amount)}
                      className="flex-1 py-1.5 bg-rose-500 text-white rounded-lg text-[10px] font-bold cursor-pointer hover:bg-rose-600 transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
                      Valider
                    </button>
                    <button type="button" onClick={cancelAddCharge}
                      className="px-3 py-1.5 text-rose-400 hover:text-rose-600 border border-rose-200 dark:border-rose-800/50 rounded-lg text-[10px] font-bold cursor-pointer transition-colors">
                      Annuler
                    </button>
                  </div>
                </div>
              )}

              <div className="h-px w-full bg-rose-200/50 dark:bg-rose-800/50 my-1" />

              <div className={`flex justify-between items-center text-sm transition-all duration-300 ${mounted ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-4'}`}
                style={{ transitionDelay: `${charges.length * 80}ms` }}>
                <span className="text-rose-900 dark:text-rose-100 font-bold">Provision totale</span>
                <div className="flex items-center gap-3">
                  <span className="font-bold text-rose-900 dark:text-rose-100">{formatPrice(totalCharges)} €</span>
                  <button type="button" onClick={openAddCharge}
                    className="flex items-center gap-1 text-[10px] font-bold text-rose-400 hover:text-rose-600 dark:hover:text-rose-300 border border-rose-200 dark:border-rose-800/50 hover:border-rose-400 px-2 py-0.5 rounded-lg transition-colors cursor-pointer">
                    <Plus size={10} /> Ajouter
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── COÛTS FIXES ── */}
      <div className={`bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm flex flex-col transition-all duration-500 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>

        <div className="flex justify-between items-start mb-6">
          <div>
            <h3 className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2 text-base">
              <Receipt size={18} className="text-indigo-500 dark:text-indigo-400" /> Coûts Fixes
              {subs.length > 0 && (
                <span className="text-[10px] font-normal text-slate-400 dark:text-slate-500">
                  · {subs.length} abonnement{subs.length > 1 ? 's' : ''}
                </span>
              )}
            </h3>
            {recurringCount > 0 && (
              <div className="flex items-center gap-1 mt-1 text-[10px] font-bold text-blue-500 dark:text-blue-400">
                <RefreshCw size={9} />
                {recurringCount} récurrent{recurringCount > 1 ? 's' : ''} actif{recurringCount > 1 ? 's' : ''}
              </div>
            )}
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">{formatPrice(totalSubs)} €</div>
              <div className="flex items-center justify-end gap-2 mt-0.5">
                <div className="text-[9px] text-slate-400 dark:text-slate-500 font-bold uppercase tracking-widest">/ MOIS</div>
                {delta !== null && (
                  <span className={`text-[9px] font-black ${delta > 0.5 ? 'text-rose-400' : delta < -0.5 ? 'text-emerald-400' : 'text-slate-400'}`}>
                    {delta > 0.5 ? '↑' : delta < -0.5 ? '↓' : '→'} {delta > 0 ? '+' : ''}{formatPrice(delta)} € vs M-1
                  </span>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsCollapsed((v) => !v)}
              aria-label={isCollapsed ? 'Déplier' : 'Replier'}
              className="p-2 rounded-xl text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer"
            >
              <ChevronDown size={16} className={`transition-transform duration-300 ${isCollapsed ? '-rotate-90' : ''}`} />
            </button>
          </div>
        </div>

        {totalSubs > 0 && (
          <div className="mb-5 pb-5 border-b border-slate-100 dark:border-slate-800">
            <div className="space-y-2.5">
              {TABS.map((tab) => {
                const amount = tabTotals[tab.id];
                const count  = subs.filter((s) => s.type === tab.id).length;
                const pct    = totalSubs > 0 ? Math.round((amount / totalSubs) * 100) : 0;
                if (amount === 0) return null;
                return (
                  <div key={tab.id}>
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <tab.icon size={11} className={tab.color} />
                        <span className={`text-[11px] font-bold ${tab.color}`}>{tab.label}</span>
                        <span className="text-[9px] text-slate-400 dark:text-slate-500">
                          {count} abonnement{count > 1 ? 's' : ''}
                        </span>
                      </div>
                      <div>
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{formatPrice(amount)} €</span>
                        <span className="text-[9px] text-slate-400 dark:text-slate-500 ml-1.5">{pct}%</span>
                      </div>
                    </div>
                    <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-700 ${tab.bar}`}
                        style={{ width: mounted ? `${pct}%` : '0%', transitionDelay: '200ms' }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className={`transition-all duration-300 overflow-hidden ${isCollapsed ? 'max-h-0 opacity-0 pointer-events-none' : 'max-h-[3000px] opacity-100'}`}>

          <div className="mb-4">
            <div className="flex p-1 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
              {TABS.map((tab) => {
                const Icon     = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button key={tab.id} type="button" onClick={() => switchTab(tab.id)}
                    className={`flex-1 py-2 rounded-lg text-[10px] font-bold uppercase flex items-center justify-center gap-1.5 transition-all cursor-pointer ${isActive ? tab.activeBg + ' shadow-sm' : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/50'}`}>
                    <Icon size={13} />
                    <span className="hidden sm:inline">{tab.label}</span>
                    {tabTotals[tab.id] > 0 && (
                      <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-md tabular-nums ${isActive ? 'bg-white/20 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400'}`}>
                        {formatPrice(tabTotals[tab.id])}€
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <p className={`text-[10px] mt-2 px-1 transition-all ${activeTabDef?.color ?? 'text-slate-400'}`}>
              {activeTabDef?.desc}
            </p>
          </div>

          <div className="flex items-center gap-2 mb-4">
            <div className="relative flex-1">
              <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
              <input
                type="text"
                placeholder={`Rechercher dans ${activeTabDef?.label}…`}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-8 pr-8 py-2 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 placeholder:text-slate-400 outline-none focus:border-indigo-400 transition-colors"
              />
              {searchTerm && (
                <button type="button" onClick={() => setSearchTerm('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer">
                  <X size={12} />
                </button>
              )}
            </div>
            <button type="button"
              onClick={() => { setNewSub(NEW_SUB_DEFAULT(activeTab)); setIsAdding(true); setEditingSub(null); }}
              title="Ajouter un abonnement (A)"
              className="p-2 bg-slate-900 dark:bg-indigo-600 text-white rounded-xl hover:bg-indigo-600 dark:hover:bg-indigo-500 transition-all active:scale-95 cursor-pointer">
              <Plus size={15} />
            </button>
          </div>

          {isAdding && (
            <div className="mb-5 bg-slate-50 dark:bg-slate-800/30 p-4 rounded-xl border border-indigo-100 dark:border-indigo-900/30 animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="flex justify-between items-center mb-3">
                <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase">
                  Ajout · {activeTabDef?.label}
                </span>
                <button type="button" onClick={() => setIsAdding(false)} aria-label="Annuler" className="cursor-pointer">
                  <X size={16} className="text-slate-400 hover:text-slate-600 transition-colors" />
                </button>
              </div>
              <div className="flex gap-2 mb-3">
                <input autoFocus type="text" placeholder="Nom (ex: Netflix)" value={newSub.name}
                  onChange={(e) => setNewSub((s) => ({ ...s, name: e.target.value }))}
                  onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
                  className="flex-1 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-white text-sm font-bold outline-none focus:border-indigo-400 placeholder:text-slate-400 transition-colors" />
                <input type="text" placeholder="Prix" value={newSub.cost}
                  onChange={(e) => setNewSub((s) => ({ ...s, cost: e.target.value }))}
                  onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
                  className={`w-24 p-2.5 rounded-lg border bg-white dark:bg-slate-900 text-slate-800 dark:text-white text-sm font-bold outline-none placeholder:text-slate-400 transition-colors ${newSub.cost && !isValidPrice(newSub.cost) ? 'border-red-400' : 'border-slate-200 dark:border-slate-700 focus:border-indigo-400'}`} />
              </div>
              <div className="flex gap-2 mb-3">
                {FREQUENCIES.map((f) => (
                  <button key={f.id} type="button"
                    onClick={() => setNewSub((s) => ({ ...s, freq: f.id }))}
                    className={`flex-1 py-1.5 rounded-lg text-[10px] font-bold transition-colors cursor-pointer ${newSub.freq === f.id ? 'bg-indigo-600 text-white' : 'bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700 hover:border-indigo-300'}`}>
                    {f.label}
                  </button>
                ))}
              </div>
              {newSub.cost && isValidPrice(newSub.cost) && newSub.freq !== 'monthly' && (
                <div className="text-[10px] text-indigo-500 dark:text-indigo-400 font-bold mb-3 px-1">
                  ≈ {formatPrice(getFreq(newSub.freq).toMonthly(toNum(newSub.cost)))} € / mois
                </div>
              )}
              <button type="button"
                onClick={() => setNewSub((s) => ({ ...s, recurring: !s.recurring }))}
                className={`w-full flex items-center gap-2 p-2.5 rounded-lg border text-xs font-bold transition-all mb-3 cursor-pointer ${newSub.recurring ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800/30 text-blue-600 dark:text-blue-400' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-400 hover:border-slate-300'}`}>
                <RefreshCw size={13} className={newSub.recurring ? 'text-blue-500' : 'text-slate-400'} />
                <span>Import auto dans Liquidités chaque mois</span>
                <div className={`ml-auto w-8 h-4 rounded-full transition-colors relative ${newSub.recurring ? 'bg-blue-500' : 'bg-slate-200 dark:bg-slate-700'}`}>
                  <div className={`absolute top-0.5 w-3 h-3 rounded-full bg-white shadow-sm transition-all duration-200 ${newSub.recurring ? 'left-4' : 'left-0.5'}`} />
                </div>
              </button>
              <button type="button" onClick={handleAdd}
                disabled={!newSub.name.trim() || !isValidPrice(newSub.cost)}
                className="w-full bg-indigo-600 dark:bg-indigo-500 text-white p-3 rounded-lg text-xs font-bold hover:bg-indigo-700 active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer">
                Valider
              </button>
            </div>
          )}

          <div className="flex justify-between items-end mb-3 px-1">
            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
              {searchTerm ? `Résultats pour "${searchTerm}"` : `Détail ${activeTabDef?.label}`}
            </span>
            <div className="flex items-center gap-1.5">
              {searchTerm && currentSubs.length !== subs.filter((s) => s.type === activeTab).length && (
                <span className="text-[9px] font-bold text-amber-500 dark:text-amber-400">
                  filtré · total réel {formatPrice(activeTabTotal)} €
                </span>
              )}
              {currentSubs.length > 0 && (
                <span className="text-xs font-bold text-slate-800 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-md tabular-nums">
                  {formatPrice(currentSubs.reduce((acc, s) => acc + monthlyAmt(s), 0))} €/mois
                </span>
              )}
            </div>
          </div>

          <div className="space-y-2 overflow-y-auto max-h-[40vh] lg:max-h-none pr-1">
            {currentSubs.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center animate-in zoom-in-95 duration-300">
                {activeTabDef && <activeTabDef.icon size={28} className={`${activeTabDef.color} mb-2 opacity-40`} />}
                <p className="text-xs font-bold text-slate-400 dark:text-slate-500 mb-3">
                  {searchTerm
                    ? `Aucun résultat pour "${searchTerm}"`
                    : `Aucune dépense "${activeTabDef?.label}"`}
                </p>
                {!searchTerm && (
                  <button type="button"
                    onClick={() => { setNewSub(NEW_SUB_DEFAULT(activeTab)); setIsAdding(true); }}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 rounded-xl text-[11px] font-bold hover:bg-indigo-100 dark:hover:bg-indigo-900/40 transition-colors cursor-pointer">
                    <Plus size={11} /> Ajouter un abonnement
                  </button>
                )}
              </div>
            ) : (
              currentSubs.map((s, i) => {
                const freq      = getFreq(s.freq);
                const isMonthly = s.freq === 'monthly' || !s.freq;
                const monthly   = monthlyAmt(s);
                const isEditing = editingSub?.id === s.id;

                return (
                  <SwipeToDelete key={s.id} onDelete={() => handleDelete(s.id)} disabled={isEditing}>
                    {isEditing ? (
                      <div className="p-3 bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-200 dark:border-indigo-800/30 rounded-xl animate-in fade-in duration-150">
                        <div className="flex gap-2 mb-2">
                          <input autoFocus type="text" value={editingSub.name}
                            onChange={(e) => setEditingSub((d) => ({ ...d, name: e.target.value }))}
                            onKeyDown={(e) => { if (e.key === 'Enter') saveEditSub(); if (e.key === 'Escape') setEditingSub(null); }}
                            className="flex-1 p-2 rounded-lg border border-indigo-200 dark:border-indigo-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-bold outline-none" />
                          <input type="text" value={editingSub.cost}
                            onChange={(e) => setEditingSub((d) => ({ ...d, cost: e.target.value }))}
                            onKeyDown={(e) => { if (e.key === 'Enter') saveEditSub(); if (e.key === 'Escape') setEditingSub(null); }}
                            placeholder="Prix"
                            className={`w-24 p-2 rounded-lg border bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-bold outline-none ${editingSub.cost && !isValidPrice(editingSub.cost) ? 'border-red-400' : 'border-indigo-200 dark:border-indigo-700'}`} />
                        </div>
                        <div className="flex gap-1.5 mb-2">
                          {FREQUENCIES.map((f) => (
                            <button key={f.id} type="button"
                              onClick={() => setEditingSub((d) => ({ ...d, freq: f.id }))}
                              className={`flex-1 py-1 rounded-lg text-[9px] font-bold transition-colors cursor-pointer ${editingSub.freq === f.id ? 'bg-indigo-600 text-white' : 'bg-white dark:bg-slate-800 text-slate-500 border border-slate-200 hover:border-indigo-300'}`}>
                              {f.label}
                            </button>
                          ))}
                        </div>
                        {editingSub.cost && isValidPrice(editingSub.cost) && editingSub.freq !== 'monthly' && (
                          <div className="text-[10px] text-indigo-500 font-bold mb-2 px-1">
                            ≈ {formatPrice(getFreq(editingSub.freq).toMonthly(toNum(editingSub.cost)))} € / mois
                          </div>
                        )}
                        <div className="flex gap-2">
                          <button type="button" onClick={saveEditSub}
                            disabled={!editingSub.name.trim() || !isValidPrice(editingSub.cost)}
                            className="flex-1 py-1.5 bg-indigo-600 text-white rounded-lg text-[10px] font-bold cursor-pointer hover:bg-indigo-700 transition-colors disabled:opacity-40">
                            Sauvegarder
                          </button>
                          <button type="button" onClick={() => setEditingSub(null)}
                            className="px-3 py-1.5 text-slate-400 hover:text-slate-600 border border-slate-200 rounded-lg text-[10px] font-bold cursor-pointer transition-colors">
                            Annuler
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div
                        style={{ animationDelay: `${i * 50}ms` }}
                        className="flex justify-between items-center bg-white dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700 p-3 rounded-xl text-sm hover:border-slate-300 dark:hover:border-slate-600 hover:-translate-y-px hover:shadow-sm transition-all group animate-in fade-in slide-in-from-bottom-2 [animation-fill-mode:both]"
                      >
                        <div className="flex items-start gap-2 flex-1 mr-2 min-w-0">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-bold text-slate-700 dark:text-slate-300 truncate">{s.name}</span>
                              {isNew(s) && (
                                <span className="shrink-0 text-[8px] font-black px-1.5 py-0.5 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-full uppercase">
                                  Nouveau
                                </span>
                              )}
                              {s.recurring && (
                                <span className="shrink-0 flex items-center gap-0.5 text-[8px] font-black px-1.5 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-500 dark:text-blue-400 rounded-full uppercase">
                                  <RefreshCw size={7} /> Auto
                                </span>
                              )}
                              {!isMonthly && (
                                <span className="shrink-0 text-[9px] font-bold px-1.5 py-0.5 bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 rounded-full">
                                  {freq.label}
                                </span>
                              )}
                            </div>
                            {reCategId === s.id ? (
                              <div className="flex items-center gap-1 mt-1">
                                <span className="text-[8px] text-slate-400 font-bold">Déplacer vers :</span>
                                {TABS.filter((t) => t.id !== s.type).map((t) => (
                                  <button key={t.id} type="button" onClick={() => reCategorize(s.id, t.id)}
                                    className={`text-[8px] font-black px-1.5 py-0.5 rounded-full cursor-pointer transition-colors ${t.color} bg-slate-100 dark:bg-slate-700 hover:opacity-80`}>
                                    {t.label}
                                  </button>
                                ))}
                                <button type="button" onClick={() => setReCategId(null)}
                                  className="p-0.5 text-slate-400 hover:text-slate-600 cursor-pointer"><X size={9} /></button>
                              </div>
                            ) : (
                              <button type="button" onClick={() => setReCategId(s.id)}
                                title="Changer de catégorie"
                                className={`mt-0.5 text-[9px] font-bold opacity-0 group-hover:opacity-100 transition-all cursor-pointer ${activeTabDef?.color}`}>
                                {activeTabDef?.label} · changer →
                              </button>
                            )}
                            {!isMonthly && (
                              <div className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">
                                {formatPrice(toNum(s.cost))} € {freq.short}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <div className="text-right mr-1">
                            <span className="font-mono font-bold text-slate-900 dark:text-white text-sm">
                              {formatPrice(monthly)} €
                            </span>
                            {!isMonthly && (
                              <div className="text-[9px] text-slate-400 font-bold">/mois</div>
                            )}
                          </div>
                          <button type="button" onClick={() => toggleRecurring(s.id)}
                            aria-label={s.recurring ? "Désactiver l'import auto" : "Activer l'import auto"}
                            className={`p-1.5 rounded-lg transition-all cursor-pointer ${s.recurring ? 'text-blue-400 bg-blue-50 dark:bg-blue-900/20 hover:text-blue-600' : 'text-slate-300 dark:text-slate-600 hover:text-blue-400 hover:bg-blue-50 opacity-0 group-hover:opacity-100'}`}>
                            <RefreshCw size={12} />
                          </button>
                          <button type="button" onClick={() => startEditSub(s)}
                            aria-label={`Modifier ${s.name}`}
                            className="p-1.5 rounded-lg text-slate-300 dark:text-slate-600 hover:text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-900/10 opacity-0 group-hover:opacity-100 transition-all cursor-pointer">
                            <Pencil size={12} />
                          </button>
                          {confirmId === s.id ? (
                            <div className="flex items-center gap-1 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/30 rounded-lg px-2 py-1 animate-in fade-in duration-150">
                              <span className="text-[10px] font-bold text-red-500">Sûr ?</span>
                              <button type="button" onClick={() => handleDelete(s.id)}
                                className="p-0.5 bg-red-500 text-white rounded cursor-pointer"><Check size={10} /></button>
                              <button type="button" onClick={() => setConfirmId(null)}
                                className="p-0.5 text-slate-400 hover:text-slate-600 cursor-pointer"><X size={10} /></button>
                            </div>
                          ) : (
                            <button type="button" onClick={() => setConfirmId(s.id)}
                              aria-label={`Supprimer ${s.name}`}
                              className="p-1.5 rounded-lg text-slate-300 dark:text-slate-600 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/10 opacity-0 group-hover:opacity-100 transition-all cursor-pointer">
                              <Trash2 size={12} />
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

      {/* ── TOTAL MENSUEL RÉEL ── */}
      <div className={`lg:col-span-2 flex items-center justify-between px-6 py-4 bg-rose-50 dark:bg-rose-900/10 border border-rose-100 dark:border-rose-900/30 rounded-2xl transition-all duration-500 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        <div>
          <div className="text-[10px] font-bold text-rose-600 dark:text-rose-400 uppercase tracking-widest mb-0.5">
            Total mensuel réel
          </div>
          <div className="text-[10px] text-rose-400 dark:text-rose-500">
            Abonnements {formatPrice(totalSubs)} € + Provision {formatPrice(totalCharges)} €
          </div>
          <div className="text-[9px] text-rose-300 dark:text-rose-600 mt-0.5 italic">
            {ca > 0
              ? `Calculé sur CA de ${formatPrice(ca)} € · cotisations variables incluses`
              : 'Renseignez le CA pour affiner les cotisations variables'}
          </div>
        </div>
        <div className="text-2xl font-black text-rose-700 dark:text-rose-300">
          {formatPrice(totalSubs + totalCharges)} €
        </div>
      </div>

    </div>
    </div>
  );
};

export default Charges;
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  TrendingUp, TrendingDown, Plus, Trash2, Wallet, Star, Zap, Repeat2,
  MoreHorizontal, X, Check, Pencil, Search, ArrowLeftRight, History, Scale,
} from 'lucide-react';
import { formatPrice }     from '../../lib/helpers';
import { toNum }           from '../../lib/helpers';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { useCloudSyncedValue } from '../../hooks/useCloudSyncedValue';
import { revenusSync, revenusHistorySync, chargesSync, subsSync } from '../../lib/financeCloudSync';
import { useAppContext }   from '../../context/AppContext';
import { toast }           from '../../hooks/useToast';
import { STORAGE_KEYS } from '../../constants/storageKeys';
// Source unique : plus de FREQUENCIES locales. revenuMonthly aliasé en
// monthlyAmt pour minimiser les diffs sur les call sites existants.
import { FREQUENCIES, getFreq, revenuMonthly as monthlyAmt, subMonthly, chargeMonthly, snapshotMonth } from '../../lib/finance';

const isValid = (v) => { const n = toNum(String(v)); return !isNaN(n) && n > 0; };

// ── Catégories ────────────────────────────────────────────────────────────────
const CATS = [
  {
    id: 'salaire', label: 'Salaire', icon: Wallet,
    color:    'text-blue-600 dark:text-blue-400',
    activeBg: 'bg-blue-600 text-white',
    bar:      'bg-blue-500',
    desc:     'Salaire net mensuel, 13ème mois, salaire de base CDI/CDD/fonctionnaire.',
  },
  {
    id: 'prime', label: 'Primes', icon: Star,
    color:    'text-amber-600 dark:text-amber-400',
    activeBg: 'bg-amber-500 text-white',
    bar:      'bg-amber-400',
    desc:     'Bonus, primes variables, intéressement, participation, prime de bilan.',
  },
  {
    id: 'complementaire', label: 'Complémentaire', icon: Zap,
    color:    'text-purple-600 dark:text-purple-400',
    activeBg: 'bg-purple-600 text-white',
    bar:      'bg-purple-500',
    desc:     'Freelance, consultance, auto-entrepreneur, missions ponctuelles.',
  },
  {
    id: 'passif', label: 'Passifs', icon: Repeat2,
    color:    'text-emerald-600 dark:text-emerald-400',
    activeBg: 'bg-emerald-600 text-white',
    bar:      'bg-emerald-500',
    desc:     'Loyers, dividendes, royalties, revenus de placements financiers.',
  },
  {
    id: 'autre', label: 'Autres', icon: MoreHorizontal,
    color:    'text-slate-500 dark:text-slate-400',
    activeBg: 'bg-slate-600 text-white',
    bar:      'bg-slate-400',
    desc:     'Remboursements, ventes, aides, revenus occasionnels non classifiés.',
  },
];
const getCat     = (id) => CATS.find((c) => c.id === id) ?? CATS[4];
const newDefault = (cat) => ({ name: '', amount: '', freq: 'monthly', cat });

// ─────────────────────────────────────────────────────────────────────────────
const Revenus = ({ setActiveView }) => {
  const [mounted, setMounted]     = useState(false);
  const [activeTab, setActiveTab] = useState('salaire');
  const [searchTerm, setSearch]   = useState('');
  const [isAdding, setIsAdding]   = useState(false);
  const [newRev, setNewRev]       = useState(newDefault('salaire'));
  const [editingId, setEditingId] = useState(null);
  const [editData, setEditData]   = useState({ name: '', amount: '', freq: 'monthly' });
  const [confirmId, setConfirmId] = useState(null);

  const [revenus, setRevenus]       = useCloudSyncedValue(STORAGE_KEYS.REVENUS, [], revenusSync);
  const [revHistory, setRevHistory] = useCloudSyncedValue(STORAGE_KEYS.REVENUS_HISTORY, {}, revenusHistorySync);
  const [charges]                   = useCloudSyncedValue(STORAGE_KEYS.CHARGES, [], chargesSync);
  // CA mensuel remonté en AppContext (singleton stocké dans user_profiles).
  const { financeCaMensuel }        = useAppContext();
  const ca                          = toNum(financeCaMensuel);
  const [subs] = useCloudSyncedValue(STORAGE_KEYS.SUBS, [], subsSync);

  // BUG CORRIGÉ 4 : ref miroir pour revenus — handleDelete ne listait plus
  // `revenus` en dépendance, évitant sa recréation à chaque mutation.
  const revenusRef = useRef(revenus);
  useEffect(() => { revenusRef.current = revenus; }, [revenus]);

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 60);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const handler = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.key === 'a' || e.key === 'A') { e.preventDefault(); setIsAdding(true); }
      if (e.key === 'Escape') { setIsAdding(false); setEditingId(null); }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, []);

  // ── Calculs ───────────────────────────────────────────────────────────────
  const totalRevenus = useMemo(
    () => revenus.reduce((acc, r) => acc + monthlyAmt(r), 0),
    [revenus],
  );

  const catTotals = useMemo(() =>
    Object.fromEntries(CATS.map((c) => [
      c.id,
      revenus.filter((r) => r.cat === c.id).reduce((acc, r) => acc + monthlyAmt(r), 0),
    ]))
  , [revenus]);

  // Source unique : chargeMonthly(c, ca) applique rate × CA pour URSSAF et
  // convertit correctement les fréquences sinon. subMonthly gère les abos.
  const totalCharges = useMemo(() => {
    const soc = charges.reduce((acc, c) => acc + chargeMonthly(c, ca), 0);
    const fix = subs.reduce((acc, s) => acc + subMonthly(s), 0);
    return soc + fix;
  }, [charges, subs, ca]);

  const revenuNet   = totalRevenus - totalCharges;
  const tauxCharges = totalRevenus > 0 ? (totalCharges / totalRevenus) * 100 : 0;

  // BUG CORRIGÉ 3 : snapshot mensuel — `revHistory` retiré des deps.
  // La vérification est déplacée dans le functional updater :
  // si la clé existe, on retourne `prev` (même référence) → pas de re-render
  // Snapshot : toujours réécrit le mois courant (pas "premier write gagne").
  // Modifier un revenu en milieu de mois met ainsi à jour l'historique.
  useEffect(() => {
    snapshotMonth(setRevHistory, totalRevenus);
  }, [totalRevenus, setRevHistory]);

  const delta = useMemo(() => {
    const now  = new Date();
    const prev = now.getMonth() === 0
      ? `${now.getFullYear() - 1}-12`
      : `${now.getFullYear()}-${String(now.getMonth()).padStart(2, '0')}`;
    const p = revHistory[prev] ?? null;
    return p !== null ? totalRevenus - p : null;
  }, [totalRevenus, revHistory]);

  const historyPoints = useMemo(() => Object.keys(revHistory), [revHistory]);

  const currentRevs = useMemo(() => {
    const base = revenus
      .filter((r) => r.cat === activeTab)
      .sort((a, b) => monthlyAmt(b) - monthlyAmt(a));
    if (!searchTerm.trim()) return base;
    return base.filter((r) => r.name.toLowerCase().includes(searchTerm.toLowerCase()));
  }, [revenus, activeTab, searchTerm]);

  const switchTab = useCallback((id) => {
    setActiveTab(id);
    setIsAdding(false);
    setEditingId(null);
    setConfirmId(null);
    setSearch('');
    setNewRev(newDefault(id));
  }, []);

  // ── Actions ───────────────────────────────────────────────────────────────
  const handleAdd = useCallback(() => {
    if (!newRev.name.trim() || !isValid(newRev.amount)) return;
    const item = {
      id:      Date.now() + Math.random(),
      name:    newRev.name.trim(),
      amount:  toNum(newRev.amount),
      freq:    newRev.freq,
      cat:     activeTab,
      addedAt: Date.now(),
    };
    setRevenus((prev) => [...prev, item].sort((a, b) => monthlyAmt(b) - monthlyAmt(a)));
    toast.success(`"${item.name}" ajouté`);
    setNewRev(newDefault(activeTab));
    setIsAdding(false);
  }, [newRev, activeTab, setRevenus]);

  // BUG CORRIGÉ 4 : `revenus` retiré des deps → lecture via revenusRef.current
  const handleDelete = useCallback((id) => {
    const r = revenusRef.current.find((r) => r.id === id);
    setRevenus((prev) => prev.filter((r) => r.id !== id));
    setConfirmId(null);
    if (r) toast.success(`"${r.name}" supprimé`);
  }, [setRevenus]);

  const startEdit = useCallback((r) => {
    setEditingId(r.id);
    setEditData({ name: r.name, amount: String(r.amount), freq: r.freq ?? 'monthly' });
    setIsAdding(false);
  }, []);

  const saveEdit = useCallback(() => {
    if (!editData.name.trim() || !isValid(editData.amount)) return;
    setRevenus((prev) =>
      prev
        .map((r) => r.id === editingId
          ? { ...r, name: editData.name.trim(), amount: toNum(editData.amount), freq: editData.freq }
          : r)
        .sort((a, b) => monthlyAmt(b) - monthlyAmt(a)),
    );
    toast.success(`"${editData.name.trim()}" mis à jour`);
    setEditingId(null);
  }, [editData, editingId, setRevenus]);

  const activeCat = getCat(activeTab);

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className={`flex flex-col gap-6 transition-all duration-500 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>

      {/* Toggle + bouton Historique */}
      <div className="flex items-center justify-between">
        <div className="flex p-1 bg-slate-100 dark:bg-slate-800 rounded-2xl gap-1">
          <button type="button"
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold bg-emerald-600 text-white shadow-sm cursor-pointer">
            <TrendingUp size={15} /> Revenus
          </button>
          <button type="button" onClick={() => setActiveView?.('comparatif')}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all cursor-pointer">
            <Scale size={15} /> Comparatif
          </button>
          <button type="button" onClick={() => setActiveView?.('charges')}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all cursor-pointer">
            <TrendingDown size={15} /> Dépenses
          </button>
        </div>
        {(historyPoints.length >= 1 || revenus.length >= 1) && (
          <button type="button"
            onClick={() => setActiveView?.('timeline')}
            className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-slate-400 dark:text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/10 border border-slate-200 dark:border-slate-700 hover:border-emerald-200 dark:hover:border-emerald-800/50 transition-all cursor-pointer shadow-sm">
            <History size={13} /> Historique
          </button>
        )}
      </div>

      {/* Hero — 3 cartes */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

        {/* Revenus totaux */}
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-5 flex flex-col justify-between shadow-sm">
          <div>
            <p className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">
              Total revenus nets
            </p>
            <p className="text-[9px] text-slate-400 dark:text-slate-500">Tous types confondus / mois</p>
          </div>
          <div>
            <div className="text-3xl font-black text-slate-900 dark:text-white mt-3">
              {formatPrice(totalRevenus)} €
            </div>
            {delta !== null && (
              <span className={`text-[10px] font-black ${delta > 0 ? 'text-emerald-500' : delta < 0 ? 'text-rose-400' : 'text-slate-400'}`}>
                {delta > 0 ? '↑ +' : delta < 0 ? '↓ ' : '→ '}{formatPrice(Math.abs(delta))} € vs M-1
              </span>
            )}
            {revenus.length === 0 && (
              <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 italic">
                Aucune source configurée
              </p>
            )}
          </div>
        </div>

        {/* Charges totales */}
        <div className="bg-rose-50 dark:bg-rose-900/10 border border-rose-100 dark:border-rose-900/30 rounded-3xl p-5 flex flex-col justify-between">
          <div>
            <p className="text-[9px] font-bold text-rose-500 dark:text-rose-400 uppercase tracking-widest mb-1">
              Total dépenses
            </p>
            <p className="text-[9px] text-rose-400 dark:text-rose-500">Depuis le module Dépenses</p>
          </div>
          <div>
            <div className={`text-3xl font-black mt-3 ${totalCharges > 0 ? 'text-rose-700 dark:text-rose-400' : 'text-slate-500 dark:text-slate-400'}`}>
              {totalCharges > 0 ? '−' : ''}{formatPrice(totalCharges)} €
            </div>
            {totalCharges === 0 && (
              <p className="text-[10px] text-rose-300 dark:text-rose-600 mt-1 italic">
                Aucune charge configurée
              </p>
            )}
          </div>
        </div>

        {/* Reste à vivre */}
        <div className={`rounded-3xl p-5 flex flex-col justify-between border ${
          revenuNet > 0
            ? 'bg-emerald-50 dark:bg-emerald-900/10 border-emerald-100 dark:border-emerald-900/30'
            : revenuNet < 0
              ? 'bg-rose-50 dark:bg-rose-900/10 border-rose-100 dark:border-rose-900/30'
              : 'bg-slate-50 dark:bg-slate-900/40 border-slate-100 dark:border-slate-800'
        }`}>
          <div>
            <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
              Reste à vivre
            </p>
            <p className="text-[9px] text-slate-400 dark:text-slate-500 mt-0.5">Revenus − toutes charges</p>
          </div>
          <div>
            <div className={`text-3xl font-black mt-3 ${
              revenuNet > 0 ? 'text-emerald-700 dark:text-emerald-400'
              : revenuNet < 0 ? 'text-rose-600 dark:text-rose-400'
              : 'text-slate-500 dark:text-slate-400'
            }`}>
              {revenuNet > 0 ? '+' : ''}{formatPrice(revenuNet)} €
            </div>
            {totalRevenus > 0 && (
              <div className="mt-3">
                <div className="flex justify-between text-[9px] font-bold text-slate-400 dark:text-slate-500 mb-1">
                  <span>Taux de charges</span>
                  <span className={tauxCharges > 60 ? 'text-rose-500' : tauxCharges > 40 ? 'text-amber-500' : 'text-emerald-500'}>
                    {tauxCharges.toFixed(0)}%
                  </span>
                </div>
                <div className="h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${tauxCharges > 60 ? 'bg-rose-500' : tauxCharges > 40 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                    style={{ width: `${Math.min(tauxCharges, 100)}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Répartition */}
      {totalRevenus > 0 && (
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-5 shadow-sm">
          <p className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-4">Répartition</p>
          <div className="space-y-2.5">
            {CATS.map((cat) => {
              const amount = catTotals[cat.id] ?? 0;
              const count  = revenus.filter((r) => r.cat === cat.id).length;
              const pct    = totalRevenus > 0 ? Math.round((amount / totalRevenus) * 100) : 0;
              if (amount === 0) return null;
              return (
                <div key={cat.id}>
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <cat.icon size={11} className={cat.color} />
                      <span className={`text-[11px] font-bold ${cat.color}`}>{cat.label}</span>
                      <span className="text-[9px] text-slate-400 dark:text-slate-500">
                        {count} source{count > 1 ? 's' : ''}
                      </span>
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{formatPrice(amount)} €</span>
                      <span className="text-[9px] text-slate-400 dark:text-slate-500 ml-1.5">{pct}%</span>
                    </div>
                  </div>
                  <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-700 ${cat.bar}`}
                      style={{ width: mounted ? `${pct}%` : '0%', transitionDelay: '150ms' }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Liste des sources */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm">

        <div className="flex justify-between items-start mb-5">
          <h3 className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2 text-base">
            <TrendingUp size={18} className="text-emerald-500" />
            Sources de revenus
            {revenus.length > 0 && (
              <span className="text-[10px] font-normal text-slate-400 dark:text-slate-500">
                · {revenus.length} source{revenus.length > 1 ? 's' : ''}
              </span>
            )}
          </h3>
          <div className="text-right">
            <div className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              {formatPrice(catTotals[activeTab] ?? 0)} €
            </div>
            <div className="text-[9px] text-slate-400 dark:text-slate-500 font-bold uppercase tracking-widest">/ MOIS</div>
          </div>
        </div>

        {/* Onglets */}
        <div className="flex p-1 bg-slate-50 dark:bg-slate-800/50 rounded-xl mb-1 overflow-x-auto gap-0.5">
          {CATS.map((cat) => {
            const Icon     = cat.icon;
            const isActive = activeTab === cat.id;
            return (
              <button key={cat.id} type="button" onClick={() => switchTab(cat.id)}
                className={`shrink-0 py-2 px-3 rounded-lg text-[10px] font-bold uppercase flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  isActive ? cat.activeBg + ' shadow-sm' : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/50'
                }`}>
                <Icon size={12} />
                <span>{cat.label}</span>
                {(catTotals[cat.id] ?? 0) > 0 && (
                  <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-md tabular-nums ${isActive ? 'bg-white/20 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-500'}`}>
                    {formatPrice(catTotals[cat.id])}€
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <p className={`text-[10px] mb-4 px-1 ${activeCat.color}`}>{activeCat.desc}</p>

        {/* Recherche + ajout */}
        <div className="flex items-center gap-2 mb-4">
          <div className="relative flex-1">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input type="text" placeholder={`Rechercher dans ${activeCat.label}…`}
              value={searchTerm} onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-8 pr-8 py-2 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 placeholder:text-slate-400 outline-none focus:border-emerald-400 transition-colors" />
            {searchTerm && (
              <button type="button" onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer">
                <X size={12} />
              </button>
            )}
          </div>
          {/* Bouton flottant d'ajout rapide — masqué quand la catégorie est vide
              pour éviter la duplication avec le CTA "Ajouter une source" de l'état vide. */}
          {currentRevs.length > 0 && (
            <button type="button" title="Ajouter (A)"
              onClick={() => { setNewRev(newDefault(activeTab)); setIsAdding(true); setEditingId(null); }}
              className="p-2 bg-emerald-600 text-white rounded-xl hover:bg-emerald-500 transition-all active:scale-95 cursor-pointer">
              <Plus size={15} />
            </button>
          )}
        </div>

        {/* Formulaire ajout */}
        {isAdding && (
          <div className="mb-5 bg-slate-50 dark:bg-slate-800/30 p-4 rounded-xl border border-emerald-100 dark:border-emerald-900/30 animate-in fade-in slide-in-from-top-2 duration-200">
            <div className="flex justify-between items-center mb-3">
              <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase">
                Nouvelle source · {activeCat.label}
              </span>
              <button type="button" onClick={() => setIsAdding(false)} className="cursor-pointer">
                <X size={16} className="text-slate-400 hover:text-slate-600" />
              </button>
            </div>
            <div className="flex gap-2 mb-3">
              <input autoFocus type="text"
                placeholder={
                  activeTab === 'salaire'        ? 'ex : Salaire net CDI'
                  : activeTab === 'prime'         ? 'ex : Prime de bilan 2025'
                  : activeTab === 'complementaire'? 'ex : Mission freelance'
                  : activeTab === 'passif'        ? 'ex : Loyer appartement'
                  : 'Libellé'
                }
                value={newRev.name}
                onChange={(e) => setNewRev((s) => ({ ...s, name: e.target.value }))}
                onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
                className="flex-1 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-white text-sm font-bold outline-none focus:border-emerald-400 placeholder:text-slate-400 transition-colors" />
              <input type="text" placeholder="Montant net" value={newRev.amount}
                onChange={(e) => setNewRev((s) => ({ ...s, amount: e.target.value }))}
                onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
                className={`w-28 p-2.5 rounded-lg border bg-white dark:bg-slate-900 text-slate-800 dark:text-white text-sm font-bold outline-none placeholder:text-slate-400 transition-colors ${newRev.amount && !isValid(newRev.amount) ? 'border-red-400' : 'border-slate-200 dark:border-slate-700 focus:border-emerald-400'}`} />
            </div>
            <div className="flex gap-2 mb-3">
              {FREQUENCIES.map((f) => (
                <button key={f.id} type="button"
                  onClick={() => setNewRev((s) => ({ ...s, freq: f.id }))}
                  className={`flex-1 py-1.5 rounded-lg text-[10px] font-bold transition-colors cursor-pointer ${newRev.freq === f.id ? 'bg-emerald-600 text-white' : 'bg-white dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700 hover:border-emerald-300'}`}>
                  {f.label}
                </button>
              ))}
            </div>
            {newRev.amount && isValid(newRev.amount) && newRev.freq !== 'monthly' && (
              <div className="text-[10px] text-emerald-500 font-bold mb-3 px-1">
                ≈ {formatPrice(getFreq(newRev.freq).toMonthly(toNum(newRev.amount)))} € / mois
              </div>
            )}
            <button type="button" onClick={handleAdd}
              disabled={!newRev.name.trim() || !isValid(newRev.amount)}
              className="w-full bg-emerald-600 text-white p-3 rounded-lg text-xs font-bold hover:bg-emerald-500 active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer">
              Valider
            </button>
          </div>
        )}

        {/* Liste */}
        <div className="space-y-2">
          {currentRevs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center animate-in zoom-in-95 duration-300">
              <activeCat.icon size={28} className={`${activeCat.color} mb-2 opacity-40`} />
              <p className="text-xs font-bold text-slate-400 dark:text-slate-500 mb-3">
                {searchTerm ? `Aucun résultat pour "${searchTerm}"` : `Aucune source "${activeCat.label}"`}
              </p>
              {!searchTerm && (
                <button type="button"
                  onClick={() => { setNewRev(newDefault(activeTab)); setIsAdding(true); }}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 rounded-xl text-[11px] font-bold hover:bg-emerald-100 dark:hover:bg-emerald-900/40 transition-colors cursor-pointer">
                  <Plus size={11} /> Ajouter une source
                </button>
              )}
            </div>
          ) : (
            currentRevs.map((r, i) => {
              const freq      = getFreq(r.freq);
              const isMonthly = !r.freq || r.freq === 'monthly';
              const monthly   = monthlyAmt(r);
              const isEditing = editingId === r.id;

              return (
                <div key={r.id} style={{ animationDelay: `${i * 40}ms` }}
                  className="animate-in fade-in slide-in-from-bottom-2 [animation-fill-mode:both]">
                  {isEditing ? (
                    <div className="p-3 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800/30 rounded-xl">
                      <div className="flex gap-2 mb-2">
                        <input autoFocus type="text" value={editData.name}
                          onChange={(e) => setEditData((d) => ({ ...d, name: e.target.value }))}
                          onKeyDown={(e) => { if (e.key === 'Enter') saveEdit(); if (e.key === 'Escape') setEditingId(null); }}
                          className="flex-1 p-2 rounded-lg border border-emerald-200 dark:border-emerald-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-bold outline-none" />
                        <input type="text" value={editData.amount}
                          onChange={(e) => setEditData((d) => ({ ...d, amount: e.target.value }))}
                          onKeyDown={(e) => { if (e.key === 'Enter') saveEdit(); if (e.key === 'Escape') setEditingId(null); }}
                          className={`w-24 p-2 rounded-lg border bg-white dark:bg-slate-900 text-xs font-bold outline-none ${editData.amount && !isValid(editData.amount) ? 'border-red-400' : 'border-emerald-200 dark:border-emerald-700'}`} />
                      </div>
                      <div className="flex gap-1.5 mb-2">
                        {FREQUENCIES.map((f) => (
                          <button key={f.id} type="button"
                            onClick={() => setEditData((d) => ({ ...d, freq: f.id }))}
                            className={`flex-1 py-1 rounded-lg text-[9px] font-bold transition-colors cursor-pointer ${editData.freq === f.id ? 'bg-emerald-600 text-white' : 'bg-white dark:bg-slate-800 text-slate-500 border border-slate-200 hover:border-emerald-300'}`}>
                            {f.label}
                          </button>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <button type="button" onClick={saveEdit}
                          disabled={!editData.name.trim() || !isValid(editData.amount)}
                          className="flex-1 py-1.5 bg-emerald-600 text-white rounded-lg text-[10px] font-bold cursor-pointer hover:bg-emerald-500 disabled:opacity-40">
                          Sauvegarder
                        </button>
                        <button type="button" onClick={() => setEditingId(null)}
                          className="px-3 py-1.5 text-slate-400 border border-slate-200 rounded-lg text-[10px] font-bold cursor-pointer">
                          Annuler
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex justify-between items-center bg-white dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700 p-3 rounded-xl hover:border-emerald-200 dark:hover:border-slate-600 hover:-translate-y-px hover:shadow-sm transition-all group">
                      <div className="min-w-0 mr-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-slate-700 dark:text-slate-300 text-sm truncate">{r.name}</span>
                          {!isMonthly && (
                            <span className="text-[9px] font-bold px-1.5 py-0.5 bg-slate-100 dark:bg-slate-700 text-slate-500 rounded-full">
                              {freq.label}
                            </span>
                          )}
                        </div>
                        {!isMonthly && (
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            {formatPrice(toNum(r.amount))} € {freq.short}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <div className="text-right mr-1">
                          <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 text-sm">
                            +{formatPrice(monthly)} €
                          </span>
                          {!isMonthly && <div className="text-[9px] text-slate-400 font-bold">/mois</div>}
                        </div>
                        <button type="button" onClick={() => startEdit(r)}
                          className="p-1.5 rounded-lg text-slate-300 dark:text-slate-600 hover:text-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-900/10 opacity-0 group-hover:opacity-100 transition-all cursor-pointer">
                          <Pencil size={12} />
                        </button>
                        {confirmId === r.id ? (
                          <div className="flex items-center gap-1 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/30 rounded-lg px-2 py-1 animate-in fade-in duration-150">
                            <span className="text-[10px] font-bold text-red-500">Sûr ?</span>
                            <button type="button" onClick={() => handleDelete(r.id)}
                              className="p-0.5 bg-red-500 text-white rounded cursor-pointer"><Check size={10} /></button>
                            <button type="button" onClick={() => setConfirmId(null)}
                              className="p-0.5 text-slate-400 hover:text-slate-600 cursor-pointer"><X size={10} /></button>
                          </div>
                        ) : (
                          <button type="button" onClick={() => setConfirmId(r.id)}
                            className="p-1.5 rounded-lg text-slate-300 dark:text-slate-600 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/10 opacity-0 group-hover:opacity-100 transition-all cursor-pointer">
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {revenus.length > 0 && (
          <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <span className="text-sm font-bold text-slate-700 dark:text-slate-300">Total mensuel net</span>
            <span className="text-xl font-black text-emerald-600 dark:text-emerald-400">
              +{formatPrice(totalRevenus)} €
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

export default Revenus;
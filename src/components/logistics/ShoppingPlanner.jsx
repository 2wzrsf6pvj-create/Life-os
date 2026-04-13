import { ICONS } from '../../utils/icons';
import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { FOOD_LIST, FOOD_CATEGORIES, searchFood } from '../../data/foodList';

const {
  ShoppingCart, History, CheckCircle2, Trash2, Check, X,
  CalendarDays, Package, Plus, ChevronDown, ChevronRight,
  Archive, Clock, Search, Utensils, Share2, SlidersHorizontal,
} = ICONS;

const DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];

let _ctr = 0;
const genId = () => Date.now() * 1000 + (_ctr++ % 1000);

const getWeekLabel = () => {
  const now = new Date();
  const mon = new Date(now);
  mon.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  const sun = new Date(mon); sun.setDate(mon.getDate() + 6);
  const fmt = d => d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
  return `${fmt(mon)} – ${fmt(sun)}`;
};

// ── Helper catégorie ──────────────────────────────────────────────────────────
const getCatMeta = (id) => FOOD_CATEGORIES.find(c => c.id === id) ?? null;

// ── Toast ─────────────────────────────────────────────────────────────────────
const Toast = ({ message, type = 'info', onDone }) => {
  useEffect(() => { const t = setTimeout(onDone, 2000); return () => clearTimeout(t); }, [onDone]);
  const bg = type === 'warn' ? 'bg-amber-600' : type === 'success' ? 'bg-emerald-700' : 'bg-slate-900 dark:bg-white';
  const tx = type === 'warn' || type === 'success' ? 'text-white' : 'text-white dark:text-slate-900';
  return (
    <div className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-4 py-3 ${bg} ${tx} rounded-2xl shadow-xl text-xs font-bold animate-in fade-in slide-in-from-bottom-3 duration-300 whitespace-nowrap`}>
      {message}
    </div>
  );
};

// ── FORMULAIRE AJOUT avec foodList ────────────────────────────────────────────
const AddItemForm = ({ onAdd, onClose, existingItems = [] }) => {
  const [query,      setQuery]      = useState('');
  const [activeCat,  setActiveCat]  = useState('Tout');
  const [customName, setCustomName] = useState('');
  const [customUnit, setCustomUnit] = useState('');
  const [customQty,  setCustomQty]  = useState('1');
  const [customPrice,setCustomPrice]= useState('');
  const [customNote, setCustomNote] = useState('');
  const [addedIds,   setAddedIds]   = useState(new Set()); // feedback visuel
  const inputRef = useRef(null);

  useEffect(() => { setTimeout(() => inputRef.current?.focus(), 60); }, []);

  const existingNames = useMemo(() =>
    new Set(existingItems.map(i => i.item?.toLowerCase())),
  [existingItems]);

  const results = useMemo(() => {
    let list = query.trim() ? searchFood(query) : FOOD_LIST;
    if (activeCat !== 'Tout') list = list.filter(f => f.category === activeCat);
    return list.slice(0, 60);
  }, [query, activeCat]);

  const grouped = useMemo(() => {
    const map = {};
    results.forEach(f => {
      if (!map[f.category]) map[f.category] = [];
      map[f.category].push(f);
    });
    return map;
  }, [results]);

  const activeCats = useMemo(() => {
    const present = new Set(FOOD_LIST.map(f => f.category));
    return ['Tout', ...FOOD_CATEGORIES.filter(c => present.has(c.id)).map(c => c.id)];
  }, []);

  const handleSelect = (food) => {
    const already = existingNames.has(food.name.toLowerCase());
    onAdd({
      id: genId(), item: food.name, category: food.category,
      icon: food.icon, unit: food.unit, qty: 1, price: null,
      notes: '', status: 'buy',
    }, already);
    setAddedIds(prev => new Set([...prev, food.name.toLowerCase()]));
  };

  const handleCustomAdd = (e) => {
    e.preventDefault();
    if (!customName.trim()) return;
    onAdd({
      id: genId(), item: customName.trim(), category: 'Divers',
      icon: '🛒', unit: customUnit.trim() || 'pcs',
      qty: parseInt(customQty) || 1,
      price: customPrice ? parseFloat(customPrice) : null,
      notes: customNote.trim(), status: 'buy',
    }, existingNames.has(customName.trim().toLowerCase()));
    setCustomName(''); setCustomUnit(''); setCustomQty('1');
    setCustomPrice(''); setCustomNote('');
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-orange-100 dark:border-orange-800/30 rounded-2xl shadow-sm overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800 bg-orange-50/50 dark:bg-orange-900/10">
        <p className="text-xs font-black text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
          <Utensils size={12} className="text-orange-500" /> Ajouter des articles
        </p>
        <button type="button" onClick={onClose}
          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer">
          <X size={13} />
        </button>
      </div>

      <div className="p-4 space-y-3">
        {/* Recherche */}
        <div className="relative">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input ref={inputRef} type="text" value={query} onChange={e => setQuery(e.target.value)}
            placeholder="Rechercher… pommes, poulet, lait…"
            className="w-full pl-8 pr-8 py-2.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-orange-100 transition-all placeholder:text-slate-400" />
          {query && (
            <button type="button" onClick={() => setQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer">
              <X size={12} />
            </button>
          )}
        </div>

        {/* Pills catégories avec emoji */}
        <div className="flex gap-1.5 flex-wrap">
          {activeCats.map(catId => {
            const meta = getCatMeta(catId);
            return (
              <button key={catId} type="button" onClick={() => setActiveCat(catId)}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-xl text-[10px] font-bold border transition-all cursor-pointer ${
                  activeCat === catId
                    ? 'bg-orange-500 text-white border-orange-500 shadow-sm'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500 hover:border-orange-200'
                }`}>
                {catId === 'Tout' ? '🛒' : meta ? <span className="text-sm leading-none">{meta.emoji ?? ''}</span> : null}
                {catId}
              </button>
            );
          })}
        </div>

        {/* Résultats */}
        <div className="max-h-60 overflow-y-auto space-y-3 -mx-1 px-1">
          {Object.keys(grouped).length === 0 ? (
            <div className="py-6 text-center">
              <p className="text-xs font-bold text-slate-400">Aucun aliment trouvé pour "{query}"</p>
            </div>
          ) : (
            FOOD_CATEGORIES.filter(cat => grouped[cat.id]?.length > 0).map(cat => (
              <div key={cat.id}>
                <p className={`text-[9px] font-black uppercase tracking-widest mb-1.5 px-1 flex items-center gap-1 ${cat.color.split(' ').find(c => c.startsWith('text-')) || 'text-slate-500'}`}>
                  <span className="text-xs">{cat.emoji}</span> {cat.id}
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1">
                  {grouped[cat.id].map(food => {
                    const isAdded   = addedIds.has(food.name.toLowerCase());
                    const isPresent = existingNames.has(food.name.toLowerCase());
                    return (
                      <button key={food.name} type="button" onClick={() => handleSelect(food)}
                        className={`relative flex items-center gap-2 px-3 py-2 rounded-xl border text-left transition-all cursor-pointer group ${
                          isAdded
                            ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-900/20 shadow-sm'
                            : isPresent
                              ? 'border-amber-200 dark:border-amber-800/40 bg-amber-50/50 dark:bg-amber-900/10'
                              : 'border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-orange-200 dark:hover:border-orange-800/40 hover:bg-orange-50/50 hover:shadow-sm'
                        }`}>
                        <span className="text-base shrink-0">{food.icon}</span>
                        <div className="min-w-0 flex-1">
                          <p className={`text-xs font-bold truncate transition-colors ${isAdded ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-700 dark:text-slate-200 group-hover:text-orange-700 dark:group-hover:text-orange-400'}`}>
                            {food.name}
                          </p>
                          <p className="text-[9px] text-slate-400">{food.unit}</p>
                        </div>
                        {isAdded && <Check size={11} className="text-emerald-500 shrink-0" />}
                        {!isAdded && isPresent && <span className="text-[8px] font-black text-amber-500 shrink-0">déjà</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Article personnalisé — avec qty, unit, price, notes */}
        <div className="border-t border-slate-100 dark:border-slate-800 pt-3">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Article personnalisé</p>
          <form onSubmit={handleCustomAdd} className="space-y-2">
            <div className="flex gap-2">
              <input type="text" value={customName} onChange={e => setCustomName(e.target.value)}
                placeholder="Nom de l'article…"
                className="flex-1 px-3 py-2 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-slate-200 outline-none focus:ring-1 focus:ring-orange-200 transition-all placeholder:text-slate-400" />
              {/* Quantité */}
              <div className="flex items-center gap-0.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden w-20 shrink-0">
                <button type="button" onClick={() => setCustomQty(q => String(Math.max(1, parseInt(q||1)-1)))}
                  className="px-1.5 py-2 text-slate-400 hover:text-orange-500 transition-colors cursor-pointer text-sm font-bold">−</button>
                <input type="number" min="1" value={customQty} onChange={e => setCustomQty(e.target.value)}
                  className="w-full py-2 bg-transparent text-center text-xs font-bold text-slate-700 dark:text-slate-200 outline-none" />
                <button type="button" onClick={() => setCustomQty(q => String(parseInt(q||1)+1))}
                  className="px-1.5 py-2 text-slate-400 hover:text-orange-500 transition-colors cursor-pointer text-sm font-bold">+</button>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input type="text" value={customUnit} onChange={e => setCustomUnit(e.target.value)}
                placeholder="Unité (kg, L…)"
                className="px-3 py-2 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-slate-200 outline-none focus:ring-1 focus:ring-orange-200 placeholder:text-slate-400" />
              <input type="number" min="0" step="0.01" value={customPrice} onChange={e => setCustomPrice(e.target.value)}
                placeholder="Prix (€)"
                className="px-3 py-2 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-slate-200 outline-none focus:ring-1 focus:ring-orange-200 placeholder:text-slate-400" />
              <input type="text" value={customNote} onChange={e => setCustomNote(e.target.value)}
                placeholder="Note…"
                className="px-3 py-2 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-slate-200 outline-none focus:ring-1 focus:ring-orange-200 placeholder:text-slate-400" />
            </div>
            <button type="submit" disabled={!customName.trim()}
              className="w-full flex items-center justify-center gap-1.5 px-3 py-2.5 bg-orange-500 hover:bg-orange-600 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-sm">
              <Plus size={13} /> Ajouter à la liste
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

// ── ARTICLE INDIVIDUEL ────────────────────────────────────────────────────────
const ShoppingItem = ({ item, onBuy, onDelete, onAssignDay, readOnly = false }) => {
  const [showDayPicker, setShowDayPicker] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [showEdit,      setShowEdit]      = useState(false);
  const [editQty,       setEditQty]       = useState(String(item.qty || 1));
  const catMeta = getCatMeta(item.category);

  const handleQtyBlur = () => {
    const q = parseInt(editQty) || 1;
    if (q !== (item.qty || 1)) onAssignDay(item.id, item.plannedDay, q);
    setShowEdit(false);
  };

  return (
    <div className="group flex items-center gap-3 p-3 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl hover:border-orange-200 dark:hover:border-orange-800/40 hover:shadow-sm transition-all animate-in fade-in slide-in-from-bottom-1 duration-200">
      <div className="w-9 h-9 rounded-xl bg-orange-50 dark:bg-orange-900/20 flex items-center justify-center text-base shrink-0">
        {item.icon || '🛒'}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          {/* Quantité éditable au clic */}
          {showEdit ? (
            <input autoFocus type="number" min="1" value={editQty}
              onChange={e => setEditQty(e.target.value)}
              onBlur={handleQtyBlur}
              onKeyDown={e => e.key === 'Enter' && handleQtyBlur()}
              className="w-12 px-1.5 py-0.5 bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-700 rounded-lg text-xs font-black text-orange-600 outline-none text-center" />
          ) : (item.qty > 1 || item.unit) ? (
            <button type="button" onClick={() => !readOnly && setShowEdit(true)}
              className={`text-[9px] font-black px-1.5 py-0.5 rounded-md border shrink-0 ${readOnly ? '' : 'cursor-pointer hover:border-orange-300'} bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400 border-orange-100 dark:border-orange-800/30`}>
              {item.qty > 1 ? `×${item.qty}` : ''}{item.unit ? ` ${item.unit}` : ''}
            </button>
          ) : null}
          <p className="text-sm font-bold text-slate-800 dark:text-slate-200 truncate">{item.item}</p>
        </div>
        <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
          {item.category && catMeta && (
            <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-md border ${catMeta.color}`}>
              {catMeta.emoji} {item.category}
            </span>
          )}
          {item.category && !catMeta && (
            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-md border bg-slate-50 dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700">
              {item.category}
            </span>
          )}
          {item.price && (
            <span className="text-[9px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 px-1.5 py-0.5 rounded-md border border-emerald-100 dark:border-emerald-800/30">
              ~{item.qty > 1 ? (item.price * (item.qty||1)).toFixed(2) : item.price} €
            </span>
          )}
          {item.notes && (
            <span className="text-[9px] text-slate-400 dark:text-slate-500 truncate max-w-[100px]">{item.notes}</span>
          )}
        </div>
      </div>

      {!readOnly && (
        <div className="flex items-center gap-1 shrink-0">
          {/* Picker de jour */}
          <div className="relative">
            <button type="button" onClick={() => setShowDayPicker(o => !o)}
              className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition-all cursor-pointer ${
                item.plannedDay
                  ? 'bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400 border-orange-200 dark:border-orange-800/30'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-400 border-slate-200 dark:border-slate-700 hover:border-orange-200'
              }`}>
              {item.plannedDay ? item.plannedDay.slice(0, 3) : '+ Jour'}
            </button>
            {showDayPicker && (
              <div className="absolute right-0 top-[calc(100%+4px)] z-50 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl overflow-hidden min-w-[110px] animate-in fade-in slide-in-from-top-1 duration-150">
                {item.plannedDay && (
                  <button type="button"
                    onClick={() => { onAssignDay(item.id, null, item.qty); setShowDayPicker(false); }}
                    className="w-full text-left px-3 py-2 text-xs font-bold text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20 border-b border-slate-100 dark:border-slate-800 cursor-pointer">
                    ✕ Retirer
                  </button>
                )}
                {DAYS.map(day => (
                  <button key={day} type="button"
                    onClick={() => { onAssignDay(item.id, day, item.qty); setShowDayPicker(false); }}
                    className={`w-full text-left px-3 py-2 text-xs font-bold transition-colors border-b border-slate-50 dark:border-slate-800 last:border-0 cursor-pointer ${
                      item.plannedDay === day
                        ? 'bg-orange-50 dark:bg-orange-900/20 text-orange-600'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}>
                    {day}
                  </button>
                ))}
              </div>
            )}
          </div>

          {confirmDelete ? (
            <div className="flex items-center gap-1 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/40 rounded-xl px-2 py-1">
              <span className="text-[10px] font-bold text-red-500">Sûr ?</span>
              <button type="button" onClick={() => onDelete(item.id)} className="p-0.5 bg-red-500 text-white rounded-lg cursor-pointer"><Check size={10} /></button>
              <button type="button" onClick={() => setConfirmDelete(false)} className="p-0.5 text-slate-400 hover:text-slate-600 cursor-pointer"><X size={10} /></button>
            </div>
          ) : (
            <>
              <button type="button" onClick={() => onBuy(item.id)}
                className="p-1.5 rounded-xl text-slate-300 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 hover:text-emerald-500 transition-all cursor-pointer">
                <CheckCircle2 size={18} />
              </button>
              <button type="button" onClick={() => setConfirmDelete(true)}
                className="p-1.5 rounded-xl text-slate-300 hover:bg-rose-50 dark:hover:bg-rose-900/20 hover:text-rose-500 transition-all md:opacity-0 md:group-hover:opacity-100 cursor-pointer">
                <Trash2 size={15} />
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
};

// ── GROUPE PAR JOUR ───────────────────────────────────────────────────────────
const DayGroup = ({ day, items, onBuy, onDelete, onAssignDay }) => {
  const [open, setOpen] = useState(true);
  const dayTotal = items.reduce((s, i) => s + ((i.price||0) * (i.qty||1)), 0);
  return (
    <div className="space-y-2">
      <button type="button" onClick={() => setOpen(o => !o)} className="flex items-center gap-2 w-full text-left cursor-pointer">
        <span className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest">{day}</span>
        <span className="text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-500 px-1.5 py-0.5 rounded-md">{items.length}</span>
        {dayTotal > 0 && <span className="text-[9px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 px-1.5 py-0.5 rounded-md border border-emerald-100 dark:border-emerald-800/30">~{dayTotal.toFixed(2)} €</span>}
        <ChevronDown size={12} className={`text-slate-400 transition-transform ml-auto ${open ? '' : '-rotate-90'}`} />
      </button>
      {open && (
        <div className="space-y-1.5 pl-2 border-l-2 border-slate-100 dark:border-slate-800">
          {items.map(item => (
            <ShoppingItem key={item.id} item={item} onBuy={onBuy} onDelete={onDelete} onAssignDay={onAssignDay} />
          ))}
        </div>
      )}
    </div>
  );
};

// ── COMPOSANT PRINCIPAL ───────────────────────────────────────────────────────
const ShoppingPlanner = ({ shoppingList, setSupplies, shoppingHistory, archiveWeek, assignDay, setIsModalOpen, shoppingTemplates = [], setShoppingTemplates }) => {
  const [tab,             setTab]             = useState('week');
  const [expandedHistory, setExpandedHistory] = useState(null);
  const [confirmArchive,  setConfirmArchive]  = useState(false);
  const [search,          setSearch]          = useState('');
  const [catFilter,       setCatFilter]       = useState('Tout');
  const [showTemplate,    setShowTemplate]    = useState(false);
  const [confirmTemplate, setConfirmTemplate] = useState(false);
  const [showAddForm,     setShowAddForm]     = useState(false);
  const [toast,           setToast]           = useState(null);

  const showToast = useCallback((msg, type = 'info') => setToast({ msg, type }), []);

  const buyItem = id => setSupplies(prev => prev.filter(s => s.id !== id));
  const delItem = id => setSupplies(prev => prev.filter(s => s.id !== id));

  // assignDay étendu — supporte aussi qty
  const handleAssignDay = useCallback((id, day, qty) => {
    setSupplies(prev => prev.map(s => s.id === id
      ? { ...s, plannedDay: day ?? undefined, qty: qty ?? s.qty }
      : s
    ));
  }, [setSupplies]);

  const handleAddItem = useCallback((item, isPresent) => {
    if (isPresent) {
      showToast(`"${item.item}" est déjà dans la liste`, 'warn');
      return;
    }
    setSupplies(prev => [...prev, item]);
    showToast(`✓ ${item.item} ajouté`, 'success');
  }, [setSupplies, showToast]);

  // Total estimé de la semaine
  const weekTotal = useMemo(() =>
    shoppingList.reduce((s, i) => s + ((i.price||0) * (i.qty||1)), 0),
  [shoppingList]);

  // Pills filtre — utilise FOOD_CATEGORIES pour emoji + couleur
  const filterCats = useMemo(() => {
    const usedCats = new Set(shoppingList.map(i => i.category || 'Divers'));
    return ['Tout', ...FOOD_CATEGORIES.filter(c => usedCats.has(c.id)).map(c => c.id), ...[...usedCats].filter(c => !FOOD_CATEGORIES.find(fc => fc.id === c) && c !== 'Tout')];
  }, [shoppingList]);

  const filtered = useMemo(() => shoppingList.filter(i => {
    const matchSearch = !search || i.item.toLowerCase().includes(search.toLowerCase()) || (i.category||'').toLowerCase().includes(search.toLowerCase());
    const matchCat    = catFilter === 'Tout' || (i.category || 'Divers') === catFilter;
    return matchSearch && matchCat;
  }), [shoppingList, search, catFilter]);

  const grouped   = {};
  const unplanned = [];
  for (const item of filtered) {
    if (item.plannedDay) {
      grouped[item.plannedDay] = grouped[item.plannedDay] || [];
      grouped[item.plannedDay].push(item);
    } else { unplanned.push(item); }
  }
  const orderedGroups = DAYS.filter(d => grouped[d]).map(d => ({ day: d, items: grouped[d] }));

  const saveTemplate = () => { setShoppingTemplates?.(shoppingList.map(i => ({ item: i.item, category: i.category, icon: i.icon, unit: i.unit, qty: i.qty }))); setShowTemplate(false); showToast('Liste type sauvegardée', 'success'); };
  const loadTemplate = () => {
    if (!shoppingTemplates?.length) return;
    let ctr = Date.now() * 1000;
    const newItems = shoppingTemplates.map(t => ({ id: ++ctr, item: t.item, category: t.category || 'Alimentation', icon: t.icon || '🛒', unit: t.unit || 'pcs', qty: t.qty || 1, notes: '', status: 'buy' }));
    setSupplies(prev => {
      const existing = new Set(prev.map(s => s.item?.toLowerCase()));
      return [...prev, ...newItems.filter(i => !existing.has(i.item.toLowerCase()))];
    });
    setConfirmTemplate(false);
    showToast(`✓ ${shoppingTemplates.length} articles chargés`, 'success');
  };
  const handleArchive = () => { archiveWeek(getWeekLabel()); setConfirmArchive(false); };

  const handleExport = () => {
    const lines = [`🛒 Courses — ${getWeekLabel()}\n`];
    FOOD_CATEGORIES.forEach(cat => {
      const items = shoppingList.filter(i => i.category === cat.id);
      if (!items.length) return;
      lines.push(`\n${cat.emoji} ${cat.id.toUpperCase()}`);
      items.forEach(i => lines.push(`  • ${i.qty > 1 ? `×${i.qty} ` : ''}${i.item}${i.unit ? ` (${i.unit})` : ''}${i.price ? ` ~${i.price}€` : ''}`));
    });
    const others = shoppingList.filter(i => !FOOD_CATEGORIES.find(c => c.id === i.category));
    if (others.length) { lines.push('\n📦 DIVERS'); others.forEach(i => lines.push(`  • ${i.item}`)); }
    navigator.clipboard.writeText(lines.join('\n')).then(() => showToast('Liste copiée !', 'success'));
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {toast && <Toast message={toast.msg} type={toast.type} onDone={() => setToast(null)} />}

      {/* Tabs */}
      <div className="flex p-1.5 bg-slate-100 dark:bg-slate-800/50 rounded-2xl gap-1">
        {[
          { id: 'week',    label: 'Cette semaine', Icon: CalendarDays, count: shoppingList.length,    activeColor: 'text-orange-500' },
          { id: 'history', label: 'Historique',    Icon: History,      count: shoppingHistory.length, activeColor: 'text-orange-500' },
        ].map(tab_item => (
          <button key={tab_item.id} type="button" onClick={() => setTab(tab_item.id)}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-bold transition-all cursor-pointer ${
              tab === tab_item.id
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
            }`}>
            <tab_item.Icon size={15} className={tab === tab_item.id ? tab_item.activeColor : ''} />
            {tab_item.label}
            {tab_item.count > 0 && (
              <span className={`ml-1 px-1.5 py-0.5 rounded-md text-[10px] font-black ${
                tab_item.id === 'week'
                  ? 'bg-orange-100 dark:bg-orange-900/40 text-orange-600 dark:text-orange-400'
                  : 'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
              }`}>{tab_item.count}</span>
            )}
          </button>
        ))}
      </div>

      {/* Vue semaine */}
      {tab === 'week' && (
        <div className="space-y-5 animate-in fade-in slide-in-from-right-4 duration-300">

          {/* Header semaine */}
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">Semaine en cours</p>
              <p className="text-sm font-bold text-slate-700 dark:text-slate-200 mt-0.5">{getWeekLabel()}</p>
              {weekTotal > 0 && (
                <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                  Total estimé : ~{weekTotal.toFixed(2)} €
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => setShowAddForm(v => !v)}
                className={`flex items-center gap-1.5 px-3 py-2 border rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  showAddForm
                    ? 'bg-orange-500 text-white border-orange-500 shadow-sm'
                    : 'bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400 border-orange-100 dark:border-orange-800/30 hover:bg-orange-100'
                }`}>
                <Plus size={13} /> Ajouter
              </button>
              {shoppingList.length > 0 && (
                <button type="button" onClick={handleExport}
                  className="flex items-center gap-1.5 px-3 py-2 bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold hover:border-orange-200 hover:text-orange-500 transition-all cursor-pointer">
                  <Share2 size={13} /> Partager
                </button>
              )}
              {shoppingTemplates?.length > 0 && !confirmTemplate && (
                <button type="button" onClick={() => setConfirmTemplate(true)}
                  className="flex items-center gap-1.5 px-3 py-2 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-800/30 rounded-xl text-xs font-bold hover:bg-indigo-100 transition-colors cursor-pointer">
                  ⚡ Liste type
                </button>
              )}
              {confirmTemplate && (
                <div className="flex items-center gap-1 bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-200 dark:border-indigo-800/40 rounded-xl px-3 py-2">
                  <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">{shoppingTemplates.length} articles ?</span>
                  <button type="button" onClick={loadTemplate} className="ml-1 p-1 bg-indigo-500 text-white rounded-lg cursor-pointer"><Check size={11}/></button>
                  <button type="button" onClick={() => setConfirmTemplate(false)} className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"><X size={11}/></button>
                </div>
              )}
              {shoppingList.length > 0 && !showTemplate && (
                <button type="button" onClick={() => setShowTemplate(true)}
                  className="flex items-center gap-1.5 px-3 py-2 bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold hover:border-indigo-300 hover:text-indigo-600 transition-colors cursor-pointer">
                  ⭐ Sauvegarder liste type
                </button>
              )}
              {showTemplate && (
                <div className="flex items-center gap-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2">
                  <span className="text-xs font-bold text-slate-600 dark:text-slate-300">Écraser la liste type ?</span>
                  <button type="button" onClick={saveTemplate} className="ml-1 p-1 bg-slate-700 text-white rounded-lg cursor-pointer"><Check size={11}/></button>
                  <button type="button" onClick={() => setShowTemplate(false)} className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"><X size={11}/></button>
                </div>
              )}
              {shoppingList.length > 0 && (
                confirmArchive ? (
                  <div className="flex items-center gap-1 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/30 rounded-xl px-3 py-2">
                    <span className="text-xs font-bold text-amber-700 dark:text-amber-400">Archiver ?</span>
                    <button type="button" onClick={handleArchive} className="ml-1 p-1 bg-amber-500 text-white rounded-lg cursor-pointer"><Check size={11} /></button>
                    <button type="button" onClick={() => setConfirmArchive(false)} className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"><X size={11} /></button>
                  </div>
                ) : (
                  <button type="button" onClick={() => setConfirmArchive(true)}
                    className="flex items-center gap-1.5 px-3 py-2 bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold hover:border-amber-300 hover:text-amber-600 transition-colors cursor-pointer">
                    <Archive size={13} /> Archiver
                  </button>
                )
              )}
            </div>
          </div>

          {/* Formulaire ajout */}
          {showAddForm && (
            <AddItemForm onAdd={handleAddItem} onClose={() => setShowAddForm(false)} existingItems={shoppingList} />
          )}

          {/* Filtres */}
          {shoppingList.length > 0 && (
            <div className="space-y-2">
              <div className="relative">
                <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"/>
                <input type="text" value={search} onChange={e => setSearch(e.target.value)}
                  placeholder="Rechercher un article…"
                  className="w-full pl-8 pr-8 py-2.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-slate-200 outline-none focus:ring-1 focus:ring-orange-200 transition-all placeholder:text-slate-400"/>
                {search && (
                  <button type="button" onClick={() => setSearch('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer">
                    <X size={13}/>
                  </button>
                )}
              </div>
              {filterCats.length > 2 && (
                <div className="flex gap-1.5 flex-wrap">
                  {filterCats.map(catId => {
                    const meta = getCatMeta(catId);
                    return (
                      <button key={catId} type="button" onClick={() => setCatFilter(catId)}
                        className={`flex items-center gap-1 px-2.5 py-1 rounded-xl text-[10px] font-bold border transition-all cursor-pointer ${
                          catFilter === catId
                            ? 'bg-orange-500 text-white border-orange-500 shadow-sm'
                            : meta
                              ? `${meta.color} opacity-80 hover:opacity-100`
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500 hover:border-orange-200'
                        }`}>
                        {catId !== 'Tout' && meta && <span className="text-sm leading-none">{meta.emoji}</span>}
                        {catId === 'Tout' && '🛒 '}
                        {catId}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Liste */}
          {shoppingList.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center bg-slate-50/50 dark:bg-slate-800/30 rounded-3xl border border-dashed border-slate-200 dark:border-slate-700">
              <div className="w-16 h-16 bg-orange-50 dark:bg-orange-900/20 rounded-full flex items-center justify-center mb-4">
                <ShoppingCart size={28} className="text-orange-300 dark:text-orange-600" />
              </div>
              <p className="text-sm font-bold text-slate-500 dark:text-slate-400">Aucun article cette semaine</p>
              <p className="text-xs text-slate-400 mt-1 mb-4">Ajoutez des articles et planifiez-les par jour.</p>
              <button type="button" onClick={() => setShowAddForm(true)}
                className="flex items-center gap-2 px-4 py-2 bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400 border border-orange-100 dark:border-orange-800/30 rounded-xl text-xs font-bold hover:bg-orange-100 transition-colors cursor-pointer">
                <Plus size={14} /> Ajouter un article
              </button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center py-8 text-center">
              <p className="text-sm font-bold text-slate-400">Aucun article ne correspond</p>
              <button type="button" onClick={() => { setSearch(''); setCatFilter('Tout'); }}
                className="mt-2 text-xs font-bold text-orange-500 hover:text-orange-600 transition-colors cursor-pointer">
                Réinitialiser les filtres
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {orderedGroups.map(({ day, items }, gi) => (
                <div key={day} style={{ animationDelay: `${gi * 80}ms` }} className="animate-in fade-in slide-in-from-bottom-2 [animation-fill-mode:both]">
                  <DayGroup day={day} items={items} onBuy={buyItem} onDelete={delItem} onAssignDay={handleAssignDay} />
                </div>
              ))}
              {unplanned.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                      <Clock size={11} /> Non planifiés
                    </span>
                    <span className="text-[10px] font-bold bg-amber-50 dark:bg-amber-900/30 text-amber-500 px-1.5 py-0.5 rounded-md border border-amber-100 dark:border-amber-800/30">{unplanned.length}</span>
                  </div>
                  <div className="space-y-1.5 pl-2 border-l-2 border-amber-100 dark:border-amber-800/30">
                    {unplanned.map((item, ui) => (
                      <div key={item.id} style={{ animationDelay: `${ui * 60}ms` }} className="animate-in fade-in slide-in-from-left-2 [animation-fill-mode:both]">
                        <ShoppingItem item={item} onBuy={buyItem} onDelete={delItem} onAssignDay={handleAssignDay} />
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-400 dark:text-slate-500">
                <span>{shoppingList.length} article{shoppingList.length > 1 ? 's' : ''} au total</span>
                <span>{unplanned.length > 0 ? `${unplanned.length} à planifier` : '✓ Tout planifié'}</span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Historique */}
      {tab === 'history' && (
        <div className="space-y-3 animate-in fade-in slide-in-from-right-4 duration-300">
          {shoppingHistory.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center bg-slate-50/50 dark:bg-slate-800/30 rounded-3xl border border-dashed border-slate-200 dark:border-slate-700">
              <div className="w-16 h-16 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mb-4">
                <History size={28} className="text-slate-300 dark:text-slate-600" />
              </div>
              <p className="text-sm font-bold text-slate-500 dark:text-slate-400">Aucun historique</p>
              <p className="text-xs text-slate-400 mt-1">Les semaines archivées apparaîtront ici.</p>
            </div>
          ) : (
            shoppingHistory.map((entry, hi) => (
              <div key={entry.id} style={{ animationDelay: `${hi * 80}ms` }}
                className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl overflow-hidden hover:-translate-y-0.5 hover:shadow-md animate-in fade-in slide-in-from-bottom-2 [animation-fill-mode:both] transition-all">
                <button type="button"
                  onClick={() => setExpandedHistory(expandedHistory === entry.id ? null : entry.id)}
                  className="w-full flex items-center justify-between p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 bg-orange-50 dark:bg-orange-900/20 rounded-xl flex items-center justify-center">
                      <Package size={16} className="text-orange-500" />
                    </div>
                    <div className="text-left">
                      <p className="text-sm font-bold text-slate-800 dark:text-slate-200">{entry.weekLabel}</p>
                      <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">
                        {entry.items.length} article{entry.items.length > 1 ? 's' : ''} •{' '}
                        {new Date(entry.archivedAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
                      </p>
                    </div>
                  </div>
                  <ChevronRight size={16} className={`text-slate-400 transition-transform ${expandedHistory === entry.id ? 'rotate-90' : ''}`} />
                </button>
                {expandedHistory === entry.id && (
                  <div className="px-4 pb-4 space-y-1.5 border-t border-slate-50 dark:border-slate-800 pt-3 animate-in fade-in slide-in-from-top-1 duration-150">
                    {entry.items.map(item => (
                      <ShoppingItem key={item.id} item={item} onBuy={() => {}} onDelete={() => {}} onAssignDay={() => {}} readOnly />
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default ShoppingPlanner;
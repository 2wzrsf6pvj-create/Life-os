import { ICONS } from '../../utils/icons';
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';

const {
  Utensils, RotateCcw, ChevronLeft, ChevronRight, Copy, Check,
  ShoppingCart, Plus, X, Search, Trash2, Edit2, BookOpen,
} = ICONS;

// ── JOURS / SLOTS ─────────────────────────────────────────────────────────────
const DAYS = [
  { id: 'lundi',    label: 'Lundi',    short: 'Lun', letter: 'L' },
  { id: 'mardi',    label: 'Mardi',    short: 'Mar', letter: 'M' },
  { id: 'mercredi', label: 'Mercredi', short: 'Mer', letter: 'M' },
  { id: 'jeudi',    label: 'Jeudi',    short: 'Jeu', letter: 'J' },
  { id: 'vendredi', label: 'Vendredi', short: 'Ven', letter: 'V' },
  { id: 'samedi',   label: 'Samedi',   short: 'Sam', letter: 'S' },
  { id: 'dimanche', label: 'Dimanche', short: 'Dim', letter: 'D' },
];
const MEAL_SLOTS = [
  { id: 'midi', label: 'Midi', emoji: '☀️' },
  { id: 'soir', label: 'Soir', emoji: '🌙' },
];
const EMPTY_DAY  = Object.fromEntries(MEAL_SLOTS.map(s => [s.id, '']));
const EMPTY_MENU = Object.fromEntries(DAYS.map(d => [d.id, { ...EMPTY_DAY }]));

// ── CATÉGORIES + ICÔNES DU CATALOGUE ─────────────────────────────────────────
export const MEAL_CATEGORIES = [
  { id: 'pates',   label: 'Pâtes',      emoji: '🍝', color: 'bg-yellow-50 dark:bg-yellow-900/20 text-yellow-700 dark:text-yellow-300 border-yellow-200 dark:border-yellow-800/40'  },
  { id: 'viande',  label: 'Viande',     emoji: '🥩', color: 'bg-red-50    dark:bg-red-900/20    text-red-700    dark:text-red-300    border-red-200    dark:border-red-800/40'      },
  { id: 'poisson', label: 'Poisson',    emoji: '🐟', color: 'bg-blue-50   dark:bg-blue-900/20   text-blue-700   dark:text-blue-300   border-blue-200   dark:border-blue-800/40'    },
  { id: 'veggie',  label: 'Végétarien', emoji: '🥗', color: 'bg-green-50  dark:bg-green-900/20  text-green-700  dark:text-green-300  border-green-100  dark:border-green-800/40'   },
  { id: 'soupe',   label: 'Soupe',      emoji: '🍲', color: 'bg-amber-50  dark:bg-amber-900/20  text-amber-700  dark:text-amber-300  border-amber-100  dark:border-amber-800/40'   },
  { id: 'rapide',  label: 'Rapide',     emoji: '⚡', color: 'bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300 border-purple-100 dark:border-purple-800/40' },
  { id: 'healthy', label: 'Healthy',    emoji: '🥦', color: 'bg-rose-50   dark:bg-rose-900/20   text-rose-700   dark:text-rose-300   border-rose-100   dark:border-rose-800/40'    },
  { id: 'autre',   label: 'Autre',      emoji: '🍽️', color: 'bg-slate-50  dark:bg-slate-800     text-slate-600  dark:text-slate-400  border-slate-200  dark:border-slate-700'      },
];
// MEAL_EMOJIS — sélecteur d'emoji pour personnaliser chaque repas
// La clé est l'emoji lui-même (plus simple, rétrocompatible avec iconKey legacy)
export const MEAL_EMOJIS = [
  '🍝','🥩','🐟','🥗','🍲','⚡','🥦','🍽️',
  '🍳','🍕','🥪','🌮','🥘','🍛','🫕','🥙',
  '🥣','🧆','🍜','🍣','🥚','🧀','🥓','🍖',
  '🫔','🥟','🥐','🍱','🧇','🫙',
];

const getCategoryMeta  = (id)    => MEAL_CATEGORIES.find(c => c.id === id) ?? MEAL_CATEGORIES.at(-1);
// Retourne l'emoji d'un repas : priorité au champ emoji, fallback sur iconKey legacy, puis emoji de catégorie
const getMealEmoji     = (meal)  => meal?.emoji || (MEAL_EMOJIS.includes(meal?.iconKey) ? meal.iconKey : null) || getCategoryMeta(meal?.category)?.emoji || '🍽️';
// Helper lookup catalogue — évite la répétition toLowerCase() x4
const findInCatalog    = (catalog, name) => catalog.find(m => m.name.toLowerCase() === (name||'').toLowerCase().trim());

// ── CLÉS LOCALSTORAGE ─────────────────────────────────────────────────────────
const CATALOG_KEY  = 'life_os_meal_catalog_v1';
const SUPPLIES_KEY = 'life_os_supplies_v1';

const getISOWeek = (date) => {
  const d = new Date(date); d.setHours(0,0,0,0);
  d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7));
  const w1 = new Date(d.getFullYear(), 0, 4);
  return 1 + Math.round(((d - w1) / 86400000 - 3 + ((w1.getDay() + 6) % 7)) / 7);
};
const getWeekKey   = (off = 0) => { const d = new Date(); d.setDate(d.getDate() + off * 7); return `life_os_weekly_menu_${d.getFullYear()}_W${String(getISOWeek(d)).padStart(2,'0')}`; };
const getWeekLabel = (off = 0) => { const d = new Date(); d.setDate(d.getDate() + off * 7); const mon = new Date(d); mon.setDate(d.getDate() - ((d.getDay()+6)%7)); const sun = new Date(mon); sun.setDate(mon.getDate()+6); const fmt = dt => dt.toLocaleDateString('fr-FR',{day:'numeric',month:'short'}); return `${fmt(mon)} – ${fmt(sun)}`; };
const getTodayId   = () => DAYS[(new Date().getDay()+6)%7]?.id ?? null;

const loadMenu    = (key) => { try { const s = localStorage.getItem(key); if (!s) return {...EMPTY_MENU}; const p = JSON.parse(s); if (typeof Object.values(p)[0]==='string') return {...EMPTY_MENU}; return {...EMPTY_MENU,...p}; } catch { return {...EMPTY_MENU}; } };
const loadCatalog = ()    => { try { return JSON.parse(localStorage.getItem(CATALOG_KEY)||'[]'); } catch { return []; } };
const saveCatalog = (c)   => { try { localStorage.setItem(CATALOG_KEY, JSON.stringify(c)); } catch {} };

const addToShoppingList = (meals) => {
  try {
    const sup = JSON.parse(localStorage.getItem(SUPPLIES_KEY)||'[]');
    const ex  = sup.map(s => s.item?.toLowerCase());
    let ctr = Date.now()*1000;
    const ni  = meals.filter(m => m.trim() && !ex.includes(m.trim().toLowerCase())).map(m => ({id:++ctr,item:m.trim(),category:'Menu semaine',icon:'🍽️',notes:'',status:'buy'}));
    if (!ni.length) return {added:0,skipped:meals.length};
    localStorage.setItem(SUPPLIES_KEY, JSON.stringify([...sup,...ni]));
    return {added:ni.length,skipped:meals.length-ni.length};
  } catch { return {added:0,skipped:0}; }
};

// ── MODALE SÉLECTION REPAS ────────────────────────────────────────────────────
const MealPickerModal = ({ catalog, onSelect, onClose, dayLabel, slotLabel }) => {
  const [search,   setSearch]   = useState('');
  const [tab,      setTab]      = useState('catalog');
  const [custom,   setCustom]   = useState('');
  const searchRef = useRef(null);

  useEffect(() => { setTimeout(() => searchRef.current?.focus(), 60); }, []);
  useEffect(() => { const h = e => { if (e.key==='Escape') onClose(); }; window.addEventListener('keydown',h); return () => window.removeEventListener('keydown',h); }, [onClose]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return q ? catalog.filter(m => m.name.toLowerCase().includes(q) || (getCategoryMeta(m.category)?.label??'').toLowerCase().includes(q)) : catalog;
  }, [search, catalog]);

  const grouped = useMemo(() => {
    const map = new Map(MEAL_CATEGORIES.map(c => [c.id, []]));
    filtered.forEach(m => { const a = map.get(m.category) ?? map.get('autre'); a.push(m); });
    return [...map.entries()].filter(([,arr]) => arr.length > 0);
  }, [filtered]);

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/50 dark:bg-black/60 backdrop-blur-sm animate-in fade-in duration-150" onClick={onClose}>
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-md max-h-[82vh] flex flex-col animate-in zoom-in-95 duration-200" onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <div>
            <p className="text-sm font-black text-slate-800 dark:text-white">Choisir un repas</p>
            <p className="text-[10px] font-bold text-slate-400 mt-0.5 uppercase tracking-widest">{slotLabel} — {dayLabel}</p>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"><X size={14}/></button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-100 dark:border-slate-800 shrink-0">
          {[{id:'catalog',label:'Catalogue',Icon:BookOpen},{id:'custom',label:'Saisie libre',Icon:Edit2}].map(t => (
            <button key={t.id} type="button" onClick={()=>setTab(t.id)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-3 text-xs font-bold transition-colors border-b-2 ${tab===t.id?'border-orange-400 text-orange-600 dark:text-orange-400':'border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'}`}>
              <t.Icon size={12}/>{t.label}
            </button>
          ))}
        </div>

        {/* Catalogue */}
        {tab==='catalog' && <>
          <div className="px-4 py-3 border-b border-slate-50 dark:border-slate-800/50 shrink-0">
            <div className="relative">
              <Search size={12} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"/>
              <input ref={searchRef} type="text" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Rechercher…"
                className="w-full pl-8 pr-3 py-2 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-slate-200 outline-none focus:ring-1 focus:ring-orange-200 transition-all placeholder:text-slate-400"/>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
            {grouped.length === 0
              ? <div className="flex flex-col items-center py-10 text-center"><Utensils size={32} className="text-slate-200 dark:text-slate-700 mb-3"/><p className="text-xs font-bold text-slate-400">{catalog.length===0?'Catalogue vide — ajoutez des repas dans l\'onglet Catalogue':'Aucun résultat'}</p></div>
              : grouped.map(([catId,meals]) => {
                  const cat = getCategoryMeta(catId);
                  return <div key={catId}>
                    <div className="flex items-center gap-1.5 mb-2 px-1">
                      <span className="text-sm leading-none">{cat.emoji}</span>
                      <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{cat.label}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {meals.map(meal => {
                        return <button key={meal.id} type="button" onClick={()=>onSelect(meal)}
                          className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-left transition-all hover:shadow-sm hover:scale-[1.02] ${cat.color}`}>
                          <span className="text-xl leading-none w-7 text-center shrink-0">{getMealEmoji(meal)}</span>
                          <span className="text-xs font-bold leading-tight truncate">{meal.name}</span>
                        </button>;
                      })}
                    </div>
                  </div>;
                })
            }
          </div>
        </>}

        {/* Saisie libre */}
        {tab==='custom' && (
          <form onSubmit={e=>{e.preventDefault();if(custom.trim())onSelect({name:custom.trim(),emoji:'🍽️',category:'autre'});}} className="flex-1 flex flex-col justify-center px-5 py-6 gap-4">
            <p className="text-xs text-slate-500 dark:text-slate-400 text-center">Saisis n'importe quel repas sans l'ajouter au catalogue.</p>
            <input type="text" value={custom} onChange={e=>setCustom(e.target.value)} placeholder="Ex: Restes de lasagnes…" autoFocus
              className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-slate-200 outline-none focus:ring-1 focus:ring-orange-200 transition-all placeholder:text-slate-400"/>
            <button type="submit" disabled={!custom.trim()} className="w-full py-3 text-sm font-bold bg-orange-500 hover:bg-orange-600 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-xl transition-colors shadow-sm">Confirmer</button>
          </form>
        )}

        {/* Effacer */}
        <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800 shrink-0">
          <button type="button" onClick={()=>onSelect(null)} className="w-full py-2 text-xs font-bold text-slate-400 hover:text-rose-500 transition-colors">Effacer ce repas</button>
        </div>
      </div>
    </div>
  );
};

// ── ONGLET MON CATALOGUE ──────────────────────────────────────────────────────
// ── ONGLET MON CATALOGUE (v2) ────────────────────────────────────────────────
const CatalogTab = ({ catalog, onSave, menu }) => {
  const EMPTY     = { name: '', category: 'autre', emoji: '🍽️' };
  const SORT_OPTS = [
    { id: 'recent', label: 'Récent'       },
    { id: 'alpha',  label: 'A → Z'        },
    { id: 'used',   label: 'Utilisés'     },
    { id: 'cat',    label: 'Catégorie'    },
  ];

  const [form,       setForm]       = useState(EMPTY);
  const [editId,     setEditId]     = useState(null);
  const [showForm,   setShowForm]   = useState(false);
  const [search,     setSearch]     = useState('');
  const [catFilt,    setCatFilt]    = useState('all');
  const [sortKey,    setSortKey]    = useState('recent');
  const [deleteConf, setDeleteConf] = useState(null); // id à confirmer
  const [dupError,   setDupError]   = useState(false);
  const nameRef = useRef(null);

  // Ouvrir le formulaire auto-focus
  useEffect(() => {
    if (showForm) setTimeout(() => nameRef.current?.focus(), 60);
  }, [showForm]);

  // Reset form quand on ferme
  const closeForm = () => { setShowForm(false); setEditId(null); setForm(EMPTY); setDupError(false); };

  // Auto-sync icône quand on change de catégorie
  const handleCategoryChange = (catId) => {
    // Sync automatique : l'emoji de la catégorie devient l'emoji du repas
    const catEmoji = getCategoryMeta(catId)?.emoji ?? '🍽️';
    setForm(f => ({ ...f, category: catId, emoji: catEmoji }));
  };

  // Comptage d'utilisation dans le planning courant
  const usageMap = useMemo(() => {
    const map = {};
    if (!menu) return map;
    DAYS.forEach(d => MEAL_SLOTS.forEach(s => {
      const v = menu[d.id]?.[s.id]?.trim().toLowerCase();
      if (v) map[v] = (map[v] || 0) + 1;
    }));
    return map;
  }, [menu]);

  const handleSubmit = e => {
    e.preventDefault();
    const name = form.name.trim();
    if (!name) return;
    // Vérification doublon (insensible casse, hors élément en cours d'édition)
    const isDup = catalog.some(m => m.id !== editId && m.name.toLowerCase() === name.toLowerCase());
    if (isDup) { setDupError(true); nameRef.current?.focus(); return; }
    setDupError(false);
    const meal = { name, category: form.category, emoji: form.emoji };
    onSave(editId
      ? catalog.map(m => m.id === editId ? { ...m, ...meal } : m)
      : [...catalog, { id: Date.now(), ...meal }]
    );
    closeForm();
  };

  const startEdit = m => {
    setEditId(m.id);
    setForm({ name: m.name, category: m.category, emoji: m.emoji ?? getCategoryMeta(m.category)?.emoji ?? '🍽️' });
    setShowForm(true);
    setDupError(false);
  };

  const confirmDelete = id => setDeleteConf(id);
  const doDelete      = ()  => { onSave(catalog.filter(m => m.id !== deleteConf)); setDeleteConf(null); };

  // Filtrage + tri
  const processed = useMemo(() => {
    let list = catalog.filter(m => {
      const matchS = !search || m.name.toLowerCase().includes(search.toLowerCase());
      const matchC = catFilt === 'all' || m.category === catFilt;
      return matchS && matchC;
    });
    if (sortKey === 'alpha') list = [...list].sort((a,b) => a.name.localeCompare(b.name, 'fr'));
    if (sortKey === 'cat')   list = [...list].sort((a,b) => a.category.localeCompare(b.category));
    if (sortKey === 'used')  list = [...list].sort((a,b) => (usageMap[b.name.toLowerCase()]||0) - (usageMap[a.name.toLowerCase()]||0));
    return list;
  }, [catalog, search, catFilt, sortKey, usageMap]);

  // Comptes par catégorie pour les pills
  const catCounts = useMemo(() => {
    const m = {};
    catalog.forEach(c => { m[c.category] = (m[c.category]||0)+1; });
    return m;
  }, [catalog]);

  // FormIcon remplacé par form.emoji (emoji string)

  return (
    <div className="space-y-5">

      {/* ── EN-TÊTE + BOUTON AJOUT ── */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-black text-slate-800 dark:text-white">Mon Catalogue</p>
          <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
            {catalog.length} repas enregistré{catalog.length > 1 ? 's' : ''}
          </p>
        </div>
        {!showForm && (
          <button type="button" onClick={() => { setShowForm(true); setEditId(null); setForm(EMPTY); }}
            className="flex items-center gap-1.5 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold rounded-xl transition-all shadow-sm">
            <Plus size={13}/> Nouveau repas
          </button>
        )}
      </div>

      {/* ── FORMULAIRE (slide-down) ── */}
      {showForm && (
        <div className="bg-white dark:bg-slate-900 border border-orange-200 dark:border-orange-800/40 rounded-2xl p-5 shadow-sm animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="flex items-center justify-between mb-4">
            <p className="text-xs font-black text-orange-600 dark:text-orange-400 uppercase tracking-widest flex items-center gap-1.5">
              {editId ? <><Edit2 size={11}/>Modifier le repas</> : <><Plus size={11}/>Nouveau repas</>}
            </p>
            <button type="button" onClick={closeForm}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
              <X size={13}/>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Nom */}
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Nom du repas *</label>
              <input ref={nameRef} type="text" required value={form.name}
                onChange={e => { setForm(f => ({...f, name: e.target.value})); setDupError(false); }}
                placeholder="Ex: Poulet rôti, Risotto aux champignons…"
                className={`w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800/50 border rounded-xl text-sm text-slate-800 dark:text-slate-200 outline-none transition-all placeholder:text-slate-400 ${
                  dupError
                    ? 'border-rose-400 ring-1 ring-rose-200 dark:ring-rose-800/50'
                    : 'border-slate-200 dark:border-slate-700 focus:ring-1 focus:ring-orange-200 dark:focus:ring-orange-800/50'
                }`}/>
              {dupError && (
                <p className="text-[10px] font-bold text-rose-500 mt-1.5 flex items-center gap-1">
                  Ce repas existe déjà dans le catalogue.
                </p>
              )}
            </div>

            {/* Catégorie */}
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Catégorie</label>
              <div className="flex flex-wrap gap-1.5">
                {MEAL_CATEGORIES.map(cat => (
                  <button key={cat.id} type="button" onClick={() => handleCategoryChange(cat.id)}
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                      form.category === cat.id
                        ? cat.color + ' shadow-sm scale-105'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500 hover:border-orange-200 dark:hover:border-orange-700'
                    }`}>
                    <span className="text-sm leading-none">{cat.emoji}</span>{cat.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Emoji */}
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Emoji</label>
              <div className="flex flex-wrap gap-1.5">
                {MEAL_EMOJIS.map(em => (
                  <button key={em} type="button" onClick={() => setForm(f => ({...f, emoji: em}))}
                    className={`w-9 h-9 rounded-xl border flex items-center justify-center text-lg transition-all ${
                      form.emoji === em
                        ? 'bg-orange-100 dark:bg-orange-900/30 border-orange-300 dark:border-orange-700 shadow-sm scale-110'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-orange-200 hover:bg-orange-50 dark:hover:bg-orange-900/10'
                    }`}>
                    {em}
                  </button>
                ))}
              </div>
            </div>

            {/* Aperçu + actions */}
            <div className="flex items-center gap-3 pt-1 border-t border-slate-100 dark:border-slate-800">
              <div className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-bold ${getCategoryMeta(form.category).color}`}>
                <span className="text-lg leading-none">{form.emoji}</span>
                <span className="max-w-[110px] truncate">{form.name || 'Aperçu'}</span>
              </div>
              <div className="flex gap-2 ml-auto">
                <button type="button" onClick={closeForm}
                  className="px-4 py-2 text-xs font-bold border border-slate-200 dark:border-slate-700 rounded-xl text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                  Annuler
                </button>
                <button type="submit"
                  className="px-4 py-2 text-xs font-bold bg-orange-500 hover:bg-orange-600 text-white rounded-xl transition-colors shadow-sm">
                  {editId ? 'Mettre à jour' : 'Ajouter'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* ── MODALE CONFIRMATION SUPPRESSION ── */}
      {deleteConf && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-slate-900/40 dark:bg-black/50 backdrop-blur-sm animate-in fade-in duration-150"
          onClick={() => setDeleteConf(null)}>
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-xs p-5 animate-in zoom-in-95 duration-150"
            onClick={e => e.stopPropagation()}>
            <p className="text-sm font-black text-slate-800 dark:text-white mb-1">Supprimer ce repas ?</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
              "{catalog.find(m => m.id === deleteConf)?.name}" sera retiré du catalogue définitivement.
            </p>
            <div className="flex gap-2">
              <button type="button" onClick={() => setDeleteConf(null)}
                className="flex-1 py-2.5 text-xs font-bold border border-slate-200 dark:border-slate-700 rounded-xl text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                Annuler
              </button>
              <button type="button" onClick={doDelete}
                className="flex-1 py-2.5 text-xs font-bold bg-rose-500 hover:bg-rose-600 text-white rounded-xl transition-colors shadow-sm">
                Supprimer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── FILTRES / TRI ── */}
      {catalog.length > 0 && (
        <div className="space-y-3">
          {/* Recherche */}
          <div className="relative">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"/>
            <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher dans le catalogue…"
              className="w-full pl-9 pr-3 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-700 dark:text-slate-200 outline-none focus:ring-1 focus:ring-orange-200 transition-all placeholder:text-slate-400"/>
          </div>

          {/* Pills catégories */}
          <div className="flex gap-1.5 flex-wrap items-center">
            <button type="button" onClick={() => setCatFilt('all')}
              className={`px-3 py-1.5 rounded-xl text-[10px] font-bold border transition-all ${
                catFilt === 'all'
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white shadow-sm'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500 hover:border-slate-400'
              }`}>
              Tous ({catalog.length})
            </button>
            {MEAL_CATEGORIES.filter(c => catCounts[c.id]).map(cat => (
              <button key={cat.id} type="button" onClick={() => setCatFilt(catFilt === cat.id ? 'all' : cat.id)}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-xl text-[10px] font-bold border transition-all ${
                  catFilt === cat.id
                    ? cat.color + ' shadow-sm'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500 hover:border-orange-200'
                }`}>
                <span className="text-sm leading-none">{cat.emoji}</span>{cat.label} <span className="opacity-60">({catCounts[cat.id]})</span>
              </button>
            ))}

            {/* Tri */}
            <div className="ml-auto flex items-center gap-1">
              {SORT_OPTS.map(opt => (
                <button key={opt.id} type="button" onClick={() => setSortKey(opt.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-[9px] font-bold border transition-all ${
                    sortKey === opt.id
                      ? 'bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-700 text-orange-600 dark:text-orange-400'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-400 hover:text-slate-600'
                  }`}>
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── LISTE DES REPAS ── */}
      {catalog.length === 0 ? (
        <div className="flex flex-col items-center py-16 text-center">
          <div className="w-16 h-16 rounded-2xl bg-orange-50 dark:bg-orange-900/20 flex items-center justify-center mb-4">
            <Utensils size={28} className="text-orange-300 dark:text-orange-600"/>
          </div>
          <p className="text-sm font-bold text-slate-500 dark:text-slate-400">Catalogue vide</p>
          <p className="text-xs text-slate-400 dark:text-slate-600 mt-1 mb-5">Ajoutez vos repas préférés pour les retrouver rapidement.</p>
          <button type="button" onClick={() => setShowForm(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold rounded-xl transition-colors shadow-sm">
            <Plus size={13}/> Ajouter mon premier repas
          </button>
        </div>
      ) : processed.length === 0 ? (
        <div className="flex flex-col items-center py-10 text-center">
          <Search size={28} className="text-slate-200 dark:text-slate-700 mb-3"/>
          <p className="text-sm font-bold text-slate-400">Aucun résultat</p>
          <button type="button" onClick={() => { setSearch(''); setCatFilt('all'); }}
            className="mt-3 text-xs font-bold text-orange-500 hover:text-orange-600 transition-colors">
            Réinitialiser les filtres
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {processed.map(meal => {
            const cat      = getCategoryMeta(meal.category);
            const useCount = usageMap[meal.name.toLowerCase()] || 0;
            return (
              <div key={meal.id}
                className={`flex items-center gap-3 px-3 py-3 rounded-xl border transition-all hover:shadow-sm ${cat.color}`}>
                <div className="w-9 h-9 rounded-xl bg-white/70 dark:bg-black/20 flex items-center justify-center shrink-0 shadow-sm text-xl leading-none">
                  {getMealEmoji(meal)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold leading-tight truncate">{meal.name}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <p className="text-[9px] font-bold opacity-60 uppercase tracking-wide">{cat.label}</p>
                    {useCount > 0 && (
                      <span className="text-[9px] font-black bg-white/60 dark:bg-black/20 px-1.5 py-0.5 rounded-full">
                        ×{useCount} cette sem.
                      </span>
                    )}
                  </div>
                </div>
                {/* Actions toujours visibles */}
                <div className="flex flex-col gap-1 shrink-0">
                  <button type="button" onClick={() => startEdit(meal)}
                    className="p-1.5 rounded-lg bg-white/50 dark:bg-black/20 hover:bg-white dark:hover:bg-black/40 transition-colors"
                    aria-label="Modifier">
                    <Edit2 size={11}/>
                  </button>
                  <button type="button" onClick={() => confirmDelete(meal.id)}
                    className="p-1.5 rounded-lg bg-white/50 dark:bg-black/20 hover:bg-rose-100 dark:hover:bg-rose-900/30 hover:text-rose-600 transition-colors"
                    aria-label="Supprimer">
                    <Trash2 size={11}/>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};


// ── BOUTON SLOT ───────────────────────────────────────────────────────────────
// SlotButton — affiche l'emoji du repas (depuis le catalogue ou emoji de catégorie)
const SlotButton = ({ value, meal, onOpen, isToday }) => {
  const cat   = meal ? getCategoryMeta(meal.category) : null;
  const emoji = meal ? getMealEmoji(meal) : null;

  if (!value) return (
    <button type="button" onClick={onOpen}
      className={`w-full flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-bold transition-all border border-dashed ${
        isToday ? 'border-orange-300 dark:border-orange-700 text-orange-400 hover:bg-orange-100 dark:hover:bg-orange-900/20'
                : 'border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800 hover:border-orange-200'}`}>
      <Plus size={11}/><span className="text-[10px]">Ajouter</span>
    </button>
  );

  return (
    <button type="button" onClick={onOpen}
      className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs font-bold transition-all hover:shadow-sm ${
        cat ? cat.color+' border' : 'bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'}`}>
      {emoji && <span className="text-base leading-none shrink-0">{emoji}</span>}
      <span className="truncate flex-1 text-left">{value}</span>
    </button>
  );
};

// ── CARTE AUJOURD'HUI (widget) ────────────────────────────────────────────────
// ── MODE WIDGET — ultra-compact : Aujourd'hui + 2 prochains jours ─────────────
const WeeklyMenuWidget = ({ menu, catalog, onSlotClick, todayId, noCard = false }) => {
  const todayIdx = DAYS.findIndex(d => d.id === todayId);

  const visibleDays = todayIdx >= 0
    ? [0, 1, 2].map(offset => DAYS[(todayIdx + offset) % DAYS.length])
    : DAYS.slice(0, 3);

  const filled = DAYS.reduce((a,d)=>a+MEAL_SLOTS.filter(s=>menu[d.id]?.[s.id]?.trim()).length,0);
  const total  = DAYS.length * MEAL_SLOTS.length;

  // Pattern identique aux colonnes du LogisticsDashboard
  const [mounted, setMounted] = useState(false);
  useEffect(() => { const t = setTimeout(() => setMounted(true), 50); return () => clearTimeout(t); }, []);

  return (
    <div className={noCard ? `transition-all duration-500 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}` : `bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-4 shadow-sm transition-all duration-500 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>

      {/* En-tête compact — masqué si noCard (header géré par la carte parente) */}
      {!noCard && (
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-xl bg-orange-50 dark:bg-orange-900/20 flex items-center justify-center border border-orange-100 dark:border-orange-800/30">
              <Utensils size={13} className="text-orange-500 dark:text-orange-400"/>
            </div>
            <p className="text-xs font-black text-slate-800 dark:text-white">Menu semaine</p>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-16 h-1 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div className="h-full bg-orange-400 rounded-full transition-all duration-700 ease-out"
                style={{width:`${(filled/total)*100}%`}}/>
            </div>
            <span className="text-[9px] font-black text-slate-400 dark:text-slate-500">
              {filled}/{total}
            </span>
          </div>
        </div>
      )}
      {/* Progression dans le header parent quand noCard */}
      {noCard && (
        <div className="flex items-center gap-1.5 mb-3">
          <div className="flex-1 h-1 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <div className="h-full bg-orange-400 rounded-full transition-all duration-700 ease-out"
              style={{width:`${(filled/total)*100}%`}}/>
          </div>
          <span className="text-[9px] font-black text-slate-400 dark:text-slate-500">{filled}/{total}</span>
        </div>
      )}

      {/* 3 jours : aujourd'hui + 2 suivants */}
      <div className="space-y-1">
        {visibleDays.map((day, i) => {
          const isToday  = day.id === todayId && i === 0;
          const dayMenu  = menu[day.id] ?? EMPTY_DAY;

          return (
            <div key={day.id}
              style={{animationDelay:`${100 + i * 80}ms`}}
              className={`rounded-xl p-2.5 transition-all duration-200 animate-in fade-in slide-in-from-bottom-2 [animation-fill-mode:both] ${
                isToday
                  ? 'bg-orange-50 dark:bg-orange-900/10 border border-orange-200 dark:border-orange-800/30'
                  : 'bg-slate-50/60 dark:bg-slate-800/30'
              }`}>

              {/* Label jour */}
              <div className="flex items-center gap-2 mb-1.5">
                <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[8px] font-black shrink-0 transition-transform duration-200 ${
                  isToday ? 'bg-orange-400 text-white scale-110' : 'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
                }`}>{day.letter}</div>
                <span className={`text-[10px] font-black uppercase tracking-wide ${
                  isToday ? 'text-orange-600 dark:text-orange-400' : 'text-slate-500 dark:text-slate-400'
                }`}>
                  {isToday ? "Aujourd'hui" : day.label}
                </span>
              </div>

              {/* Midi + Soir côte à côte */}
              <div className="grid grid-cols-2 gap-1">
                {MEAL_SLOTS.map((slot, si) => {
                  const val   = dayMenu[slot.id]?.trim();
                  const match = findInCatalog(catalog, val);
                  const cat   = match ? getCategoryMeta(match.category) : null;
                  const emoji = match ? getMealEmoji(match) : null;

                  return (
                    <button key={slot.id} type="button"
                      onClick={() => onSlotClick(day.id, slot.id)}
                      style={{animationDelay:`${140 + i * 80 + si * 40}ms`}}
                      className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-left transition-all duration-200 active:scale-95 animate-in fade-in zoom-in-95 [animation-fill-mode:both] hover:shadow-sm ${
                        val
                          ? (cat ? cat.color + ' border' : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200')
                          : 'border border-dashed border-slate-200 dark:border-slate-700 hover:border-orange-300 dark:hover:border-orange-700 hover:bg-orange-50/50 dark:hover:bg-orange-900/10'
                      }`}>
                      <span className="text-[11px] shrink-0">{val ? (emoji ?? slot.emoji) : slot.emoji}</span>
                      <span className={`text-[10px] font-bold truncate ${
                        val ? '' : 'text-slate-400 dark:text-slate-600'
                      }`}>{val || slot.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Bas de widget */}
      <p className="text-[9px] font-bold text-slate-400 dark:text-slate-600 text-center mt-3 uppercase tracking-widest animate-in fade-in [animation-fill-mode:both]" style={{animationDelay:"400ms"}}>
        {filled === 0 ? 'Aucun repas planifié cette semaine' : `${DAYS.length - 3} autres jours →`}
      </p>
    </div>
  );
};

// ── MODALE COURSES ────────────────────────────────────────────────────────────
const ShoppingModal = ({ menu, onClose, onConfirm }) => {
  const allMeals = useMemo(()=>{const r=[]; DAYS.forEach(d=>MEAL_SLOTS.forEach(s=>{const v=menu[d.id]?.[s.id]?.trim(); if(v)r.push({label:v,day:d.short,slot:s.emoji});})); return r;},[menu]);
  const [sel,setSel] = useState(()=>new Set(allMeals.map(m=>m.label)));
  const toggle = l => setSel(p=>{const n=new Set(p);n.has(l)?n.delete(l):n.add(l);return n;});
  return (
    <div className="fixed inset-0 z-[250] flex items-center justify-center p-4 bg-slate-900/50 dark:bg-black/60 backdrop-blur-sm animate-in fade-in" onClick={onClose}>
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-sm animate-in zoom-in-95" onClick={e=>e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2"><ShoppingCart size={15} className="text-orange-500"/><p className="text-sm font-black text-slate-800 dark:text-white">Générer les courses</p></div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"><X size={14}/></button>
        </div>
        <div className="p-4 space-y-1.5 max-h-60 overflow-y-auto">
          {allMeals.length===0?<p className="text-xs text-slate-400 text-center py-4">Aucun repas planifié.</p>:allMeals.map((m,i)=>(
            <button key={i} type="button" onClick={()=>toggle(m.label)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border text-left transition-all ${sel.has(m.label)?'bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-800/50':'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 opacity-50'}`}>
              <div className={`w-4 h-4 rounded border-2 flex items-center justify-center shrink-0 transition-all ${sel.has(m.label)?'bg-orange-400 border-orange-400':'border-slate-300'}`}>{sel.has(m.label)&&<Check size={9} className="text-white"/>}</div>
              <span className="flex-1 text-xs font-bold text-slate-700 dark:text-slate-200 truncate">{m.label}</span>
              <span className="text-[9px] font-bold text-slate-400 shrink-0">{m.slot} {m.day}</span>
            </button>
          ))}
        </div>
        <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800 flex gap-2">
          <button type="button" onClick={onClose} className="flex-1 py-2.5 text-xs font-bold border border-slate-200 dark:border-slate-700 rounded-xl text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">Annuler</button>
          <button type="button" disabled={!sel.size} onClick={()=>onConfirm([...sel])} className="flex-1 py-2.5 text-xs font-bold bg-orange-500 hover:bg-orange-600 text-white rounded-xl transition-colors disabled:opacity-40 shadow-sm">Ajouter ({sel.size})</button>
        </div>
      </div>
    </div>
  );
};

// ── MODE PLEINE PAGE ──────────────────────────────────────────────────────────
const WeeklyMenuFullPage = ({ menu, catalog, onSlotClick, onReset, onCopyPrev, hasPrevWeek, weekOffset, setWeekOffset, todayId, onSaveCatalog }) => {
  const [activeTab,    setActiveTab]    = useState('planning');
  const [copied,       setCopied]       = useState(false);
  const [showShopping, setShowShopping] = useState(false);
  const [shopToast,    setShopToast]    = useState(null);

  const filled = DAYS.reduce((a,d)=>a+MEAL_SLOTS.filter(s=>menu[d.id]?.[s.id]?.trim()).length,0);
  const total  = DAYS.length*MEAL_SLOTS.length;

  const handleCopyPrev = ()=>{onCopyPrev();setCopied(true);setTimeout(()=>setCopied(false),2000);};
  const handleShop     = meals=>{const r=addToShoppingList(meals);setShowShopping(false);setShopToast(r.added>0?`✓ ${r.added} repas ajouté${r.added>1?'s':''} aux courses`:'Déjà dans les courses');setTimeout(()=>setShopToast(null),3000);};

  return (
    <div className="space-y-6">
      {shopToast&&<div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[300] px-5 py-3 rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-sm font-bold shadow-xl animate-in fade-in slide-in-from-bottom-3 duration-300">{shopToast}</div>}
      {showShopping&&<ShoppingModal menu={menu} onClose={()=>setShowShopping(false)} onConfirm={handleShop}/>}

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-2xl w-fit">
        {[{id:'planning',label:'Planning',Icon:Utensils},{id:'catalogue',label:'Mon Catalogue',Icon:BookOpen}].map(t=>(
          <button key={t.id} type="button" onClick={()=>setActiveTab(t.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${activeTab===t.id?'bg-white dark:bg-slate-900 text-orange-600 dark:text-orange-400 shadow-sm':'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'}`}>
            <t.Icon size={13}/>{t.label}
            {t.id==='catalogue'&&catalog.length>0&&<span className="text-[9px] font-black bg-orange-100 dark:bg-orange-900/30 text-orange-500 px-1.5 py-0.5 rounded-full">{catalog.length}</span>}
          </button>
        ))}
      </div>

      {activeTab==='planning' && (
        <div className="space-y-5">
          {/* Aujourd'hui */}
          {todayId&&weekOffset===0&&(
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 bg-gradient-to-br from-orange-50 to-amber-50 dark:from-orange-900/10 dark:to-amber-900/5 rounded-2xl border border-orange-200 dark:border-orange-800/30">
              <div>
                <p className="text-[10px] font-black text-orange-500 uppercase tracking-widest mb-2 flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-orange-400 inline-block animate-pulse"/>Aujourd'hui — {DAYS.find(d=>d.id===todayId)?.label}</p>
                <div className="flex flex-wrap gap-3">
                  {MEAL_SLOTS.map(slot=>{
                    const match = catalog.find(m=>m.name.toLowerCase()===(menu[todayId]?.[slot.id]||'').toLowerCase());
                    return <div key={slot.id} className="flex items-center gap-2">
                      <span className="text-sm">{slot.emoji}</span>
                      <span className="text-[10px] font-black text-orange-400 uppercase w-8">{slot.label}</span>
                      <div className="min-w-[120px]"><SlotButton value={menu[todayId]?.[slot.id]||''} meal={match} onOpen={()=>onSlotClick(todayId,slot.id)} isToday/></div>
                    </div>;
                  })}
                </div>
              </div>
              <div className="text-right shrink-0">
                <p className="text-3xl font-black text-orange-400">{filled}<span className="text-lg text-orange-300 dark:text-orange-700">/{total}</span></p>
                <p className="text-[9px] font-bold text-orange-400 uppercase tracking-widest">repas</p>
                <div className="h-1.5 w-24 bg-orange-200 dark:bg-orange-900/30 rounded-full overflow-hidden mt-1.5 ml-auto"><div className="h-full bg-orange-400 rounded-full transition-all duration-500" style={{width:`${(filled/total)*100}%`}}/></div>
              </div>
            </div>
          )}

          {/* Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button type="button" onClick={()=>setWeekOffset(w=>w-1)} className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-500 hover:text-orange-500 hover:border-orange-200 transition-all shadow-sm"><ChevronLeft size={16}/></button>
              <div className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-sm min-w-[145px] text-center">
                <p className="text-xs font-black text-slate-700 dark:text-slate-200">{weekOffset===0?'Cette semaine':weekOffset===1?'Semaine prochaine':weekOffset===-1?'Semaine dernière':`S${weekOffset>0?'+':''}${weekOffset}`}</p>
                <p className="text-[9px] font-bold text-slate-400">{getWeekLabel(weekOffset)}</p>
              </div>
              <button type="button" onClick={()=>setWeekOffset(w=>w+1)} className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-500 hover:text-orange-500 hover:border-orange-200 transition-all shadow-sm"><ChevronRight size={16}/></button>
              {weekOffset!==0&&<button type="button" onClick={()=>setWeekOffset(0)} className="px-3 py-2 text-[10px] font-bold text-orange-500 border border-orange-200 dark:border-orange-800/50 bg-orange-50 dark:bg-orange-900/20 rounded-xl hover:bg-orange-100 transition-colors">Aujourd'hui</button>}
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={()=>setShowShopping(true)} className="flex items-center gap-1.5 px-3 py-2 text-[10px] font-bold bg-orange-500 hover:bg-orange-600 text-white rounded-xl transition-all shadow-sm"><ShoppingCart size={12}/>Générer les courses</button>
              {hasPrevWeek&&<button type="button" onClick={handleCopyPrev} className="flex items-center gap-1.5 px-3 py-2 text-[10px] font-bold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-500 hover:text-indigo-500 hover:border-indigo-200 rounded-xl transition-all shadow-sm">{copied?<Check size={12} className="text-emerald-500"/>:<Copy size={12}/>}{copied?'Copié !':'Sem. préc.'}</button>}
              {filled>0&&<button type="button" onClick={onReset} className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-300 hover:text-rose-400 hover:border-rose-200 transition-all shadow-sm"><RotateCcw size={14}/></button>}
            </div>
          </div>

          {/* Grille 7 jours */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-3">
            {DAYS.map((day,idx)=>{
              const isToday = day.id===todayId&&weekOffset===0;
              const dayMenu = menu[day.id]??EMPTY_DAY;
              const filled  = MEAL_SLOTS.some(s=>dayMenu[s.id]?.trim());
              return <div key={day.id}
                className={`rounded-2xl border p-4 flex flex-col gap-3 transition-all duration-200 animate-in fade-in zoom-in-95 [animation-fill-mode:both] ${isToday?'bg-orange-50 dark:bg-orange-900/10 border-orange-300 dark:border-orange-700/60 shadow-md ring-1 ring-orange-200 dark:ring-orange-800/30':'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800 hover:border-orange-200 dark:hover:border-orange-800/30 hover:shadow-sm'}`}
                style={{animationDelay:`${idx*40}ms`}}>
                <div className="flex items-center gap-2">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-black shrink-0 ${isToday?'bg-orange-400 dark:bg-orange-500 text-white shadow-sm':filled?'bg-orange-100 dark:bg-orange-900/30 text-orange-500':'bg-slate-100 dark:bg-slate-800 text-slate-400'}`}>{day.letter}</div>
                  <div>
                    <p className={`text-xs font-black leading-none ${isToday?'text-orange-600 dark:text-orange-400':'text-slate-700 dark:text-slate-200'}`}>{day.label}</p>
                    {isToday&&<p className="text-[8px] font-bold text-orange-400 uppercase tracking-widest">Aujourd'hui</p>}
                  </div>
                </div>
                <div className={`h-px ${isToday?'bg-orange-200 dark:bg-orange-800/30':'bg-slate-100 dark:bg-slate-800'}`}/>
                <div className="flex flex-col gap-2 flex-1">
                  {MEAL_SLOTS.map(slot=>{
                    const match=findInCatalog(catalog, dayMenu[slot.id]);
                    return <div key={slot.id}>
                      <div className="flex items-center gap-1 mb-1"><span className="text-[9px]">{slot.emoji}</span><span className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">{slot.label}</span></div>
                      <SlotButton value={dayMenu[slot.id]||''} meal={match} onOpen={()=>onSlotClick(day.id,slot.id)} isToday={isToday}/>
                    </div>;
                  })}
                </div>
              </div>;
            })}
          </div>
        </div>
      )}

      {activeTab==='catalogue'&&<CatalogTab catalog={catalog} onSave={onSaveCatalog} menu={menu}/>}
    </div>
  );
};

// ── COMPOSANT RACINE ──────────────────────────────────────────────────────────
const WeeklyMenu = ({ fullPage = false, noCard = false }) => {
  const [weekOffset, setWeekOffset] = useState(0);
  const weekKey     = getWeekKey(weekOffset);
  const prevWeekKey = getWeekKey(weekOffset - 1);

  const [menu,    setMenu]    = useState(() => loadMenu(weekKey));
  const [catalog, setCatalog] = useState(() => loadCatalog());
  const [picker,  setPicker]  = useState(null); // { dayId, slotId }

  useEffect(()=>{setMenu(loadMenu(weekKey));},[weekKey]);
  useEffect(()=>{try{localStorage.setItem(weekKey,JSON.stringify(menu));}catch{}},[menu,weekKey]);

  const onSlotClick    = useCallback((dayId,slotId)=>setPicker({dayId,slotId}),[]);
  const onPickerSelect = useCallback(meal=>{
    if(!picker)return;
    setMenu(prev=>({...prev,[picker.dayId]:{...prev[picker.dayId],[picker.slotId]:meal?meal.name:''}}));
    setPicker(null);
  },[picker]);
  const onReset        = useCallback(()=>setMenu({...EMPTY_MENU}),[]);
  const onCopyPrev     = useCallback(()=>setMenu(loadMenu(prevWeekKey)),[prevWeekKey]);
  const onSaveCatalog  = useCallback(c=>{setCatalog(c);saveCatalog(c);},[]);

  const hasPrevWeek = useMemo(()=>{
    try{const s=localStorage.getItem(prevWeekKey);if(!s)return false;const p=JSON.parse(s);return DAYS.some(d=>MEAL_SLOTS.some(sl=>p[d.id]?.[sl.id]?.trim()));}catch{return false;}
  },[prevWeekKey]);

  const todayId  = getTodayId();
  const pickerDay  = picker ? DAYS.find(d=>d.id===picker.dayId)  : null;
  const pickerSlot = picker ? MEAL_SLOTS.find(s=>s.id===picker.slotId) : null;

  return (
    <>
      {picker&&<MealPickerModal catalog={catalog} onSelect={onPickerSelect} onClose={()=>setPicker(null)} dayLabel={pickerDay?.label??''} slotLabel={pickerSlot?`${pickerSlot.emoji} ${pickerSlot.label}`:''}/>}
      {fullPage
        ? <WeeklyMenuFullPage menu={menu} catalog={catalog} onSlotClick={onSlotClick} onReset={onReset} onCopyPrev={onCopyPrev} hasPrevWeek={hasPrevWeek} weekOffset={weekOffset} setWeekOffset={setWeekOffset} todayId={todayId} onSaveCatalog={onSaveCatalog}/>
        : <WeeklyMenuWidget   menu={menu} catalog={catalog} onSlotClick={onSlotClick} todayId={todayId} noCard={noCard}/>
      }
    </>
  );
};

export default WeeklyMenu;
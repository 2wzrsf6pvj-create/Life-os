import { ICONS } from '../../utils/icons';
import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';

const {
  ShoppingBag, Plus, Trash2, Check, X, Search, ChevronDown, ChevronRight, Pen,
  Shirt, Laptop, Home, ShoppingCart, Gamepad2, Baby, Pill, Dumbbell, Package,
  Car, Utensils, Palette, Guitar, BookOpen, Plane, Gem, Scissors, Mountain,
  Watch, Headphones, Sofa, Leaf, Coffee, Film, Link, ExternalLink, History,
  TrendingDown, TrendingUp, ArrowUpDown, Copy, Share2, GripVertical,
} = ICONS;

// ── Catégories ─────────────────────────────────────────────────────────────────
const CATEGORIES = [
  { id: 'Vêtements',   Icon: Shirt,        color: 'text-purple-500' },
  { id: 'Tech',        Icon: Laptop,       color: 'text-blue-500'   },
  { id: 'Maison',      Icon: Home,         color: 'text-amber-500'  },
  { id: 'Meubles',     Icon: Sofa,         color: 'text-amber-600'  },
  { id: 'Électronique',Icon: Headphones,   color: 'text-indigo-500' },
  { id: 'Alimentation',Icon: ShoppingCart, color: 'text-green-500'  },
  { id: 'Cuisine',     Icon: Utensils,     color: 'text-orange-500' },
  { id: 'Loisirs',     Icon: Gamepad2,     color: 'text-pink-500'   },
  { id: 'Sport',       Icon: Dumbbell,     color: 'text-teal-500'   },
  { id: 'Voyage',      Icon: Plane,        color: 'text-sky-500'    },
  { id: 'Culture',     Icon: BookOpen,     color: 'text-violet-500' },
  { id: 'Musique',     Icon: Guitar,       color: 'text-rose-500'   },
  { id: 'Art',         Icon: Palette,      color: 'text-fuchsia-500'},
  { id: 'Cinéma',      Icon: Film,         color: 'text-slate-500'  },
  { id: 'Beauté',      Icon: Scissors,     color: 'text-pink-400'   },
  { id: 'Bijoux',      Icon: Gem,          color: 'text-yellow-500' },
  { id: 'Véhicule',    Icon: Car,          color: 'text-slate-600'  },
  { id: 'Jardin',      Icon: Leaf,         color: 'text-green-600'  },
  { id: 'Bien-être',   Icon: Coffee,       color: 'text-amber-400'  },
  { id: 'Montres',     Icon: Watch,        color: 'text-slate-500'  },
  { id: 'Enfants',     Icon: Baby,         color: 'text-orange-400' },
  { id: 'Santé',       Icon: Pill,         color: 'text-rose-600'   },
  { id: 'Divers',      Icon: Package,      color: 'text-slate-400'  },
];

const CAT_STYLE = {
  'Vêtements':    'bg-purple-50  dark:bg-purple-900/20  text-purple-600  dark:text-purple-400  border-purple-100  dark:border-purple-800/30',
  'Tech':         'bg-blue-50    dark:bg-blue-900/20    text-blue-600    dark:text-blue-400    border-blue-100    dark:border-blue-800/30',
  'Maison':       'bg-amber-50   dark:bg-amber-900/20   text-amber-600   dark:text-amber-400   border-amber-100   dark:border-amber-800/30',
  'Meubles':      'bg-amber-50   dark:bg-amber-900/20   text-amber-700   dark:text-amber-300   border-amber-200   dark:border-amber-800/40',
  'Électronique': 'bg-indigo-50  dark:bg-indigo-900/20  text-indigo-600  dark:text-indigo-400  border-indigo-100  dark:border-indigo-800/30',
  'Alimentation': 'bg-green-50   dark:bg-green-900/20   text-green-600   dark:text-green-400   border-green-100   dark:border-green-800/30',
  'Cuisine':      'bg-orange-50  dark:bg-orange-900/20  text-orange-600  dark:text-orange-400  border-orange-100  dark:border-orange-800/30',
  'Loisirs':      'bg-pink-50    dark:bg-pink-900/20    text-pink-600    dark:text-pink-400    border-pink-100    dark:border-pink-800/30',
  'Sport':        'bg-teal-50    dark:bg-teal-900/20    text-teal-600    dark:text-teal-400    border-teal-100    dark:border-teal-800/30',
  'Voyage':       'bg-sky-50     dark:bg-sky-900/20     text-sky-600     dark:text-sky-400     border-sky-100     dark:border-sky-800/30',
  'Culture':      'bg-violet-50  dark:bg-violet-900/20  text-violet-600  dark:text-violet-400  border-violet-100  dark:border-violet-800/30',
  'Musique':      'bg-rose-50    dark:bg-rose-900/20    text-rose-600    dark:text-rose-400    border-rose-100    dark:border-rose-800/30',
  'Art':          'bg-fuchsia-50 dark:bg-fuchsia-900/20 text-fuchsia-600 dark:text-fuchsia-400 border-fuchsia-100 dark:border-fuchsia-800/30',
  'Cinéma':       'bg-slate-100  dark:bg-slate-800      text-slate-600   dark:text-slate-400   border-slate-200   dark:border-slate-700',
  'Beauté':       'bg-pink-50    dark:bg-pink-900/20    text-pink-500    dark:text-pink-400    border-pink-100    dark:border-pink-800/30',
  'Bijoux':       'bg-yellow-50  dark:bg-yellow-900/20  text-yellow-600  dark:text-yellow-400  border-yellow-100  dark:border-yellow-800/30',
  'Véhicule':     'bg-slate-50   dark:bg-slate-800      text-slate-600   dark:text-slate-400   border-slate-200   dark:border-slate-700',
  'Jardin':       'bg-green-50   dark:bg-green-900/20   text-green-700   dark:text-green-400   border-green-200   dark:border-green-800/40',
  'Bien-être':    'bg-amber-50   dark:bg-amber-900/20   text-amber-600   dark:text-amber-400   border-amber-100   dark:border-amber-800/30',
  'Montres':      'bg-slate-50   dark:bg-slate-800      text-slate-500   dark:text-slate-400   border-slate-200   dark:border-slate-700',
  'Enfants':      'bg-orange-50  dark:bg-orange-900/20  text-orange-500  dark:text-orange-400  border-orange-100  dark:border-orange-800/30',
  'Santé':        'bg-rose-50    dark:bg-rose-900/20    text-rose-600    dark:text-rose-400    border-rose-100    dark:border-rose-800/30',
  'Divers':       'bg-slate-50   dark:bg-slate-800      text-slate-500   dark:text-slate-400   border-slate-200   dark:border-slate-700',
};

const PRIORITIES = [
  { id: 'urgent', label: 'Urgent', icon: '🔴', sectionLabel: 'Urgent',    sectionColor: 'text-rose-600 dark:text-rose-400',    dot: 'bg-rose-500',   activeCls: 'bg-rose-500 text-white border-rose-500 shadow-sm',   bg: 'bg-rose-50 dark:bg-rose-900/10 border-rose-100 dark:border-rose-800/30' },
  { id: 'normal', label: 'Normal', icon: '',   sectionLabel: 'À acheter', sectionColor: 'text-slate-500 dark:text-slate-400',  dot: 'bg-slate-400',  activeCls: 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 border-slate-400 dark:border-slate-500 shadow-sm font-black', bg: '' },
  { id: 'envie',  label: 'Envie',  icon: '✨', sectionLabel: 'Envies',    sectionColor: 'text-indigo-500 dark:text-indigo-400', dot: 'bg-indigo-400', activeCls: 'bg-indigo-500 text-white border-indigo-500 shadow-sm', bg: 'bg-indigo-50 dark:bg-indigo-900/10 border-indigo-100 dark:border-indigo-800/30' },
];

const SORT_OPTIONS = [
  { id: 'priority',   label: 'Priorité',   Icon: ArrowUpDown  },
  { id: 'price-asc',  label: 'Prix ↑',     Icon: TrendingUp   },
  { id: 'price-desc', label: 'Prix ↓',     Icon: TrendingDown },
  { id: 'date',       label: 'Plus récent', Icon: History      },
];

let _ctr = 0;
const genId = () => Date.now() * 1000 + (_ctr++ % 1000);

const COLOR_MAP = {
  'text-purple-500':'#a855f7','text-blue-500':'#3b82f6','text-amber-500':'#f59e0b',
  'text-amber-600':'#d97706','text-indigo-500':'#6366f1','text-green-500':'#22c55e',
  'text-orange-500':'#f97316','text-pink-500':'#ec4899','text-teal-500':'#14b8a6',
  'text-sky-500':'#0ea5e9','text-violet-500':'#8b5cf6','text-rose-500':'#f43f5e',
  'text-fuchsia-500':'#d946ef','text-slate-500':'#64748b','text-pink-400':'#f472b6',
  'text-yellow-500':'#eab308','text-slate-600':'#475569','text-green-600':'#16a34a',
  'text-amber-400':'#fbbf24','text-orange-400':'#fb923c','text-rose-600':'#e11d48',
  'text-slate-400':'#94a3b8',
};
const getComputedColor = (cls) => COLOR_MAP[cls] ?? '#94a3b8';

const lbl = 'block text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2';
const inp = 'w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-orange-100 dark:focus:ring-orange-900/50 transition-all placeholder:text-slate-400 dark:placeholder:text-slate-500';

// ── Toast de confirmation ─────────────────────────────────────────────────────
const Toast = ({ message, onDone }) => {
  useEffect(() => {
    const t = setTimeout(onDone, 2200);
    return () => clearTimeout(t);
  }, [onDone]);
  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-4 py-3 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-2xl shadow-xl text-xs font-bold animate-in fade-in slide-in-from-bottom-3 duration-300">
      <Check size={14} className="text-emerald-400 dark:text-emerald-600" />
      {message}
    </div>
  );
};

// ── Dropdown tri ──────────────────────────────────────────────────────────────
const WishSortDropdown = ({ sortBy, setSortBy }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const active = SORT_OPTIONS.find(o => o.id === sortBy) ?? SORT_OPTIONS[0];
  useEffect(() => {
    const h = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);
  return (
    <div className="relative shrink-0" ref={ref}>
      <button type="button" onClick={() => setOpen(v => !v)}
        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[10px] font-bold border transition-all cursor-pointer ${
          open ? 'bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-700 text-orange-600 dark:text-orange-400'
               : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500 hover:border-orange-200 hover:text-orange-500'
        }`}>
        <active.Icon size={10} /> {active.label}
        <ChevronDown size={10} className={`transition-transform duration-150 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="absolute right-0 top-[calc(100%+4px)] z-50 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl overflow-hidden min-w-[130px] animate-in fade-in slide-in-from-top-1 duration-150">
          {SORT_OPTIONS.map(opt => (
            <button key={opt.id} type="button" onClick={() => { setSortBy(opt.id); setOpen(false); }}
              className={`w-full flex items-center gap-2 px-3 py-2.5 text-xs font-bold transition-colors text-left border-b border-slate-50 dark:border-slate-800 last:border-0 cursor-pointer ${
                sortBy === opt.id ? 'bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400'
                                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}>
              <opt.Icon size={12} /> {opt.label}
              {sortBy === opt.id && <Check size={10} className="ml-auto text-orange-500" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

// ── Modal édition ─────────────────────────────────────────────────────────────
const EditModal = ({ item, onSave, onClose }) => {
  useEffect(() => {
    const h = e => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', h);
    return () => document.removeEventListener('keydown', h);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 dark:bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 rounded-3xl shadow-2xl animate-in zoom-in-95 slide-in-from-bottom-4 duration-200">
        <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-slate-100 dark:border-slate-800">
          <h3 className="text-base font-black text-slate-800 dark:text-white">Modifier le souhait</h3>
          <button type="button" onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer">
            <X size={16} />
          </button>
        </div>
        <div className="p-6">
          <ItemForm initial={item} onSave={v => { onSave(v); onClose(); }} onCancel={onClose} submitLabel="Enregistrer" />
        </div>
      </div>
    </div>
  );
};

// ── Formulaire ────────────────────────────────────────────────────────────────
const ItemForm = ({ initial = {}, onSave, onCancel, submitLabel = 'Ajouter à la liste' }) => {
  const [name,     setName]     = useState(initial.name     || '');
  const [cat,      setCat]      = useState(initial.category || 'Divers');
  const [priority, setPriority] = useState(initial.priority || 'normal');
  const [price,    setPrice]    = useState(initial.price != null ? String(initial.price) : '');
  const [qty,      setQty]      = useState(initial.qty != null ? String(initial.qty) : '1');
  const [notes,    setNotes]    = useState(initial.notes    || '');
  const [url,      setUrl]      = useState(initial.url      || '');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({ ...initial, id: initial.id || genId(), name: name.trim(), category: cat,
             priority, price: price ? parseFloat(price) : null,
             qty: qty ? parseInt(qty, 10) : 1,
             notes: notes.trim(), url: url.trim(),
             createdAt: initial.createdAt || new Date().toISOString() });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      {/* Nom */}
      <div>
        <label className={lbl}>Article</label>
        <input autoFocus type="text" value={name} onChange={e => setName(e.target.value)}
          required placeholder="Ex: Baskets Nike, iPad, Lego Technic..." className={inp} />
      </div>

      {/* Catégorie */}
      <div>
        <label className={lbl}>Catégorie</label>
        <div className="flex gap-1.5 flex-wrap">
          {CATEGORIES.map(c => (
            <button key={c.id} type="button" onClick={() => setCat(c.id)}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                cat === c.id
                  ? 'border-2 border-slate-800 dark:border-slate-200 shadow-sm scale-[1.03] text-slate-800 dark:text-white font-black'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-500 hover:border-orange-200 hover:text-orange-600 dark:hover:text-orange-400'
              }`}>
              <c.Icon size={12} className={c.color} />
              {c.id}
            </button>
          ))}
        </div>
      </div>

      {/* Priorité + Prix + Quantité */}
      <div className="grid grid-cols-3 gap-3">
        <div className="col-span-1">
          <label className={lbl}>Priorité</label>
          <div className="flex gap-1">
            {PRIORITIES.map(p => (
              <button key={p.id} type="button" onClick={() => setPriority(p.id)}
                className={`flex-1 flex items-center justify-center gap-0.5 py-2 rounded-xl text-[10px] font-bold border transition-all cursor-pointer ${
                  priority === p.id ? p.activeCls : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-400 hover:border-orange-200'
                }`}>
                {p.icon && <span className="text-[10px]">{p.icon}</span>}
                <span>{p.label}</span>
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className={lbl}>Prix (€)</label>
          <input type="number" min="0" step="0.01" value={price}
            onChange={e => setPrice(e.target.value)} placeholder="49.90" className={inp} />
        </div>
        <div>
          <label className={lbl}>Quantité</label>
          <div className="flex items-center gap-1">
            <button type="button" onClick={() => setQty(q => String(Math.max(1, parseInt(q||1) - 1)))}
              className="w-8 h-[42px] bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-500 font-bold hover:border-orange-200 hover:text-orange-500 transition-all cursor-pointer flex items-center justify-center text-sm">−</button>
            <input type="number" min="1" value={qty} onChange={e => setQty(e.target.value)}
              className={inp + ' text-center w-full'} />
            <button type="button" onClick={() => setQty(q => String(parseInt(q||1) + 1))}
              className="w-8 h-[42px] bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-500 font-bold hover:border-orange-200 hover:text-orange-500 transition-all cursor-pointer flex items-center justify-center text-sm">+</button>
          </div>
        </div>
      </div>

      {/* URL */}
      <div>
        <label className={lbl}>Lien d'achat <span className="font-normal normal-case tracking-normal text-slate-400">(optionnel)</span></label>
        <div className="relative">
          <Link size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input type="url" value={url} onChange={e => setUrl(e.target.value)}
            placeholder="https://amazon.fr/..." className={inp + ' pl-8'} />
        </div>
      </div>

      {/* Notes */}
      <div>
        <label className={lbl}>Notes <span className="font-normal normal-case tracking-normal text-slate-400">(optionnel)</span></label>
        <input type="text" value={notes} onChange={e => setNotes(e.target.value)}
          placeholder="Ex: Taille M, couleur noire..." className={inp} />
      </div>

      {/* Boutons */}
      <div className="flex gap-2 pt-1">
        <button type="submit"
          className="flex-1 py-3 bg-slate-900 dark:bg-orange-600 text-white rounded-xl text-sm font-bold hover:bg-slate-700 dark:hover:bg-orange-700 active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-2 shadow-sm">
          <Plus size={15} /> {submitLabel}
        </button>
        <button type="button" onClick={onCancel}
          className="px-5 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 rounded-xl text-sm font-bold hover:border-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-all cursor-pointer">
          Annuler
        </button>
      </div>
    </form>
  );
};

// ── Item individuel ────────────────────────────────────────────────────────────
const WishItem = ({ item, index, setEditingId, confirmId, setConfirmId, handleBought, handleDelete, handleDuplicate, onDragStart, onDragOver, onDrop, isDragging }) => {
  const catData = CATEGORIES.find(c => c.id === item.category);
  const CatIcon = catData?.Icon ?? Package;
  const prio    = PRIORITIES.find(p => p.id === item.priority);

  return (
    <div
      draggable
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      style={{ animationDelay: `${index * 40}ms`, opacity: isDragging ? 0.4 : 1 }}
      className="group flex items-center gap-3 px-4 py-3 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl hover:border-orange-200 dark:hover:border-orange-800/30 hover:shadow-sm transition-all animate-in fade-in [animation-fill-mode:both]">
      {/* Drag handle */}
      <GripVertical size={14} className="text-slate-200 dark:text-slate-700 opacity-0 group-hover:opacity-100 cursor-grab active:cursor-grabbing shrink-0 transition-opacity" />
      <div className="w-8 h-8 rounded-xl bg-slate-50 dark:bg-slate-800 flex items-center justify-center shrink-0">
        <CatIcon size={16} className={catData?.color ?? 'text-slate-400'} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          {item.qty > 1 && (
            <span className="text-[9px] font-black bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 px-1.5 py-0.5 rounded-md shrink-0">×{item.qty}</span>
          )}
          <p className="text-sm font-bold text-slate-700 dark:text-slate-200 group-hover:text-orange-700 dark:group-hover:text-orange-400 truncate transition-colors">{item.name}</p>
          {item.url && (
            <a href={item.url} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()}
              className="shrink-0 p-1 rounded-lg text-slate-300 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-all cursor-pointer" aria-label="Ouvrir le lien">
              <ExternalLink size={11} />
            </a>
          )}
        </div>
        <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
          {item.priority !== 'normal' && prio && (
            <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-md border ${
              item.priority === 'urgent' ? 'bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 border-rose-100 dark:border-rose-800/30'
                                        : 'bg-indigo-50 dark:bg-indigo-900/20 text-indigo-500 dark:text-indigo-400 border-indigo-100 dark:border-indigo-800/30'
            }`}>{prio.icon} {prio.sectionLabel}</span>
          )}
          {item.price && (
            <span className="text-[9px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 px-1.5 py-0.5 rounded-md border border-emerald-100 dark:border-emerald-800/30">
              ~{item.qty > 1 ? `${(item.price * item.qty).toFixed(0)} €` : `${item.price} €`}
            </span>
          )}
          {item.notes && <span className="text-[9px] text-slate-400 dark:text-slate-500 truncate max-w-[120px]">{item.notes}</span>}
        </div>
      </div>
      <div className="flex items-center gap-1 shrink-0">
        {confirmId === item.id ? (
          <div className="flex items-center gap-1 bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800/40 rounded-xl px-2 py-1.5 animate-in fade-in duration-150">
            <span className="text-[9px] font-bold text-rose-600 dark:text-rose-400 hidden sm:inline">Supprimer ?</span>
            <button type="button" onClick={() => handleDelete(item.id)}
              className="p-1 bg-rose-500 text-white rounded-lg hover:bg-rose-600 transition-colors cursor-pointer"><Check size={11} /></button>
            <button type="button" onClick={() => setConfirmId(null)}
              className="p-1 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"><X size={11} /></button>
          </div>
        ) : (
          <>
            <button type="button" onClick={() => handleDuplicate(item)}
              className="p-2 rounded-xl text-slate-300 dark:text-slate-600 hover:bg-orange-50 dark:hover:bg-orange-900/20 hover:text-orange-500 transition-all cursor-pointer opacity-0 group-hover:opacity-100"
              aria-label="Dupliquer" title="Dupliquer"><Copy size={13} /></button>
            <button type="button" onClick={() => setEditingId(item.id)}
              className="p-2 rounded-xl text-slate-300 dark:text-slate-600 hover:bg-orange-50 dark:hover:bg-orange-900/20 hover:text-orange-500 transition-all cursor-pointer opacity-0 group-hover:opacity-100"
              aria-label="Modifier"><Pen size={14} /></button>
            <button type="button" onClick={() => handleBought(item)}
              className="p-2 rounded-xl text-slate-300 dark:text-slate-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 hover:text-emerald-500 transition-all cursor-pointer"
              aria-label="Marquer comme acheté" title="Acheté ✓"><Check size={16} /></button>
            <button type="button" onClick={() => setConfirmId(item.id)}
              className="p-2 rounded-xl text-slate-300 dark:text-slate-600 hover:bg-rose-50 dark:hover:bg-rose-900/20 hover:text-rose-400 transition-all cursor-pointer opacity-0 group-hover:opacity-100"
              aria-label="Supprimer"><Trash2 size={14} /></button>
          </>
        )}
      </div>
    </div>
  );
};

// ── Composant principal ────────────────────────────────────────────────────────
const WishList = ({ wishlist = [], setWishlist, noHeader = false }) => {
  const [search,      setSearch]      = useState('');
  const [catFilter,   setCatFilter]   = useState('Tout');
  const [sortBy,      setSortBy]      = useState('priority');
  const [showForm,    setShowForm]    = useState(false);
  const [editingId,   setEditingId]   = useState(null);
  const [confirmId,   setConfirmId]   = useState(null);
  const [showHistory, setShowHistory] = useState(false);
  const [toast,       setToast]       = useState(null);
  const [dragId,      setDragId]      = useState(null);
  const [catBudgets, setCatBudgets]   = useState(() => {
    try { return JSON.parse(localStorage.getItem('life_os_wishlist_budgets_v1') || '{}'); } catch { return {}; }
  });
  const [history, setHistory] = useState(() => {
    try { return JSON.parse(localStorage.getItem('life_os_wishlist_history_v1') || '[]'); } catch { return []; }
  });

  const showToast = useCallback((msg) => { setToast(msg); }, []);

  const saveCatBudget = (cat, val) => {
    setCatBudgets(prev => {
      const next = { ...prev, [cat]: val };
      try { localStorage.setItem('life_os_wishlist_budgets_v1', JSON.stringify(next)); } catch {}
      return next;
    });
  };

  const handleAdd = (item) => {
    setWishlist(prev => [item, ...prev]);
    setShowForm(false);
    showToast(`"${item.name}" ajouté à la liste`);
  };

  const handleEdit = (item) => {
    setWishlist(prev => prev.map(i => i.id === item.id ? item : i));
    setEditingId(null);
    showToast('Souhait mis à jour');
  };

  const handleBought = (item) => {
    const archived = { ...item, boughtAt: new Date().toISOString() };
    const newHistory = [archived, ...history].slice(0, 100);
    setHistory(newHistory);
    try { localStorage.setItem('life_os_wishlist_history_v1', JSON.stringify(newHistory)); } catch {}
    setWishlist(prev => prev.filter(i => i.id !== item.id));
    showToast(`✓ "${item.name}" marqué comme acheté`);
  };

  const handleDelete = (id) => { setWishlist(prev => prev.filter(i => i.id !== id)); setConfirmId(null); };

  const handleDuplicate = (item) => {
    const copy = { ...item, id: genId(), name: `${item.name} (copie)`, createdAt: new Date().toISOString() };
    setWishlist(prev => {
      const idx = prev.findIndex(i => i.id === item.id);
      const next = [...prev];
      next.splice(idx + 1, 0, copy);
      return next;
    });
    showToast(`"${item.name}" dupliqué`);
  };

  const handleDeleteHistory = (boughtAt) => {
    const next = history.filter(i => i.boughtAt !== boughtAt);
    setHistory(next);
    try { localStorage.setItem('life_os_wishlist_history_v1', JSON.stringify(next)); } catch {}
  };

  const handleClearHistory = () => {
    setHistory([]);
    try { localStorage.setItem('life_os_wishlist_history_v1', JSON.stringify([])); } catch {}
  };

  const handleExport = () => {
    const lines = [];
    CATEGORIES.filter(cat => wishlist.some(i => i.category === cat.id)).forEach(cat => {
      lines.push(`\n📦 ${cat.id.toUpperCase()}`);
      wishlist.filter(i => i.category === cat.id).forEach(i => {
        const qty   = i.qty > 1 ? `×${i.qty} ` : '';
        const price = i.price ? ` — ${i.price}€` : '';
        const url   = i.url ? ` (${i.url})` : '';
        lines.push(`  • ${qty}${i.name}${price}${url}`);
      });
    });
    const text = `🛍️ Ma liste de souhaits\n${lines.join('\n')}`;
    navigator.clipboard.writeText(text).then(() => showToast('Liste copiée dans le presse-papiers !'));
  };

  // Drag & drop
  const handleDragStart = (id) => setDragId(id);
  const handleDrop = (targetId) => {
    if (!dragId || dragId === targetId) return;
    setWishlist(prev => {
      const next = [...prev];
      const fromIdx = next.findIndex(i => i.id === dragId);
      const toIdx   = next.findIndex(i => i.id === targetId);
      if (fromIdx < 0 || toIdx < 0) return prev;
      const [item] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, item);
      return next;
    });
    setDragId(null);
  };

  const filtered = useMemo(() => {
    let items = wishlist.filter(i => {
      const matchS = !search || i.name.toLowerCase().includes(search.toLowerCase()) || (i.notes||'').toLowerCase().includes(search.toLowerCase());
      const matchC = catFilter === 'Tout' || i.category === catFilter;
      return matchS && matchC;
    });
    if (sortBy === 'price-asc')  return [...items].sort((a,b) => (a.price||9999) - (b.price||9999));
    if (sortBy === 'price-desc') return [...items].sort((a,b) => (b.price||0) - (a.price||0));
    if (sortBy === 'date')       return [...items].sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));
    return items;
  }, [wishlist, search, catFilter, sortBy]);

  const totalEst    = wishlist.reduce((s, i) => s + ((i.price||0) * (i.qty||1)), 0);
  const urgentCount = wishlist.filter(i => i.priority === 'urgent').length;
  const activeCats  = ['Tout', ...CATEGORIES.map(c => c.id).filter(id => wishlist.some(i => i.category === id))];

  const editingItem = editingId ? wishlist.find(i => i.id === editingId) : null;

  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      {toast && <Toast message={toast} onDone={() => setToast(null)} />}
      {editingItem && <EditModal item={editingItem} onSave={handleEdit} onClose={() => setEditingId(null)} />}

      {/* ── HEADER ── */}
      {!noHeader && (
        <div className="flex items-center justify-between pb-5 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400 rounded-2xl flex items-center justify-center shadow-sm shrink-0">
              <ShoppingBag size={20} />
            </div>
            <div>
              <h2 className="text-base font-black text-slate-800 dark:text-white leading-none">Liste de souhaits</h2>
              <p className="text-xs font-medium text-slate-400 dark:text-slate-500 mt-0.5">
                {wishlist.length === 0 ? "Rien de planifié pour l'instant"
                  : [`${wishlist.length} article${wishlist.length > 1 ? 's' : ''}`,
                     urgentCount > 0 && `${urgentCount} urgent${urgentCount > 1 ? 's' : ''}`,
                     totalEst > 0 && `~${totalEst.toFixed(0)} €`].filter(Boolean).join(' · ')}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {wishlist.length > 0 && (
              <button type="button" onClick={handleExport}
                className="flex items-center gap-1.5 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 rounded-xl text-xs font-bold hover:border-orange-200 hover:text-orange-500 transition-all cursor-pointer">
                <Share2 size={13} /> Partager
              </button>
            )}
            <button type="button" onClick={() => setShowHistory(v => !v)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                showHistory ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/40'
                            : 'bg-slate-50 dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700 hover:border-orange-200'
              }`}>
              <History size={13} /> {history.length > 0 ? `Achetés (${history.length})` : 'Achetés'}
            </button>
            {!showForm && (
              <button type="button" onClick={() => setShowForm(true)}
                className="flex items-center gap-2 px-4 py-2 bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400 border border-orange-100 dark:border-orange-800/30 rounded-xl text-xs font-bold hover:bg-orange-100 transition-all cursor-pointer shadow-sm">
                <Plus size={14} /> Ajouter
              </button>
            )}
          </div>
        </div>
      )}

      {/* ── HISTORIQUE ── */}
      {showHistory && (
        <div className="p-4 bg-emerald-50 dark:bg-emerald-900/10 border border-emerald-100 dark:border-emerald-800/30 rounded-2xl space-y-2 animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="flex items-center justify-between mb-3">
            <p className="text-[10px] font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-widest flex items-center gap-1.5">
              <Check size={11} /> Achats réalisés — {history.length}
            </p>
            {history.length > 0 && (
              <button type="button" onClick={handleClearHistory}
                className="text-[9px] font-bold text-slate-400 hover:text-rose-500 transition-colors cursor-pointer">
                Tout effacer
              </button>
            )}
          </div>
          {history.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <div className="w-10 h-10 bg-emerald-50 dark:bg-emerald-900/20 rounded-2xl flex items-center justify-center mb-3">
                <Check size={18} className="text-emerald-300 dark:text-emerald-600" />
              </div>
              <p className="text-xs font-bold text-slate-400 dark:text-slate-500">Aucun achat réalisé pour l'instant</p>
              <p className="text-[10px] text-slate-300 dark:text-slate-600 mt-1">Cochez ✓ sur un article pour l'archiver ici</p>
            </div>
          ) : history.slice(0, 10).map(item => {
            const catData = CATEGORIES.find(c => c.id === item.category);
            const CatIcon = catData?.Icon ?? Package;
            return (
              <div key={item.id + item.boughtAt} className="group flex items-center gap-3 px-3 py-2.5 bg-white dark:bg-slate-900 rounded-xl border border-emerald-100 dark:border-emerald-800/20">
                <CatIcon size={14} className={catData?.color ?? 'text-slate-400'} />
                <span className="flex-1 text-xs font-bold text-slate-700 dark:text-slate-200 truncate">{item.name}</span>
                {item.price && <span className="text-[9px] font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-900/30 px-1.5 py-0.5 rounded-md border border-emerald-100 dark:border-emerald-800/30">{item.price} €</span>}
                <span className="text-[9px] text-slate-400 shrink-0">{new Date(item.boughtAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</span>
                <button type="button" onClick={() => handleDeleteHistory(item.boughtAt)}
                  className="p-1 text-slate-300 dark:text-slate-600 hover:text-rose-400 transition-colors cursor-pointer opacity-0 group-hover:opacity-100">
                  <X size={11} />
                </button>
              </div>
            );
          })}
          {history.length > 10 && <p className="text-xs text-emerald-500 text-center pt-1">+ {history.length - 10} autres</p>}
        </div>
      )}

      {/* ── BOUTONS noHeader ── */}
      {noHeader && !showForm && (
        <div className="flex items-center gap-2 flex-wrap">
          {wishlist.length > 0 && (
            <button type="button" onClick={handleExport}
              className="flex items-center gap-1.5 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 rounded-xl text-xs font-bold hover:border-orange-200 hover:text-orange-500 transition-all cursor-pointer">
              <Share2 size={13} /> Partager
            </button>
          )}
          <button type="button" onClick={() => setShowHistory(v => !v)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
              showHistory ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/40'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700 hover:border-orange-200'
            }`}>
            <History size={13} /> {history.length > 0 ? `Achetés (${history.length})` : 'Achetés'}
          </button>
          <button type="button" onClick={() => setShowForm(true)}
            className="flex items-center gap-2 px-4 py-2 bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400 border border-orange-100 dark:border-orange-800/30 rounded-xl text-xs font-bold hover:bg-orange-100 transition-all cursor-pointer shadow-sm">
            <Plus size={14} /> Ajouter un souhait
          </button>
        </div>
      )}

      {/* ── FORMULAIRE ── */}
      {showForm && (
        <div className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm animate-in fade-in slide-in-from-top-2 duration-200">
          <ItemForm onSave={handleAdd} onCancel={() => setShowForm(false)} />
        </div>
      )}

      {/* ── FILTRES ── */}
      {wishlist.length > 0 && (
        <div className="flex gap-2 flex-wrap items-center">
          <div className="relative flex-1 min-w-[150px]">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher…"
              className="w-full pl-8 pr-8 py-2 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-slate-200 outline-none focus:ring-1 focus:ring-orange-200 placeholder:text-slate-400" />
            {search && <button type="button" onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"><X size={12} /></button>}
          </div>
          <WishSortDropdown sortBy={sortBy} setSortBy={setSortBy} />
          {activeCats.length > 2 && activeCats.map(cat => {
            const catData = CATEGORIES.find(c => c.id === cat);
            const FilterIcon = catData?.Icon;
            return (
              <button key={cat} type="button" onClick={() => setCatFilter(cat)}
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  catFilter === cat ? 'bg-orange-500 text-white border-orange-500 shadow-sm'
                                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500 hover:border-orange-200'
                }`}>
                {FilterIcon && <FilterIcon size={11} className={catFilter === cat ? 'text-white' : catData.color} />}
                {cat}
              </button>
            );
          })}
        </div>
      )}

      {/* ── LISTE ── */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-14 text-center animate-in fade-in zoom-in-95 duration-300">
          <div className="w-14 h-14 bg-orange-50 dark:bg-orange-900/20 rounded-2xl flex items-center justify-center mb-4">
            <ShoppingBag size={26} className="text-orange-300 dark:text-orange-500" />
          </div>
          <p className="text-sm font-bold text-slate-500 dark:text-slate-400">
            {search || catFilter !== 'Tout' ? 'Aucun article ne correspond' : "Aucun souhait pour l'instant"}
          </p>
          {(search || catFilter !== 'Tout') && (
            <button type="button" onClick={() => { setSearch(''); setCatFilter('Tout'); }}
              className="mt-2 text-xs font-bold text-orange-500 hover:text-orange-600 transition-colors cursor-pointer">
              Réinitialiser les filtres
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-1">
          {CATEGORIES.filter(cat => filtered.some(i => i.category === cat.id)).map(cat => {
            const items = filtered.filter(i => i.category === cat.id);
            const catTotal = items.reduce((s, i) => s + ((i.price||0) * (i.qty||1)), 0);
            const catBudget = catBudgets[cat.id] || 0;
            const catPct    = catBudget > 0 ? Math.min(100, Math.round((catTotal / catBudget) * 100)) : 0;
            const overBudget = catBudget > 0 && catTotal > catBudget;
            const nearBudget = catBudget > 0 && catPct >= 80 && !overBudget;
            const barColor   = overBudget ? 'bg-rose-500' : nearBudget ? 'bg-amber-400' : 'bg-orange-300 dark:bg-orange-500';
            return (
              <div key={cat.id} className="mb-5">
                {/* Header catégorie */}
                <div className="mb-3">
                  <div className="flex items-center gap-2 mb-1.5">
                    <cat.Icon size={13} className={cat.color} />
                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">{cat.id}</span>
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400">{items.length}</span>
                    <div className="flex-1 h-px bg-slate-100 dark:bg-slate-800" />
                    <div className="flex items-center gap-1.5 shrink-0">
                      {catTotal > 0 && (
                        <span className={`text-[10px] font-black ${overBudget ? 'text-rose-500 dark:text-rose-400' : nearBudget ? 'text-amber-500 dark:text-amber-400' : 'text-slate-600 dark:text-slate-300'}`}>
                          {catTotal.toFixed(0)} €
                        </span>
                      )}
                      {catTotal > 0 && <span className="text-[9px] text-slate-300 dark:text-slate-600">/</span>}
                      <input type="number" min="0" value={catBudgets[cat.id] || ''}
                        onChange={e => saveCatBudget(cat.id, parseFloat(e.target.value) || 0)}
                        placeholder="budget"
                        className="w-14 px-1.5 py-0.5 bg-transparent border-b border-slate-200 dark:border-slate-700 rounded-none text-[10px] font-bold text-slate-400 dark:text-slate-500 outline-none focus:border-orange-300 transition-colors text-center cursor-pointer placeholder:text-slate-300 dark:placeholder:text-slate-600" />
                      <span className="text-[9px] text-slate-400 dark:text-slate-500">€</span>
                    </div>
                  </div>
                  {catBudget > 0 && (
                    <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full transition-all duration-700 ease-out ${barColor}`} style={{ width: `${catPct}%` }} />
                    </div>
                  )}
                </div>
                {/* Items */}
                <div className="space-y-2">
                  {items.map((item, i) => (
                    <WishItem key={item.id} item={item} index={i}
                      setEditingId={setEditingId}
                      confirmId={confirmId} setConfirmId={setConfirmId}
                      handleBought={handleBought} handleDelete={handleDelete}
                      handleDuplicate={handleDuplicate}
                      isDragging={dragId === item.id}
                      onDragStart={() => handleDragStart(item.id)}
                      onDragOver={e => e.preventDefault()}
                      onDrop={() => handleDrop(item.id)} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default WishList;
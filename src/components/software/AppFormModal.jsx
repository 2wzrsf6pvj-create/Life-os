import React, { useEffect, useState, useMemo, useRef, useCallback } from 'react';
import {
  X, Key, FileText, CreditCard, Link as LinkIcon, AlertCircle,
  Calendar, ChevronDown, Search, Check, Tag as TagIcon,
} from 'lucide-react';
import { CATEGORIES, iconComponents, getIconComponent } from '../../config/softwareConfig';
import { EMPTY_APP } from '../../hooks/useSoftwareEngine';
import { sanitizeUrl } from '../../lib/sanitizeUrl';

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────────────────
const getFaviconUrl = (url) => {
  if (!url || url.length < 4) return null;
  try {
    const validUrl = url.startsWith('http') ? url : `https://${url}`;
    const domain   = new URL(validUrl).hostname;
    return `https://www.google.com/s2/favicons?domain=${domain}&sz=64`;
  } catch { return null; }
};

const isValidUrl = (url) => {
  if (!url) return true;
  // #12 — Rejette aussi les schémas dangereux (javascript:, data:, etc.)
  return sanitizeUrl(url) !== null;
};

const STATUS_OPTIONS = [
  { value: 'actif',    label: 'Actif',    dot: 'bg-emerald-500' },
  { value: 'archivé',  label: 'Archivé',  dot: 'bg-slate-400'   },
  { value: 'à tester', label: 'À tester', dot: 'bg-amber-400'   },
];

// ─────────────────────────────────────────────────────────────────────────────
// TOGGLE — remplace le <input type="checkbox"> natif
// ─────────────────────────────────────────────────────────────────────────────
const Toggle = ({ checked, onChange, children }) => (
  <label className="flex items-center gap-3.5 cursor-pointer select-none group">
    <div
      className={`
        relative flex-shrink-0 w-11 h-6 rounded-full transition-colors duration-200
        ${checked
          ? 'bg-indigo-600 dark:bg-indigo-500'
          : 'bg-slate-200 dark:bg-slate-700 group-hover:bg-slate-300 dark:group-hover:bg-slate-600'
        }
      `}
    >
      <div className={`
        absolute top-1 left-1 w-4 h-4 bg-white rounded-full
        shadow-sm transition-transform duration-200
        ${checked ? 'translate-x-5' : 'translate-x-0'}
      `} />
      <input
        type="checkbox"
        role="switch"
        aria-checked={checked}
        checked={checked}
        onChange={onChange}
        className="sr-only"
      />
    </div>
    <span className="text-sm font-black text-slate-700 dark:text-slate-200 leading-tight">
      {children}
    </span>
  </label>
);

// ─────────────────────────────────────────────────────────────────────────────
// CATEGORY PICKER — remplace le <select> natif, expansion inline
// Pas de position:absolute → évite le clipping dans overflow:hidden du modal
// ─────────────────────────────────────────────────────────────────────────────
const CategoryPicker = ({ value, onChange }) => {
  const [open,   setOpen]   = useState(false);
  const [search, setSearch] = useState('');
  const searchRef   = useRef(null);
  const wrapRef     = useRef(null);
  const focusTimer  = useRef(null);

  const selected = CATEGORIES.find(c => c.label === value);

  const filtered = useMemo(() =>
    CATEGORIES.filter(c =>
      c.label.toLowerCase().includes(search.toLowerCase())
    ),
    [search]
  );

  useEffect(() => {
    const h = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
        setSearch('');
      }
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  useEffect(() => {
    if (open) {
      focusTimer.current = setTimeout(() => searchRef.current?.focus(), 60);
    }
    return () => clearTimeout(focusTimer.current);
  }, [open]);

  const handleSelect = (label) => {
    onChange(label);
    setOpen(false);
    setSearch('');
  };

  return (
    <div ref={wrapRef}>
      {/* ── Bouton trigger ── */}
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        aria-expanded={open}
        aria-haspopup="listbox"
        className={`
          w-full flex items-center gap-3 px-4 py-3
          bg-slate-50 dark:bg-slate-900
          border rounded-xl shadow-inner
          transition-all duration-150 cursor-pointer focus:outline-none
          ${open
            ? 'border-indigo-400 dark:border-indigo-500 ring-4 ring-indigo-50 dark:ring-indigo-900/30'
            : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
          }
        `}
      >
        <span className="text-lg shrink-0 w-6 text-center leading-none">
          {selected?.emoji ?? '📦'}
        </span>
        <span className="flex-1 text-left text-sm font-bold text-slate-800 dark:text-slate-200 truncate">
          {selected?.label ?? 'Choisir…'}
        </span>
        <ChevronDown
          size={14}
          className={`text-slate-400 dark:text-slate-500 shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {/* ── Panel inline (dans le flux — pas d'absolute pour éviter le clipping modal) ── */}
      {open && (
        <div className="mt-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xl dark:shadow-black/30 overflow-hidden animate-in fade-in slide-in-from-top-1 duration-150">

          {/* Barre de recherche */}
          <div className="p-2.5 border-b border-slate-100 dark:border-slate-800">
            <div className="relative">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 pointer-events-none" aria-hidden="true" />
              <input
                ref={searchRef}
                type="text"
                placeholder="Rechercher une catégorie…"
                value={search}
                onChange={e => setSearch(e.target.value)}
                onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); setSearch(''); } }}
                className="
                  w-full pl-8 pr-3 py-2
                  bg-slate-50 dark:bg-slate-800
                  border border-slate-200 dark:border-slate-700 rounded-xl
                  text-sm font-medium
                  text-slate-700 dark:text-slate-200
                  placeholder-slate-400 dark:placeholder-slate-500
                  outline-none focus:border-indigo-400 dark:focus:border-indigo-500
                  transition-colors
                "
              />
            </div>
          </div>

          {/* Grille 2 colonnes */}
          <div
            role="listbox"
            aria-label="Catégories disponibles"
            className="p-2 grid grid-cols-2 gap-1 max-h-52 overflow-y-auto"
            style={{ scrollbarWidth: 'thin' }}
          >
            {filtered.length === 0 ? (
              <p className="col-span-2 text-center text-xs font-bold text-slate-400 dark:text-slate-500 py-5">
                Aucun résultat pour « {search} »
              </p>
            ) : filtered.map(cat => {
              const isActive = cat.label === value;
              return (
                <button
                  key={cat.label}
                  type="button"
                  role="option"
                  aria-selected={isActive}
                  onClick={() => handleSelect(cat.label)}
                  className={`
                    flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left
                    transition-all duration-100 active:scale-95 cursor-pointer
                    ${isActive
                      ? 'bg-slate-900 dark:bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }
                  `}
                >
                  <span className="text-base shrink-0 leading-none">{cat.emoji}</span>
                  <span className={`text-[10px] font-black uppercase tracking-widest truncate ${isActive ? 'text-white' : ''}`}>
                    {cat.label}
                  </span>
                  {isActive && (
                    <Check size={11} strokeWidth={3} className="ml-auto shrink-0 text-white" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// #1 — ICON PICKER
// Grille d'icônes Lucide pour personnaliser quand le favicon échoue
// ─────────────────────────────────────────────────────────────────────────────
const IconPicker = ({ value, onChange }) => {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const SelectedIcon = getIconComponent(value);
  const entries = Object.entries(iconComponents);

  useEffect(() => {
    const h = (e) => { if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        aria-expanded={open}
        className="w-full flex items-center gap-3 px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-inner hover:border-slate-300 dark:hover:border-slate-600 transition-colors cursor-pointer"
      >
        <SelectedIcon size={16} className="text-slate-600 dark:text-slate-300 shrink-0" />
        <span className="flex-1 text-left text-sm font-bold text-slate-700 dark:text-slate-300 truncate">
          {value || 'Box'}
        </span>
        <ChevronDown size={14} className={`text-slate-400 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="mt-2 p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xl max-h-48 overflow-y-auto animate-in fade-in slide-in-from-top-1 duration-150">
          <div className="grid grid-cols-6 gap-1">
            {entries.map(([key, Icon]) => {
              const isActive = key === value;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => { onChange(key); setOpen(false); }}
                  title={key}
                  aria-label={`Icône ${key}`}
                  className={`flex items-center justify-center p-2.5 rounded-xl transition-all active:scale-90 cursor-pointer ${
                    isActive
                      ? 'bg-slate-900 dark:bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon size={16} />
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// #5 — TAGS INPUT
// Ajout de tags par virgule ou Enter, suppression via X
// ─────────────────────────────────────────────────────────────────────────────
const TagsInput = ({ tags, onChange }) => {
  const [draft, setDraft] = useState('');

  const addTag = (raw) => {
    const t = raw.trim().replace(/^#+/, '').slice(0, 30);
    if (!t) return;
    if (tags.includes(t)) return;
    if (tags.length >= 10) return;
    onChange([...tags, t]);
  };

  const removeTag = (t) => onChange(tags.filter(x => x !== t));

  const handleKey = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag(draft);
      setDraft('');
    } else if (e.key === 'Backspace' && !draft && tags.length) {
      removeTag(tags[tags.length - 1]);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-1.5 px-3 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-inner focus-within:border-indigo-400 focus-within:ring-4 focus-within:ring-indigo-50 dark:focus-within:ring-indigo-900/30 transition-all">
      {tags.map(t => (
        <span key={t} className="inline-flex items-center gap-1 px-2 py-0.5 bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 rounded-lg text-[10px] font-black uppercase tracking-widest">
          {t}
          <button type="button" onClick={() => removeTag(t)} aria-label={`Retirer le tag ${t}`}
            className="p-0.5 hover:bg-indigo-200 dark:hover:bg-indigo-800/50 rounded">
            <X size={9} strokeWidth={3} />
          </button>
        </span>
      ))}
      <input
        type="text"
        value={draft}
        onChange={e => setDraft(e.target.value)}
        onKeyDown={handleKey}
        onBlur={() => { if (draft) { addTag(draft); setDraft(''); } }}
        placeholder={tags.length === 0 ? 'Ajouter des tags (Entrée)…' : ''}
        className="flex-1 min-w-25 bg-transparent outline-none text-sm font-bold text-slate-700 dark:text-slate-200 placeholder-slate-400"
      />
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// COMPOSANT PRINCIPAL
// ─────────────────────────────────────────────────────────────────────────────
const AppFormModal = ({ isOpen, onClose, onSave, initialApp, duplicateError, setDuplicateError }) => {
  const isEditing = !!initialApp?.id;
  const [form,     setForm]     = useState(initialApp || EMPTY_APP);
  const [imgError, setImgError] = useState(false);
  const [urlError, setUrlError] = useState('');

  useEffect(() => {
    setForm(initialApp || EMPTY_APP);
    setImgError(false);
    setUrlError('');
  }, [initialApp, isOpen]);

  useEffect(() => { setImgError(false); }, [form.url]);

  useEffect(() => {
    if (!isOpen) return;
    const h = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', h);
    return () => document.removeEventListener('keydown', h);
  }, [isOpen, onClose]);

  const liveLogoUrl = useMemo(() => getFaviconUrl(form.url), [form.url]);

  // Fix #4a — useCallback : set() stable, ne force pas le re-render de tous les inputs
  const set = useCallback((field, value) => {
    setForm(prev => ({ ...prev, [field]: value }));
    if (field === 'name') setDuplicateError?.(false);
    if (field === 'url')  setUrlError('');
  }, [setDuplicateError]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (form.url && !isValidUrl(form.url)) {
      setUrlError('URL invalide. Ex : notion.so');
      return;
    }
    const finalUrl = form.url && !form.url.startsWith('http') ? `https://${form.url}` : form.url;
    const saved = onSave({ ...form, url: finalUrl });
    if (saved === false) return;
  };

  // Fix #4b — constantes de classe avant le early return (convention : pas de code après return conditionnel)
  const labelCls = 'text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-2 flex items-center gap-1.5';
  const inputCls = 'w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-bold text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 outline-none focus:border-indigo-400 dark:focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50 dark:focus:ring-indigo-900/30 transition-all shadow-inner';
  const inputErrCls = 'w-full px-4 py-3 bg-red-50 dark:bg-red-900/10 border border-red-300 dark:border-red-500 rounded-xl text-sm font-bold text-slate-800 dark:text-slate-200 placeholder-slate-400 outline-none focus:border-red-400 focus:ring-4 focus:ring-red-50 dark:focus:ring-red-900/20 transition-all shadow-inner';

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 dark:bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-[2rem] shadow-2xl dark:shadow-none border border-slate-200 dark:border-slate-800 animate-in zoom-in-95 slide-in-from-bottom-4 duration-300 max-h-[90vh] flex flex-col overflow-hidden transition-colors"
        onClick={e => e.stopPropagation()}
      >

        {/* ── HEADER ── */}
        <div className="px-8 py-5 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center shrink-0 bg-slate-50/50 dark:bg-slate-800/30">
          <div className="flex items-center gap-4">
            {/* Logo live dans le header */}
            <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center overflow-hidden shrink-0 shadow-sm">
              {liveLogoUrl && !imgError ? (
                <img src={liveLogoUrl} alt="" className="w-7 h-7 object-contain" onError={() => setImgError(true)} />
              ) : (
                <span className="text-base font-black text-slate-400 dark:text-slate-500">
                  {form.name ? form.name.charAt(0).toUpperCase() : '?'}
                </span>
              )}
            </div>
            <div>
              <h3 className="font-black text-lg text-slate-800 dark:text-white tracking-tight leading-tight">
                {isEditing ? `Modifier · ${initialApp.name}` : 'Nouvelle application'}
              </h3>
              <p className="text-[11px] font-bold text-slate-400 dark:text-slate-500 mt-0.5">
                {isEditing ? 'Mettez à jour les informations' : 'Logo chargé automatiquement depuis l\'URL'}
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Fermer"
            className="p-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl transition-all active:scale-95 shadow-sm cursor-pointer hover:rotate-90 duration-200">
            <X size={18} strokeWidth={2.5} aria-hidden="true" />
          </button>
        </div>

        {/* ── BODY ── */}
        <div className="p-7 overflow-y-auto flex-1" style={{ scrollbarWidth: 'thin' }}>
          <form id="app-form" onSubmit={handleSubmit} className="flex flex-col gap-5">

            {/* Nom + Rôle */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="appName" className={labelCls}>
                  Nom de l'outil
                  <span className="text-indigo-500 font-black">*</span>
                </label>
                <input id="appName" type="text" required autoFocus
                  placeholder="Ex: Notion, Figma…"
                  value={form.name} onChange={e => set('name', e.target.value)}
                  className={duplicateError ? inputErrCls : inputCls} />
                {duplicateError && (
                  <div className="flex items-center gap-1.5 mt-2 animate-in fade-in duration-200">
                    <AlertCircle size={11} className="text-red-500 shrink-0" aria-hidden="true" />
                    <p className="text-[10px] font-black text-red-500 uppercase tracking-wide">Cette application existe déjà.</p>
                  </div>
                )}
              </div>
              <div>
                <label htmlFor="appRole" className={labelCls}>
                  Rôle / Utilité
                  <span className="text-indigo-500 font-black">*</span>
                </label>
                <input id="appRole" type="text" required
                  placeholder="Ex: Prise de notes…"
                  value={form.role} onChange={e => set('role', e.target.value)}
                  className={inputCls} />
              </div>
            </div>

            {/* URL */}
            <div>
              <label htmlFor="appUrl" className={labelCls}>
                <LinkIcon size={11} strokeWidth={2.5} aria-hidden="true" />
                URL du site
              </label>
              <div className="relative">
                <input id="appUrl" type="text" placeholder="Ex: notion.so"
                  value={form.url} onChange={e => set('url', e.target.value)}
                  className={`${urlError ? inputErrCls : inputCls} pl-12`} />
                <div className="absolute left-3 top-1/2 -translate-y-1/2 w-6 h-6 bg-white dark:bg-slate-800 rounded-lg flex items-center justify-center overflow-hidden border border-slate-200 dark:border-slate-700 shadow-sm">
                  {liveLogoUrl && !imgError ? (
                    <img src={liveLogoUrl} alt="" className="w-4 h-4 object-contain" onError={() => setImgError(true)} />
                  ) : (
                    <span className="text-[10px] font-black text-slate-400 dark:text-slate-500">
                      {form.name ? form.name.charAt(0).toUpperCase() : '?'}
                    </span>
                  )}
                </div>
              </div>
              {urlError && (
                <p className="text-[10px] font-black text-red-500 mt-1.5 animate-in fade-in duration-150">{urlError}</p>
              )}
            </div>

            {/* Catégorie + Icône */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Catégorie</label>
                <CategoryPicker value={form.category} onChange={v => set('category', v)} />
              </div>
              <div>
                <label className={labelCls}>Icône (si favicon indispo)</label>
                <IconPicker value={form.icon} onChange={v => set('icon', v)} />
              </div>
            </div>

            {/* #5 — Tags */}
            <div>
              <label className={labelCls}>
                <TagIcon size={11} strokeWidth={2.5} aria-hidden="true" />
                Tags (max. 10)
              </label>
              <TagsInput tags={form.tags || []} onChange={v => set('tags', v)} />
            </div>

            {/* Statut */}
            <div>
              <p className={labelCls}>Statut</p>
              <div className="flex gap-2 flex-wrap">
                {STATUS_OPTIONS.map(opt => (
                  <button key={opt.value} type="button"
                    onClick={() => set('status', opt.value)}
                    aria-pressed={form.status === opt.value}
                    className={`
                      flex items-center gap-2 px-4 py-2.5 rounded-xl
                      text-[10px] font-black uppercase tracking-widest border
                      transition-all active:scale-95 cursor-pointer
                      ${form.status === opt.value
                        ? 'bg-slate-900 dark:bg-indigo-600 text-white border-slate-900 dark:border-indigo-600 scale-[1.03] shadow-md'
                        : 'bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/70'
                      }
                    `}>
                    <span className={`w-1.5 h-1.5 rounded-full ${opt.dot}`} aria-hidden="true" />
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-100 dark:border-slate-800" />

            {/* Clé licence + expiration */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="appKey" className={labelCls}>
                  <Key size={11} strokeWidth={2.5} aria-hidden="true" />
                  Clé de licence
                </label>
                <input id="appKey" type="text" placeholder="XXXX-XXXX-XXXX-XXXX"
                  value={form.licenseKey} onChange={e => set('licenseKey', e.target.value)}
                  className={`${inputCls} font-mono tracking-wider`} />
              </div>
              <div>
                <label htmlFor="appLicenseExpiry" className={labelCls}>
                  <Calendar size={11} strokeWidth={2.5} aria-hidden="true" />
                  Expiration licence
                </label>
                <input id="appLicenseExpiry" type="date"
                  value={form.licenseExpiry || ''} onChange={e => set('licenseExpiry', e.target.value)}
                  className={inputCls} />
              </div>
            </div>

            {/* Notes */}
            <div>
              <label htmlFor="appNotes" className={labelCls}>
                <FileText size={11} strokeWidth={2.5} aria-hidden="true" />
                Notes additionnelles
              </label>
              <textarea id="appNotes" rows={2}
                placeholder="Identifiants, détails d'utilisation…"
                value={form.notes} onChange={e => set('notes', e.target.value)}
                className={`${inputCls} resize-none leading-relaxed`} />
            </div>

            <div className="border-t border-slate-100 dark:border-slate-800" />

            {/* Facturation — Toggle custom */}
            <div className={`p-5 rounded-2xl border transition-all duration-300 ${
              form.hasSub
                ? 'bg-indigo-50/60 dark:bg-indigo-900/10 border-indigo-200 dark:border-indigo-800/50'
                : 'bg-slate-50/80 dark:bg-slate-800/30 border-slate-200 dark:border-slate-700/60'
            }`}>
              <Toggle checked={form.hasSub} onChange={e => set('hasSub', e.target.checked)}>
                Lier à la facturation mensuelle
                <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 ml-1 normal-case tracking-normal">
                  (module Finance)
                </span>
              </Toggle>

              {form.hasSub && (
                <div className="mt-4 flex flex-col gap-4 animate-in fade-in slide-in-from-top-1 duration-200">
                  {/* #3 — Toggle cycle de facturation */}
                  <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 rounded-xl p-1 self-start">
                    {[
                      { value: 'monthly', label: 'Mensuel'  },
                      { value: 'annual',  label: 'Annuel'   },
                    ].map(opt => {
                      const isActive = (form.billingCycle || 'monthly') === opt.value;
                      return (
                        <button key={opt.value} type="button"
                          onClick={() => set('billingCycle', opt.value)}
                          aria-pressed={isActive}
                          className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${
                            isActive
                              ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                              : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                          }`}>
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="appSubCost" className={labelCls}>
                      <CreditCard size={11} aria-hidden="true" />
                      Coût {form.billingCycle === 'annual' ? 'annuel' : 'mensuel'}
                    </label>
                    <div className="relative">
                      <input id="appSubCost" type="number" step="0.01" min="0"
                        required={form.hasSub} placeholder={form.billingCycle === 'annual' ? '99' : '9.99'}
                        value={form.subCost} onChange={e => set('subCost', e.target.value)}
                        className="w-full px-4 py-3 pr-12 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-black text-slate-800 dark:text-white outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50 dark:focus:ring-indigo-900/30 transition-all shadow-sm" />
                      <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 font-bold text-xs pointer-events-none">
                        €/{form.billingCycle === 'annual' ? 'an' : 'm'}
                      </span>
                    </div>
                    {form.subCost && !isNaN(parseFloat(form.subCost)) && (
                      <p className="text-[10px] text-indigo-500 dark:text-indigo-400 font-bold mt-1.5 animate-in fade-in duration-150">
                        → {form.billingCycle === 'annual'
                            ? `${(parseFloat(form.subCost) / 12).toFixed(2)} €/mois`
                            : `${(parseFloat(form.subCost) * 12).toFixed(2)} €/an`}
                      </p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="appSubExpiry" className={labelCls}>
                      <Calendar size={11} aria-hidden="true" />
                      Renouvellement
                    </label>
                    <input id="appSubExpiry" type="date"
                      value={form.subExpiry || ''} onChange={e => set('subExpiry', e.target.value)}
                      className="w-full px-4 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-bold text-slate-800 dark:text-white outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50 dark:focus:ring-indigo-900/30 transition-all shadow-sm" />
                  </div>
                  </div>
                </div>
              )}
            </div>

          </form>
        </div>

        {/* ── FOOTER ── */}
        <div className="px-7 py-5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 shrink-0 flex gap-3">
          <button type="button" onClick={onClose}
            className="px-6 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 text-[10px] font-black uppercase tracking-widest hover:bg-slate-100 dark:hover:bg-slate-800 transition-all active:scale-95 cursor-pointer">
            Annuler
          </button>
          <button form="app-form" type="submit" disabled={!form.name || !form.role}
            className="
              flex-1 py-3
              bg-slate-900 dark:bg-indigo-600 text-white
              text-[10px] uppercase tracking-widest font-black rounded-2xl
              hover:bg-indigo-600 dark:hover:bg-indigo-700
              shadow-md hover:shadow-xl hover:shadow-indigo-500/20
              transition-all active:scale-[0.98]
              disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none
              cursor-pointer flex items-center justify-center gap-2
            ">
            {isEditing ? '✓ Enregistrer les modifications' : '+ Ajouter l\'application'}
          </button>
        </div>

      </div>
    </div>
  );
};

export default AppFormModal;
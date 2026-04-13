import React, { useState, useEffect, useRef } from 'react';
import { X, Tag, Clapperboard } from 'lucide-react';
import { ICON_PALETTE } from '../../utils/emojiDB';
import { CREATOR_CATEGORIES, CREATOR_CATEGORY_EMOJIS, CREATOR_THEMES } from '../../hooks/useToolsEngine';

const isValidUrl = (url) => {
  try {
    const u = url.startsWith('http://') || url.startsWith('https://') ? url : `https://${url}`;
    new URL(u);
    return true;
  } catch { return false; }
};

const EMPTY_FORM = { name: '', url: '', category: '', icon: '⚡', desc: '', tags: [] };

const inputCls = `
  w-full p-3 rounded-xl text-sm outline-none transition-all
  bg-slate-50 dark:bg-slate-800/50
  border border-slate-200 dark:border-slate-700
  text-slate-800 dark:text-slate-200
  placeholder:text-slate-400 dark:placeholder:text-slate-500
  focus:bg-white dark:focus:bg-slate-800
  focus:ring-2 focus:ring-slate-900/10 dark:focus:ring-indigo-500/30
  focus:border-slate-400 dark:focus:border-indigo-500
`;

const inputErrCls = `
  w-full p-3 rounded-xl text-sm outline-none transition-all
  bg-red-50/30 dark:bg-red-900/10
  border border-red-400 dark:border-red-600
  text-slate-800 dark:text-slate-200
  placeholder:text-slate-400
  focus:ring-2 focus:ring-red-400/30 focus:border-red-400
`;

const labelCls = 'block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1.5';

// ─────────────────────────────────────────────────────────────────────────────
const ToolForm = ({
  initialTool,
  generalCategories,
  getCategoryEmoji,
  onAddTool,
  onUpdateTool,
  onClose,
  allTags = [],
  // FIX — prop consommée : ouvre le bon onglet de catégorie selon l'onglet actif
  defaultTab = 'general',
}) => {
  const isEditing = !!initialTool;

  // FIX — catTab initialisé depuis defaultTab, pas toujours 'general'
  const [catTab, setCatTab] = useState(() => {
    if (initialTool && CREATOR_CATEGORIES.includes(initialTool.category)) return 'creator';
    return defaultTab;
  });

  const [form,          setForm]          = useState(initialTool || EMPTY_FORM);
  const [urlError,      setUrlError]      = useState('');
  const [showEmojis,    setShowEmojis]    = useState(false);
  const [tagsInput,     setTagsInput]     = useState(initialTool?.tags?.join(', ') ?? '');
  const [tagSuggestions, setTagSuggestions] = useState([]);

  // Favicon preview
  const [previewDomain, setPreviewDomain] = useState('');
  const [previewImgErr, setPreviewImgErr] = useState(false);

  const pickerRef = useRef(null);
  const tagsRef   = useRef(null);

  // FIX — reset complet à l'ouverture, avec defaultTab et détection de catégorie existante
  useEffect(() => {
    if (!initialTool) {
      setForm(EMPTY_FORM);
      setTagsInput('');
      // Ouvre sur le bon onglet selon le contexte d'appel
      setCatTab(defaultTab);
    } else {
      // En édition : recharge les données de l'outil ouvert
      setForm(initialTool);
      setTagsInput(initialTool?.tags?.join(', ') ?? '');
      setCatTab(CREATOR_CATEGORIES.includes(initialTool.category) ? 'creator' : 'general');
    }
    setUrlError('');
    setShowEmojis(false);
    setPreviewDomain('');
    setPreviewImgErr(false);
  }, [initialTool, defaultTab]);

  // Debounce URL → favicon preview
  useEffect(() => {
    setPreviewImgErr(false);
    const t = setTimeout(() => {
      try {
        const url = form.url.startsWith('http') ? form.url : `https://${form.url}`;
        setPreviewDomain(new URL(url).hostname);
      } catch { setPreviewDomain(''); }
    }, 500);
    return () => clearTimeout(t);
  }, [form.url]);

  // Fermeture picker emoji au clic extérieur
  useEffect(() => {
    if (!showEmojis) return;
    const h = (e) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target)) setShowEmojis(false);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [showEmojis]);

  // Fermeture suggestions tags au clic extérieur
  useEffect(() => {
    const h = (e) => {
      if (tagsRef.current && !tagsRef.current.contains(e.target)) setTagSuggestions([]);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  const set = (field, value) => {
    setForm(prev => ({ ...prev, [field]: value }));
    if (field === 'url') setUrlError('');
  };

  // Bascule d'onglet : reset la catégorie sélectionnée
  const handleTabChange = (tab) => {
    setCatTab(tab);
    set('category', ''); // vide pour forcer un choix explicite dans le bon onglet
  };

  const handleTagsChange = (val) => {
    setTagsInput(val);
    const lastPart   = val.split(',').pop().trim().toLowerCase();
    const currentSet = new Set(val.split(',').map(t => t.trim().toLowerCase()).filter(Boolean));
    if (lastPart.length < 1) { setTagSuggestions([]); return; }
    const suggestions = allTags.filter(t =>
      t.toLowerCase().includes(lastPart) &&
      !currentSet.has(t.toLowerCase())
    ).slice(0, 6);
    setTagSuggestions(suggestions);
  };

  const applyTagSuggestion = (tag) => {
    const parts       = tagsInput.split(',').map(t => t.trim()).filter(Boolean);
    const withoutLast = parts.slice(0, -1);
    const newVal      = [...withoutLast, tag].join(', ') + ', ';
    setTagsInput(newVal);
    setTagSuggestions([]);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name || !form.url) return;
    if (!isValidUrl(form.url)) { setUrlError('URL invalide. Ex : booking.com'); return; }

    const finalUrl  = form.url.startsWith('http') ? form.url : `https://${form.url}`;
    const finalTags = tagsInput.split(',').map(t => t.trim()).filter(Boolean);
    // Si aucune catégorie choisie, applique un défaut selon l'onglet
    const finalCat  = form.category
      || (catTab === 'creator' ? CREATOR_CATEGORIES[0] : (generalCategories[0] || 'Autre'));
    const finalTool = { ...form, url: finalUrl, category: finalCat, tags: finalTags };
    isEditing ? onUpdateTool(finalTool) : onAddTool(finalTool);
  };

  const faviconPreviewUrl = previewDomain
    ? `https://www.google.com/s2/favicons?domain=${previewDomain}&sz=64`
    : '';

  // Catégories visibles selon l'onglet
  const visibleCategories = catTab === 'creator' ? CREATOR_CATEGORIES : generalCategories;

  const isCreatorMode = catTab === 'creator';

  return (
    <form onSubmit={handleSubmit} className="p-6 relative">

      {/* Header */}
      <div className="mb-6 pb-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
        <h3 className="font-black text-xl text-slate-800 dark:text-white tracking-tight">
          {isEditing ? 'Modifier le favori' : 'Ajouter un favori'}
        </h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="p-2 text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors active:scale-95 cursor-pointer"
        >
          <X size={20} />
        </button>
      </div>

      {/* Nom + URL + Icône */}
      <div className="flex flex-wrap gap-4 items-start mb-5">

        <div className="flex-1 min-w-[200px]">
          <label htmlFor="tool-name" className={labelCls}>
            {isCreatorMode ? 'Nom du créateur' : 'Nom du site'}
          </label>
          <input
            id="tool-name"
            required
            type="text"
            placeholder={isCreatorMode ? 'Ex: Léa Techniques, MrBeast…' : 'Ex: Booking'}
            className={inputCls}
            value={form.name}
            onChange={e => set('name', e.target.value)}
            autoFocus={!isEditing}
          />
        </div>

        <div className="flex-1 min-w-[250px]">
          <label htmlFor="tool-url" className={labelCls}>
            URL
            {previewDomain && !previewImgErr && (
              <span className="ml-2 inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-bold normal-case tracking-normal text-[10px]">
                <img
                  src={faviconPreviewUrl}
                  alt=""
                  onError={() => setPreviewImgErr(true)}
                  className="w-3.5 h-3.5 rounded-sm object-contain inline"
                />
                {previewDomain}
              </span>
            )}
          </label>
          <input
            id="tool-url"
            required
            type="text"
            placeholder={isCreatorMode ? 'Ex: youtube.com/@nomusername' : 'Ex: booking.com'}
            className={urlError ? inputErrCls : inputCls}
            value={form.url}
            onChange={e => set('url', e.target.value)}
          />
          {urlError && (
            <p className="text-xs text-red-500 dark:text-red-400 font-bold mt-1.5 animate-in fade-in duration-150">
              {urlError}
            </p>
          )}
        </div>

        {/* Picker emoji */}
        <div className="w-20 relative" ref={pickerRef}>
          <label htmlFor="tool-icon" className={labelCls}>Icône</label>
          <button
            id="tool-icon"
            type="button"
            onClick={() => setShowEmojis(v => !v)}
            aria-label="Choisir une icône"
            aria-expanded={showEmojis}
            className={`${inputCls} h-[46px] text-xl flex items-center justify-center cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 shadow-sm`}
          >
            {form.icon}
          </button>

          {showEmojis && (
            <div
              role="listbox"
              aria-label="Palette d'icônes"
              className="absolute top-full right-0 mt-2 p-3 z-50 w-72 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xl grid grid-cols-6 gap-1.5 max-h-56 overflow-y-auto animate-in fade-in zoom-in-95 duration-150"
              style={{ scrollbarWidth: 'thin' }}
            >
              {ICON_PALETTE.map((emo, i) => (
                <button
                  key={`${emo}-${i}`}
                  type="button"
                  role="option"
                  aria-selected={form.icon === emo}
                  onClick={() => { set('icon', emo); setShowEmojis(false); }}
                  className={`flex items-center justify-center h-9 w-9 text-xl rounded-xl transition-all active:scale-90 cursor-pointer ${
                    form.icon === emo
                      ? 'bg-slate-900 dark:bg-indigo-600 scale-110'
                      : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {emo}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── ONGLETS CATÉGORIE ── */}
      {/* FIX — onglet Créateur présent et fonctionnel */}
      <div className="mb-5">
        <div className="flex items-center justify-between mb-3">
          <p id="tool-category-label" className={labelCls}>Catégorie</p>

          {/* Switcher Général / Créateur */}
          <div className="flex items-center gap-0.5 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => handleTabChange('general')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                !isCreatorMode
                  ? 'bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 shadow-sm'
                  : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'
              }`}
            >
              Général
            </button>
            <button
              type="button"
              onClick={() => handleTabChange('creator')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                isCreatorMode
                  ? 'bg-violet-100 dark:bg-violet-900/50 text-violet-700 dark:text-violet-300 shadow-sm'
                  : 'text-slate-400 dark:text-slate-500 hover:text-violet-600 dark:hover:text-violet-400'
              }`}
            >
              <Clapperboard size={10} aria-hidden="true" />
              Créateur
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-labelledby="tool-category-label">
          {visibleCategories.map(cat => {
            const isActive   = form.category === cat;
            const emoji      = isCreatorMode ? CREATOR_CATEGORY_EMOJIS[cat] : getCategoryEmoji(cat);
            const activeCls  = isCreatorMode
              ? 'bg-violet-600 dark:bg-violet-600 text-white border-violet-600 scale-105'
              : 'bg-slate-900 dark:bg-indigo-600 text-white border-slate-900 dark:border-indigo-600 scale-105';
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={isActive}
                onClick={() => { set('category', cat); if (form.icon === '⚡') set('icon', emoji || getCategoryEmoji(cat)); }}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all border shadow-sm active:scale-95 cursor-pointer ${
                  isActive
                    ? activeCls
                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
                }`}
              >
                <span className="text-sm" aria-hidden="true">{emoji}</span>
                <span>{cat}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Description + Tags */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-8">
        <div>
          <label htmlFor="tool-desc" className={labelCls}>
            Description <span className="font-normal normal-case tracking-normal text-slate-400">(optionnel)</span>
          </label>
          <input
            id="tool-desc"
            type="text"
            placeholder={isCreatorMode ? "Que couvre ce créateur ?" : "À quoi sert cet outil ?"}
            className={inputCls}
            value={form.desc}
            onChange={e => set('desc', e.target.value)}
          />
        </div>

        {/* Tags avec autocomplete */}
        <div ref={tagsRef} className="relative">
          <label htmlFor="tool-tags" className={labelCls}>
            Tags <span className="font-normal normal-case tracking-normal text-slate-400">(séparés par des virgules)</span>
          </label>
          <div className="relative">
            <Tag size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 pointer-events-none" />
            <input
              id="tool-tags"
              type="text"
              placeholder="Ex: Design, IA, SEO..."
              className={inputCls + ' pl-8'}
              value={tagsInput}
              onChange={e => handleTagsChange(e.target.value)}
              onFocus={() => handleTagsChange(tagsInput)}
              autoComplete="off"
            />
          </div>

          {tagSuggestions.length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-1 z-40 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg overflow-hidden animate-in fade-in slide-in-from-top-1 duration-150">
              {tagSuggestions.map(tag => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => applyTagSuggestion(tag)}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 text-left hover:bg-indigo-50 dark:hover:bg-indigo-900/30 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer border-b border-slate-50 dark:border-slate-800 last:border-0"
                >
                  <Tag size={10} className="text-slate-400 shrink-0" aria-hidden="true" />
                  {tag}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── THÉMATIQUES (mode créateur uniquement) ── */}
      {isCreatorMode && (
        <div className="mb-6 animate-in fade-in duration-200">
          <p className={labelCls}>Thématique</p>
          <div className="flex flex-wrap gap-1.5">
            {CREATOR_THEMES.map(theme => {
              // Un thème est actif si déjà présent dans tagsInput
              const isActive = tagsInput.split(',').map(t => t.trim()).includes(theme);
              return (
                <button
                  key={theme}
                  type="button"
                  onClick={() => {
                    if (isActive) {
                      // Retire le thème
                      const updated = tagsInput
                        .split(',')
                        .map(t => t.trim())
                        .filter(t => t && t !== theme)
                        .join(', ');
                      setTagsInput(updated ? updated + ', ' : '');
                    } else {
                      // Ajoute le thème
                      const current = tagsInput.split(',').map(t => t.trim()).filter(Boolean);
                      setTagsInput([...current, theme].join(', ') + ', ');
                    }
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer active:scale-95 border ${
                    isActive
                      ? 'bg-violet-100 dark:bg-violet-900/40 text-violet-700 dark:text-violet-300 border-violet-300 dark:border-violet-700/50'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:border-violet-200 dark:hover:border-violet-700/40 hover:text-violet-600 dark:hover:text-violet-400'
                  }`}
                >
                  {theme}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="flex justify-end pt-5 border-t border-slate-100 dark:border-slate-800 gap-3">
        <button
          type="button"
          onClick={onClose}
          className="px-6 py-3 rounded-xl font-bold text-sm text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors active:scale-95 cursor-pointer"
        >
          Annuler
        </button>
        <button
          type="submit"
          className={`px-8 py-3 rounded-xl font-bold text-sm shadow-md hover:shadow-lg transition-all active:scale-95 cursor-pointer text-white ${
            isCreatorMode
              ? 'bg-violet-600 hover:bg-violet-700'
              : 'bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 dark:hover:bg-indigo-700'
          }`}
        >
          {isEditing ? 'Enregistrer les modifications' : (isCreatorMode ? 'Ajouter ce créateur' : 'Ajouter à ma liste')}
        </button>
      </div>
    </form>
  );
};

export default ToolForm;
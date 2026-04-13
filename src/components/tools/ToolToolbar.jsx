import React, { useState, useEffect, useRef } from 'react';
import {
  Search, Filter, ChevronDown, Check,
  LayoutGrid, List as ListIcon, X,
  ArrowDownAZ, Clock, Star, BookMarked, Layers,
} from 'lucide-react';
import { CREATOR_CATEGORY_EMOJIS } from '../../hooks/useToolsEngine';

const ToolToolbar = ({
  searchQuery,      setSearchQuery,
  activeCategory,   setActiveCategory,
  filterCategories, getCategoryEmoji,
  viewMode,         setViewMode,
  sortBy,           setSortBy,
  searchInputRef,
  onClearSearch,
  // Filtre épinglés
  showPinnedOnly,   setShowPinnedOnly,
  hasPinned,
  // Accent visuel selon l'onglet actif
  isCreatorTab,
  // Groupement par plateforme (onglet créateur)
  groupByPlatform, setGroupByPlatform,
  // Import favoris navigateur
  onImportBookmarks,
}) => {
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') setIsFilterOpen(false); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, []);

  useEffect(() => {
    if (!isFilterOpen) return;
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target))
        setIsFilterOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [isFilterOpen]);

  const handleClear = () => { setSearchQuery(''); onClearSearch?.(); };

  // Import HTML bookmarks
  const importInputRef = useRef(null);
  const handleImportFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      onImportBookmarks?.(ev.target.result);
      e.target.value = '';
    };
    reader.readAsText(file);
  };

  // Classes d'accent selon l'onglet — violet pour créateur, indigo pour sites
  const focusRing = isCreatorTab
    ? 'focus:ring-violet-400/30 dark:focus:ring-violet-500/30 focus:border-violet-300 dark:focus:border-violet-600'
    : 'focus:ring-indigo-400/30 dark:focus:ring-indigo-500/30 focus:border-indigo-300 dark:focus:border-indigo-600';

  const activeFilterBg = isCreatorTab
    ? 'bg-violet-50 dark:bg-violet-900/30 text-violet-700 dark:text-violet-300'
    : 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300';

  const pinnedActive = isCreatorTab
    ? 'bg-violet-100 dark:bg-violet-900/30 text-violet-700 dark:text-violet-400 border-violet-300 dark:border-violet-700/50'
    : 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 border-amber-300 dark:border-amber-700/50';

  const pinnedHover = isCreatorTab
    ? 'hover:bg-violet-50 dark:hover:bg-violet-900/20 hover:text-violet-600 dark:hover:text-violet-400 hover:border-violet-200 dark:hover:border-violet-800/50'
    : 'hover:bg-amber-50 dark:hover:bg-amber-900/20 hover:text-amber-600 dark:hover:text-amber-400 hover:border-amber-200 dark:hover:border-amber-800/50';

  const segmentBtn = (active) => `
    p-1.5 rounded-lg transition-all cursor-pointer active:scale-95
    ${active
      ? `bg-white dark:bg-slate-700 shadow-sm ${isCreatorTab ? 'text-violet-600 dark:text-violet-400' : 'text-indigo-600 dark:text-indigo-400'}`
      : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'
    }
  `;

  return (
    <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-3 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm w-full transition-colors">

      {/* Ligne 1 : dropdown catégorie + recherche */}
      <div className="flex items-center gap-3 w-full lg:flex-1">

        {/* Dropdown catégorie — identique dans les deux onglets */}
        <div ref={dropdownRef} className="relative shrink-0">
            <button type="button"
              onClick={() => setIsFilterOpen(v => !v)}
              aria-expanded={isFilterOpen} aria-haspopup="listbox"
              className="flex items-center gap-2 px-4 py-2.5
                bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700
                rounded-xl text-sm font-bold text-slate-700 dark:text-slate-200
                hover:bg-slate-100 dark:hover:bg-slate-700
                transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap">
              <Filter size={15} className="text-slate-400 dark:text-slate-500 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">
                {activeCategory === 'Toutes'
                  ? 'Toutes'
                  : `${CREATOR_CATEGORY_EMOJIS[activeCategory] ?? getCategoryEmoji(activeCategory)} ${activeCategory}`
                }
              </span>
              <ChevronDown
                size={15}
                className={`text-slate-400 shrink-0 transition-transform duration-200 ${isFilterOpen ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>

            {isFilterOpen && (
              <div
                role="listbox" aria-label="Catégories"
                className="absolute top-full left-0 mt-2 w-64 z-40
                  bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700
                  rounded-2xl shadow-xl p-2 max-h-80 overflow-y-auto
                  animate-in fade-in slide-in-from-top-2 duration-150"
                style={{ scrollbarWidth: 'thin' }}
              >
                {filterCategories.map(cat => {
                  const isActive = activeCategory === cat;
                  return (
                    <button key={cat} type="button" role="option" aria-selected={isActive}
                      onClick={() => { setActiveCategory(cat); setIsFilterOpen(false); }}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors text-left cursor-pointer
                        ${isActive
                          ? activeFilterBg
                          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                        }`}>
                      <div className="flex items-center gap-2 truncate">
                        <span className="w-5 text-center shrink-0" aria-hidden="true">
                          {cat === 'Toutes' ? '🌐' : (CREATOR_CATEGORY_EMOJIS[cat] ?? getCategoryEmoji(cat))}
                        </span>
                        <span className="truncate">{cat === 'Toutes' ? 'Toutes les catégories' : cat}</span>
                      </div>
                      {isActive && (
                        <Check size={15} className={`shrink-0 ${isCreatorTab ? 'text-violet-600 dark:text-violet-400' : 'text-indigo-600 dark:text-indigo-400'}`} aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
        </div>

        {/* Barre de recherche */}
        <div className="relative flex-1 group">
          <Search size={15}
            className={`absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 transition-colors pointer-events-none ${
              isCreatorTab ? 'group-focus-within:text-violet-500' : 'group-focus-within:text-indigo-500'
            }`}
            aria-hidden="true" />
          <input
            ref={searchInputRef}
            type="text"
            placeholder="Rechercher… nom, lien, tag ou '/' pour focus"
            aria-label="Rechercher"
            className={`w-full pl-9 pr-9 py-2.5
              bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700
              rounded-xl text-sm font-medium
              text-slate-800 dark:text-slate-200
              placeholder:text-slate-400 dark:placeholder:text-slate-500
              focus:ring-2 focus:bg-white dark:focus:bg-slate-800
              outline-none transition-all ${focusRing}`}
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button type="button" onClick={handleClear} aria-label="Effacer la recherche"
              className="absolute right-3 top-1/2 -translate-y-1/2
                p-1 rounded-full text-slate-400 dark:text-slate-500
                hover:text-slate-700 dark:hover:text-slate-200
                bg-slate-200/50 dark:bg-slate-700/50 hover:bg-slate-200 dark:hover:bg-slate-700
                transition-colors cursor-pointer active:scale-90">
              <X size={12} strokeWidth={3} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Ligne 2 : filtres rapides + contrôles */}
      <div className="flex items-center gap-2 shrink-0 w-full lg:w-auto">

        {/* Filtre Épinglés */}
        {hasPinned && (
          <button type="button"
            onClick={() => setShowPinnedOnly(v => !v)}
            aria-pressed={showPinnedOnly}
            title={showPinnedOnly ? 'Voir tous les outils' : 'Épinglés uniquement'}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer active:scale-95 ${
              showPinnedOnly
                ? pinnedActive
                : `bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700 ${pinnedHover}`
            }`}>
            <Star
              size={13}
              className={showPinnedOnly ? 'fill-amber-500 dark:fill-amber-400' : ''}
              aria-hidden="true"
            />
            <span className="hidden sm:inline">Épinglés</span>
          </button>
        )}

        {/* Import favoris navigateur */}
        <input type="file" accept=".html,.htm" ref={importInputRef}
          onChange={handleImportFile} className="hidden" aria-hidden="true" />
        <button type="button"
          onClick={() => importInputRef.current?.click()}
          title="Importer les favoris du navigateur (.html)"
          aria-label="Importer les favoris du navigateur"
          className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border
            bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400
            border-slate-200 dark:border-slate-700 transition-all cursor-pointer active:scale-95
            ${isCreatorTab
              ? 'hover:bg-violet-50 dark:hover:bg-violet-900/20 hover:text-violet-600 dark:hover:text-violet-400 hover:border-violet-200 dark:hover:border-violet-800/50'
              : 'hover:bg-indigo-50 dark:hover:bg-indigo-900/20 hover:text-indigo-600 dark:hover:text-indigo-400 hover:border-indigo-200 dark:hover:border-indigo-800/50'
            }`}>
          <BookMarked size={13} aria-hidden="true" />
          <span className="hidden sm:inline">Importer</span>
        </button>

        {/* Groupement par plateforme — visible uniquement en onglet Créateur */}
        {isCreatorTab && (
          <button type="button"
            onClick={() => setGroupByPlatform(v => !v)}
            aria-pressed={groupByPlatform}
            title={groupByPlatform ? 'Vue plate' : 'Grouper par plateforme'}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer active:scale-95 ${
              groupByPlatform
                ? 'bg-violet-100 dark:bg-violet-900/30 text-violet-700 dark:text-violet-300 border-violet-300 dark:border-violet-700/50'
                : 'bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:bg-violet-50 dark:hover:bg-violet-900/20 hover:text-violet-600 dark:hover:text-violet-400 hover:border-violet-200 dark:hover:border-violet-800/50'
            }`}>
            <Layers size={13} aria-hidden="true" />
            <span className="hidden sm:inline">Grouper</span>
          </button>
        )}

        {/* Tri */}
        <div className="flex items-center bg-slate-50 dark:bg-slate-800 p-1.5 rounded-xl border border-slate-200 dark:border-slate-700">
          <button type="button" onClick={() => setSortBy('alpha')}
            title="A → Z" aria-label="Trier alphabétiquement" aria-pressed={sortBy === 'alpha'}
            className={segmentBtn(sortBy === 'alpha')}>
            <ArrowDownAZ size={17} aria-hidden="true" />
          </button>
          <button type="button" onClick={() => setSortBy('recent')}
            title="Plus récents" aria-label="Trier par date d'ajout" aria-pressed={sortBy === 'recent'}
            className={segmentBtn(sortBy === 'recent')}>
            <Clock size={17} aria-hidden="true" />
          </button>
        </div>

        {/* Vue */}
        <div className="flex items-center bg-slate-50 dark:bg-slate-800 p-1.5 rounded-xl border border-slate-200 dark:border-slate-700">
          <button type="button" onClick={() => setViewMode('grid')}
            title="Grille" aria-label="Vue grille" aria-pressed={viewMode === 'grid'}
            className={segmentBtn(viewMode === 'grid')}>
            <LayoutGrid size={17} aria-hidden="true" />
          </button>
          <button type="button" onClick={() => setViewMode('list')}
            title="Liste" aria-label="Vue liste" aria-pressed={viewMode === 'list'}
            className={segmentBtn(viewMode === 'list')}>
            <ListIcon size={17} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default ToolToolbar;
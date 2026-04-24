import React, { useState, useEffect, useMemo } from 'react';
import {
  X, Search, CheckCircle2, Check, ChevronLeft, Trophy, ArrowRight,
} from 'lucide-react';
import { SKILL_CATALOG } from '../../data/skillCatalog';
import { countSelection, toggleFacetInSelection } from '../../lib/catalogMerge';

// ─────────────────────────────────────────────────────────────────────────────
// Carte de catégorie (vue grid)
// ─────────────────────────────────────────────────────────────────────────────
const CategoryTile = ({ category, getIcon, selectedCount, alreadyCount, onClick }) => {
  const hasSelection = selectedCount > 0;
  const totalFacets = category.subSkills.length;
  const fullyOwned = alreadyCount === totalFacets;

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group relative text-left rounded-xl border p-4 transition-all ${
        fullyOwned
          ? 'border-emerald-200 dark:border-emerald-800/50 bg-emerald-50/40 dark:bg-emerald-900/10'
          : hasSelection
            ? 'border-purple-400 dark:border-purple-600 bg-purple-50 dark:bg-purple-900/20 shadow-md'
            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 hover:border-purple-300 dark:hover:border-purple-700/50 hover:shadow-md'
      }`}
    >
      <div className="flex items-start gap-3 mb-2">
        <div className={`p-2 rounded-lg ${category.color} text-white shadow-sm shrink-0`}>
          {getIcon(category.icon, 16)}
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="font-bold text-sm text-slate-800 dark:text-slate-100 truncate">
            {category.title}
          </h4>
          <p className="text-[10px] text-slate-400 dark:text-slate-500 line-clamp-2 mt-0.5 min-h-[28px]">
            {totalFacets} facettes à développer
          </p>
        </div>
        <ArrowRight
          size={14}
          className="text-slate-300 dark:text-slate-600 group-hover:text-purple-500 group-hover:translate-x-0.5 transition-all shrink-0 mt-0.5"
        />
      </div>

      <div className="flex items-center gap-1.5 flex-wrap">
        <span className="text-[9px] font-black uppercase tracking-wide px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400">
          {totalFacets} facettes
        </span>
        {alreadyCount > 0 && (
          <span className="text-[9px] font-black uppercase tracking-wide px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400">
            {alreadyCount} déjà là
          </span>
        )}
        {selectedCount > 0 && (
          <span className="text-[9px] font-black uppercase tracking-wide px-1.5 py-0.5 rounded bg-purple-500 text-white">
            {selectedCount} sélectionnée{selectedCount > 1 ? 's' : ''}
          </span>
        )}
      </div>
    </button>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Carte de facette (vue detail, style Netflix/Masterclass)
// ─────────────────────────────────────────────────────────────────────────────
const FacetCard = ({ facet, isSelected, isAlreadyOwned, onToggle }) => {
  const label = typeof facet === 'string' ? facet : facet.label;
  const xp = typeof facet === 'string' ? 50 : (facet.xp ?? 50);
  // Teaser = 1re ressource suggérée du catalogue — donne un aperçu concret
  const teaser = typeof facet === 'string'
    ? null
    : (facet.resources?.[0]?.title ?? null);

  return (
    <button
      type="button"
      onClick={isAlreadyOwned ? undefined : onToggle}
      disabled={isAlreadyOwned}
      className={`w-full text-left rounded-xl border p-3 transition-all ${
        isAlreadyOwned
          ? 'border-transparent bg-slate-50 dark:bg-slate-900/40 opacity-60 cursor-not-allowed'
          : isSelected
            ? 'border-purple-400 dark:border-purple-600 bg-purple-50 dark:bg-purple-900/20 shadow-sm'
            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 hover:border-purple-300 dark:hover:border-purple-700/50 hover:shadow-md'
      }`}
    >
      <div className="flex items-center gap-2.5 mb-1">
        <div className={`shrink-0 w-4 h-4 rounded border-2 flex items-center justify-center transition-all ${
          isAlreadyOwned
            ? 'border-emerald-400 bg-emerald-400 text-white'
            : isSelected
              ? 'border-purple-500 bg-purple-500 text-white'
              : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900'
        }`}>
          {(isSelected || isAlreadyOwned) && <Check size={10} strokeWidth={3.5} />}
        </div>

        <h5 className={`flex-1 text-sm font-bold truncate ${
          isAlreadyOwned ? 'text-slate-400 dark:text-slate-500 line-through' : 'text-slate-800 dark:text-slate-100'
        }`}>
          {label}
        </h5>

        <span className={`shrink-0 text-[9px] font-black px-1.5 py-0.5 rounded uppercase tracking-wide ${
          isAlreadyOwned
            ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400'
            : 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-300'
        }`}>
          {isAlreadyOwned ? 'Déjà' : `+${xp}XP`}
        </span>
      </div>

      {teaser && (
        <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1 pl-6">
          {teaser}
        </p>
      )}
    </button>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Groupes par niveau (XP → difficulté)
// ─────────────────────────────────────────────────────────────────────────────
const XP_GROUPS = [
  { id: 'basics', label: 'Fondamentaux',  accent: 'bg-emerald-400', range: [0, 30]   },
  { id: 'mid',    label: 'Intermédiaire',  accent: 'bg-amber-400',   range: [31, 60]  },
  { id: 'adv',    label: 'Avancé',         accent: 'bg-rose-400',    range: [61, 999] },
];

const groupFacetsByXp = (facets) => {
  const groups = XP_GROUPS.map((g) => ({ ...g, items: [] }));
  facets.forEach((f) => {
    const xp = typeof f === 'string' ? 50 : (f.xp ?? 50);
    const group = groups.find((g) => xp >= g.range[0] && xp <= g.range[1]);
    if (group) group.items.push(f);
  });
  return groups.filter((g) => g.items.length > 0);
};

// ─────────────────────────────────────────────────────────────────────────────
// Vue détail d'une catégorie
// ─────────────────────────────────────────────────────────────────────────────
const CategoryDetailView = ({
  category, getIcon, selectedLabels, existingLabels, query,
  onBack, onToggleFacet, onToggleAll,
}) => {
  const q = query.trim().toLowerCase();

  const visibleFacets = q
    ? category.subSkills.filter((f) => {
        const label = typeof f === 'string' ? f : f.label;
        return label.toLowerCase().includes(q);
      })
    : category.subSkills;

  const selectableFacets = visibleFacets.filter((f) => {
    const label = typeof f === 'string' ? f : f.label;
    return !existingLabels.has(label);
  });
  const allSelected = selectableFacets.length > 0
    && selectableFacets.every((f) => {
      const label = typeof f === 'string' ? f : f.label;
      return selectedLabels.has(label);
    });
  const someSelected = selectableFacets.some((f) => {
    const label = typeof f === 'string' ? f : f.label;
    return selectedLabels.has(label);
  });

  const groups = groupFacetsByXp(visibleFacets);

  return (
    <div className="flex flex-col h-full animate-in fade-in slide-in-from-right-4 duration-200">
      <div className="flex items-center gap-3 mb-5">
        <button
          type="button"
          onClick={onBack}
          className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 transition-colors shrink-0"
          aria-label="Retour au catalogue"
        >
          <ChevronLeft size={18} />
        </button>
        <div className={`p-2.5 rounded-lg ${category.color} text-white shadow-sm shrink-0`}>
          {getIcon(category.icon, 20)}
        </div>
        <h4 className="flex-1 font-bold text-base text-slate-800 dark:text-slate-100 truncate">
          {category.title}
        </h4>
        {selectableFacets.length > 0 && (
          <button
            type="button"
            onClick={() => onToggleAll(category.title, allSelected, selectableFacets)}
            className={`text-[10px] font-black uppercase tracking-wide px-3 py-1.5 rounded-lg border transition-colors shrink-0 ${
              allSelected
                ? 'bg-purple-500 text-white border-purple-500 hover:bg-purple-600'
                : someSelected
                  ? 'bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400 border-purple-200 dark:border-purple-700'
                  : 'bg-white dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700 hover:border-purple-300'
            }`}
          >
            {allSelected ? 'Tout décocher' : 'Tout cocher'}
          </button>
        )}
      </div>

      <div className="overflow-y-auto flex-1 space-y-5">
        {groups.map((group) => (
          <section key={group.id}>
            <header className="flex items-center gap-2 mb-2 px-1">
              <span className={`w-1.5 h-1.5 rounded-full ${group.accent}`} aria-hidden="true" />
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-600 dark:text-slate-300">
                {group.label}
              </span>
              <span className="text-[10px] text-slate-400 dark:text-slate-500">
                · {group.items.length} facette{group.items.length > 1 ? 's' : ''}
              </span>
            </header>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {group.items.map((facet, i) => {
                const label = typeof facet === 'string' ? facet : facet.label;
                return (
                  <FacetCard
                    key={`${label}-${i}`}
                    facet={facet}
                    isSelected={selectedLabels.has(label)}
                    isAlreadyOwned={existingLabels.has(label)}
                    onToggle={() => onToggleFacet(category.title, label)}
                  />
                );
              })}
            </div>
          </section>
        ))}
        {visibleFacets.length === 0 && (
          <p className="text-xs text-slate-400 dark:text-slate-500 text-center py-6 italic">
            Aucune facette ne correspond à «&nbsp;{query}&nbsp;».
          </p>
        )}
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// COMPOSANT PRINCIPAL
// ─────────────────────────────────────────────────────────────────────────────
const CatalogModal = ({ isOpen, onClose, onImport, getIcon, existingSkills = [] }) => {
  const [query, setQuery]                 = useState('');
  const [selection, setSelection]         = useState({});
  const [activeCategoryTitle, setActiveCategoryTitle] = useState(null);

  // Reset UNIQUEMENT au passage de fermé → ouvert. Sinon, cliquer une tuile
  // modifierait activeCategoryTitle, ce qui déclencherait ce reset et renverrait
  // immédiatement l'utilisateur au grid.
  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    setSelection({});
    setActiveCategoryTitle(null);
  }, [isOpen]);

  // Listener Escape séparé pour éviter le bug ci-dessus.
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e) => {
      if (e.key !== 'Escape') return;
      if (activeCategoryTitle) setActiveCategoryTitle(null);
      else onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isOpen, onClose, activeCategoryTitle]);

  const existingByCategory = useMemo(() => {
    const map = new Map();
    existingSkills.forEach((skill) => {
      map.set(skill.title, new Set((skill.subSkills || []).map((s) => s.label)));
    });
    return map;
  }, [existingSkills]);

  const visibleCatalog = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SKILL_CATALOG;
    return SKILL_CATALOG.filter((c) =>
      c.title.toLowerCase().includes(q)
      || c.subSkills.some((f) => {
        const label = typeof f === 'string' ? f : f.label;
        return label.toLowerCase().includes(q);
      }),
    );
  }, [query]);

  if (!isOpen) return null;

  const handleToggleFacet = (categoryTitle, facetLabel) => {
    setSelection((prev) => toggleFacetInSelection(prev, categoryTitle, facetLabel));
  };

  const handleToggleAll = (categoryTitle, currentlyAll, selectableFacets) => {
    setSelection((prev) => {
      const next = { ...prev };
      if (currentlyAll) {
        delete next[categoryTitle];
      } else {
        next[categoryTitle] = selectableFacets.map((f) => typeof f === 'string' ? f : f.label);
      }
      return next;
    });
  };

  const totalSelected = countSelection(selection);
  const activeCategory = activeCategoryTitle
    ? SKILL_CATALOG.find((c) => c.title === activeCategoryTitle)
    : null;

  const handleImport = () => {
    if (totalSelected === 0) return;
    onImport(selection);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-900/40 dark:bg-slate-950/80 backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="bg-white dark:bg-slate-900 w-full max-w-5xl rounded-2xl shadow-2xl relative z-10 overflow-hidden animate-in fade-in zoom-in-95 duration-200 max-h-[85vh] flex flex-col transition-colors border border-transparent dark:border-slate-800">

        <div className="p-5 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 shrink-0">
          <div className="flex justify-between items-start mb-3">
            <div>
              <h3 className="font-bold text-xl text-slate-800 dark:text-white flex items-center gap-2">
                <Trophy size={20} className="text-purple-600 dark:text-purple-400" />
                Catalogue de compétences
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {activeCategory
                  ? 'Coche les facettes à importer. Retour pour continuer la sélection.'
                  : 'Clique une catégorie pour voir ses facettes et les sélectionner.'}
              </p>
            </div>
            <button
              type="button" onClick={onClose} aria-label="Fermer"
              className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400"
            >
              <X size={18} />
            </button>
          </div>

          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              autoFocus
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={activeCategory ? 'Filtrer les facettes...' : 'Rechercher une catégorie ou une facette...'}
              className="w-full pl-9 pr-4 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:border-purple-400 text-slate-800 dark:text-slate-200 placeholder:text-slate-400 transition-all shadow-sm"
            />
            {query && (
              <button
                type="button" onClick={() => setQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X size={13} />
              </button>
            )}
          </div>
        </div>

        <div className="p-5 overflow-y-auto flex-1">
          {activeCategory ? (
            <CategoryDetailView
              category={activeCategory}
              getIcon={getIcon}
              selectedLabels={new Set(selection[activeCategory.title] ?? [])}
              existingLabels={existingByCategory.get(activeCategory.title) ?? new Set()}
              query={query}
              onBack={() => { setActiveCategoryTitle(null); setQuery(''); }}
              onToggleFacet={handleToggleFacet}
              onToggleAll={handleToggleAll}
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 animate-in fade-in duration-200">
              {visibleCatalog.map((category) => {
                const existingLabels = existingByCategory.get(category.title) ?? new Set();
                const alreadyCount = category.subSkills.filter((f) => {
                  const label = typeof f === 'string' ? f : f.label;
                  return existingLabels.has(label);
                }).length;
                const selectedCount = (selection[category.title] ?? []).length;
                return (
                  <CategoryTile
                    key={category.title}
                    category={category}
                    getIcon={getIcon}
                    alreadyCount={alreadyCount}
                    selectedCount={selectedCount}
                    onClick={() => setActiveCategoryTitle(category.title)}
                  />
                );
              })}
              {visibleCatalog.length === 0 && (
                <div className="col-span-full text-center py-12">
                  <p className="text-sm font-medium text-slate-400 dark:text-slate-500">
                    Aucune catégorie ne correspond à «&nbsp;{query}&nbsp;»
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 text-xs">
            <div className={`w-2 h-2 rounded-full transition-colors ${totalSelected > 0 ? 'bg-purple-500 animate-pulse' : 'bg-slate-300 dark:bg-slate-600'}`} />
            <span className={`font-bold ${totalSelected > 0 ? 'text-slate-700 dark:text-slate-200' : 'text-slate-400 dark:text-slate-500'}`}>
              {totalSelected === 0
                ? 'Aucune facette sélectionnée'
                : `${totalSelected} facette${totalSelected > 1 ? 's' : ''} sélectionnée${totalSelected > 1 ? 's' : ''}`}
            </span>
            {totalSelected > 0 && (
              <span className="text-slate-400 dark:text-slate-500">
                dans {Object.keys(selection).length} catégorie{Object.keys(selection).length > 1 ? 's' : ''}
              </span>
            )}
          </div>

          <div className="flex gap-2">
            <button
              type="button" onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              Annuler
            </button>
            <button
              type="button" onClick={handleImport}
              disabled={totalSelected === 0}
              className="px-4 py-2 text-xs font-bold bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors flex items-center gap-2 shadow-sm disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <CheckCircle2 size={14} />
              Importer la sélection
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CatalogModal;

import React, { useState, useEffect, useMemo } from 'react';
import {
  X, Search, CheckCircle2, Check, ChevronLeft, BookOpen, ArrowRight,
} from 'lucide-react';
import { KNOWLEDGE_CATALOG } from '../../data/knowledgeCatalog';
import {
  countKnowledgeSelection,
  toggleChapterInSelection,
} from '../../lib/knowledgeCatalogMerge';

// ─────────────────────────────────────────────────────────────────────────────
// Carte de domaine (vue grid)
// ─────────────────────────────────────────────────────────────────────────────
const DomainTile = ({ domain, getIcon, selectedCount, alreadyCount, onClick }) => {
  const hasSelection = selectedCount > 0;
  const totalChapters = domain.chapters.length;
  const fullyOwned = alreadyCount === totalChapters;

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group relative text-left rounded-xl border p-4 transition-all ${
        fullyOwned
          ? 'border-emerald-200 dark:border-emerald-800/50 bg-emerald-50/40 dark:bg-emerald-900/10'
          : hasSelection
            ? 'border-blue-400 dark:border-blue-600 bg-blue-50 dark:bg-blue-900/20 shadow-md'
            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 hover:border-blue-300 dark:hover:border-blue-700/50 hover:shadow-md'
      }`}
    >
      <div className="flex items-start gap-3 mb-2">
        <div className={`p-2 rounded-lg ${domain.color} text-white shadow-sm shrink-0`}>
          {getIcon(domain.icon, 16)}
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="font-bold text-sm text-slate-800 dark:text-slate-100 truncate">
            {domain.title}
          </h4>
          <p className="text-[10px] text-slate-400 dark:text-slate-500 line-clamp-2 mt-0.5 min-h-[28px]">
            {domain.description}
          </p>
        </div>
        <ArrowRight
          size={14}
          className="text-slate-300 dark:text-slate-600 group-hover:text-blue-500 group-hover:translate-x-0.5 transition-all shrink-0 mt-0.5"
        />
      </div>

      <div className="flex items-center gap-1.5 flex-wrap">
        <span className="text-[9px] font-black uppercase tracking-wide px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400">
          {totalChapters} chap.
        </span>
        {alreadyCount > 0 && (
          <span className="text-[9px] font-black uppercase tracking-wide px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400">
            {alreadyCount} déjà là
          </span>
        )}
        {selectedCount > 0 && (
          <span className="text-[9px] font-black uppercase tracking-wide px-1.5 py-0.5 rounded bg-blue-500 text-white">
            {selectedCount} sélectionné{selectedCount > 1 ? 's' : ''}
          </span>
        )}
      </div>
    </button>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Carte de chapitre (vue detail, numérotée)
// ─────────────────────────────────────────────────────────────────────────────
const ChapterCard = ({ label, index, isSelected, isAlreadyOwned, onToggle }) => (
  <button
    type="button"
    onClick={isAlreadyOwned ? undefined : onToggle}
    disabled={isAlreadyOwned}
    className={`w-full text-left rounded-xl border p-3 transition-all ${
      isAlreadyOwned
        ? 'border-transparent bg-slate-50 dark:bg-slate-900/40 opacity-60 cursor-not-allowed'
        : isSelected
          ? 'border-blue-400 dark:border-blue-600 bg-blue-50 dark:bg-blue-900/20 shadow-sm'
          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 hover:border-blue-300 dark:hover:border-blue-700/50 hover:shadow-md'
    }`}
  >
    <div className="flex items-center gap-2.5">
      <div className={`shrink-0 w-4 h-4 rounded border-2 flex items-center justify-center transition-all ${
        isAlreadyOwned
          ? 'border-emerald-400 bg-emerald-400 text-white'
          : isSelected
            ? 'border-blue-500 bg-blue-500 text-white'
            : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900'
      }`}>
        {(isSelected || isAlreadyOwned) && <Check size={10} strokeWidth={3.5} />}
      </div>

      <span className="shrink-0 text-[10px] font-black text-slate-400 dark:text-slate-500 tabular-nums">
        {String(index + 1).padStart(2, '0')}
      </span>

      <h5 className={`flex-1 text-sm font-bold ${
        isAlreadyOwned ? 'text-slate-400 dark:text-slate-500 line-through' : 'text-slate-800 dark:text-slate-100'
      }`}>
        {label}
      </h5>

      {isAlreadyOwned && (
        <span className="shrink-0 text-[9px] font-black px-1.5 py-0.5 rounded uppercase tracking-wide bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400">
          Déjà
        </span>
      )}
    </div>
  </button>
);

// Groupes par phase d'apprentissage (position dans le parcours d'origine)
const PHASE_GROUPS = [
  { id: 'intro',   label: 'Introduction',       accent: 'bg-emerald-400' },
  { id: 'core',    label: 'Approfondissement',  accent: 'bg-amber-400'   },
  { id: 'mastery', label: 'Maîtrise',           accent: 'bg-rose-400'    },
];

const groupChaptersByPhase = (visibleChapters, allChapters) => {
  const total = allChapters.length;
  const third = Math.max(1, Math.ceil(total / 3));
  const originalIdx = new Map();
  allChapters.forEach((c, i) => originalIdx.set(c, i));

  const groups = PHASE_GROUPS.map((g) => ({ ...g, items: [] }));
  visibleChapters.forEach((label) => {
    const idx = originalIdx.get(label) ?? 0;
    const enriched = { label, originalIndex: idx };
    if (idx < third)          groups[0].items.push(enriched);
    else if (idx < 2 * third) groups[1].items.push(enriched);
    else                      groups[2].items.push(enriched);
  });
  return groups.filter((g) => g.items.length > 0);
};

// ─────────────────────────────────────────────────────────────────────────────
// Vue détail d'un domaine sélectionné
// ─────────────────────────────────────────────────────────────────────────────
const DomainDetailView = ({
  domain, getIcon, selectedLabels, existingLabels, query,
  onBack, onToggleChapter, onToggleAll,
}) => {
  const q = query.trim().toLowerCase();

  const visibleChapters = q
    ? domain.chapters.filter((c) => c.toLowerCase().includes(q))
    : domain.chapters;

  const selectableChapters = visibleChapters.filter((c) => !existingLabels.has(c));
  const allSelected = selectableChapters.length > 0
    && selectableChapters.every((c) => selectedLabels.has(c));
  const someSelected = selectableChapters.some((c) => selectedLabels.has(c));

  const groups = groupChaptersByPhase(visibleChapters, domain.chapters);

  return (
    <div className="flex flex-col h-full animate-in fade-in slide-in-from-right-4 duration-200">
      {/* En-tête du domaine sélectionné */}
      <div className="flex items-center gap-3 mb-5">
        <button
          type="button"
          onClick={onBack}
          className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 transition-colors shrink-0"
          aria-label="Retour au catalogue"
        >
          <ChevronLeft size={18} />
        </button>
        <div className={`p-2.5 rounded-lg ${domain.color} text-white shadow-sm shrink-0`}>
          {getIcon(domain.icon, 20)}
        </div>
        <h4 className="flex-1 font-bold text-base text-slate-800 dark:text-slate-100 truncate">
          {domain.title}
        </h4>
        {selectableChapters.length > 0 && (
          <button
            type="button"
            onClick={() => onToggleAll(domain.title, allSelected, selectableChapters)}
            className={`text-[10px] font-black uppercase tracking-wide px-3 py-1.5 rounded-lg border transition-colors shrink-0 ${
              allSelected
                ? 'bg-blue-500 text-white border-blue-500 hover:bg-blue-600'
                : someSelected
                  ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-700'
                  : 'bg-white dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700 hover:border-blue-300'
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
                · {group.items.length} chapitre{group.items.length > 1 ? 's' : ''}
              </span>
            </header>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {group.items.map(({ label, originalIndex }) => (
                <ChapterCard
                  key={label}
                  label={label}
                  index={originalIndex}
                  isSelected={selectedLabels.has(label)}
                  isAlreadyOwned={existingLabels.has(label)}
                  onToggle={() => onToggleChapter(domain.title, label)}
                />
              ))}
            </div>
          </section>
        ))}
        {visibleChapters.length === 0 && (
          <p className="text-xs text-slate-400 dark:text-slate-500 text-center py-6 italic">
            Aucun chapitre ne correspond à «&nbsp;{query}&nbsp;».
          </p>
        )}
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// COMPOSANT PRINCIPAL
// ─────────────────────────────────────────────────────────────────────────────
const KnowledgeCatalogModal = ({ isOpen, onClose, onImport, getIcon, existingDomains = [] }) => {
  const [query, setQuery]                 = useState('');
  const [selection, setSelection]         = useState({});
  const [activeDomainTitle, setActiveDomainTitle] = useState(null);

  // Reset UNIQUEMENT au passage de fermé → ouvert. Sinon, cliquer une tuile
  // modifierait activeDomainTitle, ce qui déclencherait ce reset et renverrait
  // immédiatement l'utilisateur au grid.
  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    setSelection({});
    setActiveDomainTitle(null);
  }, [isOpen]);

  // Listener Escape séparé — dépend du mode courant pour le bon comportement,
  // sans polluer le reset d'ouverture.
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e) => {
      if (e.key !== 'Escape') return;
      if (activeDomainTitle) setActiveDomainTitle(null);
      else onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isOpen, onClose, activeDomainTitle]);

  const existingByDomain = useMemo(() => {
    const map = new Map();
    existingDomains.forEach((d) => {
      map.set(d.title, new Set((d.chapters || []).map((c) => c.label)));
    });
    return map;
  }, [existingDomains]);

  // Filtre grid : si query, on garde les domaines qui contiennent au moins
  // un chapitre matchant (le titre compte aussi).
  const visibleCatalog = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return KNOWLEDGE_CATALOG;
    return KNOWLEDGE_CATALOG.filter((d) =>
      d.title.toLowerCase().includes(q) ||
      d.description.toLowerCase().includes(q) ||
      d.chapters.some((c) => c.toLowerCase().includes(q)),
    );
  }, [query]);

  if (!isOpen) return null;

  const handleToggleChapter = (domainTitle, chapterLabel) => {
    setSelection((prev) => toggleChapterInSelection(prev, domainTitle, chapterLabel));
  };

  const handleToggleAll = (domainTitle, currentlyAll, selectableChapters) => {
    setSelection((prev) => {
      const next = { ...prev };
      if (currentlyAll) delete next[domainTitle];
      else next[domainTitle] = selectableChapters;
      return next;
    });
  };

  const totalSelected = countKnowledgeSelection(selection);
  const activeDomain = activeDomainTitle
    ? KNOWLEDGE_CATALOG.find((d) => d.title === activeDomainTitle)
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

        {/* Header */}
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 shrink-0">
          <div className="flex justify-between items-start mb-3">
            <div>
              <h3 className="font-bold text-xl text-slate-800 dark:text-white flex items-center gap-2">
                <BookOpen size={20} className="text-blue-600 dark:text-blue-400" />
                Catalogue de domaines
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {activeDomain
                  ? 'Coche les chapitres à importer. Retour pour continuer la sélection.'
                  : 'Clique un domaine pour voir ses chapitres et les sélectionner.'}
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
              placeholder={activeDomain ? 'Filtrer les chapitres...' : 'Rechercher un domaine ou un chapitre...'}
              className="w-full pl-9 pr-4 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:border-blue-400 text-slate-800 dark:text-slate-200 placeholder:text-slate-400 transition-all shadow-sm"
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

        {/* Body — grid OU detail selon activeDomain */}
        <div className="p-5 overflow-y-auto flex-1">
          {activeDomain ? (
            <DomainDetailView
              domain={activeDomain}
              getIcon={getIcon}
              selectedLabels={new Set(selection[activeDomain.title] ?? [])}
              existingLabels={existingByDomain.get(activeDomain.title) ?? new Set()}
              query={query}
              onBack={() => { setActiveDomainTitle(null); setQuery(''); }}
              onToggleChapter={handleToggleChapter}
              onToggleAll={handleToggleAll}
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 animate-in fade-in duration-200">
              {visibleCatalog.map((domain) => {
                const existingLabels = existingByDomain.get(domain.title) ?? new Set();
                const alreadyCount = domain.chapters.filter((c) => existingLabels.has(c)).length;
                const selectedCount = (selection[domain.title] ?? []).length;
                return (
                  <DomainTile
                    key={domain.title}
                    domain={domain}
                    getIcon={getIcon}
                    alreadyCount={alreadyCount}
                    selectedCount={selectedCount}
                    onClick={() => setActiveDomainTitle(domain.title)}
                  />
                );
              })}
              {visibleCatalog.length === 0 && (
                <div className="col-span-full text-center py-12">
                  <p className="text-sm font-medium text-slate-400 dark:text-slate-500">
                    Aucun domaine ne correspond à «&nbsp;{query}&nbsp;»
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer persistant */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 text-xs">
            <div className={`w-2 h-2 rounded-full transition-colors ${totalSelected > 0 ? 'bg-blue-500 animate-pulse' : 'bg-slate-300 dark:bg-slate-600'}`} />
            <span className={`font-bold ${totalSelected > 0 ? 'text-slate-700 dark:text-slate-200' : 'text-slate-400 dark:text-slate-500'}`}>
              {totalSelected === 0
                ? 'Aucun chapitre sélectionné'
                : `${totalSelected} chapitre${totalSelected > 1 ? 's' : ''} sélectionné${totalSelected > 1 ? 's' : ''}`}
            </span>
            {totalSelected > 0 && (
              <span className="text-slate-400 dark:text-slate-500">
                dans {Object.keys(selection).length} domaine{Object.keys(selection).length > 1 ? 's' : ''}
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
              className="px-4 py-2 text-xs font-bold bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 shadow-sm disabled:opacity-40 disabled:cursor-not-allowed"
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

export default KnowledgeCatalogModal;

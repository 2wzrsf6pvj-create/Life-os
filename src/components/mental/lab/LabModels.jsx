import React, { useState, useMemo } from 'react';
import { Lightbulb, Plus, Trash2, Edit3, Brain, Search, X, ArrowUpDown, TrendingUp, ArrowDownAZ } from 'lucide-react';
import { THEMES, FRAMEWORKS } from './labData';
import { useLocalStorage } from '../../../hooks/useLocalStorage';
import LabModelForm, { ICON_OPTIONS, CATEGORY_OPTIONS } from './LabModelForm';

// Couleurs stables par catégorie — renforce l'association visuelle couleur ↔ taxonomie
// (distinct du themeKey d'un framework, qui est décoratif et spécifique à un modèle).
const CATEGORY_BADGE = {
  'Peurs':        'bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800/50',
  'Analyse':      'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800/50',
  'Décision':     'bg-violet-50 dark:bg-violet-900/20 text-violet-600 dark:text-violet-400 border-violet-200 dark:border-violet-800/50',
  'Productivité': 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/50',
  'Stratégie':    'bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 border-indigo-200 dark:border-indigo-800/50',
  'Créativité':   'bg-fuchsia-50 dark:bg-fuchsia-900/20 text-fuchsia-600 dark:text-fuchsia-400 border-fuchsia-200 dark:border-fuchsia-800/50',
  'Relationnel':  'bg-sky-50 dark:bg-sky-900/20 text-sky-600 dark:text-sky-400 border-sky-200 dark:border-sky-800/50',
  'Finance':      'bg-teal-50 dark:bg-teal-900/20 text-teal-600 dark:text-teal-400 border-teal-200 dark:border-teal-800/50',
};
const DEFAULT_BADGE = 'bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700';

const LabModels = ({ setActiveFramework, setFrameworkInputs, savedSessions = [] }) => {
  const [customFrameworks, setCustomFrameworks] = useLocalStorage('lab_custom_frameworks', []);
  const [isCreating,       setIsCreating]       = useState(false);
  const [editingId,        setEditingId]        = useState(null);
  const [confirmDelete,    setConfirmDelete]     = useState(null);
  const [searchQuery,      setSearchQuery]       = useState('');
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [sortMode,         setSortMode]          = useState('default'); // 'default' | 'usage' | 'alpha'

  const hydrateIcon = (fw) => ({ ...fw, Icon: ICON_OPTIONS[fw.iconKey] || Brain });

  const allFrameworks = useMemo(() => [
    ...FRAMEWORKS.map(fw => ({ ...fw, custom: false })),
    ...customFrameworks.map(fw => ({ ...fw, custom: true })),
  ], [customFrameworks]);

  // Catégories = union des builtins (labData.js) + customs pour un filtre unifié
  const availableCategories = useMemo(() =>
    [...new Set(allFrameworks
      .filter(fw => typeof fw.category === 'string' && fw.category.trim())
      .map(fw => fw.category.trim()))]
      .sort((a, b) => a.localeCompare(b, 'fr')),
    [allFrameworks]
  );

  const filteredFrameworks = useMemo(() => {
    let result = allFrameworks;
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      result = result.filter(fw =>
        fw.title?.toLowerCase().includes(q) ||
        fw.author?.toLowerCase().includes(q) ||
        fw.desc?.toLowerCase().includes(q)
      );
    }
    if (selectedCategory) {
      result = result.filter(fw => fw.category === selectedCategory);
    }
    // Tri
    if (sortMode === 'usage') {
      result = [...result].sort((a, b) => usageCount(b.id) - usageCount(a.id));
    } else if (sortMode === 'alpha') {
      result = [...result].sort((a, b) => (a.title || '').localeCompare(b.title || '', 'fr'));
    }
    return result;
  }, [allFrameworks, searchQuery, selectedCategory, sortMode, savedSessions]);

  const handleSave = (formData) => {
    if (editingId) {
      setCustomFrameworks(prev => prev.map(fw => fw.id === editingId ? { ...fw, ...formData } : fw));
      setEditingId(null);
    } else {
      setCustomFrameworks(prev => [...prev, { id: Date.now(), custom: true, ...formData }]);
      setIsCreating(false);
    }
  };

  const deleteCustom = (id) => {
    setCustomFrameworks(prev => prev.filter(fw => fw.id !== id));
    setConfirmDelete(null);
  };

  const usageCount = (id) => savedSessions.filter(s => s.frameworkId === id).length;
  const editingFw  = editingId ? customFrameworks.find(fw => fw.id === editingId) : null;
  const showForm   = isCreating || !!editingId;

  return (
    <section className="animate-in slide-in-from-right-4 duration-300">

      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <p className="text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest transition-colors">
          {filteredFrameworks.length}{(searchQuery || selectedCategory) ? ` / ${allFrameworks.length}` : ''} modèle{allFrameworks.length !== 1 ? 's' : ''}
        </p>
        <div className="flex items-center gap-2">
          {/* Boutons de tri */}
          {!showForm && allFrameworks.length > 2 && (
            <div className="flex items-center gap-1 bg-slate-100/80 dark:bg-slate-800/80 p-1 rounded-xl border border-slate-200/50 dark:border-slate-700/50">
              {[
                { key: 'default', icon: ArrowUpDown,  title: 'Ordre par défaut' },
                { key: 'usage',   icon: TrendingUp,   title: 'Trier par usage'  },
                { key: 'alpha',   icon: ArrowDownAZ,  title: 'Trier A → Z'      },
              ].map(({ key, icon: Icon, title }) => (
                <button key={key} type="button" onClick={() => setSortMode(key)} title={title}
                  className={`cursor-pointer p-1.5 rounded-lg transition-all ${
                    sortMode === key
                      ? 'bg-white dark:bg-slate-900 text-purple-600 dark:text-purple-400 shadow-sm'
                      : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'
                  }`}>
                  <Icon size={13} strokeWidth={2.5} />
                </button>
              ))}
            </div>
          )}
          {!showForm && (
            <button type="button" onClick={() => setIsCreating(true)}
              className="cursor-pointer flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-black uppercase tracking-widest rounded-xl shadow-md active:scale-95 transition-all">
              <Plus size={14} strokeWidth={3} /> Créer un modèle
            </button>
          )}
        </div>
      </div>

      {/* Recherche + filtre catégorie */}
      {!showForm && allFrameworks.length > 3 && (
        <div className="mb-6 space-y-3">
          <div className="relative">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
            <input type="text" placeholder="Rechercher un modèle..." value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-9 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:border-purple-400 dark:focus:border-purple-500 transition-colors" />
            {searchQuery && (
              <button type="button" onClick={() => setSearchQuery('')}
                className="cursor-pointer absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors">
                <X size={14} />
              </button>
            )}
          </div>

          {availableCategories.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">Catégorie :</span>
              <button type="button" onClick={() => setSelectedCategory(null)}
                className={`cursor-pointer px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-all ${
                  !selectedCategory
                    ? 'bg-slate-900 dark:bg-slate-700 text-white border-slate-900 dark:border-slate-700'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:border-slate-400 dark:hover:border-slate-500'
                }`}>
                Tous
              </button>
              {availableCategories.map(cat => (
                <button key={cat} type="button" onClick={() => setSelectedCategory(selectedCategory === cat ? null : cat)}
                  className={`cursor-pointer px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-all ${
                    selectedCategory === cat
                      ? 'bg-purple-600 text-white border-purple-600'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:border-purple-300 dark:hover:border-purple-700 hover:text-purple-600 dark:hover:text-purple-400'
                  }`}>
                  {cat}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Formulaires */}
      {isCreating  && <LabModelForm onSave={handleSave} onCancel={() => setIsCreating(false)} />}
      {editingId   && editingFw && <LabModelForm editingFw={editingFw} onSave={handleSave} onCancel={() => setEditingId(null)} />}

      {/* Grille */}
      {!showForm && (
        filteredFrameworks.length === 0 ? (
          <div className="text-center py-12 text-sm text-slate-400 dark:text-slate-500 transition-colors">
            Aucun modèle ne correspond à ces critères.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredFrameworks.map((fw, index) => {
              const hydratedFw = fw.custom ? hydrateIcon(fw) : fw;
              const theme      = THEMES[fw.themeKey] || THEMES[Object.keys(THEMES)[0]];
              const delay      = Math.min(index * 100, 500);
              const uses       = usageCount(fw.id);

              return (
                <div key={fw.id} className="relative group flex flex-col">
                  {/* Zone info de la carte — cliquable mais sans le bouton dedans */}
                  <div
                    style={{ animationDelay: `${delay}ms` }}
                    onClick={() => { setActiveFramework(hydratedFw); setFrameworkInputs({}); }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setActiveFramework(hydratedFw); setFrameworkInputs({}); } }}
                    className="cursor-pointer w-full text-left bg-white dark:bg-slate-900 px-8 pt-8 pb-6 rounded-t-3xl border border-b-0 border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-xl hover:shadow-slate-200/50 dark:hover:shadow-none hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 focus-visible:ring-offset-2 transition-all duration-300 group/card flex flex-col items-start relative overflow-hidden animate-in fade-in slide-in-from-bottom-4 [animation-fill-mode:both] active:scale-[0.99]"
                  >
                    <div className={`absolute top-0 left-0 w-full h-1.5 ${theme.bgBar || 'bg-slate-300'} opacity-80`} />

                    {uses > 0 && (
                      <div className="absolute top-4 right-4 text-[9px] font-black uppercase tracking-widest px-2 py-1 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-800/50 rounded-lg">
                        {uses}× utilisé
                      </div>
                    )}
                    {fw.category && (
                      <div className={`absolute top-4 ${uses > 0 ? 'right-24' : 'right-4'} text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded-lg border ${CATEGORY_BADGE[fw.category] || DEFAULT_BADGE}`}>
                        {fw.category}
                      </div>
                    )}

                    <div className={`p-3 rounded-2xl ${theme.bg || 'bg-slate-100'} ${theme.text || 'text-slate-600'} mb-4 group-hover/card:scale-110 transition-transform`}>
                      <hydratedFw.Icon size={24} />
                    </div>

                    <h4 className="text-xl font-black text-slate-900 dark:text-white mb-1 transition-colors">{fw.title}</h4>
                    <p className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wide mb-4 transition-colors">{fw.author}</p>
                    <p className="text-sm text-slate-600 dark:text-slate-300 font-medium leading-relaxed transition-colors">{fw.desc}</p>
                  </div>

                  {/* Bouton séparé — vrai élément interactif avec son propre focus/hover */}
                  <button
                    type="button"
                    onClick={() => { setActiveFramework(hydratedFw); setFrameworkInputs({}); }}
                    className={`cursor-pointer w-full py-3.5 bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 font-bold rounded-b-3xl text-sm border border-t-0 border-slate-200 dark:border-slate-800 ${theme.hoverBtn || ''} hover:shadow-md transition-all duration-200 flex items-center justify-center gap-2 active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 focus-visible:ring-offset-2`}
                  >
                    <Lightbulb size={16} strokeWidth={2.5} /> Lancer la simulation
                  </button>

                  {/* Actions custom */}
                  {fw.custom && !showForm && (
                    <div className="absolute top-3 left-3 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                      {confirmDelete === fw.id ? (
                        <div className="flex flex-col gap-1 bg-white dark:bg-slate-800 border border-red-200 dark:border-red-800/50 rounded-xl px-2 py-1.5 shadow-md animate-in fade-in transition-colors">
                          <span className="text-[9px] font-bold text-red-600 dark:text-red-400">Supprimer ?</span>
                          {uses > 0 && (
                            <span className="text-[8px] text-slate-400 dark:text-slate-500">
                              {uses} réflexion{uses > 1 ? 's' : ''} conservée{uses > 1 ? 's' : ''} sans contexte
                            </span>
                          )}
                          <div className="flex gap-1">
                            <button type="button" onClick={() => deleteCustom(fw.id)}
                              className="cursor-pointer text-[9px] font-bold bg-red-500 hover:bg-red-600 text-white px-1.5 py-0.5 rounded-lg transition-colors">Oui</button>
                            <button type="button" onClick={() => setConfirmDelete(null)}
                              className="cursor-pointer text-[9px] font-bold text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 px-1 transition-colors">Non</button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <button type="button" onClick={e => { e.stopPropagation(); setEditingId(fw.id); }}
                            className="cursor-pointer p-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-indigo-500 dark:hover:text-indigo-400 rounded-lg shadow-sm transition-all">
                            <Edit3 size={13} />
                          </button>
                          <button type="button" onClick={e => { e.stopPropagation(); setConfirmDelete(fw.id); }}
                            className="cursor-pointer p-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-red-500 dark:hover:text-red-400 rounded-lg shadow-sm transition-all">
                            <Trash2 size={13} />
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )
      )}
    </section>
  );
};

export default LabModels;
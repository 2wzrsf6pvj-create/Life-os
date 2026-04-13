import React, { useState, useEffect, useRef } from 'react';
import { BookOpen, X, Search, CheckCircle2 } from 'lucide-react';
import { SKILL_CATALOG } from '../../config/skillCatalog';

const CatalogModal = ({ isOpen, onClose, onImport, getIcon, existingTitles = [] }) => {
  const [query, setQuery] = useState('');
  const overlayRef = useRef(null);

  // Escape ferme la modale
  useEffect(() => {
    if (!isOpen) return;
    
    // On réinitialise la recherche à chaque ouverture
    setQuery('');
    
    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const q = query.trim().toLowerCase();
  const filtered = q
    ? SKILL_CATALOG.filter(p =>
        p.title.toLowerCase().includes(q) ||
        p.subSkills.some(s => (typeof s === 'string' ? s : s.label).toLowerCase().includes(q))
      )
    : SKILL_CATALOG;

  const existingSet = new Set(existingTitles);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Overlay avec blur */}
      <div
        ref={overlayRef}
        className="absolute inset-0 bg-slate-900/40 dark:bg-slate-950/80 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Modale */}
      <div className="bg-white dark:bg-slate-900 w-full max-w-4xl rounded-2xl shadow-2xl relative z-10 overflow-hidden animate-in fade-in zoom-in-95 duration-200 max-h-[85vh] flex flex-col transition-colors border border-transparent dark:border-slate-800">

        {/* EN-TÊTE */}
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 transition-colors shrink-0">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h3 className="font-bold text-xl text-slate-800 dark:text-white flex items-center gap-2">
                <BookOpen size={20} className="text-purple-600 dark:text-purple-400" />
                Catalogue de Compétences
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {filtered.length} catégorie{filtered.length > 1 ? 's' : ''}
                {q ? ` pour "${query}"` : ''}
                {existingSet.size > 0 && ` · ${existingSet.size} déjà importée${existingSet.size > 1 ? 's' : ''}`}
              </p>
            </div>
            <button type="button" onClick={onClose} aria-label="Fermer le catalogue"
              className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 transition-colors shrink-0">
              <X size={20} />
            </button>
          </div>

          {/* Barre de recherche */}
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 pointer-events-none" />
            <input
              autoFocus // Remplace le setTimeout et gère le focus nativement
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Rechercher une compétence ou une étape…"
              className="w-full pl-9 pr-4 py-2.5 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:border-purple-400 dark:focus:border-purple-500/50 focus:ring-2 focus:ring-purple-100 dark:focus:ring-purple-900/20 text-slate-800 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-600 transition-all shadow-sm inset-shadow-sm"
            />
            {query && (
              <button type="button" onClick={() => setQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors">
                <X size={13} />
              </button>
            )}
          </div>
        </div>

        {/* GRILLE */}
        <div className="p-5 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-3">
          {filtered.length === 0 && (
            <div className="col-span-2 text-center py-12">
              <p className="text-sm font-medium text-slate-400 dark:text-slate-500">Aucun résultat pour «&nbsp;{query}&nbsp;»</p>
              <button type="button" onClick={() => setQuery('')}
                className="mt-3 text-xs text-purple-600 dark:text-purple-400 hover:underline">
                Effacer la recherche
              </button>
            </div>
          )}

          {filtered.map((preset) => {
            const alreadyAdded = existingSet.has(preset.title);
            return (
              <button
                key={preset.title}
                type="button"
                onClick={() => !alreadyAdded && onImport(preset)}
                disabled={alreadyAdded}
                className={`text-left border rounded-xl p-4 transition-all w-full focus:outline-none focus:ring-2 focus:ring-purple-400 focus:ring-offset-2 dark:focus:ring-offset-slate-900 group relative ${
                  alreadyAdded
                    ? 'border-slate-100 dark:border-slate-800/50 bg-slate-50 dark:bg-slate-900/30 opacity-60 cursor-not-allowed'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 hover:border-purple-400 dark:hover:border-purple-500 hover:shadow-md dark:hover:shadow-black/20'
                }`}
              >
                {/* Badge "Déjà ajouté" */}
                {alreadyAdded && (
                  <span className="absolute top-3 right-3 flex items-center gap-1 text-[9px] font-black text-emerald-600 dark:text-emerald-500 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800/50 px-2 py-0.5 rounded-full uppercase tracking-wide">
                    <CheckCircle2 size={9} /> Ajouté
                  </span>
                )}

                <div className="flex items-center gap-3 mb-3">
                  <div className={`p-2 rounded-lg ${preset.color} text-white shadow-sm shrink-0`}>
                    {getIcon(preset.icon)}
                  </div>
                  <div>
                    <h4 className={`font-bold transition-colors ${
                      alreadyAdded ? 'text-slate-500 dark:text-slate-500' : 'text-slate-800 dark:text-slate-200 group-hover:text-purple-700 dark:group-hover:text-purple-400'
                    }`}>
                      {preset.title}
                    </h4>
                    <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">
                      {preset.subSkills.length} étapes
                    </p>
                  </div>
                </div>

                {/* Tags des sous-compétences */}
                <div className="flex flex-wrap gap-1">
                  {preset.subSkills.slice(0, 5).map((sk, i) => {
                    const label = typeof sk === 'string' ? sk : sk.label;
                    const isMatch = q && label.toLowerCase().includes(q);
                    return (
                      <span key={i}
                        className={`text-[10px] px-2 py-1 rounded border transition-colors ${
                          isMatch
                            ? 'bg-purple-50 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400 border-purple-200 dark:border-purple-800/50 font-bold'
                            : 'bg-slate-50 dark:bg-slate-900/80 text-slate-500 dark:text-slate-400 border-slate-100 dark:border-slate-700/50'
                        }`}>
                        {label}
                      </span>
                    );
                  })}
                  {preset.subSkills.length > 5 && (
                    <span className="text-[10px] text-slate-400 dark:text-slate-600 px-1 pt-1">
                      +{preset.subSkills.length - 5} autres
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default CatalogModal;
import React, { useEffect, useState } from 'react';
import { X, Plus, CheckCircle2, ChevronDown } from 'lucide-react';

const ACCENT = {
  purple: {
    border: 'focus:border-purple-400 dark:focus:border-purple-500',
    ring:   'focus:ring-purple-100 dark:focus:ring-purple-900/30',
    bg:     'bg-purple-600',
    hover:  'hover:bg-purple-700',
    chip:   'border-purple-400 bg-purple-50 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300',
  },
  blue: {
    border: 'focus:border-blue-400 dark:focus:border-blue-500',
    ring:   'focus:ring-blue-100 dark:focus:ring-blue-900/30',
    bg:     'bg-blue-600',
    hover:  'hover:bg-blue-700',
    chip:   'border-blue-400 bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  },
};

/**
 * AddItemModal — ajout d'un item (facette/chapitre) avec choix du parent.
 *
 * Le but : permettre à l'utilisateur d'ajouter librement une compétence/
 * connaissance dans le domaine de son choix, sans devoir naviguer dans
 * chaque carte individuelle.
 *
 * Props :
 *   isOpen, onClose
 *   title, subtitle
 *   unitLabel               "facette" | "chapitre" (pour texte)
 *   parentLabel             "compétence" | "domaine" (pour picker)
 *   parents: [{id, title}]  Liste des parents possibles
 *   defaultParentId?        ID pré-sélectionné
 *   xpLevels?: number[]     Niveaux XP proposés (Skills uniquement)
 *   accent: 'purple' | 'blue'
 *   onSubmit({ parentId, label, xp? })
 */
const AddItemModal = ({
  isOpen, onClose,
  title, subtitle,
  unitLabel, parentLabel,
  parents = [], defaultParentId,
  xpLevels = null,
  accent = 'purple',
  onSubmit,
}) => {
  const [label,    setLabel]    = useState('');
  const [parentId, setParentId] = useState(defaultParentId ?? parents[0]?.id ?? '');
  const [xp,       setXp]       = useState(xpLevels?.[1] ?? 50);

  const palette = ACCENT[accent] ?? ACCENT.purple;

  useEffect(() => {
    if (!isOpen) return;
    setLabel('');
    setParentId(defaultParentId ?? parents[0]?.id ?? '');
    setXp(xpLevels?.[1] ?? 50);

    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isOpen, onClose, defaultParentId, parents, xpLevels]);

  if (!isOpen) return null;

  const noParents = parents.length === 0;
  const canSubmit = !!label.trim() && !!parentId;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    const payload = { parentId, label: label.trim() };
    if (xpLevels) payload.xp = xp;
    onSubmit(payload);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-900/40 dark:bg-slate-950/80 backdrop-blur-sm"
        onClick={onClose}
      />

      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-slate-900 w-full max-w-md rounded-2xl shadow-2xl relative z-10 overflow-hidden animate-in fade-in zoom-in-95 duration-200 border border-transparent dark:border-slate-800"
      >
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between">
          <div>
            <h3 className="font-bold text-lg text-slate-800 dark:text-white flex items-center gap-2">
              <Plus size={18} className={`${palette.bg.replace('bg-', 'text-')} dark:opacity-90`} />
              {title}
            </h3>
            {subtitle && (
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            type="button" onClick={onClose} aria-label="Fermer"
            className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {noParents ? (
            <div className="text-center py-4 px-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-dashed border-slate-200 dark:border-slate-700">
              <p className="text-sm font-bold text-slate-600 dark:text-slate-300 mb-1">
                Aucun{unitLabel === 'chapitre' ? '' : 'e'} {parentLabel} encore
              </p>
              <p className="text-xs text-slate-400 dark:text-slate-500">
                Crée d'abord un{parentLabel === 'domaine' ? '' : 'e'} {parentLabel} depuis le catalogue ou en direct.
              </p>
            </div>
          ) : (
            <>
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-1.5 block">
                  Dans quel{parentLabel === 'domaine' ? '' : 'le'} {parentLabel} ?
                </label>
                <div className="relative">
                  <select
                    value={parentId}
                    onChange={(e) => setParentId(e.target.value)}
                    className={`w-full appearance-none px-3 py-2 pr-9 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg outline-none ${palette.border} ${palette.ring} focus:ring-2 text-slate-800 dark:text-white transition-colors`}
                  >
                    {parents.map((p) => (
                      <option key={p.id} value={p.id}>{p.title}</option>
                    ))}
                  </select>
                  <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-1.5 block">
                  Titre de {unitLabel === 'chapitre' ? 'la' : 'la'} {unitLabel}
                </label>
                <input
                  type="text" autoFocus value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder={unitLabel === 'facette' ? 'Négociation, Méditation, Courage...' : 'Ownership, Relativité, Chapitre III...'}
                  className={`w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg outline-none ${palette.border} ${palette.ring} focus:ring-2 text-slate-800 dark:text-white placeholder:text-slate-400 transition-colors`}
                />
              </div>

              {xpLevels && (
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-1.5 block">
                    Niveau de difficulté (XP)
                  </label>
                  <div className="flex gap-2">
                    {xpLevels.map((level) => (
                      <button
                        key={level}
                        type="button"
                        onClick={() => setXp(level)}
                        className={`flex-1 py-2 text-xs font-black uppercase tracking-wide rounded-lg border transition-all ${
                          xp === level
                            ? palette.chip
                            : 'bg-white dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700 hover:border-slate-300'
                        }`}
                      >
                        +{level}XP
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 flex gap-2 justify-end">
          <button
            type="button" onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
          >
            Annuler
          </button>
          <button
            type="submit" disabled={!canSubmit || noParents}
            className={`px-4 py-2 text-xs font-bold text-white rounded-lg transition-colors shadow-sm flex items-center gap-2 ${palette.bg} ${palette.hover} disabled:opacity-40 disabled:cursor-not-allowed`}
          >
            <CheckCircle2 size={14} />
            Ajouter
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddItemModal;

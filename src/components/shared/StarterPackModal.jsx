import React, { useEffect } from 'react';
import { X, Sparkles, ArrowRight, CheckCircle2 } from 'lucide-react';

const ACCENT = {
  purple: { bg: 'bg-purple-600', hover: 'hover:bg-purple-700', text: 'text-purple-600 dark:text-purple-400', badge: 'bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300' },
  blue:   { bg: 'bg-blue-600',   hover: 'hover:bg-blue-700',   text: 'text-blue-600 dark:text-blue-400',     badge: 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300' },
};

/**
 * StarterPackModal — modale éditoriale proposée au premier lancement.
 *
 * Le but : réduire la friction d'activation. L'utilisateur tombe sur un
 * catalogue de 90 facettes / 150 chapitres et ne sait pas par où commencer.
 * On lui propose une sélection curatée de ~6 items essentiels, qu'il peut
 * accepter en un clic, ouvrir dans le catalogue pour cherry-pick, ou skipper.
 *
 * Props :
 *   isOpen, onClose
 *   title: string                titre de la modale
 *   subtitle: string             phrase contextuelle
 *   unitLabel: string            "facette" | "chapitre" (pour pluriels)
 *   groupByLabel: string         "compétence" | "domaine" (parent des items)
 *   accent: 'purple' | 'blue'
 *   selection: { [parentTitle]: string[] }  items groupés par parent
 *   onAccept()                   importe la sélection telle quelle
 *   onOpenCatalog()              laisse l'utilisateur choisir dans le catalogue
 */
const StarterPackModal = ({
  isOpen, onClose,
  title, subtitle, unitLabel, groupByLabel, accent = 'purple',
  selection, onAccept, onOpenCatalog,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const palette = ACCENT[accent] ?? ACCENT.purple;
  const totalItems = Object.values(selection).reduce((acc, arr) => acc + arr.length, 0);
  const groupEntries = Object.entries(selection);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-900/40 dark:bg-slate-950/80 backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-2xl shadow-2xl relative z-10 overflow-hidden animate-in fade-in zoom-in-95 duration-200 border border-transparent dark:border-slate-800">

        {/* Header visuel */}
        <div className={`${palette.bg} p-6 text-white relative overflow-hidden`}>
          <div className="absolute top-0 right-0 p-4 opacity-10 transform translate-x-3 -translate-y-3 rotate-12 pointer-events-none">
            <Sparkles size={100} />
          </div>
          <button
            type="button" onClick={onClose} aria-label="Fermer"
            className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-white/20 text-white/70 hover:text-white transition-colors"
          >
            <X size={18} />
          </button>
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-2">
              <Sparkles size={16} strokeWidth={2.5} />
              <span className="text-[10px] font-black uppercase tracking-widest opacity-90">Pour démarrer</span>
            </div>
            <h3 className="font-bold text-xl leading-tight">{title}</h3>
            <p className="text-[12px] opacity-80 mt-1">{subtitle}</p>
          </div>
        </div>

        {/* Liste des items */}
        <div className="p-5 max-h-[50vh] overflow-y-auto">
          <div className="space-y-3">
            {groupEntries.map(([parent, items]) => (
              <div key={parent}>
                <div className={`text-[10px] font-black uppercase tracking-widest ${palette.text} mb-1.5`}>
                  {parent}
                </div>
                <div className="space-y-1">
                  {items.map((item) => (
                    <div
                      key={item}
                      className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700/50"
                    >
                      <div className={`w-1 h-4 rounded-full ${palette.bg}`} aria-hidden="true" />
                      <span className="text-xs font-medium text-slate-700 dark:text-slate-200 flex-1 truncate">
                        {item}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
            Nos suggestions pour commencer sans être submergé. Tu pourras toujours
            enrichir ton arbre plus tard depuis le catalogue complet.
          </div>
        </div>

        {/* Actions */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 space-y-2">
          <button
            type="button" onClick={onAccept}
            className={`w-full py-2.5 text-sm font-bold ${palette.bg} ${palette.hover} text-white rounded-xl transition-colors shadow-sm flex items-center justify-center gap-2`}
          >
            <CheckCircle2 size={16} />
            Importer ces {totalItems} {unitLabel}{totalItems > 1 ? 's' : ''}
          </button>
          <div className="flex gap-2">
            <button
              type="button" onClick={onOpenCatalog}
              className={`flex-1 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors flex items-center justify-center gap-1.5`}
            >
              Choisir dans le catalogue
              <ArrowRight size={12} />
            </button>
            <button
              type="button" onClick={onClose}
              className="px-3 py-2 text-xs font-bold text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
            >
              Passer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StarterPackModal;

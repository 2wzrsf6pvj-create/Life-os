import React from 'react';
import { TreePine, Leaf, Sprout } from 'lucide-react';

// FIX : ajout des variantes dark:, champ textColor dédié (plus de split() fragile)
export const STATUS_CONFIG = {
  seed: {
    Icon: Sprout,
    label: 'Graine',
    style: 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800/50 text-amber-600 dark:text-amber-400',
    dot: 'bg-amber-400',
    textColor: 'text-amber-600 dark:text-amber-400',
  },
  sapling: {
    Icon: Leaf,
    label: 'Pousse',
    style: 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800/50 text-emerald-600 dark:text-emerald-400',
    dot: 'bg-emerald-400',
    textColor: 'text-emerald-600 dark:text-emerald-400',
  },
  tree: {
    Icon: TreePine,
    label: 'Arbre',
    style: 'bg-purple-50 dark:bg-purple-900/20 border-purple-200 dark:border-purple-800/50 text-purple-600 dark:text-purple-400',
    dot: 'bg-purple-500',
    textColor: 'text-purple-600 dark:text-purple-400',
  },
};

export const getStatusConf = (s) => STATUS_CONFIG[s] || STATUS_CONFIG.seed;

// FIX : utilise textColor dédié au lieu de split(' ')[2] — résistant aux refactorisations
export const getStatusIcon = (s) => {
  const { Icon, textColor } = getStatusConf(s);
  return <Icon size={14} strokeWidth={2.5} className={textColor} />;
};

// FIX : renderLinkedContent unifié — le paramètre darkMode=false remplace la fonction locale
// dans GardenEditor (renderLinkedContentDark supprimée). Plus de duplication de logique.
export const renderLinkedContent = (text, gardenNotes, onNavigate, darkMode = false) => {
  if (!text) return null;
  return text.split(/(\[\[.*?\]\])/g).map((part, i) => {
    if (part.startsWith('[[') && part.endsWith(']]')) {
      const inner  = part.slice(2, -2);
      const exists = gardenNotes.some(n => n.title.toLowerCase() === inner.toLowerCase());

      if (darkMode) {
        return (
          <span
            key={i}
            onClick={(e) => { e.stopPropagation(); if (exists && onNavigate) onNavigate(inner); }}
            title={exists ? 'Ouvrir cette note' : "Cette note n'existe plus"}
            className={`font-bold px-1.5 py-0.5 rounded-md text-[13px] transition-colors ${
              exists
                ? 'text-purple-300 bg-purple-900/40 hover:bg-purple-800/60 cursor-pointer'
                : 'text-slate-500 bg-slate-700/40 border border-dashed border-slate-600 cursor-not-allowed line-through'
            }`}
          >
            🔗 {inner}
          </span>
        );
      }

      return (
        <span
          key={i}
          onClick={(e) => { e.stopPropagation(); if (exists && onNavigate) onNavigate(inner); }}
          title={exists ? 'Ouvrir cette note' : "Cette note n'existe plus"}
          className={`font-black px-2 py-1 rounded-lg text-xs transition-all duration-200 ${
            exists
              ? 'text-purple-600 bg-purple-50 hover:bg-purple-100 hover:shadow-sm cursor-pointer border border-purple-100'
              : 'text-slate-400 bg-slate-50 border border-dashed border-slate-200 cursor-not-allowed line-through'
          }`}
        >
          {inner}
        </span>
      );
    }
    return <span key={i}>{part}</span>;
  });
};
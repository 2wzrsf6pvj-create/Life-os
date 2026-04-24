import React from 'react';
import {
  Sparkles, Footprints, Compass, Library, Trophy, Crown,
  Award, Medal, Flame, Zap, BookOpen, X,
} from 'lucide-react';

// Mapping badge.icon (string) → composant Lucide
const ICONS = { Sparkles, Footprints, Compass, Library, Trophy, Crown, Award, Medal, Flame, Zap, BookOpen };

// Mapping badge.color → classes Tailwind (fond + texte + halo)
const COLORS = {
  amber:   { bg: 'bg-amber-500',   ring: 'ring-amber-200'   },
  emerald: { bg: 'bg-emerald-500', ring: 'ring-emerald-200' },
  blue:    { bg: 'bg-blue-500',    ring: 'ring-blue-200'    },
  indigo:  { bg: 'bg-indigo-500',  ring: 'ring-indigo-200'  },
  purple:  { bg: 'bg-purple-500',  ring: 'ring-purple-200'  },
  rose:    { bg: 'bg-rose-500',    ring: 'ring-rose-200'    },
  orange:  { bg: 'bg-orange-500',  ring: 'ring-orange-200'  },
  red:     { bg: 'bg-red-500',     ring: 'ring-red-200'     },
  yellow:  { bg: 'bg-yellow-500',  ring: 'ring-yellow-200'  },
};

const BadgeUnlockToast = ({ badge, onDismiss }) => {
  if (!badge) return null;

  const Icon = ICONS[badge.icon] ?? Trophy;
  const color = COLORS[badge.color] ?? COLORS.amber;

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[100] animate-in slide-in-from-bottom-8 fade-in duration-500">
      <div className="bg-slate-900 border border-slate-800 text-white rounded-2xl shadow-2xl p-4 flex items-center gap-4 min-w-[340px] max-w-md">

        {/* Icône badge — halo animé */}
        <div className={`relative shrink-0 w-12 h-12 rounded-xl ${color.bg} flex items-center justify-center shadow-lg ring-4 ${color.ring}/30 animate-pulse`}>
          <Icon size={24} strokeWidth={2.5} className="text-white" />
        </div>

        {/* Contenu */}
        <div className="flex-1 min-w-0">
          <div className="text-[10px] font-black uppercase tracking-widest text-amber-300">
            🎉 Badge débloqué
          </div>
          <div className="text-sm font-bold leading-tight mt-0.5 truncate">
            {badge.name}
          </div>
          <div className="text-[11px] text-slate-400 leading-tight mt-0.5 truncate">
            {badge.description}
          </div>
        </div>

        {/* Close */}
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Fermer"
          className="shrink-0 text-slate-500 hover:text-white transition-colors p-1 rounded-lg hover:bg-white/10"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
};

export default BadgeUnlockToast;

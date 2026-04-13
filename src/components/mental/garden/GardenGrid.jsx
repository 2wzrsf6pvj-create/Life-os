import React, { useMemo } from 'react';
import { TreePine, Link2, ChevronRight } from 'lucide-react';
import { getStatusConf, getStatusIcon } from './gardenUtils';

// ── Extension locale : glow CSS par statut (non fourni par gardenUtils)
// Couleurs alignées sur les tokens Tailwind de gardenUtils
const STATUS_GLOW = {
  seed:    'rgba(251,191,36,0.5)',   // amber-400
  sapling: 'rgba(52,211,153,0.5)',   // emerald-400 ← aligné gardenUtils (pas fuchsia)
  tree:    'rgba(168,85,247,0.5)',   // purple-500
};

const GardenGrid = ({ filteredNotes, openEditor, gardenNotes }) => {

  // Fix #3 : précalcul backlinks — un seul parcours O(N×M) avant le render
  const backlinkCounts = useMemo(() => {
    const counts = new Map();
    gardenNotes.forEach(note => {
      const matches = [...(note.content || '').matchAll(/\[\[(.+?)\]\]/g)];
      matches.forEach(m => {
        const target = gardenNotes.find(
          n => n.id !== note.id && n.title.toLowerCase() === m[1].toLowerCase()
        );
        if (target) counts.set(target.id, (counts.get(target.id) || 0) + 1);
      });
    });
    return counts;
  }, [gardenNotes]);

  if (filteredNotes.length === 0) {
    return (
      <div className="text-center py-32 bg-white/50 backdrop-blur-sm rounded-[3rem] border border-dashed border-slate-200/60 animate-in fade-in duration-500">
        <div className="w-24 h-24 bg-white shadow-sm border border-slate-100 rounded-[2rem] flex items-center justify-center mx-auto mb-6 text-slate-300">
          <TreePine size={48} strokeWidth={1.5} />
        </div>
        <p className="text-slate-800 font-black text-lg uppercase tracking-widest">La forêt est vide</p>
        <p className="text-slate-400 font-bold text-sm mt-2">Semez votre première idée pour commencer.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
      {filteredNotes.map((note, i) => {
        const conf    = getStatusConf(note.status);
        const glow    = STATUS_GLOW[note.status] || STATUS_GLOW.seed;
        const tags    = (note.tags || '').split(',').map(t => t.trim()).filter(Boolean);
        const blCount = backlinkCounts.get(note.id) || 0;

        return (
          <div
            key={note.id}
            onClick={() => openEditor(note)}
            style={{ animationDelay: `${i * 50}ms` }}
            className="group bg-white rounded-[2rem] border border-slate-200/60 p-6 shadow-sm hover:shadow-xl hover:shadow-purple-900/5 hover:-translate-y-1 transition-all duration-300 cursor-pointer flex flex-col gap-4 relative overflow-hidden animate-in fade-in slide-in-from-bottom-4 [animation-fill-mode:both]"
          >
            {/* Accent top au hover — Fix #2 : glow via valeur rgba, pas via replace() */}
            <div className="absolute top-0 left-0 right-0 flex justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              <div
                className={`h-1.5 w-1/3 ${conf.dot} rounded-b-full`}
                style={{ boxShadow: `0 0 12px ${glow}` }}
              />
            </div>

            {/* Titre + badge statut */}
            <div className="flex items-start justify-between gap-3 pt-2">
              <h3 className="font-black text-slate-800 text-lg leading-tight line-clamp-2 flex-1">
                {note.title}
              </h3>
              <div className={`shrink-0 flex items-center justify-center w-10 h-10 rounded-xl border shadow-inner ${conf.style} group-hover:scale-110 transition-transform duration-300`}>
                {getStatusIcon(note.status)}
              </div>
            </div>

            {/* Extrait */}
            {note.content && (
              <p className="text-sm font-medium text-slate-500 leading-relaxed line-clamp-3 flex-1">
                {note.content.replace(/\[\[|\]\]/g, '')}
              </p>
            )}

            {/* Footer */}
            <div className="flex items-center justify-between gap-2 pt-4 border-t border-slate-100/80 mt-auto">
              <div className="flex flex-wrap gap-1.5">
                {tags.slice(0, 3).map(tag => (
                  <span key={tag} className="text-[10px] font-black uppercase tracking-widest text-slate-500 bg-slate-100 px-2 py-1 rounded-lg">
                    {tag}
                  </span>
                ))}
                {tags.length > 3 && (
                  <span className="text-[10px] font-black text-slate-400 bg-slate-50 px-2 py-1 rounded-lg border border-dashed border-slate-200">
                    +{tags.length - 3}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {blCount > 0 && (
                  <span className="flex items-center gap-1.5 text-[10px] font-black text-purple-500 bg-purple-50 px-2 py-1 rounded-lg border border-purple-100">
                    <Link2 size={11} strokeWidth={2.5} /> {blCount}
                  </span>
                )}
                <div className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center group-hover:bg-purple-50 transition-colors">
                  <ChevronRight size={16} strokeWidth={2.5} className="text-slate-300 group-hover:text-purple-600 transition-colors" />
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default GardenGrid;
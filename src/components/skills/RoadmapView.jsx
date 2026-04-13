import React from 'react';
import { Check, ArrowRight, ArrowDown, GripVertical } from 'lucide-react';
import ResourcesList from './ResourcesList';
import ReorderButtons from './ReorderButtons';

const RoadmapView = ({ skill, onToggle, onAddResource, onRemoveResource, onReorder, maxResources }) => {
  const pending      = skill.subSkills.filter(s => !s.done);
  const done         = skill.subSkills.filter(s => s.done);
  const nextStep     = pending[0] ?? null;
  const remaining    = pending.slice(1);
  const total        = skill.subSkills.length;
  const stepsPercent = total > 0 ? Math.round((done.length / total) * 100) : 0;

  if (total === 0) return (
    <div className="text-center py-8">
      <p className="text-xs text-slate-400 italic">Aucune étape définie. Ajoute des compétences pour voir la roadmap.</p>
    </div>
  );

  if (pending.length === 0) return (
    <div className="text-center py-8">
      <div className="w-12 h-12 bg-emerald-100 dark:bg-emerald-900/30 rounded-full flex items-center justify-center mx-auto mb-3">
        <Check size={24} className="text-emerald-500 dark:text-emerald-400" strokeWidth={2.5} />
      </div>
      <p className="text-sm font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-widest">
        Compétence maîtrisée !
      </p>
      <p className="text-xs text-slate-400 mt-1">Toutes les étapes sont complètes.</p>
    </div>
  );

  return (
    <div className="space-y-3">
      {/* Progression */}
      <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl px-3.5 py-2.5 border border-slate-100 dark:border-slate-700">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Progression</span>
          <span className="text-[9px] font-black text-slate-600 dark:text-slate-300">{done.length}/{total} étapes · {stepsPercent}%</span>
        </div>
        <div className="h-1.5 w-full bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
          <div className="h-full bg-purple-500 dark:bg-purple-400 rounded-full transition-all duration-700" style={{ width: `${stepsPercent}%` }} />
        </div>
      </div>

      {/* Prochaine étape */}
      <div className="bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800/50 rounded-2xl p-3.5">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5">
            <ArrowRight size={11} className="text-purple-500 dark:text-purple-400" strokeWidth={3} />
            <span className="text-[9px] font-black text-purple-500 dark:text-purple-400 uppercase tracking-widest">Prochaine étape</span>
          </div>
          {remaining.length > 0 && (
            <button type="button" onClick={() => onReorder(skill.id, nextStep.id, 'down')}
              className="text-[9px] text-purple-400 hover:text-purple-600 font-bold flex items-center gap-0.5 transition-colors">
              <ArrowDown size={10} strokeWidth={2.5} /> Repousser
            </button>
          )}
        </div>
        <button type="button" onClick={() => onToggle(skill.id, nextStep.id)} aria-pressed={false}
          className="w-full flex items-start gap-3 text-left group/next">
          <div className="mt-0.5 w-5 h-5 rounded-full border-2 border-purple-300 dark:border-purple-600 bg-white dark:bg-slate-900 flex items-center justify-center shrink-0 group-hover/next:border-purple-500 group-hover/next:scale-110 group-hover/next:shadow-[0_0_10px_rgba(168,85,247,0.2)] transition-all duration-300">
            <Check size={11} strokeWidth={3} className="text-purple-500 opacity-0 group-hover/next:opacity-100 transition-opacity" />
          </div>
          <span className="text-sm font-bold text-slate-800 dark:text-slate-200 leading-tight flex-1">{nextStep.label}</span>
          <span className="shrink-0 text-[9px] font-black text-purple-600 dark:text-purple-400 bg-purple-100 dark:bg-purple-900/60 px-1.5 py-0.5 rounded">+{nextStep.xp}XP</span>
        </button>
        <ResourcesList
          resources={nextStep.resources}
          onAdd={r => onAddResource(skill.id, nextStep.id, r)}
          onRemove={id => onRemoveResource(skill.id, nextStep.id, id)}
          maxResources={maxResources}
        />
      </div>

      {/* À venir */}
      {remaining.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest px-1">
            À venir · {remaining.length} étape{remaining.length > 1 ? 's' : ''}
          </p>
          {remaining.map((sub, i) => (
            <div key={sub.id} className="bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-xl p-3 group/item transition-colors">
              <div className="flex items-start gap-2">
                <GripVertical size={14} className="text-slate-300 opacity-0 group-hover/item:opacity-100 cursor-grab mt-1 shrink-0 transition-opacity" />
                <span className="text-[9px] font-black text-slate-400 bg-slate-100 dark:bg-slate-900 rounded w-5 h-5 flex items-center justify-center shrink-0 mt-0.5">{i + 2}</span>
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300 flex-1 leading-relaxed">{sub.label}</span>
                <span className="text-[9px] font-bold text-slate-400 shrink-0 mr-1">+{sub.xp}XP</span>
                <ReorderButtons
                  onUp={() => onReorder(skill.id, sub.id, 'up')}
                  onDown={() => onReorder(skill.id, sub.id, 'down')}
                  disableUp={i === 0}
                  disableDown={i === remaining.length - 1}
                />
              </div>
              <ResourcesList
                resources={sub.resources}
                onAdd={r => onAddResource(skill.id, sub.id, r)}
                onRemove={id => onRemoveResource(skill.id, sub.id, id)}
                maxResources={maxResources}
              />
            </div>
          ))}
        </div>
      )}

      {done.length > 0 && (
        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest px-1 pt-1">
          ✓ {done.length} étape{done.length > 1 ? 's' : ''} complète{done.length > 1 ? 's' : ''}
        </p>
      )}
    </div>
  );
};

export default RoadmapView;
import React, { useState, useMemo } from 'react';
import { Trophy, Check, Trash2, Plus, Map, List, ChevronRight, GripVertical } from 'lucide-react';
import RoadmapView from './RoadmapView';
import ResourcesList from './ResourcesList';
import ReorderButtons from './ReorderButtons';

const SkillCard = ({
  skill, getIcon, onDelete, onToggleSubSkill,
  onAddSubSkill, onAddSubSkillResource, onRemoveSubSkillResource,
  onReorderSubSkill, maxSubSkills, maxResources,
  view, onViewChange 
}) => {
  const [isAdding,    setIsAdding]    = useState(false);
  const [newSubLabel, setNewSubLabel] = useState('');

  const handleAdd = () => {
    if (!newSubLabel.trim()) return;
    onAddSubSkill(skill.id, newSubLabel.trim());
    setNewSubLabel(''); setIsAdding(false);
  };

  const xpPercent = skill.targetXp > 0 ? Math.min(100, (skill.currentXp / skill.targetXp) * 100) : 0;
  const doneCount = useMemo(() => skill.subSkills.filter(s => s.done).length, [skill.subSkills]);
  const nextLabel = useMemo(() => skill.subSkills.find(s => !s.done)?.label ?? null, [skill.subSkills]);
  const subCount  = skill.subSkills.length;
  const atLimit   = maxSubSkills && subCount >= maxSubSkills;

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-800 overflow-hidden flex flex-col h-[500px] hover:shadow-lg dark:hover:border-slate-700 transition-all duration-300 animate-in fade-in slide-in-from-bottom-4">

      {/* HEADER */}
      <div className={`p-6 ${skill.color} text-white relative overflow-hidden shrink-0`}>
        <div className="absolute top-0 right-0 p-4 opacity-10 transform translate-x-2 -translate-y-2 rotate-12 pointer-events-none">
          <Trophy size={100} />
        </div>
        <div className="flex justify-between items-start relative z-10">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/20 backdrop-blur-sm rounded-xl shadow-inner border border-white/10">
              {getIcon(skill.icon)}
            </div>
            <div>
              <h3 className="font-bold text-lg leading-tight">{skill.title}</h3>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-[10px] font-bold bg-black/30 px-2 py-0.5 rounded text-white/90 uppercase tracking-wide">Niveau {skill.level}</span>
                <span className="text-[10px] text-white/80">{doneCount}/{subCount} acquis</span>
              </div>
              {nextLabel && view === 'list' && (
                <div className="mt-1.5 flex items-center gap-1 text-white/70">
                  <ChevronRight size={10} strokeWidth={2.5} />
                  <span className="text-[10px] truncate max-w-[160px]">{nextLabel}</span>
                </div>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1">
            <div className="flex bg-black/20 rounded-lg p-0.5 mr-1">
              {[['list', List, 'Vue liste'], ['roadmap', Map, 'Vue roadmap']].map(([v, Icon, label]) => (
                <button key={v} type="button" onClick={() => onViewChange(skill.id, v)} title={label} aria-label={label}
                  className={`p-1.5 rounded-md transition-colors ${view === v ? 'bg-white/30 text-white' : 'text-white/50 hover:text-white/80'}`}>
                  <Icon size={13} strokeWidth={2.5} />
                </button>
              ))}
            </div>
            <button type="button" onClick={() => onDelete(skill.id)} aria-label={`Supprimer ${skill.title}`}
              className="text-white/40 hover:text-red-300 dark:hover:text-red-400 transition-colors p-1 hover:bg-white/10 rounded">
              <Trash2 size={16} />
            </button>
          </div>
        </div>
        <div className="mt-6 relative z-10">
          <div className="flex justify-between text-[10px] font-bold mb-1.5 opacity-90 uppercase tracking-widest">
            <span>{skill.currentXp} XP</span><span>{skill.targetXp} XP</span>
          </div>
          <div className="h-2 w-full bg-black/20 rounded-full overflow-hidden backdrop-blur-sm">
            <div className="h-full bg-white shadow-[0_0_12px_rgba(255,255,255,0.8)] transition-all duration-1000 ease-out" style={{ width: `${xpPercent}%` }} />
          </div>
        </div>
      </div>

      {/* CORPS */}
      <div className="flex-1 bg-slate-50/50 dark:bg-slate-900/50 flex flex-col overflow-hidden transition-colors">

        {/* VUE LISTE */}
        {view === 'list' && (
          <div className="p-4 overflow-y-auto space-y-2 flex-1 custom-scrollbar">
            {skill.subSkills.map((sub, idx) => (
              <div key={sub.id} className="group/item">
                <div className={`flex items-start justify-between p-3 rounded-xl border transition-all select-none ${
                  sub.done
                    ? 'bg-slate-50 dark:bg-slate-800/30 border-transparent opacity-50'
                    : 'bg-white dark:bg-slate-800 border-slate-100 dark:border-slate-700 hover:border-purple-300 dark:hover:border-purple-500 hover:shadow-sm'
                }`}>
                  <div className="flex items-center gap-2 mt-0.5 shrink-0 opacity-0 group-hover/item:opacity-100 transition-opacity">
                     <GripVertical size={14} className="text-slate-300 dark:text-slate-600 cursor-grab" />
                  </div>
                  
                  <button type="button" onClick={() => onToggleSubSkill(skill.id, sub.id)}
                    aria-pressed={sub.done} className="flex items-start gap-3 text-left flex-1 min-w-0">
                    <div className={`mt-0 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all duration-300 shrink-0 ${
                      sub.done
                        ? 'bg-purple-500 border-purple-500 text-white shadow-[0_0_10px_rgba(168,85,247,0.4)] scale-110'
                        : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 group-hover/item:border-purple-400'
                    }`}>
                      {sub.done && <Check size={12} strokeWidth={3} className="animate-in zoom-in duration-200" />}
                    </div>
                    <span className={`text-xs font-medium leading-relaxed mt-0.5 ${
                      sub.done ? 'text-slate-500 line-through' : 'text-slate-700 dark:text-slate-300'
                    }`}>{sub.label}</span>
                  </button>
                  <div className="flex items-center gap-1 shrink-0 ml-2 mt-0.5">
                    <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded transition-colors ${
                      sub.done ? 'bg-slate-200 dark:bg-slate-700/50 text-slate-500' : 'bg-slate-100 dark:bg-slate-700 text-slate-400'
                    }`}>+{sub.xp}XP</span>
                    {!sub.done && (
                      <ReorderButtons
                        onUp={()   => onReorderSubSkill(skill.id, sub.id, 'up')}
                        onDown={()  => onReorderSubSkill(skill.id, sub.id, 'down')}
                        disableUp={idx === 0}
                        disableDown={idx === subCount - 1}
                      />
                    )}
                  </div>
                </div>
                {!sub.done && (
                  <div className="px-3 pb-1">
                    <ResourcesList mode="compact" resources={sub.resources ?? []} onAdd={() => {}} onRemove={() => {}} />
                  </div>
                )}
              </div>
            ))}
            {subCount === 0 && (
              <div className="text-center py-6">
                <p className="text-xs text-slate-400 italic">Aucune étape listée.</p>
              </div>
            )}
          </div>
        )}

        {/* VUE ROADMAP */}
        {view === 'roadmap' && (
          <div className="p-4 overflow-y-auto flex-1">
            <RoadmapView
              skill={skill}
              onToggle={onToggleSubSkill}
              onAddResource={onAddSubSkillResource}
              onRemoveResource={onRemoveSubSkillResource}
              onReorder={onReorderSubSkill}
              maxResources={maxResources}
            />
          </div>
        )}

        {/* AJOUT */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 transition-colors shrink-0">
          {isAdding ? (
            <div className="animate-in slide-in-from-bottom-2">
              <input type="text" placeholder="Ajouter une étape..." autoFocus value={newSubLabel}
                className="w-full p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white rounded-lg text-sm mb-2 focus:outline-none focus:border-purple-400 dark:focus:border-purple-500 placeholder:text-slate-400 transition-colors"
                onChange={e => setNewSubLabel(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter')  { e.preventDefault(); handleAdd(); }
                  if (e.key === 'Escape') { setIsAdding(false); setNewSubLabel(''); }
                }}
              />
              <div className="flex gap-2">
                <button type="button" onClick={handleAdd}
                  className="flex-1 bg-purple-600 text-white rounded-lg text-xs font-bold py-2 hover:bg-purple-700 transition-colors">
                  Valider
                </button>
                <button type="button" onClick={() => { setIsAdding(false); setNewSubLabel(''); }}
                  className="px-3 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-lg text-xs font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
                  Annuler
                </button>
              </div>
            </div>
          ) : (
            <button type="button" onClick={() => setIsAdding(true)} disabled={atLimit}
              title={atLimit ? `Limite atteinte (${maxSubSkills} étapes max)` : undefined}
              className="w-full py-2 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-xl text-slate-400 dark:text-slate-500 text-xs font-bold hover:border-purple-400 dark:hover:border-purple-500 hover:text-purple-600 dark:hover:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-900/20 transition-all flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-slate-200 disabled:hover:bg-transparent">
              <Plus size={14} />
              {atLimit ? `Limite atteinte (${maxSubSkills})` : 'Ajouter une étape'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default SkillCard;
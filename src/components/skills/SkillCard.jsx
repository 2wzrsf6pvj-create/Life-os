import React, { useState, useMemo } from 'react';
import { Trophy, Check, Trash2, Plus, Circle, Zap, Flame, Target } from 'lucide-react';
import ResourcesList from '../shared/ResourcesList';
import LinkedHabitsModal from '../shared/LinkedHabitsModal';
import CreateInDisciplineModal from '../shared/CreateInDisciplineModal';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { STATUS as FACET_STATUS } from '../../lib/skillFacets';

// ─────────────────────────────────────────────────────────────────────────────
// Indicateur visuel tri-state — non-abordé / en-cours / acquis
// Single-click → cycle au statut suivant (géré par le parent via onCycleStatus)
// ─────────────────────────────────────────────────────────────────────────────
const FacetStatusIcon = ({ status }) => {
  if (status === FACET_STATUS.MASTERED) {
    return (
      <div className="w-5 h-5 rounded-full bg-purple-500 border-2 border-purple-500 text-white shadow-[0_0_10px_rgba(168,85,247,0.4)] flex items-center justify-center">
        <Check size={12} strokeWidth={3} className="animate-in zoom-in duration-200" />
      </div>
    );
  }
  if (status === FACET_STATUS.IN_PROGRESS) {
    return (
      <div className="w-5 h-5 rounded-full border-2 border-amber-400 bg-amber-50 dark:bg-amber-900/30 flex items-center justify-center">
        <div className="w-2 h-2 rounded-full bg-amber-400 animate-in zoom-in duration-200" />
      </div>
    );
  }
  // Non-abordé (défaut)
  return (
    <div className="w-5 h-5 rounded-full border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 group-hover/item:border-purple-400" />
  );
};

// Libellé court affiché sous l'XP pour clarifier l'état en cours
const STATUS_LABEL = {
  [FACET_STATUS.UNTOUCHED]:  null,
  [FACET_STATUS.IN_PROGRESS]: 'En cours',
  [FACET_STATUS.MASTERED]:   'Acquis',
};

const SkillCard = ({
  skill, getIcon, onDelete, onCycleFacetStatus,
  onAddSubSkill, onAddSubSkillResource, onRemoveSubSkillResource,
  onSetFacetLinkedHabits,
  maxSubSkills, maxResources,
}) => {
  const [isAdding,    setIsAdding]    = useState(false);
  const [newSubLabel, setNewSubLabel] = useState('');
  const [linkModal,   setLinkModal]   = useState(null); // { facetId, label, linkedIds[] }
  const [createModal, setCreateModal] = useState(null); // { facetId, label }

  // Lecture directe des habitudes pour afficher les badges streak par facette
  const [habits] = useLocalStorage('life_os_habits_v5', []);
  const habitsById = useMemo(() => {
    const map = new Map();
    habits.forEach((h) => { map.set(String(h.id), h); map.set(h.id, h); });
    return map;
  }, [habits]);

  const handleAdd = () => {
    if (!newSubLabel.trim()) return;
    onAddSubSkill(skill.id, newSubLabel.trim());
    setNewSubLabel(''); setIsAdding(false);
  };

  const xpPercent = skill.targetXp > 0 ? Math.min(100, (skill.currentXp / skill.targetXp) * 100) : 0;
  const masteredCount = useMemo(
    () => skill.subSkills.filter(s => s.status === FACET_STATUS.MASTERED).length,
    [skill.subSkills],
  );
  const inProgressCount = useMemo(
    () => skill.subSkills.filter(s => s.status === FACET_STATUS.IN_PROGRESS).length,
    [skill.subSkills],
  );
  const facetCount = skill.subSkills.length;
  const atLimit    = maxSubSkills && facetCount >= maxSubSkills;

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-800 overflow-hidden flex flex-col min-h-[400px] max-h-[600px] hover:shadow-lg dark:hover:border-slate-700 transition-all duration-300 animate-in fade-in slide-in-from-bottom-4">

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
              <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                <span className="text-[10px] font-bold bg-black/30 px-2 py-0.5 rounded text-white/90 uppercase tracking-wide">
                  Niveau {skill.level}
                </span>
                <span className="text-[10px] text-white/80">
                  {masteredCount}/{facetCount} {masteredCount === 1 ? 'acquise' : 'acquises'}
                </span>
                {inProgressCount > 0 && (
                  <span className="text-[10px] text-amber-200 flex items-center gap-0.5">
                    <Circle size={6} strokeWidth={3} fill="currentColor" />
                    {inProgressCount} en cours
                  </span>
                )}
              </div>
            </div>
          </div>
          <button type="button" onClick={() => onDelete(skill.id)} aria-label={`Supprimer ${skill.title}`}
            className="text-white/40 hover:text-red-300 dark:hover:text-red-400 transition-colors p-1 hover:bg-white/10 rounded">
            <Trash2 size={16} />
          </button>
        </div>
        <div className="mt-6 relative z-10">
          <div className="flex justify-between text-[10px] font-bold mb-1.5 opacity-90 uppercase tracking-widest">
            <span>{skill.currentXp} XP</span><span>{skill.targetXp} XP</span>
          </div>
          <div className="h-2 w-full bg-white/20 rounded-full overflow-hidden backdrop-blur-sm">
            <div className="h-full bg-white shadow-[0_0_12px_rgba(255,255,255,0.8)] transition-all duration-500 ease-out" style={{ width: `${xpPercent}%` }} />
          </div>
        </div>
      </div>

      {/* CORPS — liste de facettes (pas d'ordre, chacune indépendante) */}
      <div className="flex-1 bg-slate-50/50 dark:bg-slate-900/50 flex flex-col overflow-hidden transition-colors">

        <div className="p-4 overflow-y-auto space-y-2 flex-1 custom-scrollbar">
          {skill.subSkills.map((facet) => {
            const status = facet.status ?? FACET_STATUS.UNTOUCHED;
            const isMastered   = status === FACET_STATUS.MASTERED;
            const isInProgress = status === FACET_STATUS.IN_PROGRESS;
            const statusLabel  = STATUS_LABEL[status];

            return (
              <div key={facet.id} className="group/item">
                <div className={`flex items-start justify-between p-3 rounded-xl border transition-all select-none ${
                  isMastered
                    ? 'bg-slate-50 dark:bg-slate-800/30 border-transparent opacity-60'
                    : isInProgress
                      ? 'bg-amber-50/40 dark:bg-amber-900/10 border-amber-200/60 dark:border-amber-800/40'
                      : 'bg-white dark:bg-slate-800 border-slate-100 dark:border-slate-700 hover:border-purple-300 dark:hover:border-purple-500 hover:shadow-sm'
                }`}>
                  <button
                    type="button"
                    onClick={() => onCycleFacetStatus(skill.id, facet.id)}
                    aria-label={`Changer le statut de ${facet.label}`}
                    title="Cycle : non abordé → en cours → acquis"
                    className="flex items-start gap-3 text-left flex-1 min-w-0"
                  >
                    <div className="mt-0 shrink-0">
                      <FacetStatusIcon status={status} />
                    </div>
                    <span className={`text-xs font-medium leading-relaxed mt-0.5 ${
                      isMastered ? 'text-slate-500 line-through' : 'text-slate-700 dark:text-slate-300'
                    }`}>
                      {facet.label}
                    </span>
                  </button>
                  <div className="flex items-center gap-1 shrink-0 ml-2 mt-0.5">
                    {statusLabel && (
                      <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wide ${
                        isMastered
                          ? 'bg-purple-100 dark:bg-purple-900/40 text-purple-600 dark:text-purple-300'
                          : 'bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-300'
                      }`}>
                        {statusLabel}
                      </span>
                    )}
                    {(() => {
                      const linked = facet.linkedHabitIds ?? [];
                      if (linked.length === 0) return null;
                      // Meilleur streak parmi les habits liées (feedback narratif)
                      const bestStreak = linked.reduce((max, id) => {
                        const h = habitsById.get(String(id)) ?? habitsById.get(id);
                        return Math.max(max, h?.streak ?? 0);
                      }, 0);
                      const linkedLabels = linked
                        .map((id) => habitsById.get(String(id))?.label ?? habitsById.get(id)?.label)
                        .filter(Boolean)
                        .join(' · ');
                      return (
                        <span
                          className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-orange-100 dark:bg-orange-900/40 text-orange-600 dark:text-orange-400 flex items-center gap-0.5"
                          title={linkedLabels}
                        >
                          {bestStreak > 0
                            ? <><Flame size={9} strokeWidth={2.5} /> {bestStreak}j</>
                            : <><Zap size={9} strokeWidth={2.5} /> {linked.length}</>}
                        </span>
                      );
                    })()}
                    <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded transition-colors ${
                      isMastered
                        ? 'bg-slate-200 dark:bg-slate-700/50 text-slate-500'
                        : 'bg-slate-100 dark:bg-slate-700 text-slate-400'
                    }`}>
                      +{facet.xp}XP
                    </span>
                    <button
                      type="button"
                      onClick={() => setCreateModal({ facetId: facet.id, label: facet.label })}
                      title="Créer une habitude ou un objectif dans Discipline"
                      className="opacity-0 group-hover/item:opacity-100 transition-opacity p-1 rounded text-slate-400 hover:text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-900/20"
                    >
                      <Target size={11} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setLinkModal({
                        facetId: facet.id,
                        label: facet.label,
                        linkedIds: facet.linkedHabitIds ?? [],
                      })}
                      title={
                        (facet.linkedHabitIds ?? []).length > 0
                          ? 'Modifier les habitudes liées'
                          : 'Lier à une habitude de Discipline'
                      }
                      className="opacity-0 group-hover/item:opacity-100 transition-opacity p-1 rounded text-slate-400 hover:text-orange-500 hover:bg-orange-50 dark:hover:bg-orange-900/20"
                    >
                      <Zap size={11} />
                    </button>
                  </div>
                </div>
                {!isMastered && (
                  <div className="px-3 pb-1">
                    <ResourcesList
                      mode="compact"
                      accent="purple"
                      resources={facet.resources ?? []}
                      onAdd={(res) => onAddSubSkillResource(skill.id, facet.id, res)}
                      onRemove={(resId) => onRemoveSubSkillResource(skill.id, facet.id, resId)}
                      maxResources={maxResources}
                    />
                  </div>
                )}
              </div>
            );
          })}
          {facetCount === 0 && (
            <div className="text-center py-6">
              <p className="text-xs text-slate-400 italic">Aucune facette listée.</p>
            </div>
          )}
        </div>

        {/* AJOUT */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 transition-colors shrink-0">
          {isAdding ? (
            <div className="animate-in slide-in-from-bottom-2">
              <input type="text" placeholder="Ajouter une facette..." autoFocus value={newSubLabel}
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
              title={atLimit ? `Limite atteinte (${maxSubSkills} facettes max)` : undefined}
              className="w-full py-2 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-xl text-slate-400 dark:text-slate-500 text-xs font-bold hover:border-purple-400 dark:hover:border-purple-500 hover:text-purple-600 dark:hover:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-900/20 transition-all flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-slate-200 disabled:hover:bg-transparent">
              <Plus size={14} />
              {atLimit ? `Limite atteinte (${maxSubSkills})` : 'Ajouter une facette'}
            </button>
          )}
        </div>
      </div>

      <LinkedHabitsModal
        isOpen={!!linkModal}
        onClose={() => setLinkModal(null)}
        selectedHabitIds={linkModal?.linkedIds ?? []}
        itemLabel={linkModal?.label ?? ''}
        accent="purple"
        onSave={(ids) => {
          if (linkModal) onSetFacetLinkedHabits(skill.id, linkModal.facetId, ids);
        }}
      />

      <CreateInDisciplineModal
        isOpen={!!createModal}
        onClose={() => setCreateModal(null)}
        itemLabel={createModal?.label ?? ''}
        accent="purple"
        onHabitCreated={(habitId) => {
          // Auto-link : la nouvelle habit est liée à la facette d'origine
          if (!createModal) return;
          const facet = skill.subSkills.find((s) => s.id === createModal.facetId);
          const existing = facet?.linkedHabitIds ?? [];
          onSetFacetLinkedHabits(skill.id, createModal.facetId, [...existing, String(habitId)]);
        }}
        // onGoalCreated : pas de linkedGoalIds pour l'instant — l'objectif
        // apparaît dans Discipline, l'utilisateur peut le voir de là-bas.
      />
    </div>
  );
};

export default SkillCard;

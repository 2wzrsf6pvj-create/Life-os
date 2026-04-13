import React, { useState, useMemo, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { getIcon, ICONS } from '../../utils/icons';
import { ConfirmModal } from '../ui/ConfirmModal';
import StrategicGoalForm from './StrategicGoalForm';

const {
  Trophy, Trash2, Check, Edit2, CalendarClock, Quote,
  BarChart2, Target, RefreshCw, Settings2, Archive,
  ChevronDown, ChevronUp, CheckSquare, Square, Zap,
} = ICONS;

// ─── Helpers ─────────────────────────────────────────────────────────────────

export const getDaysRemaining = (deadlineStr) => {
  if (!deadlineStr) return null;
  const [y, m, d] = deadlineStr.split('-').map(Number);
  const deadline = new Date(y, m - 1, d);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const days = Math.ceil((deadline - today) / 86400000);
  if (days < 0) return 'Échéance dépassée';
  if (days === 0) return "C'est aujourd'hui !";
  return `${days} jours restants`;
};

// ─── Migration ────────────────────────────────────────────────────────────────

export const migrateGoal = (goal) => {
  if (['metric', 'project', 'system'].includes(goal.type)) return goal;
  const isNumeric = goal.type === 'numeric' || (!goal.type);
  return {
    ...goal,
    type:    isNumeric ? 'metric' : 'project',
    anchor:  goal.motivation || goal.anchor || '',
    iconKey: goal.iconName   || goal.iconKey || 'target',
    metric: isNumeric ? {
      startValue:  goal.start   ?? 0,
      current:     goal.current ?? goal.start ?? 0,
      targetValue: goal.target  ?? 0,
      unit:        goal.unit    || '€',
      deadline:    goal.deadline || '',
    } : undefined,
    project: !isNumeric ? {
      deadline:   goal.deadline || '',
      milestones: [],
    } : undefined,
    system: undefined,
  };
};

// ─── computePercent ───────────────────────────────────────────────────────────

export const computePercent = (goal) => {
  if (goal.type === 'metric') {
    const start  = goal.metric?.startValue  ?? 0;
    const target = goal.metric?.targetValue ?? 0;
    const curr   = goal.metric?.current     ?? 0;
    if (start > target) {
      const total = start - target;
      if (total === 0) return 100;
      return Math.max(0, Math.min(100, ((start - curr) / total) * 100));
    }
    const total = target - start;
    if (total === 0) return 100;
    return Math.max(0, Math.min(100, ((curr - start) / total) * 100));
  }
  if (goal.type === 'project') {
    const milestones = goal.project?.milestones ?? [];
    if (!milestones.length) return 0;
    return Math.round((milestones.filter(m => m.completed).length / milestones.length) * 100);
  }
  return 0;
};

// ─── formDataToGoal / goalToFormData ─────────────────────────────────────────

export const formDataToGoal = (data, existingGoal = null) => {
  const base = {
    id:            existingGoal?.id ?? Date.now(),
    type:          data.type,
    label:         data.label,
    anchor:        data.anchor,
    iconKey:       data.iconKey,
    archived:      existingGoal?.archived      ?? false,
    archiveReason: existingGoal?.archiveReason ?? null,
  };
  if (data.type === 'metric') {
    const start  = typeof data.metric.startValue  === 'number' ? data.metric.startValue  : 0;
    const target = typeof data.metric.targetValue === 'number' ? data.metric.targetValue : 0;
    const hasCurrentEdit = typeof data.metric.currentValue === 'number';
    const rawCurrent = hasCurrentEdit
      ? data.metric.currentValue
      : (existingGoal?.metric?.current ?? start);
    const lo = Math.min(start, target);
    const hi = Math.max(start, target);
    const current = Math.min(Math.max(rawCurrent, lo), hi);
    return { ...base, metric: { startValue: start, current, targetValue: target, unit: data.metric.unit, deadline: data.metric.deadline } };
  }
  if (data.type === 'project') {
    return { ...base, project: { deadline: data.project.deadline, milestones: existingGoal?.project?.milestones ?? data.project.milestones } };
  }
  return { ...base, system: { frequency: data.system.frequency, timesPerPeriod: data.system.timesPerPeriod } };
};

export const goalToFormData = (goal) => ({
  label:   goal.label   || '',
  anchor:  goal.anchor  || '',
  iconKey: goal.iconKey || 'target',
  type:    goal.type,
  metric: {
    startValue:   goal.metric?.startValue  != null ? goal.metric.startValue  : '',
    currentValue: goal.metric?.current     != null ? goal.metric.current     : '',
    targetValue:  goal.metric?.targetValue != null ? goal.metric.targetValue : '',
    unit:         goal.metric?.unit        ?? '€',
    deadline:     goal.metric?.deadline    ?? '',
  },
  project: {
    deadline:   goal.project?.deadline   ?? '',
    milestones: goal.project?.milestones ?? [],
  },
  system: {
    frequency:      goal.system?.frequency      ?? 'weekly',
    timesPerPeriod: goal.system?.timesPerPeriod ?? 3,
  },
});

// ─── Badge type ───────────────────────────────────────────────────────────────

const TYPE_META = {
  metric:  { Icon: BarChart2, label: 'Métrique',  color: 'text-indigo-500 dark:text-indigo-400',   bg: 'bg-indigo-50 dark:bg-indigo-900/20'   },
  project: { Icon: Target,    label: 'Projet',     color: 'text-amber-600 dark:text-amber-400',     bg: 'bg-amber-50 dark:bg-amber-900/20'     },
  system:  { Icon: RefreshCw, label: 'Système',    color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-900/20' },
  numeric: { Icon: BarChart2, label: 'Métrique',  color: 'text-indigo-500 dark:text-indigo-400',   bg: 'bg-indigo-50 dark:bg-indigo-900/20'   },
  binary:  { Icon: Target,    label: 'Projet',     color: 'text-amber-600 dark:text-amber-400',     bg: 'bg-amber-50 dark:bg-amber-900/20'     },
};

const FREQ_LABEL = { daily: 'par jour', weekly: 'par semaine', monthly: 'par mois' };

// ─── GoalCard ─────────────────────────────────────────────────────────────────

const GoalCard = ({
  goal, isArchivedView,
  editingScoreId, editScoreValue, setEditScoreValue,
  onEdit, onDelete, onArchive,
  onStartScoreEditing, onSaveScoreEdit, onScoreKeyDown,
  onToggleMilestone, onViewAll,
}) => {
  const percent     = computePercent(goal);
  const typeMeta    = TYPE_META[goal.type] ?? TYPE_META.metric;

  const deadline      = goal.type === 'metric' ? goal.metric?.deadline : goal.type === 'project' ? goal.project?.deadline : null;
  const daysRemaining = getDaysRemaining(deadline);

  const milestones    = goal.project?.milestones ?? [];
  const doneCount     = milestones.filter(m => m.completed).length;
  const allDone       = milestones.length > 0 && doneCount === milestones.length;
  const projectDone   = goal.type === 'project' && allDone;
  const effectiveDone = (goal.type === 'metric' && percent >= 100) || projectDone;

  return (
    <div className={`group relative transition-all duration-500 fill-mode-both ${
      isArchivedView ? 'opacity-70 hover:opacity-100 grayscale hover:grayscale-0' : 'animate-in fade-in slide-in-from-bottom-4'
    }`}>

      {!isArchivedView && (
        <div className="absolute -top-2 -right-2 flex gap-1.5 opacity-0 group-hover:opacity-100 transition-all z-20">
          <button type="button" onClick={() => onEdit(goal)} aria-label="Modifier l'objectif"
            className="cursor-pointer p-1.5 bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-lg text-slate-400 dark:text-slate-500 hover:text-indigo-500 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 shadow-sm transition-colors duration-200">
            <Settings2 size={14} strokeWidth={1.5} />
          </button>
          <button type="button" onClick={() => onDelete(goal.id)} aria-label="Supprimer l'objectif"
            className="cursor-pointer p-1.5 bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-lg text-slate-400 dark:text-slate-500 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 shadow-sm transition-colors duration-200">
            <Trash2 size={14} strokeWidth={1.5} />
          </button>
        </div>
      )}

      <div className="flex items-start gap-4 mb-3">
        <div className={`p-3 rounded-2xl shrink-0 transition-all duration-300 shadow-sm mt-1 ${
          effectiveDone
            ? 'bg-indigo-600 dark:bg-indigo-500 text-white shadow-indigo-200 dark:shadow-indigo-900/40'
            : `${typeMeta.bg} border border-slate-100 dark:border-slate-700 ${typeMeta.color} group-hover:scale-105`
        }`}>
          {effectiveDone ? <Check size={20} strokeWidth={2} /> : getIcon(goal.iconKey || goal.iconName)}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex justify-between items-start mb-1">
            <div className="min-w-0 flex-1 pr-2">
              <div className={`inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-widest mb-1 ${typeMeta.color}`}>
                <typeMeta.Icon size={10} strokeWidth={2} aria-hidden="true" />
                {typeMeta.label}
              </div>
              <div className={`text-sm font-bold truncate leading-tight transition-colors duration-300 ${
                isArchivedView ? 'text-slate-500 dark:text-slate-400' : 'text-slate-900 dark:text-slate-100'
              }`}>{goal.label}</div>
              {daysRemaining && !effectiveDone && !isArchivedView && (
                <div className="flex items-center gap-1 text-[10px] font-bold text-orange-500 dark:text-orange-400 mt-0.5 opacity-80">
                  <CalendarClock size={12} strokeWidth={1.5} aria-hidden="true" /> {daysRemaining}
                </div>
              )}
            </div>
            {(goal.type === 'metric' || goal.type === 'project' || goal.type === 'numeric' || goal.type === 'binary') && (
              <div className={`text-sm font-black shrink-0 transition-colors duration-300 ${
                effectiveDone ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-700 dark:text-slate-300'
              }`}>
                {goal.type !== 'system' ? `${Math.round(percent)}%` : ''}
              </div>
            )}
          </div>

          <div className="mt-1">
            {isArchivedView ? (
              <span className={`text-[10px] font-bold uppercase tracking-widest ${
                goal.archiveReason === 'victory' ? 'text-amber-500 dark:text-amber-400' : 'text-slate-400 dark:text-slate-500'
              }`}>
                {goal.archiveReason === 'victory' ? '🏆 Victoire' : 'Abandonné'}
              </span>

            ) : goal.type === 'system' ? (
              <div className="flex items-center gap-1.5 flex-wrap">
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200/60 dark:border-emerald-800/40">
                  <Zap size={10} strokeWidth={2} className="text-emerald-500 dark:text-emerald-400" aria-hidden="true" />
                  <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                    {goal.system?.timesPerPeriod}× {FREQ_LABEL[goal.system?.frequency] ?? 'par semaine'}
                  </span>
                </div>
                {onViewAll ? (
                  <button type="button" onClick={onViewAll}
                    className="cursor-pointer text-[10px] font-bold text-indigo-500 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-200 transition-colors duration-150">
                    Voir dans Systèmes →
                  </button>
                ) : (
                  <span className="text-[10px] text-slate-400 dark:text-slate-500">· suivi via Habitudes</span>
                )}
              </div>

            ) : goal.type === 'metric' || goal.type === 'numeric' ? (
              editingScoreId === goal.id ? (
                <div className="flex items-center gap-2 animate-in fade-in zoom-in-95">
                  <input autoFocus type="number"
                    className="w-24 px-2 py-1 bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-200 dark:border-indigo-700 rounded text-sm font-bold text-indigo-900 dark:text-indigo-100 outline-none transition-colors duration-200"
                    value={editScoreValue}
                    onChange={e => setEditScoreValue(e.target.value)}
                    onKeyDown={e => onScoreKeyDown(e, goal.id)}
                    onBlur={() => onSaveScoreEdit(goal.id)}
                  />
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">{goal.metric?.unit || goal.unit}</span>
                </div>
              ) : (
                <div className="flex items-center gap-2 group/edit cursor-pointer" onClick={() => onStartScoreEditing(goal)}>
                  <div className="text-sm font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 transition-colors group-hover/edit:text-indigo-600 dark:group-hover/edit:text-indigo-400">
                    {goal.metric?.current ?? goal.current ?? 0}
                    <span className="text-slate-400 dark:text-slate-500 text-[10px] font-medium uppercase mt-0.5">
                      / {goal.metric?.targetValue ?? goal.target ?? 0} {goal.metric?.unit || goal.unit}
                    </span>
                  </div>
                  <div className="opacity-0 group-hover/edit:opacity-100 transition-opacity text-indigo-400 bg-indigo-50 dark:bg-indigo-900/20 p-1 rounded-md">
                    <Edit2 size={12} strokeWidth={2} />
                  </div>
                </div>
              )

            ) : (
              milestones.length > 0 ? (
                <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                  {doneCount}/{milestones.length} étapes
                </span>
              ) : (
                <span className="text-[10px] text-slate-400 dark:text-slate-500 italic">Aucune étape définie</span>
              )
            )}
          </div>
        </div>
      </div>

      {goal.type !== 'system' && (
        <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden ml-13 max-w-[calc(100%-3.25rem)] shadow-inner mb-1">
          <div
            className={`h-full rounded-full transition-all duration-1000 ease-out relative ${
              effectiveDone ? 'bg-indigo-600 dark:bg-indigo-500' : 'bg-indigo-400 dark:bg-indigo-500'
            }`}
            style={{ width: `${percent}%` }}
          >
            <div className="absolute top-0 right-0 bottom-0 w-10 bg-linear-to-r from-transparent to-white/30" />
          </div>
        </div>
      )}

      {goal.type === 'project' && milestones.length > 0 && !isArchivedView && (
        <div className="ml-13 mt-3 space-y-1.5">
          {milestones.map(m => (
            <button key={m.id} type="button" onClick={() => onToggleMilestone(goal.id, m.id)}
              className="cursor-pointer w-full flex items-center gap-2.5 text-left group/ms transition-colors duration-150">
              {m.completed
                ? <CheckSquare size={14} strokeWidth={2} className="text-indigo-500 dark:text-indigo-400 shrink-0" />
                : <Square size={14} strokeWidth={1.5} className="text-slate-300 dark:text-slate-600 group-hover/ms:text-slate-400 shrink-0" />}
              <span className={`text-xs font-medium transition-colors duration-150 ${
                m.completed
                  ? 'line-through text-slate-400 dark:text-slate-600'
                  : 'text-slate-700 dark:text-slate-300 group-hover/ms:text-slate-900 dark:group-hover/ms:text-slate-100'
              }`}>{m.label}</span>
            </button>
          ))}
        </div>
      )}

      {!isArchivedView && (
        <div className="ml-13 mt-3">
          {effectiveDone ? (
            <button type="button" onClick={() => onArchive(goal.id, 'victory')}
              className="cursor-pointer flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800/40 hover:bg-amber-100 dark:hover:bg-amber-900/30 rounded-lg text-xs font-bold transition-colors duration-200">
              <Archive size={12} strokeWidth={2} /> Archiver la victoire
            </button>
          ) : (
            <button type="button" onClick={() => onArchive(goal.id, 'abandoned')}
              className="cursor-pointer flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 dark:bg-slate-800/60 text-slate-400 dark:text-slate-500 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-600 dark:hover:text-slate-300 rounded-lg text-xs font-bold transition-colors duration-200 opacity-0 group-hover:opacity-100">
              <Archive size={12} strokeWidth={2} /> Archiver (abandonner)
            </button>
          )}
        </div>
      )}

      {(goal.anchor || goal.motivation) && !isArchivedView && (
        <p className="ml-13 mt-3 text-[11px] text-slate-500 dark:text-slate-400 font-serif italic flex items-start gap-1.5 leading-snug pl-1 transition-colors duration-300">
          <Quote size={12} strokeWidth={1.5} className="text-indigo-300 dark:text-indigo-600 shrink-0 mt-0.5" />
          {goal.anchor || goal.motivation}
        </p>
      )}
    </div>
  );
};

// ─── GoalsCard ────────────────────────────────────────────────────────────────

const GoalsCard = ({ goals, setGoals, onViewAll, compact = false }) => {
  const navigate = useNavigate();

  const openAddForm = () => navigate('/discipline/objectifs/nouveau');

  const [isFormOpen,     setIsFormOpen]     = useState(false);
  const [editingGoal,    setEditingGoal]    = useState(null);
  const [showArchived,   setShowArchived]   = useState(false);
  const [editingScoreId, setEditingScoreId] = useState(null);
  const [confirmGoalId,  setConfirmGoalId]  = useState(null);
  const [editScoreValue, setEditScoreValue] = useState('');
  // FIX — feedback valeur NaN dans l'édition de score
  const [scoreError,     setScoreError]     = useState(false);

  const openEditForm   = (goal) => { setEditingGoal(goal); setIsFormOpen(true); };
  const handleFormSubmit = (data) => {
    setGoals(goals.map(g => g.id === editingGoal.id ? formDataToGoal(data, editingGoal) : g));
    setIsFormOpen(false);
    setEditingGoal(null);
  };

  const deleteGoal        = (id) => setConfirmGoalId(id);
  const confirmDeleteGoal = () => { setGoals(goals.filter(g => g.id !== confirmGoalId)); setConfirmGoalId(null); };
  const archiveGoal       = (id, reason) => setGoals(goals.map(g => g.id === id ? { ...g, archived: true,  archiveReason: reason } : g));
  const unarchiveGoal     = (id) =>         setGoals(goals.map(g => g.id === id ? { ...g, archived: false, archiveReason: null   } : g));

  const startScoreEditing = (goal) => {
    setEditingScoreId(goal.id);
    setEditScoreValue(goal.metric?.current ?? goal.current ?? 0);
    setScoreError(false);
  };

  // FIX — saveScoreEdit ferme toujours l'édition même si NaN, et affiche un feedback
  const saveScoreEdit = (id) => {
    const val = parseFloat(editScoreValue);
    if (isNaN(val)) {
      setScoreError(true);
      setEditingScoreId(null); // ferme l'édition sans bloquer
      return;
    }
    setScoreError(false);
    setGoals(goals.map(g => {
      if (g.id !== id) return g;
      const mg = migrateGoal(g);
      const lo = Math.min(mg.metric?.startValue ?? 0, mg.metric?.targetValue ?? 0);
      const hi = Math.max(mg.metric?.startValue ?? 0, mg.metric?.targetValue ?? 0);
      const clamped = Math.min(Math.max(val, lo), hi);
      return { ...g, metric: { ...(mg.metric || {}), current: clamped } };
    }));
    setEditingScoreId(null);
  };

  const handleScoreKeyDown = (e, id) => {
    if (e.key === 'Enter')  saveScoreEdit(id);
    if (e.key === 'Escape') { setEditingScoreId(null); setScoreError(false); }
  };

  const toggleMilestone = (goalId, milestoneId) => {
    setGoals(goals.map(g => {
      if (g.id !== goalId) return g;
      return {
        ...g,
        project: {
          ...(g.project ?? {}),
          milestones: (g.project?.milestones ?? []).map(m =>
            m.id === milestoneId ? { ...m, completed: !m.completed } : m
          ),
        },
      };
    }));
  };

  const migratedGoals = useMemo(() => goals.map(migrateGoal), [goals]);
  const activeGoals   = useMemo(() => migratedGoals.filter(g => !g.archived), [migratedGoals]);
  const archivedGoals = useMemo(() => migratedGoals.filter(g =>  g.archived), [migratedGoals]);

  const sharedCardProps = {
    editingScoreId, editScoreValue, setEditScoreValue,
    onEdit:              openEditForm,
    onDelete:            deleteGoal,
    onArchive:           archiveGoal,
    onStartScoreEditing: startScoreEditing,
    onSaveScoreEdit:     saveScoreEdit,
    onScoreKeyDown:      handleScoreKeyDown,
    onToggleMilestone:   toggleMilestone,
    onViewAll,
  };

  return (
    <>
      {confirmGoalId !== null && (
        <ConfirmModal
          message={`"${migrateGoal(goals.find(g => g.id === confirmGoalId) || {}).label}" sera définitivement supprimé.`}
          onConfirm={confirmDeleteGoal}
          onCancel={() => setConfirmGoalId(null)}
        />
      )}

      {isFormOpen && (() => {
        const handleOverlayClose = () => { setIsFormOpen(false); setEditingGoal(null); };
        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="goal-form-title"
            // FIX — z-100 n'est pas une classe Tailwind valide → z-[100]
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/70 dark:bg-black/70 backdrop-blur-md animate-in fade-in duration-200"
            onClick={handleOverlayClose}
            onKeyDown={e => { if (e.key === 'Escape') handleOverlayClose(); }}
          >
            <div
              className="animate-in zoom-in-95 duration-300 w-full max-w-lg"
              onClick={e => e.stopPropagation()}
            >
              <StrategicGoalForm
                mode="edit"
                initialData={editingGoal ? goalToFormData(editingGoal) : undefined}
                onSubmit={handleFormSubmit}
                onCancel={handleOverlayClose}
              />
            </div>
          </div>
        );
      })()}

      <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm rounded-3xl p-6 shadow-sm border border-slate-200/60 dark:border-slate-800/60 relative overflow-hidden transition-colors duration-300">

        {/* FIX — toast score NaN */}
        {scoreError && (
          <div className="mb-4 px-3 py-2 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/40 rounded-xl text-[11px] font-bold text-amber-600 dark:text-amber-400 animate-in fade-in duration-200">
            Valeur invalide — la progression n'a pas été mise à jour.
          </div>
        )}

        <div className="flex items-center justify-between gap-2.5 mb-6">
          <div className="flex items-center gap-2.5">
            <Trophy size={20} strokeWidth={1.5} className="text-slate-900 dark:text-slate-100" aria-hidden="true" />
            <h3 className="font-bold text-slate-800 dark:text-slate-100 transition-colors duration-300">Objectifs Stratégiques</h3>
          </div>
          {compact && onViewAll && (
            <button type="button" onClick={onViewAll}
              className="cursor-pointer text-[10px] font-bold text-indigo-500 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-200 transition-colors duration-150 shrink-0">
              Tout voir →
            </button>
          )}
        </div>

        {compact ? (
          <div className="space-y-2">
            {activeGoals.length === 0 ? (
              <p className="text-xs text-slate-400 dark:text-slate-500 italic text-center py-4">Aucun objectif défini</p>
            ) : (
              activeGoals.map(goal => {
                const pct      = computePercent(goal);
                const typeMeta = TYPE_META[goal.type] ?? TYPE_META.metric;
                return (
                  <div key={goal.id}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-slate-50/60 dark:bg-slate-800/40 border border-slate-200/50 dark:border-slate-700/50 group hover:bg-white dark:hover:bg-slate-800 transition-colors duration-150">
                    <span className={`shrink-0 ${typeMeta.color}`}>
                      <typeMeta.Icon size={13} strokeWidth={2} aria-hidden="true" />
                    </span>
                    <span className="flex-1 text-xs font-semibold text-slate-700 dark:text-slate-200 truncate">{goal.label}</span>
                    {goal.type !== 'system' ? (
                      <div className="flex items-center gap-2 shrink-0">
                        <div className="w-16 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                          <div className={`h-full rounded-full transition-all duration-700 ${pct >= 100 ? 'bg-indigo-600 dark:bg-indigo-400' : 'bg-indigo-400 dark:bg-indigo-500'}`}
                            style={{ width: `${pct}%` }} />
                        </div>
                        <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 w-8 text-right">{Math.round(pct)}%</span>
                      </div>
                    ) : (
                      <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
                        {goal.system?.timesPerPeriod}× / {goal.system?.frequency === 'daily' ? 'j' : goal.system?.frequency === 'monthly' ? 'mois' : 'sem'}
                      </span>
                    )}
                  </div>
                );
              })
            )}
            <button type="button" onClick={openAddForm}
              className="cursor-pointer w-full mt-1 py-2 text-[10px] font-bold text-indigo-500 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 bg-indigo-50/40 dark:bg-indigo-900/10 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 rounded-xl border border-dashed border-indigo-200 dark:border-indigo-800/50 flex items-center justify-center gap-1.5 transition-colors duration-200 active:scale-95">
              <span className="text-base leading-none">+</span> Nouvel objectif
            </button>
          </div>

        ) : (
          <>
            <div className="space-y-8">
              {activeGoals.length === 0 && (
                <div className="text-center py-10 px-4">
                  <div className="w-14 h-14 bg-indigo-50 dark:bg-indigo-900/20 rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <Target size={24} className="text-indigo-400 dark:text-indigo-500" strokeWidth={1.5} />
                  </div>
                  <p className="text-sm font-bold text-slate-600 dark:text-slate-400 mb-1.5">Aucun objectif stratégique</p>
                  <p className="text-xs text-slate-400 dark:text-slate-500 leading-relaxed">
                    Définissez votre première cible pour donner une direction à vos systèmes.
                  </p>
                </div>
              )}
              {activeGoals.map(goal => (
                <GoalCard key={goal.id} goal={goal} isArchivedView={false} {...sharedCardProps} />
              ))}
            </div>

            <button type="button" onClick={openAddForm}
              className="cursor-pointer w-full mt-8 py-3 text-xs font-bold text-indigo-500 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 bg-indigo-50/50 dark:bg-indigo-900/10 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 rounded-xl border border-dashed border-indigo-200 dark:border-indigo-800/50 flex items-center justify-center gap-2 animate-in fade-in duration-300 active:scale-95 group transition-colors duration-200">
              <span className="text-lg leading-none group-hover:rotate-90 transition-transform duration-300 inline-block">+</span>
              Définir un nouvel objectif
            </button>

            {archivedGoals.length > 0 && (
              <div className="mt-12 pt-8 border-t border-slate-200/60 dark:border-slate-700/50 transition-colors duration-300">
                <button type="button" onClick={() => setShowArchived(!showArchived)}
                  className="cursor-pointer flex items-center justify-between w-full text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors duration-200 group">
                  <div className="flex items-center gap-2 text-sm font-bold">
                    <Trophy size={16} strokeWidth={1.5} className="text-amber-500 dark:text-amber-400 group-hover:scale-110 transition-transform" />
                    Victoires Passées ({archivedGoals.length})
                  </div>
                  {showArchived ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </button>
                {showArchived && (
                  <div className="mt-6 space-y-6 animate-in slide-in-from-top-4 fade-in duration-300">
                    {archivedGoals.map(goal => (
                      <div key={goal.id} className="relative group">
                        <GoalCard goal={goal} isArchivedView={true} {...sharedCardProps} />
                        <button type="button" onClick={() => unarchiveGoal(goal.id)}
                          className="cursor-pointer absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity px-2 py-1 text-[9px] font-bold text-slate-400 dark:text-slate-500 hover:text-indigo-500 dark:hover:text-indigo-400 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-sm">
                          Restaurer
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
};

export default GoalsCard;
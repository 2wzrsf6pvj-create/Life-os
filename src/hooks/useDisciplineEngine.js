import { useState, useEffect, useCallback } from 'react';
import { STORAGE_KEYS } from '../constants/storageKeys';
import { useCloudSyncedValue } from './useCloudSyncedValue';
import { goalsSync, habitsSync, habitHistorySync } from '../lib/disciplineCloudSync';

// Wrapper qui ajoute la sync Supabase + dispatch un custom event après
// chaque écriture. Le Dashboard/Header écoutent `life_os_data_update`
// pour rafraîchir activeGoals / systemScore (les subscribers internes de
// useLocalStorage couvrent la sync inter-instances, mais le Dashboard lit
// via localStorage direct pour éviter de remonter tous les hooks).
const useDisciplineStorage = (key, initialValue, syncConfig) => {
  const [value, setBase] = useCloudSyncedValue(key, initialValue, syncConfig);
  const setValue = useCallback((next) => {
    setBase(next);
    window.dispatchEvent(new CustomEvent('life_os_data_update', { detail: { key } }));
  }, [key, setBase]);
  return [value, setValue];
};

// ─── MIGRATION v6 → v7 ───────────────────────────────────────────────────────
const migrateGoalV6toV7 = (goal) => {
  if (['metric', 'project', 'system'].includes(goal.type)) return goal;
  const isNumeric = goal.type === 'numeric' || !goal.type;
  const base = {
    id:            goal.id,
    type:          isNumeric ? 'metric' : 'project',
    label:         goal.label  || '',
    anchor:        goal.motivation || goal.anchor || '',
    iconKey:       goal.iconName   || goal.iconKey || 'target',
    archived:      goal.archived      ?? false,
    archiveReason: goal.archiveReason ?? null,
  };
  if (isNumeric) {
    return {
      ...base,
      metric: {
        startValue:  goal.start   ?? 0,
        current:     goal.current ?? goal.start ?? 0,
        targetValue: goal.target  ?? 0,
        unit:        goal.unit    || '€',
        deadline:    goal.deadline || '',
      },
    };
  }
  return { ...base, project: { deadline: goal.deadline || '', milestones: [] } };
};

const runV6Migration = () => {
  try {
    if (window.localStorage.getItem(STORAGE_KEYS.GOALS)) return; // v7 existe déjà
    const v6Raw = window.localStorage.getItem('life_os_goals_v6');
    if (!v6Raw) return;
    const migrated = JSON.parse(v6Raw).map(migrateGoalV6toV7);
    window.localStorage.setItem(STORAGE_KEYS.GOALS, JSON.stringify(migrated));
  } catch { /* silencieux */ }
};
runV6Migration();

// ─── MOTEUR DISCIPLINE ────────────────────────────────────────────────────────
export const useDisciplineEngine = () => {
  const [confirmModal,  setConfirmModal]  = useState(null);
  const [streakWarning, setStreakWarning] = useState(null);

  const STREAK_WARNING_THRESHOLD = 3;

  // Defaults d'exemples — utilisés uniquement au premier usage (user sans donnée
  // locale NI cloud). Un user qui a déjà des données locales les garde ; un user
  // qui vient du cloud hydrate depuis le cloud.
  const DEFAULT_GOALS = [
    {
      id: 1, type: 'metric', label: "Chiffre d'Affaires 2026",
      anchor: '', iconKey: 'trending-up',
      archived: false, archiveReason: null,
      metric: { startValue: 0, current: 0, targetValue: 100000, unit: '€', deadline: '2026-12-31' },
    },
    {
      id: 2, type: 'metric', label: 'Objectif Physique',
      anchor: '', iconKey: 'activity',
      archived: false, archiveReason: null,
      metric: { startValue: 0, current: 0, targetValue: 75, unit: 'kg', deadline: '2026-06-01' },
    },
  ];
  const DEFAULT_HABITS = [
    { id: 1, label: 'Levé 6h00',             time: 'Matin', done: false, streak: 0, lastCompletedDate: null },
    { id: 2, label: 'Journal de bord',        time: 'Soir',  done: false, streak: 0, lastCompletedDate: null },
    { id: 3, label: 'Zéro Snooze au réveil',  time: 'Anti',  done: false, streak: 0, lastCompletedDate: null },
    { id: 4, label: "Pas d'écrans après 22h", time: 'Anti',  done: false, streak: 0, lastCompletedDate: null },
  ];

  const [goals, setGoals]               = useDisciplineStorage(STORAGE_KEYS.GOALS,         DEFAULT_GOALS,  goalsSync);
  const [habitHistory, setHabitHistory] = useDisciplineStorage(STORAGE_KEYS.HABIT_HISTORY, {},             habitHistorySync);
  const [habits, setHabits]             = useDisciplineStorage(STORAGE_KEYS.HABITS,        DEFAULT_HABITS, habitsSync);

  // 1. HORLOGE DE MINUIT ET BRIS DE SÉRIE
  useEffect(() => {
    const today = new Date().toLocaleDateString('en-CA');
    const yesterdayDate = new Date();
    yesterdayDate.setDate(yesterdayDate.getDate() - 1);
    const yesterday = yesterdayDate.toLocaleDateString('en-CA');

    setHabits(prev => {
      let hasChanges = false;
      const updated = prev.map(h => {
        let n = { ...h };
        if (n.done && n.lastCompletedDate !== today)
          { n.done = false; hasChanges = true; }
        if (!n.done && n.streak > 0 && n.lastCompletedDate !== today && n.lastCompletedDate !== yesterday)
          { n.streak = 0; hasChanges = true; }
        return n;
      });
      return hasChanges ? updated : prev;
    });
  }, [setHabits]);

  // 2. PONT AUTOMATIQUE (Objectifs type 'system' → Habitudes)
  useEffect(() => {
    setHabits(prevHabits => {
      let updated = [...prevHabits];
      let hasChanged = false;

      goals.filter(g => !g.archived).forEach(goal => {
        const isSystemType  = goal.type === 'system';
        const legacySystem  = typeof goal.system === 'string' ? goal.system : null;
        const systemLabel   = isSystemType ? goal.label : legacySystem;
        const systemId      = `auto-system-${goal.id}`;

        if (systemLabel?.trim()) {
          const freqInfo = isSystemType
            ? ` (${goal.system?.timesPerPeriod ?? 1}× ${
                goal.system?.frequency === 'daily'  ? '/j' :
                goal.system?.frequency === 'monthly' ? '/mois' : '/sem'
              })`
            : '';
          const fullLabel = `${systemLabel}${freqInfo}`;
          const idx = updated.findIndex(h => h.id === systemId);
          if (idx === -1) {
            updated.push({ id: systemId, label: fullLabel, time: 'Système', done: false, streak: 0, lastCompletedDate: null, isAutoGenerated: true });
            hasChanged = true;
          } else if (updated[idx].label !== fullLabel) {
            updated[idx] = { ...updated[idx], label: fullLabel };
            hasChanged = true;
          }
        } else {
          const idx = updated.findIndex(h => h.id === systemId);
          if (idx !== -1) { updated.splice(idx, 1); hasChanged = true; }
        }
      });

      const activeAutoIds = goals
        .filter(g => !g.archived && (g.type === 'system' || typeof g.system === 'string'))
        .map(g => `auto-system-${g.id}`);
      updated = updated.filter(h => {
        if (!h.isAutoGenerated) return true;
        if (activeAutoIds.includes(h.id)) return true;
        hasChanged = true;
        return false;
      });

      return hasChanged ? updated : prevHabits;
    });
  }, [goals, setHabits]);

  // 3. TOGGLE HABITUDE — avec protection streak
  const applyToggle = (id, todayStr) => {
    const today = todayStr || new Date().toLocaleDateString('en-CA');
    setHabits(prev => prev.map(h => {
      if (h.id !== id) return h;
      const isNowDone        = !h.done;
      const alreadyDoneToday = h.lastCompletedDate === today;
      const newStreak        = isNowDone
        ? (alreadyDoneToday ? h.streak : h.streak + 1)
        : Math.max(0, h.streak - 1);
      return { ...h, done: isNowDone, streak: newStreak, lastCompletedDate: isNowDone ? today : h.lastCompletedDate };
    }));
    setStreakWarning(null);
  };

  const toggleHabit = (id) => {
    const habit = habits.find(h => h.id === id);
    if (!habit) return;
    if (habit.done && habit.streak >= STREAK_WARNING_THRESHOLD) {
      setStreakWarning({ id, streak: habit.streak, label: habit.label });
      return;
    }
    applyToggle(id);
  };

  // 4. ACTIONS HABITUDES
  const addHabit = (label, time) =>
    setHabits(prev => {
      const trimmed = label.trim();
      if (prev.some(h => h.time === time && h.label.toLowerCase() === trimmed.toLowerCase())) return prev;
      return [...prev, { id: Date.now(), label: trimmed, time, done: false, streak: 0, lastCompletedDate: null }];
    });

  const deleteHabit = (id) => {
    const habit = habits.find(h => h.id === id);
    setConfirmModal({ id, label: habit?.label || 'ce rituel' });
  };

  const confirmDelete = () => {
    if (confirmModal) {
      setHabits(prev => prev.filter(h => h.id !== confirmModal.id));
      setConfirmModal(null);
    }
  };

  const moveHabit = (id, direction) => {
    setHabits(prev => {
      const idx   = prev.findIndex(h => h.id === id);
      if (idx < 0) return prev;
      const habit = prev[idx];
      const peers  = prev.filter(h => h.time === habit.time);
      const subIdx = peers.findIndex(h => h.id === id);

      const swapWith = direction === 'up'
        ? (subIdx > 0 ? peers[subIdx - 1] : null)
        : (subIdx < peers.length - 1 ? peers[subIdx + 1] : null);

      if (!swapWith) return prev;
      const targetIdx = prev.findIndex(h => h.id === swapWith.id);
      const next = [...prev];
      next[idx]       = prev[targetIdx];
      next[targetIdx] = prev[idx];
      return next;
    });
  };

  // 5. HISTORIQUE
  const completedCount = habits.filter(h => h.done).length;
  const progress = habits.length > 0 ? Math.round((completedCount / habits.length) * 100) : 0;

  useEffect(() => {
    const today    = new Date().toLocaleDateString('en-CA');
    const snapshot = habits.map(h => ({ id: h.id, label: h.label, time: h.time, done: h.done }));

    setHabitHistory(prev => {
      const todayData = prev[today];
      const oldScore  = typeof todayData === 'object' ? todayData?.score : todayData;
      if (oldScore === progress && todayData?.habits?.length === snapshot.length) {
        const allSame = snapshot.every((s, i) => todayData.habits[i]?.done === s.done);
        if (allSame) return prev;
      }
      return { ...prev, [today]: { score: progress, habits: snapshot } };
    });
  }, [progress, habits, setHabitHistory]);

  return {
    goals, setGoals,
    habits, habitHistory,
    progress, completedCount,
    toggleHabit, addHabit, deleteHabit, moveHabit,
    confirmModal, setConfirmModal, confirmDelete,
    streakWarning, setStreakWarning, applyToggle,
  };
};
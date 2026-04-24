/**
 * Pomodoro — helpers purs.
 *
 * Structure d'une session persistée (clé `mental_pomodoro_sessions_v1`) :
 *   {
 *     id:          number,
 *     mode:        'work' | 'short-break' | 'long-break',
 *     durationSec: number,    // durée réellement écoulée (pas la durée cible)
 *     tag:         string|null,
 *     startedAt:   number,    // timestamp ms du début
 *     completed:   boolean,   // true = arrivée à 0 naturellement, false = skip/arrêt
 *   }
 *
 * Structure des settings (clé `mental_pomodoro_settings_v1`) :
 *   {
 *     workDuration:           number (minutes),
 *     shortBreakDuration:     number (minutes),
 *     longBreakDuration:      number (minutes),
 *     cyclesBeforeLongBreak:  number,
 *     autoStartBreaks:        boolean,
 *     autoStartNextWork:      boolean,
 *   }
 */

export const POMODORO_MODES = {
  WORK:        'work',
  SHORT_BREAK: 'short-break',
  LONG_BREAK:  'long-break',
};

export const DEFAULT_SETTINGS = {
  workDuration:          25,
  shortBreakDuration:    5,
  longBreakDuration:     15,
  cyclesBeforeLongBreak: 4,
  autoStartBreaks:       false,
  autoStartNextWork:     false,
};

export const modeDuration = (mode, settings) => {
  if (mode === POMODORO_MODES.WORK)        return (settings.workDuration        || 0) * 60;
  if (mode === POMODORO_MODES.SHORT_BREAK) return (settings.shortBreakDuration  || 0) * 60;
  if (mode === POMODORO_MODES.LONG_BREAK)  return (settings.longBreakDuration   || 0) * 60;
  return 0;
};

/**
 * Détermine le prochain mode en fonction du nombre de cycles WORK déjà complétés.
 *
 * Convention : completedWorkCycles est mis à jour APRÈS qu'une session WORK se
 * termine avec succès. Donc quand on appelle nextMode juste après ce +1, on
 * teste si on vient d'atteindre un multiple de cyclesBeforeLongBreak.
 */
export const nextMode = (currentMode, completedWorkCycles, cyclesBeforeLong) => {
  if (currentMode === POMODORO_MODES.WORK) {
    return (completedWorkCycles > 0 && completedWorkCycles % cyclesBeforeLong === 0)
      ? POMODORO_MODES.LONG_BREAK
      : POMODORO_MODES.SHORT_BREAK;
  }
  return POMODORO_MODES.WORK;
};

export const createSession = ({ mode, durationSec, tag, startedAt, completed }) => ({
  id:          Date.now() + Math.random(),
  mode,
  durationSec,
  tag:         tag && tag.trim() ? tag.trim() : null,
  startedAt,
  completed:   !!completed,
});

// Filtre les sessions qui ont commencé pendant le jour local contenant `timestamp`.
export const sessionsForDay = (sessions, timestamp) => {
  const ref = new Date(timestamp);
  const dayStart = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate()).getTime();
  const dayEnd   = dayStart + 24 * 60 * 60 * 1000;
  return (sessions || []).filter(s => s.startedAt >= dayStart && s.startedAt < dayEnd);
};

// Agrège les stats "aujourd'hui" pour les sessions WORK complétées.
export const todayStats = (sessions) => {
  const today = sessionsForDay(sessions, Date.now());
  const workCompleted = today.filter(s => s.mode === POMODORO_MODES.WORK && s.completed);
  return {
    workCount:   workCompleted.length,
    workSeconds: workCompleted.reduce((acc, s) => acc + (s.durationSec || 0), 0),
  };
};

// Tags distincts utilisés dans l'historique (pour autocomplétion).
export const uniqueTags = (sessions) =>
  [...new Set((sessions || []).map(s => s.tag).filter(t => t && t.trim()))];

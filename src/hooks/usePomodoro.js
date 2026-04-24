import { useState, useEffect, useRef, useCallback } from 'react';
import { useLocalStorage } from './useLocalStorage';
import {
  POMODORO_MODES,
  DEFAULT_SETTINGS,
  modeDuration,
  nextMode,
  createSession,
} from '../lib/pomodoro';

/**
 * usePomodoro — centralise le timer, les cycles, l'historique et les settings.
 *
 * Pattern de précision : on utilise un ref `expectedEndTimeRef` qui mémorise le
 * timestamp de fin théorique. Chaque tick recalcule `timeLeft` à partir de ce
 * timestamp au lieu de décrémenter, ce qui évite la dérive quand l'onglet est
 * throttlé (tab inactif). Cette approche est héritée du timer Mental d'origine.
 *
 * Les transitions de mode (work → break → work) sont déclenchées par un effect
 * qui observe `timeLeft === 0 && isRunning`. La session est alors loggée dans
 * l'historique avec `completed: true`, le cycle compteur est mis à jour, et le
 * prochain mode est préparé.
 */
export const usePomodoro = () => {
  const [sessions, setSessions] = useLocalStorage('mental_pomodoro_sessions_v1', []);
  const [settings, setSettings] = useLocalStorage('mental_pomodoro_settings_v1', DEFAULT_SETTINGS);

  // Mode courant : work, short-break ou long-break
  const [mode,             setMode]             = useState(POMODORO_MODES.WORK);
  const [currentTag,       setCurrentTag]       = useState('');
  const [isRunning,        setIsRunning]        = useState(false);
  const [timeLeft,         setTimeLeft]         = useState(() => modeDuration(POMODORO_MODES.WORK, DEFAULT_SETTINGS));
  // Cycles WORK complétés dans la série courante (0..cyclesBeforeLongBreak)
  const [completedCycles,  setCompletedCycles]  = useState(0);

  const expectedEndTimeRef = useRef(null);
  const startedAtRef       = useRef(null);
  const wasRunningRef      = useRef(false);

  // Quand settings.workDuration change et qu'on est idle → sync timeLeft
  useEffect(() => {
    if (!isRunning && startedAtRef.current === null) {
      setTimeLeft(modeDuration(mode, settings));
    }
  }, [mode, settings.workDuration, settings.shortBreakDuration, settings.longBreakDuration]); // eslint-disable-line react-hooks/exhaustive-deps

  // Guard navigation si timer actif
  useEffect(() => {
    const handleBeforeUnload = (e) => { if (isRunning) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isRunning]);

  // Tick : recalcule timeLeft depuis expectedEndTimeRef pour éviter le drift
  useEffect(() => {
    if (!isRunning) {
      wasRunningRef.current = false;
      return;
    }
    if (!wasRunningRef.current) {
      expectedEndTimeRef.current = Date.now() + timeLeft * 1000;
      wasRunningRef.current = true;
    }

    const id = setInterval(() => {
      const distance = expectedEndTimeRef.current - Date.now();
      if (distance <= 0) {
        setTimeLeft(0);
        clearInterval(id);
      } else {
        setTimeLeft(Math.ceil(distance / 1000));
      }
    }, 1000);

    return () => clearInterval(id);
  }, [isRunning]); // eslint-disable-line react-hooks/exhaustive-deps

  // Transition de mode quand timeLeft atteint 0
  useEffect(() => {
    if (!isRunning || timeLeft > 0) return;
    // Session complétée naturellement
    completeCurrentSession(true);
  }, [timeLeft, isRunning]); // eslint-disable-line react-hooks/exhaustive-deps

  /**
   * Logge la session courante dans l'historique et enchaîne sur le mode suivant.
   * @param {boolean} completed true si arrivée à 0, false si skip/reset
   */
  const completeCurrentSession = (completed) => {
    const startedAt = startedAtRef.current;
    if (startedAt) {
      const expectedSec = modeDuration(mode, settings);
      const actualSec   = completed ? expectedSec : Math.max(0, expectedSec - timeLeft);
      // On ne log que les sessions > 10s pour ne pas polluer
      if (actualSec > 10) {
        const session = createSession({
          mode,
          durationSec: actualSec,
          tag: mode === POMODORO_MODES.WORK ? currentTag : null,
          startedAt,
          completed,
        });
        setSessions(prev => [session, ...prev]);
      }
    }

    // Met à jour le compteur de cycles
    let nextCycles = completedCycles;
    if (mode === POMODORO_MODES.WORK && completed) {
      nextCycles = completedCycles + 1;
    }
    if (mode === POMODORO_MODES.LONG_BREAK) {
      nextCycles = 0;
    }
    setCompletedCycles(nextCycles);

    // Détermine le prochain mode
    const next = nextMode(mode, nextCycles, settings.cyclesBeforeLongBreak);
    setMode(next);
    setTimeLeft(modeDuration(next, settings));
    startedAtRef.current     = null;
    expectedEndTimeRef.current = null;
    wasRunningRef.current    = false;

    // Auto-start si configuré
    const shouldAutoStart =
      (next !== POMODORO_MODES.WORK && settings.autoStartBreaks) ||
      (next === POMODORO_MODES.WORK && settings.autoStartNextWork);

    if (shouldAutoStart) {
      startedAtRef.current = Date.now();
      setIsRunning(true);
    } else {
      setIsRunning(false);
    }
  };

  const start = useCallback(() => {
    if (!startedAtRef.current) startedAtRef.current = Date.now();
    setIsRunning(true);
  }, []);

  const pause = useCallback(() => setIsRunning(false), []);

  const reset = useCallback(() => {
    // Si on reset avec du temps écoulé, logger comme session incomplète
    if (startedAtRef.current && timeLeft < modeDuration(mode, settings)) {
      const actualSec = modeDuration(mode, settings) - timeLeft;
      if (actualSec > 10) {
        const session = createSession({
          mode,
          durationSec: actualSec,
          tag: mode === POMODORO_MODES.WORK ? currentTag : null,
          startedAt: startedAtRef.current,
          completed: false,
        });
        setSessions(prev => [session, ...prev]);
      }
    }
    setIsRunning(false);
    setTimeLeft(modeDuration(mode, settings));
    startedAtRef.current = null;
    expectedEndTimeRef.current = null;
    wasRunningRef.current = false;
  }, [mode, settings, timeLeft, currentTag, setSessions]);

  const skip = useCallback(() => {
    completeCurrentSession(false);
  }, [mode, settings, timeLeft, currentTag, completedCycles]); // eslint-disable-line react-hooks/exhaustive-deps

  return {
    mode, timeLeft, isRunning, completedCycles,
    currentTag, setCurrentTag,
    sessions, setSessions,
    settings, setSettings,
    start, pause, reset, skip,
  };
};

import { describe, it, expect } from 'vitest';
import {
  POMODORO_MODES,
  DEFAULT_SETTINGS,
  modeDuration,
  nextMode,
  createSession,
  sessionsForDay,
  todayStats,
  uniqueTags,
} from './pomodoro';

describe('modeDuration', () => {
  it('retourne la durée en secondes selon le mode et les settings', () => {
    const s = { workDuration: 30, shortBreakDuration: 7, longBreakDuration: 20, cyclesBeforeLongBreak: 4 };
    expect(modeDuration(POMODORO_MODES.WORK, s)).toBe(30 * 60);
    expect(modeDuration(POMODORO_MODES.SHORT_BREAK, s)).toBe(7 * 60);
    expect(modeDuration(POMODORO_MODES.LONG_BREAK, s)).toBe(20 * 60);
  });

  it('retourne 0 pour un mode inconnu', () => {
    expect(modeDuration('invalid', DEFAULT_SETTINGS)).toBe(0);
  });
});

describe('nextMode', () => {
  it('WORK → SHORT_BREAK si on n\'a pas atteint le cycle long', () => {
    expect(nextMode(POMODORO_MODES.WORK, 1, 4)).toBe(POMODORO_MODES.SHORT_BREAK);
    expect(nextMode(POMODORO_MODES.WORK, 3, 4)).toBe(POMODORO_MODES.SHORT_BREAK);
  });

  it('WORK → LONG_BREAK après N cycles complétés', () => {
    expect(nextMode(POMODORO_MODES.WORK, 4, 4)).toBe(POMODORO_MODES.LONG_BREAK);
    expect(nextMode(POMODORO_MODES.WORK, 8, 4)).toBe(POMODORO_MODES.LONG_BREAK);
  });

  it('SHORT_BREAK → WORK', () => {
    expect(nextMode(POMODORO_MODES.SHORT_BREAK, 2, 4)).toBe(POMODORO_MODES.WORK);
  });

  it('LONG_BREAK → WORK', () => {
    expect(nextMode(POMODORO_MODES.LONG_BREAK, 4, 4)).toBe(POMODORO_MODES.WORK);
  });
});

describe('createSession', () => {
  it('crée un objet session avec id, mode, duration, tag, startedAt, completed', () => {
    const s = createSession({
      mode: POMODORO_MODES.WORK,
      durationSec: 1500,
      tag: 'Knowledge · Rust',
      startedAt: 1700000000000,
      completed: true,
    });
    expect(s.mode).toBe(POMODORO_MODES.WORK);
    expect(s.durationSec).toBe(1500);
    expect(s.tag).toBe('Knowledge · Rust');
    expect(s.startedAt).toBe(1700000000000);
    expect(s.completed).toBe(true);
    expect(typeof s.id).toBe('number');
  });

  it('tag vide ou absent → null', () => {
    const s = createSession({ mode: POMODORO_MODES.WORK, durationSec: 100, startedAt: 1, completed: true });
    expect(s.tag).toBeNull();
  });
});

describe('sessionsForDay', () => {
  const makeSession = (isoDate) => ({ id: Math.random(), startedAt: new Date(isoDate).getTime() });

  it('retourne les sessions du jour local demandé', () => {
    const sessions = [
      makeSession('2026-04-19T10:00:00'),
      makeSession('2026-04-19T23:30:00'),
      makeSession('2026-04-20T00:30:00'),
      makeSession('2026-04-18T23:59:59'),
    ];
    const result = sessionsForDay(sessions, new Date('2026-04-19T12:00:00').getTime());
    expect(result.length).toBe(2);
  });
});

describe('todayStats', () => {
  it('compte uniquement les WORK complétés du jour', () => {
    const today = Date.now();
    const sessions = [
      { id: 1, startedAt: today, mode: POMODORO_MODES.WORK,        durationSec: 1500, completed: true },
      { id: 2, startedAt: today, mode: POMODORO_MODES.WORK,        durationSec: 800,  completed: false }, // incomplet
      { id: 3, startedAt: today, mode: POMODORO_MODES.SHORT_BREAK, durationSec: 300,  completed: true },  // break
      { id: 4, startedAt: today, mode: POMODORO_MODES.WORK,        durationSec: 1500, completed: true },
    ];
    const stats = todayStats(sessions);
    expect(stats.workCount).toBe(2);
    expect(stats.workSeconds).toBe(3000);
  });
});

describe('uniqueTags', () => {
  it('retourne les tags distincts, hors nulls', () => {
    const tags = uniqueTags([
      { tag: 'Rust' }, { tag: null }, { tag: 'Finance' }, { tag: 'Rust' }, { tag: '' },
    ]);
    expect(tags).toEqual(['Rust', 'Finance']);
  });
});

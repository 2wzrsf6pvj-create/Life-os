import React, { useMemo, useState } from 'react';
import { Play, Pause, RotateCcw, SkipForward, Settings as SettingsIcon, History, Zap, Coffee } from 'lucide-react';
import { POMODORO_MODES, modeDuration, uniqueTags, todayStats } from '../../../lib/pomodoro';
import PomodoroSettingsModal from './PomodoroSettingsModal';
import PomodoroHistoryModal  from './PomodoroHistoryModal';

const MODE_LABEL = {
  [POMODORO_MODES.WORK]:        'Focus',
  [POMODORO_MODES.SHORT_BREAK]: 'Pause courte',
  [POMODORO_MODES.LONG_BREAK]:  'Pause longue',
};

const formatTime = (s) => `${Math.floor(s / 60)}:${s % 60 < 10 ? '0' : ''}${s % 60}`;
const formatDeepWork = (sec) => {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return h > 0 ? `${h}h${m < 10 ? '0' : ''}${m}` : `${m} min`;
};

const PomodoroBlock = ({ pomodoro }) => {
  const {
    mode, timeLeft, isRunning, completedCycles,
    currentTag, setCurrentTag,
    sessions, setSessions,
    settings, setSettings,
    start, pause, reset, skip,
  } = pomodoro;

  const [showSettings, setShowSettings] = useState(false);
  const [showHistory,  setShowHistory]  = useState(false);

  const isBreak = mode !== POMODORO_MODES.WORK;
  const total   = modeDuration(mode, settings);
  const progress = total > 0 ? Math.max(0, Math.min(1, 1 - timeLeft / total)) : 0;

  const recentTags = useMemo(() => uniqueTags(sessions).slice(0, 5), [sessions]);
  const stats      = useMemo(() => todayStats(sessions), [sessions]);

  // Points de cycle : dots remplis selon completedCycles courant
  const cycleDots = Array.from({ length: settings.cyclesBeforeLongBreak }, (_, i) => i < completedCycles);

  return (
    <div className="bg-slate-900 dark:bg-slate-950 rounded-2xl p-4 space-y-3 border border-slate-800">

      {/* HEADER : mode + actions secondaires */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className={`inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md border ${
            isBreak
              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
              : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
          }`}>
            {isBreak ? <Coffee size={9} strokeWidth={2.5} /> : <Zap size={9} strokeWidth={2.5} />}
            {MODE_LABEL[mode]}
          </span>
          {/* Cycle dots (work only, visuel toujours affiché pour consistance) */}
          <div className="flex items-center gap-1 ml-1">
            {cycleDots.map((filled, i) => (
              <div key={i} className={`w-1.5 h-1.5 rounded-full transition-colors ${
                filled ? 'bg-amber-400' : 'bg-slate-700'
              }`} />
            ))}
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => setShowHistory(true)}
            title="Historique des sessions"
            className="p-1.5 text-slate-500 hover:text-slate-300 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer">
            <History size={13} strokeWidth={2.5} />
          </button>
          <button type="button" onClick={() => setShowSettings(true)}
            title="Paramètres"
            className="p-1.5 text-slate-500 hover:text-slate-300 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer">
            <SettingsIcon size={13} strokeWidth={2.5} />
          </button>
        </div>
      </div>

      {/* TIMER + ACTIONS PRINCIPALES */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex-1 min-w-0">
          <span className={`font-mono text-3xl font-black tabular-nums ${isRunning ? 'text-amber-400' : 'text-white'}`}>
            {formatTime(timeLeft)}
          </span>
          {/* Progress bar */}
          <div className="mt-1.5 h-1 bg-slate-800 rounded-full overflow-hidden">
            <div className={`h-full transition-all duration-300 ${isBreak ? 'bg-emerald-400' : 'bg-amber-400'}`}
              style={{ width: `${progress * 100}%` }} />
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button type="button" onClick={reset}
            title="Réinitialiser"
            className="p-2 text-slate-500 hover:text-slate-300 cursor-pointer transition-colors">
            <RotateCcw size={14} strokeWidth={2.5} />
          </button>
          <button type="button" onClick={skip}
            title="Passer au mode suivant"
            className="p-2 text-slate-500 hover:text-slate-300 cursor-pointer transition-colors">
            <SkipForward size={14} strokeWidth={2.5} />
          </button>
          <button type="button" onClick={() => isRunning ? pause() : start()}
            className={`w-11 h-11 rounded-xl flex items-center justify-center shadow-lg active:scale-95 cursor-pointer transition-colors ${
              isRunning ? 'bg-amber-500 text-slate-900 hover:bg-amber-400' : 'bg-purple-600 text-white hover:bg-purple-500'
            }`}>
            {isRunning ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" className="ml-0.5" />}
          </button>
        </div>
      </div>

      {/* TAG (seulement en mode WORK) */}
      {mode === POMODORO_MODES.WORK && (
        <div className="space-y-1.5">
          <input
            type="text"
            value={currentTag}
            onChange={e => setCurrentTag(e.target.value)}
            placeholder="Tag de la session (ex: Rust, Finance review)…"
            className="w-full px-3 py-2 bg-slate-800/70 border border-slate-700 rounded-lg text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-purple-500 transition-colors"
          />
          {recentTags.length > 0 && (
            <div className="flex items-center gap-1 flex-wrap">
              {recentTags.map(tag => (
                <button key={tag} type="button" onClick={() => setCurrentTag(tag)}
                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold border transition-colors cursor-pointer ${
                    currentTag === tag
                      ? 'bg-purple-500/30 border-purple-500/50 text-purple-200'
                      : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700'
                  }`}>
                  {tag}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* STATS DU JOUR */}
      {(stats.workCount > 0 || stats.workSeconds > 0) && (
        <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-[10px] font-bold text-slate-500">
          <span>Aujourd'hui : <span className="text-white">{stats.workCount} pomodori</span></span>
          <span className="text-slate-500">{formatDeepWork(stats.workSeconds)}</span>
        </div>
      )}

      <PomodoroSettingsModal
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
        settings={settings}
        setSettings={setSettings}
      />
      <PomodoroHistoryModal
        isOpen={showHistory}
        onClose={() => setShowHistory(false)}
        sessions={sessions}
        setSessions={setSessions}
      />
    </div>
  );
};

export default PomodoroBlock;

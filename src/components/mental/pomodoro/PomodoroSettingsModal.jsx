import React from 'react';
import { X, Zap, Coffee, Moon } from 'lucide-react';
import { DEFAULT_SETTINGS } from '../../../lib/pomodoro';

const NumberInput = ({ value, onChange, min, max, step = 1, unit, icon: Icon, label, desc }) => (
  <div className="flex items-center justify-between gap-4 py-3 border-b border-slate-100 dark:border-slate-800 last:border-b-0">
    <div className="flex items-center gap-3 flex-1 min-w-0">
      {Icon && (
        <div className="p-2 bg-slate-50 dark:bg-slate-800 rounded-lg shrink-0">
          <Icon size={14} className="text-slate-500 dark:text-slate-400" />
        </div>
      )}
      <div className="min-w-0">
        <p className="text-sm font-bold text-slate-800 dark:text-slate-200">{label}</p>
        {desc && <p className="text-[11px] text-slate-500 dark:text-slate-400">{desc}</p>}
      </div>
    </div>
    <div className="flex items-center gap-1 shrink-0">
      <button type="button"
        onClick={() => onChange(Math.max(min, value - step))}
        className="w-7 h-7 flex items-center justify-center bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-lg text-sm font-black cursor-pointer transition-colors">
        −
      </button>
      <div className="w-14 text-center">
        <span className="text-sm font-black text-slate-900 dark:text-white tabular-nums">{value}</span>
        {unit && <span className="text-[10px] text-slate-400 dark:text-slate-500 font-bold ml-0.5">{unit}</span>}
      </div>
      <button type="button"
        onClick={() => onChange(Math.min(max, value + step))}
        className="w-7 h-7 flex items-center justify-center bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-lg text-sm font-black cursor-pointer transition-colors">
        +
      </button>
    </div>
  </div>
);

const Toggle = ({ value, onChange, label, desc }) => (
  <div className="flex items-center justify-between gap-4 py-3 border-b border-slate-100 dark:border-slate-800 last:border-b-0">
    <div className="flex-1 min-w-0">
      <p className="text-sm font-bold text-slate-800 dark:text-slate-200">{label}</p>
      {desc && <p className="text-[11px] text-slate-500 dark:text-slate-400">{desc}</p>}
    </div>
    <button type="button" onClick={() => onChange(!value)}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-300 focus:outline-none shrink-0 cursor-pointer ${
        value ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-slate-700'
      }`}>
      <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform duration-300 ${
        value ? 'translate-x-6' : 'translate-x-1'
      }`} />
    </button>
  </div>
);

const PomodoroSettingsModal = ({ isOpen, onClose, settings, setSettings }) => {
  if (!isOpen) return null;

  const update = (key, value) => setSettings(prev => ({ ...prev, [key]: value }));
  const reset  = () => setSettings(DEFAULT_SETTINGS);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl w-full max-w-md border border-slate-200 dark:border-slate-800 animate-in zoom-in-95 duration-200 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <h2 className="font-black text-slate-900 dark:text-white">Paramètres Pomodoro</h2>
          <button type="button" onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer">
            <X size={16} />
          </button>
        </div>

        <div className="px-6 py-2">
          <NumberInput
            icon={Zap}
            label="Focus"
            desc="Durée d'une session de travail"
            value={settings.workDuration}
            onChange={v => update('workDuration', v)}
            min={5} max={90} step={5} unit="min"
          />
          <NumberInput
            icon={Coffee}
            label="Pause courte"
            desc="Entre chaque session de travail"
            value={settings.shortBreakDuration}
            onChange={v => update('shortBreakDuration', v)}
            min={1} max={30} step={1} unit="min"
          />
          <NumberInput
            icon={Moon}
            label="Pause longue"
            desc="Après un cycle complet"
            value={settings.longBreakDuration}
            onChange={v => update('longBreakDuration', v)}
            min={5} max={60} step={5} unit="min"
          />
          <NumberInput
            label="Sessions avant pause longue"
            desc="Cycle Pomodoro classique = 4"
            value={settings.cyclesBeforeLongBreak}
            onChange={v => update('cyclesBeforeLongBreak', v)}
            min={2} max={8} step={1} unit=""
          />
          <Toggle
            label="Démarrer les pauses automatiquement"
            value={settings.autoStartBreaks}
            onChange={v => update('autoStartBreaks', v)}
          />
          <Toggle
            label="Démarrer la session suivante automatiquement"
            value={settings.autoStartNextWork}
            onChange={v => update('autoStartNextWork', v)}
          />
        </div>

        <div className="flex items-center justify-between gap-3 px-6 py-4 bg-slate-50 dark:bg-slate-900/50 border-t border-slate-100 dark:border-slate-800">
          <button type="button" onClick={reset}
            className="text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer">
            Réinitialiser
          </button>
          <button type="button" onClick={onClose}
            className="px-5 py-2 bg-slate-900 dark:bg-purple-600 text-white text-sm font-bold rounded-xl hover:bg-slate-800 dark:hover:bg-purple-500 transition-colors cursor-pointer">
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
};

export default PomodoroSettingsModal;

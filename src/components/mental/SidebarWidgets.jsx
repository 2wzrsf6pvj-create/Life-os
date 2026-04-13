import { ICONS } from '../../utils/icons';
import React, { useState, useEffect } from 'react';

const {
  CloudRain, Coffee, Waves, Archive, Plus, X, Sprout, CheckCircle2,
  Zap, Clock, Play, Pause, RotateCcw, ChevronUp, Sun, Target,
} = ICONS;

const SidebarWidgets = ({
  mood, setMood, activeSound, toggleSound,
  inboxItems, brainDumpInput, setBrainDumpInput,
  addInboxItem, deleteInboxItem, plantToGarden, archiveDay,
  // Props timer passées depuis Mental.jsx
  isTimerRunning, setIsTimerRunning,
  timeLeft, setTimeLeft,
  deepWorkSeconds, formatTime, formatDeepWork,
}) => {

  const [isDailyToolsOpen, setIsDailyToolsOpen] = useState(() => {
    try { const s = localStorage.getItem('mental_daily_tools_open'); return s !== null ? JSON.parse(s) : true; }
    catch { return true; }
  });

  useEffect(() => {
    try { localStorage.setItem('mental_daily_tools_open', JSON.stringify(isDailyToolsOpen)); } catch {}
  }, [isDailyToolsOpen]);

  const [isTimerExpanded, setIsTimerExpanded] = useState(false);

  // ─── PONT : Inbox → Skills ───────────────────────────────────────────────
  const convertToSkill = (item) => {
    try {
      const existing = JSON.parse(window.localStorage.getItem('life_os_skills_v5') || '[]');
      const newSkill = {
        id: Date.now(),
        title: item.text.trim(),
        level: 1, currentXp: 0, targetXp: 200,
        color: 'bg-slate-900 dark:bg-slate-800',
        icon: 'target',
        subSkills: [],
      };
      window.localStorage.setItem('life_os_skills_v5', JSON.stringify([newSkill, ...existing]));
      deleteInboxItem(item.id);
    } catch (e) { console.error('Erreur conversion compétence :', e); }
  };

  return (
    <div className="flex flex-col gap-6 lg:gap-8 pb-24">

      {/* ── SECTION 1 : OUTILS QUOTIDIENS ── */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 rounded-[2rem] shadow-sm flex flex-col transition-all duration-300 hover:shadow-md dark:hover:shadow-black/20 group/card">

        <button
          type="button"
          onClick={() => setIsDailyToolsOpen(v => !v)}
          className={`flex items-center justify-between p-6 transition-colors rounded-[2rem] hover:bg-slate-50/50 dark:hover:bg-slate-800/50 active:scale-[0.98] cursor-pointer ${isDailyToolsOpen ? 'pb-4 rounded-b-none' : ''}`}
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-purple-50 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 rounded-xl group-hover/card:scale-110 group-hover/card:rotate-12 transition-all">
              <Sun size={18} strokeWidth={2.5} />
            </div>
            <span className="text-sm font-black uppercase tracking-widest text-slate-800 dark:text-slate-200 transition-colors">Suivi Quotidien</span>
          </div>
          <div className={`p-1.5 rounded-full bg-slate-50 dark:bg-slate-800 text-slate-400 dark:text-slate-500 transition-transform duration-300 ${isDailyToolsOpen ? 'rotate-180' : ''}`}>
            <ChevronUp size={16} strokeWidth={2.5} />
          </div>
        </button>

        <div className={`grid transition-all duration-300 ease-in-out ${isDailyToolsOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
          <div className="overflow-hidden">
            <div className="px-6 pb-6 flex flex-col gap-6">

              {/* Humeur + Focus Audio */}
              <div className="flex gap-4">
                <div className="flex-1">
                  <span className="text-[10px] uppercase font-black tracking-widest text-slate-400 dark:text-slate-500 mb-2 block">Énergie</span>
                  <div className="flex justify-between bg-slate-50 dark:bg-slate-950 p-1.5 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-inner">
                    {['😁', '😐', '😫', '😴'].map(emoji => (
                      <button key={emoji} type="button" onClick={() => setMood(emoji)}
                        className={`text-lg transition-all p-2 rounded-xl cursor-pointer ${mood === emoji ? 'scale-110 drop-shadow-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm' : 'opacity-40 grayscale hover:grayscale-0 hover:opacity-100 hover:scale-105'}`}>
                        {emoji}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex-1">
                  <span className="text-[10px] uppercase font-black tracking-widest text-slate-400 dark:text-slate-500 mb-2 block">Focus Audio</span>
                  <div className="flex justify-between gap-2 bg-slate-50 dark:bg-slate-950 p-1.5 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-inner">
                    {[
                      { key: 'rain',  Icon: CloudRain, active: 'bg-blue-50 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 shadow-sm border border-blue-100 dark:border-blue-800' },
                      { key: 'cafe',  Icon: Coffee,    active: 'bg-amber-50 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400 shadow-sm border border-amber-100 dark:border-amber-800' },
                      { key: 'waves', Icon: Waves,     active: 'bg-teal-50 dark:bg-teal-900/40 text-teal-600 dark:text-teal-400 shadow-sm border border-teal-100 dark:border-teal-800' },
                    ].map(({ key, Icon, active }) => (
                      <button key={key} type="button" onClick={() => toggleSound(key)}
                        className={`flex-1 flex justify-center p-2.5 rounded-xl transition-all cursor-pointer ${activeSound === key ? active : 'text-slate-400 hover:bg-white dark:hover:bg-slate-800 hover:text-slate-600 dark:hover:text-slate-300'}`}>
                        <Icon size={16} strokeWidth={2.5} />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="h-px w-full bg-slate-100 dark:bg-slate-800" />

              {/* Boîte à pensées */}
              <div className="flex flex-col">
                <div className="flex justify-between items-center mb-4">
                  <span className="text-[10px] uppercase font-black tracking-widest text-slate-400 dark:text-slate-500 flex items-center gap-2">
                    <Archive size={14} className="text-purple-500 dark:text-purple-400" /> Boîte à Pensées
                  </span>
                  <span className="text-[9px] font-black bg-purple-50 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 px-2 py-0.5 rounded-md border border-purple-100 dark:border-purple-800/50">
                    {inboxItems.length}
                  </span>
                </div>

                <form onSubmit={addInboxItem} className="mb-4 relative">
                  <input
                    type="text"
                    placeholder="Décharger le cerveau..."
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl pl-4 pr-10 py-3 text-xs font-bold text-slate-700 dark:text-slate-200 focus:outline-none focus:border-purple-400 dark:focus:border-purple-500 focus:ring-4 focus:ring-purple-50 dark:focus:ring-purple-900/20 focus:bg-white dark:focus:bg-slate-900 transition-all shadow-inner"
                    value={brainDumpInput}
                    onChange={e => setBrainDumpInput(e.target.value)}
                  />
                  <button type="submit"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 hover:text-purple-600 dark:hover:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-900/30 p-1.5 rounded-xl transition-colors cursor-pointer">
                    <Plus size={16} strokeWidth={3} />
                  </button>
                </form>

                {/* Liste inbox — scrollable, sans classe fantôme */}
                <div className="max-h-[200px] overflow-y-auto space-y-2 pr-1 mb-6">
                  {inboxItems.map(item => (
                    <div key={item.id}
                      className="flex items-start gap-3 group bg-slate-50 dark:bg-slate-800/50 p-3 rounded-2xl border border-slate-100 dark:border-slate-800 hover:bg-white dark:hover:bg-slate-800 shadow-sm hover:border-purple-200 dark:hover:border-purple-800/80 transition-all">
                      <button type="button" onClick={() => deleteInboxItem(item.id)}
                        title="Supprimer"
                        className="mt-0.5 w-4 h-4 border-2 border-slate-300 dark:border-slate-600 rounded-full group-hover:bg-rose-500 group-hover:border-rose-500 transition-colors shrink-0 flex items-center justify-center cursor-pointer">
                        <X size={10} className="text-white opacity-0 group-hover:opacity-100" strokeWidth={4} />
                      </button>
                      <button type="button" onClick={() => deleteInboxItem(item.id)}
                        className="text-xs font-bold text-slate-600 dark:text-slate-300 group-hover:line-through group-hover:text-slate-400 dark:group-hover:text-slate-500 cursor-pointer transition-all leading-snug flex-1 text-left bg-transparent border-0">
                        {item.text}
                      </button>
                      <div className="opacity-0 group-hover:opacity-100 flex items-center gap-1 transition-opacity shrink-0">
                        <button type="button"
                          onClick={e => { e.stopPropagation(); convertToSkill(item); }}
                          title="Créer une Compétence"
                          className="p-1.5 text-slate-400 dark:text-slate-500 hover:text-blue-600 dark:hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-xl transition-all cursor-pointer">
                          <Target size={16} strokeWidth={2.5} />
                        </button>
                        <button type="button"
                          onClick={e => { e.stopPropagation(); plantToGarden(item); }}
                          title="Planter dans le Jardin"
                          className="p-1.5 text-slate-400 dark:text-slate-500 hover:text-amber-600 dark:hover:text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/30 rounded-xl transition-all cursor-pointer">
                          <Sprout size={16} strokeWidth={2.5} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <button type="button" onClick={archiveDay}
                  className="w-full py-3.5 bg-slate-900 dark:bg-slate-800 text-white rounded-2xl text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-slate-800 dark:hover:bg-slate-700 transition-all active:scale-95 shadow-md cursor-pointer">
                  <CheckCircle2 size={16} strokeWidth={2.5} /> Clôturer la journée
                </button>
              </div>

            </div>
          </div>
        </div>
      </div>

      {/* ── SECTION 2 : TIMER FOCUS ── */}
      <div className="bg-slate-900 dark:bg-slate-950 rounded-[2rem] shadow-xl relative overflow-hidden group border border-slate-800 transition-all duration-300">
        <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 dark:from-purple-500/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none" />

        <div
          role="button"
          tabIndex={0}
          onClick={() => setIsTimerExpanded(v => !v)}
          onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') setIsTimerExpanded(v => !v); }}
          className="flex items-center justify-between p-4 cursor-pointer relative z-10 select-none active:bg-slate-800/50 transition-colors"
        >
          <div className="flex items-center gap-4">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center border shadow-sm transition-colors duration-300 ${isTimerRunning ? 'bg-amber-500/20 border-amber-500/50' : 'bg-slate-800 border-slate-700'}`}>
              <Zap size={20} className={isTimerRunning ? 'text-amber-400' : 'text-slate-400'} strokeWidth={2.5} />
            </div>
            <div className="flex flex-col items-start">
              <span className="text-[10px] uppercase font-black tracking-widest text-slate-400 mb-0.5">
                {isTimerRunning ? 'Deep Work' : 'Focus'}
              </span>
              <span className={`font-mono text-xl font-black tracking-wide leading-none transition-colors duration-300 ${isTimerRunning ? 'text-amber-400' : 'text-white'}`}>
                {formatTime(timeLeft)}
              </span>
            </div>
          </div>

          <button type="button"
            onClick={e => { e.stopPropagation(); setIsTimerRunning(v => !v); }}
            className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg transition-all active:scale-95 cursor-pointer ${
              isTimerRunning ? 'bg-amber-500 text-slate-900 hover:bg-amber-400' : 'bg-purple-600 text-white hover:bg-purple-500'
            }`}>
            {isTimerRunning
              ? <Pause size={18} fill="currentColor" />
              : <Play size={18} fill="currentColor" className="ml-1" />}
          </button>
        </div>

        <div className={`grid transition-all duration-300 ease-in-out ${isTimerExpanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
          <div className="overflow-hidden">
            <div className="px-4 pb-4 pt-1 flex flex-col gap-3 relative z-10">
              <div className="w-full h-px bg-slate-800 mb-2 rounded-full" />
              {deepWorkSeconds > 0 && (
                <div className="flex items-center justify-center w-full py-2.5 bg-slate-800/50 rounded-xl border border-slate-700/50 gap-2 mb-1">
                  <Clock size={14} className="text-purple-400" />
                  <span className="text-xs font-bold text-slate-400">
                    Total cumulé : <span className="text-white ml-1">{formatDeepWork(deepWorkSeconds)}</span>
                  </span>
                </div>
              )}
              <button type="button"
                onClick={e => { e.stopPropagation(); setIsTimerRunning(false); setTimeLeft(25 * 60); setIsTimerExpanded(false); }}
                className="w-full h-12 flex items-center justify-center bg-slate-800 rounded-xl hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors active:scale-95 text-xs font-black uppercase tracking-widest gap-2 cursor-pointer">
                <RotateCcw size={16} strokeWidth={2.5} /> Réinitialiser (25m)
              </button>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
};

export default SidebarWidgets;
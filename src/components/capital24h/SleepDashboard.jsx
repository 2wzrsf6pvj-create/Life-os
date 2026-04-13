import React, { useState, useEffect } from 'react';
import { Moon, Sun, Battery, BatteryMedium, BatteryFull, CheckCircle2, TrendingUp } from 'lucide-react';

const calculateSleepDuration = (start, end) => {
  let [h1, m1] = start.split(':').map(Number);
  let [h2, m2] = end.split(':').map(Number);
  let startMins = h1 * 60 + m1;
  let endMins   = h2 * 60 + m2;
  if (endMins <= startMins) endMins += 24 * 60;
  return Math.round(((endMins - startMins) / 60) * 10) / 10;
};

// ── Classes statiques par niveau d'énergie (Tailwind purge-safe) ─
const ENERGY_CLASSES = {
  rose:    { bg: 'bg-rose-100 dark:bg-rose-900/30',     text: 'text-rose-600 dark:text-rose-400',     ring: 'ring-rose-400 dark:ring-rose-500/50'    },
  orange:  { bg: 'bg-orange-100 dark:bg-orange-900/30', text: 'text-orange-600 dark:text-orange-400', ring: 'ring-orange-400 dark:ring-orange-500/50' },
  amber:   { bg: 'bg-amber-100 dark:bg-amber-900/30',   text: 'text-amber-600 dark:text-amber-400',   ring: 'ring-amber-400 dark:ring-amber-500/50'   },
  emerald: { bg: 'bg-emerald-100 dark:bg-emerald-900/30', text: 'text-emerald-600 dark:text-emerald-400', ring: 'ring-emerald-400 dark:ring-emerald-500/50' },
  teal:    { bg: 'bg-teal-100 dark:bg-teal-900/30',     text: 'text-teal-600 dark:text-teal-400',     ring: 'ring-teal-400 dark:ring-teal-500/50'    },
};

const ENERGY_LEVELS = [
  { value: 1, label: 'Épuisé',       color: 'rose',    icon: Battery      },
  { value: 2, label: 'Fatigué',      color: 'orange',  icon: Battery      },
  { value: 3, label: 'Correct',      color: 'amber',   icon: BatteryMedium },
  { value: 4, label: 'En forme',     color: 'emerald', icon: BatteryFull  },
  { value: 5, label: 'Pleine énergie', color: 'teal',  icon: BatteryFull  },
];

const SleepDashboard = () => {
  const [bedTime,  setBedTime]  = useState('23:30');
  const [wakeTime, setWakeTime] = useState('07:00');
  const [energy,   setEnergy]   = useState(3);

  // ✅ localStorage cohérent (direct OK ici car composant standalone sans hook partagé)
  const [sleepHistory, setSleepHistory] = useState(() => {
    try { return JSON.parse(localStorage.getItem('life_os_sleep_data_v1')) || []; }
    catch { return []; }
  });

  useEffect(() => {
    localStorage.setItem('life_os_sleep_data_v1', JSON.stringify(sleepHistory));
  }, [sleepHistory]);

  const duration    = calculateSleepDuration(bedTime, wakeTime);
  const targetSleep = 8.0;

  const handleSaveNight = (e) => {
    e.preventDefault();
    const todayStr = new Date().toLocaleDateString('fr-FR');
    const newEntry = { id: Date.now(), date: todayStr, bedTime, wakeTime, duration, energy };
    setSleepHistory(prev => [newEntry, ...prev.filter(e => e.date !== todayStr)].slice(0, 14));
  };

  const lastNight = sleepHistory[0];
  const avgSleep  = sleepHistory.length > 0
    ? Math.round((sleepHistory.reduce((acc, c) => acc + c.duration, 0) / sleepHistory.length) * 10) / 10
    : 0;
  const sleepDebt = Math.round((targetSleep - avgSleep) * 10) / 10;

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">

      {/* ── HEADER STATS ── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="group bg-slate-900 text-white p-6 rounded-[2rem] border border-slate-800 dark:border-slate-800/50 shadow-xl dark:shadow-black/40 flex flex-col justify-center relative overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl cursor-default">
          <Moon className="absolute top-4 right-4 text-slate-700 opacity-50 transition-all duration-700 group-hover:scale-125 group-hover:rotate-12" size={64} />
          <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1 relative z-10">Dernière nuit</h4>
          <div className="text-4xl font-black relative z-10">{lastNight ? lastNight.duration : '-'} <span className="text-xl text-slate-500">h</span></div>
          <p className="text-sm font-bold text-slate-300 mt-2 relative z-10">
            {lastNight ? `Couché à ${lastNight.bedTime}` : 'Aucune donnée'}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900/80 p-6 rounded-[2rem] border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-center transition-all duration-300 hover:-translate-y-1 hover:shadow-lg dark:hover:shadow-black/30 cursor-default">
          <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Moyenne (7j)</h4>
          <div className="text-4xl font-black text-slate-800 dark:text-slate-100">{avgSleep || '-'} <span className="text-xl text-slate-400 dark:text-slate-500">h</span></div>
          <div className="flex items-center gap-1.5 mt-2 text-sm font-bold text-slate-500 dark:text-slate-400">
            Objectif : {targetSleep}h
          </div>
        </div>

        <div className={`p-6 rounded-[2rem] border shadow-sm flex flex-col justify-center transition-all duration-300 hover:-translate-y-1 hover:shadow-lg dark:hover:shadow-black/30 cursor-default ${
          sleepDebt > 0
            ? 'bg-rose-50 dark:bg-rose-900/20 border-rose-100 dark:border-rose-900/50'
            : 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-100 dark:border-emerald-900/50'
        }`}>
          <h4 className={`text-xs font-bold uppercase tracking-widest mb-1 ${sleepDebt > 0 ? 'text-rose-400 dark:text-rose-500' : 'text-emerald-500'}`}>
            Bilan Dette Sommeil
          </h4>
          <div className={`text-3xl font-black ${sleepDebt > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
            {sleepDebt > 0 ? `-${sleepDebt}` : '0'} <span className="text-xl opacity-70">h</span>
          </div>
          <p className={`text-sm font-bold mt-2 ${sleepDebt > 0 ? 'text-rose-500 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-500'}`}>
            {sleepDebt > 0 ? 'Léger manque à rattraper.' : 'Récupération optimale !'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* ── FORMULAIRE ── */}
        <div className="bg-white dark:bg-slate-900/80 p-6 md:p-8 rounded-[2rem] border border-slate-200 dark:border-slate-800 shadow-sm transition-all hover:border-slate-300 dark:hover:border-slate-700">
          <h3 className="text-xl font-black text-slate-800 dark:text-slate-100 flex items-center gap-2 mb-6">
            <Sun size={20} className="text-amber-500 animate-[spin_10s_linear_infinite]" /> Check-in Matinal
          </h3>
          <form onSubmit={handleSaveNight} className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              {[['Couché à', bedTime, setBedTime], ['Levé à', wakeTime, setWakeTime]].map(([label, val, setter]) => (
                <div key={label} className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-100 dark:border-slate-700/50 focus-within:border-indigo-200 dark:focus-within:border-indigo-800/50 transition-colors">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-2 block">{label}</label>
                  <input type="time" value={val} onChange={e => setter(e.target.value)}
                    className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-lg font-black text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
                  />
                </div>
              ))}
            </div>

            {/* ── ÉNERGIE — ✅ classes statiques via ENERGY_CLASSES ── */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Énergie au réveil</label>
                <span className="text-xs font-black text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-md">{duration}h dormies</span>
              </div>
              <div className="flex gap-2 justify-between bg-slate-50 dark:bg-slate-800/50 p-2 rounded-2xl border border-slate-100 dark:border-slate-700/50 overflow-x-auto">
                {ENERGY_LEVELS.map(level => {
                  const Icon      = level.icon;
                  const isSelected = energy === level.value;
                  const ec        = ENERGY_CLASSES[level.color];
                  return (
                    <button key={level.value} type="button" onClick={() => setEnergy(level.value)}
                      className={`flex-1 min-w-[60px] flex flex-col items-center gap-1.5 p-3 rounded-xl transition-all duration-200 ${
                        isSelected
                          ? `bg-white dark:bg-slate-900 ${ec.text} ring-2 ${ec.ring} shadow-md scale-[1.05]`
                          : 'text-slate-400 hover:bg-white dark:hover:bg-slate-800 hover:text-slate-600 dark:hover:text-slate-300 hover:shadow-sm hover:-translate-y-0.5'
                      }`}>
                      <Icon size={20} />
                      <span className="text-[9px] font-bold uppercase tracking-wider">{level.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <button type="submit"
              className="w-full py-4 bg-indigo-600 dark:bg-indigo-500 text-white font-black rounded-xl shadow-lg shadow-indigo-500/30 hover:bg-indigo-700 dark:hover:bg-indigo-600 hover:scale-[1.02] active:scale-95 transition-all flex justify-center items-center gap-2">
              <CheckCircle2 size={20} /> Enregistrer ma nuit
            </button>
          </form>
        </div>

        {/* ── HISTORIQUE ── */}
        <div className="bg-white dark:bg-slate-900/80 p-6 md:p-8 rounded-[2rem] border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col transition-all hover:border-slate-300 dark:hover:border-slate-700">
          <h3 className="text-xl font-black text-slate-800 dark:text-slate-100 flex items-center gap-2 mb-6">
            <TrendingUp size={20} className="text-indigo-500 dark:text-indigo-400" /> Dernières nuits
          </h3>
          {sleepHistory.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-6 border-2 border-dashed border-slate-100 dark:border-slate-800 rounded-2xl">
              <Moon className="text-slate-200 dark:text-slate-700 mb-2 animate-pulse" size={32} />
              <p className="text-sm font-bold text-slate-400 dark:text-slate-500">Aucune nuit enregistrée.</p>
            </div>
          ) : (
            <div className="flex-1 space-y-3 overflow-y-auto pr-2">
              {sleepHistory.map(entry => {
                const energyData = ENERGY_LEVELS.find(l => l.value === entry.energy) || ENERGY_LEVELS[2];
                const EIcon      = energyData.icon;
                const ec         = ENERGY_CLASSES[energyData.color];
                return (
                  <div key={entry.id}
                    className="group flex items-center justify-between p-3.5 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800/50 transition-all duration-200 hover:-translate-y-1 hover:shadow-md dark:hover:shadow-black/20 hover:bg-white dark:hover:bg-slate-800 cursor-default">
                    <div className="flex items-center gap-4">
                      {/* ✅ classes statiques via ec */}
                      <div className={`w-10 h-10 rounded-lg ${ec.bg} ${ec.text} flex items-center justify-center transition-transform group-hover:scale-110`}>
                        <EIcon size={18} />
                      </div>
                      <div>
                        <h5 className="text-sm font-bold text-slate-800 dark:text-slate-200 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                          {entry.date === new Date().toLocaleDateString('fr-FR') ? "Aujourd'hui" : entry.date}
                        </h5>
                        <p className="text-xs font-bold text-slate-400 dark:text-slate-500">{entry.bedTime} - {entry.wakeTime}</p>
                      </div>
                    </div>
                    <div className="text-base font-black text-slate-700 dark:text-slate-300">{entry.duration}h</div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SleepDashboard;
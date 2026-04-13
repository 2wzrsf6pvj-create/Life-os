import React, { useState, useMemo } from 'react';
import { Zap, Check, Target, Award, Calendar, TrendingUp, BarChart2, Settings } from 'lucide-react';

import Heatmap       from './Heatmap';
import CategoryStats from './CategoryStats';
import { getDailyLimit, setDailyLimitPref } from './dojoUtils';

const PERIODS = [
  { key: 7,    label: '7j'  },
  { key: 30,   label: '30j' },
  { key: 182,  label: '6m'  },
  { key: null, label: 'Tout' },
];

const DojoStats = ({
  streak = 0,
  totalReviewed = 0,
  flashcards = [],
  dailyCount = 0,
  dailyLimit: dailyLimitProp,  // reçu depuis Dojo.jsx (déjà dynamique)
  reviewHistory = {},
  reviewedCount = 0,
  sessionStats = { hard: 0, good: 0, easy: 0 },
  successRate = 0,
  avgTime = 0,
}) => {
  const [period,      setPeriod]      = useState(null); // null = Tout
  const [showLimitEdit, setShowLimitEdit] = useState(false);
  const [limitInput,  setLimitInput]  = useState('');

  const dailyLimit = dailyLimitProp ?? getDailyLimit();

  // Historique filtré selon la période sélectionnée
  const filteredHistory = useMemo(() => {
    if (period === null) return reviewHistory;
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - period);
    cutoff.setHours(0, 0, 0, 0);
    return Object.fromEntries(
      Object.entries(reviewHistory).filter(([date]) => new Date(date) >= cutoff)
    );
  }, [reviewHistory, period]);

  // Total revues sur la période
  const periodTotal = useMemo(
    () => Object.values(filteredHistory).reduce((a, b) => a + b, 0),
    [filteredHistory]
  );

  // Streak recalculé n'a pas besoin du filtre de période (il est toujours global)
  const saveLimitPref = () => {
    const n = setDailyLimitPref(limitInput);
    setLimitInput('');
    setShowLimitEdit(false);
    // Force reload du composant parent pour que getDailyLimit() soit relus
    window.dispatchEvent(new CustomEvent('dojo_settings_changed'));
  };

  return (
    <div className="space-y-6">

      {/* Filtre de période + paramètre limite — deux zones séparées */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        {/* Pills de période */}
        <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
          {PERIODS.map(({ key, label }) => (
            <button key={String(key)} type="button" onClick={() => setPeriod(key)}
              className={`cursor-pointer px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                period === key
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}>
              {label}
            </button>
          ))}
        </div>

        {/* Paramètre limite quotidienne */}
        <div className="flex items-center gap-2">
          {showLimitEdit ? (
            <div className="flex items-center gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-1.5 shadow-sm animate-in fade-in duration-200">
              <span className="text-xs text-slate-500 dark:text-slate-400 font-bold whitespace-nowrap">Limite/jour :</span>
              <input
                type="number" min="1" max="200" autoFocus
                value={limitInput}
                onChange={e => setLimitInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') saveLimitPref(); if (e.key === 'Escape') setShowLimitEdit(false); }}
                placeholder={String(dailyLimit)}
                className="w-16 bg-transparent outline-none text-xs font-bold text-slate-800 dark:text-slate-200 text-center border-b border-purple-300 dark:border-purple-700"
              />
              <button type="button" onClick={saveLimitPref}
                className="cursor-pointer text-xs font-black text-purple-600 dark:text-purple-400 hover:text-purple-700 transition-colors">
                OK
              </button>
              <button type="button" onClick={() => setShowLimitEdit(false)}
                className="cursor-pointer text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors">
                ✕
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => { setLimitInput(String(dailyLimit)); setShowLimitEdit(true); }}
              className="cursor-pointer flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-500 dark:text-slate-400 hover:border-purple-300 dark:hover:border-purple-700 hover:text-purple-600 dark:hover:text-purple-400 transition-all shadow-sm">
              <Settings size={12} /> Limite : {dailyLimit}/j
            </button>
          )}
        </div>
      </div>

      {/* KPI GLOBAUX */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Streak',         val: `${streak}j`,                                              Icon: Zap,    color: 'text-orange-500 dark:text-orange-400', bg: 'bg-orange-50 dark:bg-orange-900/20' },
          { label: period !== null ? `Revues (${PERIODS.find(p=>p.key===period)?.label})` : 'Total revues',
            val: period !== null ? periodTotal : totalReviewed,                                       Icon: Check,  color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-900/20' },
          { label: 'Cartes actives', val: flashcards.filter(c => !c.suspended).length,               Icon: Target, color: 'text-purple-600 dark:text-purple-400', bg: 'bg-purple-50 dark:bg-purple-900/20' },
          { label: "Aujourd'hui",    val: `${dailyCount}/${dailyLimit}`,                              Icon: Award,  color: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-50 dark:bg-blue-900/20' },
        ].map((k, i) => (
          <div key={k.label} style={{ animationDelay: `${i * 100}ms` }}
            className="group bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-4 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md hover:border-purple-200 dark:hover:border-purple-800/50 animate-in fade-in zoom-in-95 slide-in-from-bottom-2 [animation-fill-mode:both]">
            <div className={`w-9 h-9 ${k.bg} ${k.color} rounded-xl flex items-center justify-center mb-3 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3`}>
              <k.Icon size={18} />
            </div>
            <div className={`text-2xl font-black ${k.color} transition-colors`}>{k.val}</div>
            <div className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mt-0.5 transition-colors">{k.label}</div>
          </div>
        ))}
      </div>

      {/* HEATMAP */}
      <div style={{ animationDelay: '400ms' }}
        className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-6 shadow-sm transition-colors animate-in fade-in slide-in-from-bottom-4 [animation-fill-mode:both]">
        <h3 className="text-sm font-black text-slate-700 dark:text-slate-200 uppercase tracking-widest mb-5 flex items-center gap-2 transition-colors">
          <Calendar size={16} className="text-purple-500 dark:text-purple-400" />
          {period !== null
            ? `Activité — ${PERIODS.find(p => p.key === period)?.label}`
            : 'Activité — Tout'}
        </h3>
        {/* Passer filteredHistory à Heatmap pour qu'elle reflète la période */}
        <Heatmap history={period !== null ? filteredHistory : reviewHistory} />
      </div>

      {/* STATS SESSION EN COURS */}
      {reviewedCount > 0 && (
        <div style={{ animationDelay: '500ms' }}
          className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-6 shadow-sm transition-colors animate-in fade-in slide-in-from-bottom-4 [animation-fill-mode:both]">
          <h3 className="text-sm font-black text-slate-700 dark:text-slate-200 uppercase tracking-widest mb-5 flex items-center gap-2 transition-colors">
            <TrendingUp size={16} className="text-purple-500 dark:text-purple-400" /> Session courante
          </h3>
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: 'Difficile', val: sessionStats.hard || 0, color: 'text-red-500 dark:text-red-400',         bg: 'bg-red-50 dark:bg-red-900/10',         border: 'border-red-100 dark:border-red-800/50'         },
              { label: 'Bon',       val: sessionStats.good || 0, color: 'text-blue-600 dark:text-blue-400',        bg: 'bg-blue-50 dark:bg-blue-900/10',        border: 'border-blue-100 dark:border-blue-800/50'       },
              { label: 'Facile',    val: sessionStats.easy || 0, color: 'text-emerald-600 dark:text-emerald-400',  bg: 'bg-emerald-50 dark:bg-emerald-900/10',  border: 'border-emerald-100 dark:border-emerald-800/50' },
            ].map(s => (
              <div key={s.label} className={`${s.bg} border ${s.border} rounded-2xl p-4 text-center transition-colors`}>
                <div className={`text-3xl font-black ${s.color} transition-colors`}>{s.val}</div>
                <div className="text-xs font-bold text-slate-500 dark:text-slate-400 mt-1 transition-colors">{s.label}</div>
              </div>
            ))}
          </div>
          <div className="flex gap-6 mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 transition-colors">
            <div>
              <span className="text-xs text-slate-400 dark:text-slate-500 font-bold transition-colors">Réussite </span>
              <span className="font-black text-emerald-600 dark:text-emerald-400 transition-colors">{successRate || 0}%</span>
            </div>
            <div>
              <span className="text-xs text-slate-400 dark:text-slate-500 font-bold transition-colors">Moy/carte </span>
              <span className="font-black text-purple-600 dark:text-purple-400 transition-colors">{avgTime || 0}s</span>
            </div>
          </div>
        </div>
      )}

      {/* MAÎTRISE PAR CATÉGORIE */}
      <div style={{ animationDelay: reviewedCount > 0 ? '600ms' : '500ms' }}
        className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-6 shadow-sm transition-colors animate-in fade-in slide-in-from-bottom-4 [animation-fill-mode:both]">
        <h3 className="text-sm font-black text-slate-700 dark:text-slate-200 uppercase tracking-widest mb-5 flex items-center gap-2 transition-colors">
          <BarChart2 size={16} className="text-purple-500 dark:text-purple-400" /> Maîtrise par catégorie
        </h3>
        <CategoryStats flashcards={flashcards} />
      </div>
    </div>
  );
};

export default DojoStats;
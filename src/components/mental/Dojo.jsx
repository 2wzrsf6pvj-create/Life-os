import React, { useState, useEffect } from 'react';
import { Target, Zap, Play, Filter, Plus, BarChart2, Upload, ChevronDown } from 'lucide-react';

import {
  getDailyCount,
  getReviewHistory,
  computeStreak,
  getDailyLimit,   // FIX — dynamique au lieu de la constante DAILY_LIMIT
} from './dojo/dojoUtils';

import DojoReview from './dojo/DojoReview';
import DojoManage from './dojo/DojoManage';
import DojoAdd    from './dojo/DojoAdd';
import DojoStats  from './dojo/DojoStats';

const TABS = [
  { id: 'review', label: 'Réviser',  Icon: Play     },
  { id: 'manage', label: 'Gérer',    Icon: Filter   },
  { id: 'add',    label: 'Ajouter',  Icon: Plus     },
  { id: 'stats',  label: 'Stats',    Icon: BarChart2 },
];

const Dojo = ({ flashcards, setFlashcards }) => {
  const [mode,       setMode]       = useState('review');
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const [sessionStats,   setSessionStats]   = useState({ hard: 0, good: 0, easy: 0, times: [] });
  const [reviewedCount,  setReviewedCount]  = useState(0);
  const [dailyCount,     setDailyCount]     = useState(getDailyCount);
  const [reviewHistory,  setReviewHistory]  = useState(getReviewHistory);

  // FIX — getDailyLimit() dynamique (lit depuis localStorage à chaque render)
  const dailyLimit = getDailyLimit();

  // FIX — Escape ferme le dropdown (cohérence avec Mental.jsx)
  useEffect(() => {
    const handleEscape = (e) => { if (e.key === 'Escape') setIsMenuOpen(false); };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, []);

  // Navigation depuis DojoReview état vide → onglet Ajouter
  useEffect(() => {
    const handleGotoAdd = () => setMode('add');
    window.addEventListener('dojo_goto_add', handleGotoAdd);
    return () => window.removeEventListener('dojo_goto_add', handleGotoAdd);
  }, []);

  const streak       = computeStreak(reviewHistory);
  const totalReviewed = Object.values(reviewHistory).reduce((a, b) => a + b, 0);

  const newCardsToday   = flashcards.filter(c => !c.suspended && (c.repetitions || 0) === 0);
  const dueCards        = flashcards.filter(c => !c.suspended && (c.repetitions || 0) > 0 && c.nextReview <= Date.now());
  const newCardsLimited = newCardsToday.slice(0, Math.max(0, dailyLimit - dailyCount));

  const cardsToReview = [...dueCards, ...newCardsLimited];
  const totalToReview = cardsToReview.length + reviewedCount;

  const avgTime = sessionStats.times.length
    ? (sessionStats.times.reduce((a, b) => a + b, 0) / sessionStats.times.length).toFixed(1)
    : 0;
  const successRate = reviewedCount
    ? Math.round(((sessionStats.good + sessionStats.easy) / reviewedCount) * 100)
    : 0;

  const activeTab  = TABS.find(t => t.id === mode) || TABS[0];
  const ActiveIcon = activeTab.Icon;

  return (
    <div className="max-w-4xl mx-auto h-full flex flex-col pb-8">

      {/* HEADER / NAVIGATION */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end mb-6 gap-4 animate-in fade-in duration-500">
        <div>
          <h2 className="text-3xl font-black text-slate-900 dark:text-white flex items-center gap-2 tracking-tight transition-colors">
            <Target className="text-purple-600 dark:text-purple-400 transition-colors" /> Dojo
          </h2>
          <div className="flex items-center gap-3 mt-2 flex-wrap transition-colors">
            <span className="text-xs text-slate-400 dark:text-slate-500 font-bold">{cardsToReview.length} à réviser</span>
            <span className="text-slate-200 dark:text-slate-700">·</span>
            <span className="text-xs text-slate-400 dark:text-slate-500 font-bold">{flashcards.filter(c => !c.suspended).length} actives</span>
            <span className="text-slate-200 dark:text-slate-700">·</span>
            <span className="flex items-center gap-1 text-xs font-bold text-orange-500 dark:text-orange-400">
              <Zap size={12} className="fill-orange-400 dark:fill-orange-500" />{streak}j streak
            </span>
            {dailyCount >= dailyLimit && (
              <span className="text-[10px] bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800/50 px-2 py-0.5 rounded-full font-bold transition-colors">
                Limite {dailyLimit}/j
              </span>
            )}
          </div>
        </div>

        {/* Menu déroulant */}
        <div className="relative w-full sm:w-auto z-40">
          {/* FIX — cursor-pointer */}
          <button
            type="button"
            onClick={() => setIsMenuOpen(prev => !prev)}
            className={`cursor-pointer flex items-center justify-between gap-4 px-5 py-3 w-full sm:w-48 border rounded-xl text-sm font-bold transition-all duration-300 active:scale-95 ${
              isMenuOpen
                ? 'bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700 shadow-inner'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm hover:border-slate-300 dark:hover:border-slate-700'
            }`}
          >
            <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200">
              <ActiveIcon size={16} className="text-purple-600 dark:text-purple-400" />
              {activeTab.label}
            </div>
            <ChevronDown size={16} className={`text-slate-400 transition-transform duration-300 ${isMenuOpen ? 'rotate-180' : ''}`} />
          </button>

          {isMenuOpen && (
            <>
              <div className="fixed inset-0 z-30" onClick={() => setIsMenuOpen(false)} />
              <div className="absolute right-0 top-[calc(100%+8px)] w-full sm:w-48 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl z-50 p-1.5 animate-in fade-in slide-in-from-top-2 transition-colors">
                {TABS.map(({ id, label, Icon }) => {
                  const isActive = mode === id;
                  return (
                    // FIX — cursor-pointer
                    <button
                      key={id}
                      type="button"
                      onClick={() => { setMode(id); setIsMenuOpen(false); }}
                      className={`cursor-pointer w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-bold transition-all ${
                        isActive
                          ? 'bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-400 shadow-sm'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <Icon size={14} className={isActive ? 'text-purple-600 dark:text-purple-400' : 'text-slate-400'} />
                      {label}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>

      {/* ROUTAGE DES SOUS-VUES */}
      <div className="flex-1 w-full">
        {mode === 'review' && (
          <DojoReview
            flashcards={flashcards} setFlashcards={setFlashcards}
            cardsToReview={cardsToReview} totalToReview={totalToReview}
            reviewedCount={reviewedCount} setReviewedCount={setReviewedCount}
            sessionStats={sessionStats} setSessionStats={setSessionStats}
            dailyCount={dailyCount} setDailyCount={setDailyCount}
            setReviewHistory={setReviewHistory}
            successRate={successRate} avgTime={avgTime}
          />
        )}
        {mode === 'manage' && (
          <DojoManage flashcards={flashcards} setFlashcards={setFlashcards} />
        )}
        {mode === 'add' && (
          <DojoAdd flashcards={flashcards} setFlashcards={setFlashcards} setMode={setMode} />
        )}
        {mode === 'stats' && (
          <DojoStats
            streak={streak} totalReviewed={totalReviewed} flashcards={flashcards}
            dailyCount={dailyCount} dailyLimit={dailyLimit}
            reviewHistory={reviewHistory} reviewedCount={reviewedCount}
            sessionStats={sessionStats} successRate={successRate} avgTime={avgTime}
          />
        )}
      </div>
    </div>
  );
};

export default Dojo;
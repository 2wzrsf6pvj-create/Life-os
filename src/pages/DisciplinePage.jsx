import React, { useState, useEffect } from 'react';
import { ArrowLeft, LayoutDashboard, Trophy, Repeat, Target, Zap } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';

import ScoreCard      from '../components/discipline/ScoreCard';
import GoalsCard      from '../components/discipline/GoalsCard';
import HabitGrid      from '../components/discipline/HabitGrid';
// FIX — ReflectionCard était importé mais jamais rendu dans le JSX
import ReflectionCard from '../components/discipline/ReflectionCard';
import { ConfirmModal }        from '../components/ui/ConfirmModal';
import { useDisciplineEngine } from '../hooks/useDisciplineEngine';

const TABS = [
  { id: 'hub',       label: 'Synthèse',  Icon: LayoutDashboard },
  { id: 'objectifs', label: 'Objectifs', Icon: Trophy          },
  { id: 'system',    label: 'Systèmes',  Icon: Repeat          },
];

const SUBTITLE = {
  hub:       'Alignement Objectifs & Systèmes',
  objectifs: 'La Cible — le Pourquoi',
  system:    'La Machine — le Comment',
};

const VIEW_ANIM = 'animate-in fade-in slide-in-from-bottom-4 duration-500';

const Discipline = () => {
  const location = useLocation();

  // Persistance de l'onglet actif via sessionStorage
  const [activeTab, setActiveTab] = useState(() => {
    const fromState   = location.state?.tab;
    const fromSession = sessionStorage.getItem('discipline_active_tab');
    return fromState || fromSession || 'hub';
  });

  const handleSetActiveTab = (tab) => {
    setActiveTab(tab);
    sessionStorage.setItem('discipline_active_tab', tab);
  };

  useEffect(() => {
    if (location.state?.tab) handleSetActiveTab(location.state.tab);
  }, [location.state]); // eslint-disable-line react-hooks/exhaustive-deps

  const {
    goals, setGoals,
    habits, habitHistory, progress, completedCount,
    toggleHabit, addHabit, deleteHabit, moveHabit,
    confirmModal, setConfirmModal, confirmDelete,
    streakWarning, setStreakWarning, applyToggle,
  } = useDisciplineEngine();

  const habitGridProps = {
    habits, toggleHabit, addHabit, deleteHabit, moveHabit,
    habitHistory, streakWarning, setStreakWarning, applyToggle,
  };

  return (
    <div
      className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 text-slate-800 dark:text-slate-200 font-sans p-4 md:p-8 relative selection:bg-indigo-100 dark:selection:bg-indigo-900/50 transition-colors duration-500 animate-in fade-in slide-in-from-bottom-2 duration-300"
      translate="no"
    >
      <div className="fixed inset-0 z-0 pointer-events-none opacity-40 dark:hidden transition-opacity duration-500 bg-[radial-gradient(#CBD5E1_1px,transparent_1px)] bg-[size:24px_24px]" />
      <div className="fixed inset-0 z-0 pointer-events-none hidden dark:block opacity-40 transition-opacity duration-500 bg-[radial-gradient(#1E293B_1px,transparent_1px)] bg-[size:24px_24px]" />

      {confirmModal && (
        <ConfirmModal
          message={`"${confirmModal.label}" sera définitivement supprimé de votre système.`}
          onConfirm={confirmDelete}
          onCancel={() => setConfirmModal(null)}
        />
      )}

      <div className="relative z-10 max-w-6xl mx-auto pb-12">

        {/* ── EN-TÊTE ── */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 animate-in fade-in slide-in-from-top-4 duration-500">
          <div className="flex items-center gap-4">
            <Link
              to="/dashboard"
              title="Retour au Dashboard"
              aria-label="Retour au Dashboard"
              className="shrink-0 flex items-center justify-center p-2.5 bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200/60 dark:border-slate-800/60 hover:bg-slate-50 dark:hover:bg-slate-800 hover:-translate-x-1 transition-all text-slate-500 dark:text-slate-400"
            >
              <ArrowLeft size={20} />
            </Link>
            <div>
              <h1 className="text-3xl font-bold text-slate-900 dark:text-white tracking-tight transition-colors">
                QG de Performance
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-bold uppercase tracking-widest mt-1 transition-colors">
                {SUBTITLE[activeTab]}
              </p>
            </div>
          </div>

          <nav
            aria-label="Navigation des vues"
            className="flex bg-white/60 dark:bg-slate-900/60 backdrop-blur-md p-1.5 rounded-2xl border border-slate-200/60 dark:border-slate-800/60 shadow-sm z-30 transition-colors duration-500"
          >
            {TABS.map(({ id, label, Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleSetActiveTab(id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`cursor-pointer flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all duration-300 ${
                    isActive
                      ? 'bg-white dark:bg-slate-800 shadow-sm text-indigo-600 dark:text-indigo-400'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <Icon size={15} className={isActive ? 'text-indigo-500 dark:text-indigo-400' : ''} aria-hidden="true" />
                  <span className="hidden sm:inline">{label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* ── VUE : SYNTHÈSE HUB ── */}
        {activeTab === 'hub' && (
          <div key="hub" className={VIEW_ANIM}>

            {/* Score compact */}
            <div className="flex items-center gap-4 mb-6 px-5 py-3.5 bg-slate-900 dark:bg-slate-950 rounded-2xl border border-slate-800 shadow-sm">
              <div className="flex items-center gap-3 flex-1">
                <div className="p-2 bg-white/5 rounded-xl border border-white/10">
                  <Zap size={15} className="text-indigo-400 fill-indigo-500/20" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">Score du jour</p>
                  <p className="text-xl font-black text-white tracking-tight leading-none">{progress}%</p>
                </div>
              </div>
              <div className="flex-1 max-w-xs">
                <div className="flex justify-between text-[10px] text-slate-500 font-medium mb-1.5">
                  <span>Progression</span>
                  <span>{completedCount}/{habits.length}</span>
                </div>
                <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-indigo-600 to-indigo-400 rounded-full transition-all duration-1000 ease-out"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
              <p className="hidden sm:block text-[10px] text-slate-500 italic font-serif opacity-70">
                "La consistance bat l'intensité."
              </p>
            </div>

            {/* Grille Cible + Machine */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="flex items-center gap-2 px-1">
                  <Target size={13} className="text-amber-500 dark:text-amber-400" aria-hidden="true" />
                  <p className="text-[10px] font-black text-amber-600 dark:text-amber-400 uppercase tracking-widest transition-colors duration-200">
                    La Cible — le Pourquoi
                  </p>
                </div>
                <GoalsCard goals={goals} setGoals={setGoals} compact={true} onViewAll={() => handleSetActiveTab('objectifs')} />
              </div>

              <div className="space-y-4">
                <div className="flex items-center gap-2 px-1">
                  <Zap size={13} className="text-indigo-500 dark:text-indigo-400" aria-hidden="true" />
                  <p className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest transition-colors duration-200">
                    La Machine — le Comment
                  </p>
                </div>
                <HabitGrid
                  {...habitGridProps}
                  compact={true}
                  onViewAll={() => handleSetActiveTab('system')}
                />
              </div>
            </div>

            {/* FIX — ReflectionCard rendu dans le hub (journal quotidien + rétroviseur) */}
            <div className="mt-6 space-y-2">
              <div className="flex items-center gap-2 px-1">
                <p className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest">
                  Journal & Réflexion
                </p>
              </div>
              <ReflectionCard />
            </div>

          </div>
        )}

        {/* ── VUE : OBJECTIFS ── */}
        {activeTab === 'objectifs' && (
          <div key="objectifs" className={`max-w-2xl mx-auto mt-10 ${VIEW_ANIM}`}>
            <div className="text-center mb-8">
              <div className="w-16 h-16 bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 rounded-2xl flex items-center justify-center mx-auto mb-4 rotate-3 shadow-sm border border-amber-100 dark:border-amber-800/30 transition-colors duration-300">
                <Trophy size={32} aria-hidden="true" />
              </div>
              <h2 className="text-2xl font-bold text-slate-800 dark:text-white transition-colors duration-300">
                Vos Objectifs Stratégiques
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 transition-colors duration-300">
                La Cible — votre Pourquoi
              </p>
            </div>
            <GoalsCard goals={goals} setGoals={setGoals} />
          </div>
        )}

        {/* ── VUE : SYSTÈMES ── */}
        {activeTab === 'system' && (
          <div key="system" className={`max-w-4xl mx-auto mt-8 space-y-6 ${VIEW_ANIM}`}>
            <div className="text-center mb-8">
              <div className="w-16 h-16 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 rounded-2xl flex items-center justify-center mx-auto mb-4 rotate-3 shadow-sm border border-indigo-100 dark:border-indigo-800/30 transition-colors duration-300">
                <Repeat size={32} aria-hidden="true" />
              </div>
              <h2 className="text-2xl font-bold text-slate-800 dark:text-white transition-colors duration-300">
                Votre Machine
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 transition-colors duration-300">
                Les systèmes quotidiens — votre Comment
              </p>
            </div>
            <ScoreCard totalHabits={habits.length} progress={progress} completedCount={completedCount} />
            <HabitGrid {...habitGridProps} />
          </div>
        )}

      </div>
    </div>
  );
};

export default Discipline;
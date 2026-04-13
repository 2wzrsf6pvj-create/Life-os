import React from 'react';
import { ChevronLeft, Calendar as CalendarIcon, Activity, Dumbbell, Wind, Coffee } from 'lucide-react';
import { Link } from 'react-router-dom';

import MonthlyCalendar from '../components/health/agenda/MonthlyCalendar';
import SessionPreview from '../components/health/agenda/SessionPreview';
import SessionActive from '../components/health/agenda/SessionActive';
import SessionRecap from '../components/health/agenda/SessionRecap';
import { useAgendaEngine } from '../hooks/useAgendaEngine';

// Rendu des icônes déporté (Adapté Dark Mode)
const getIconForType = (type, size = 20) => {
  if (type === 'muscu') return <Dumbbell size={size} className="text-red-800 dark:text-red-400" />;
  if (type === 'cardio') return <Wind size={size} className="text-blue-500 dark:text-blue-400" />;
  return <Coffee size={size} className="text-slate-400 dark:text-slate-500" />;
};

const Agenda = () => {
  const {
    healthData, selectedDate, setSelectedDate,
    isSessionActive, setIsSessionActive, activeSession, setActiveSession,
    sessionNote, setSessionNote, isToday, historyForDate, templateForDay,
    startSession, startCustomSession, finishAndSaveSession
  } = useAgendaEngine();

  return (
    // DARK MODE : Fond global (slate-950)
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 text-slate-800 dark:text-slate-200 font-sans p-4 md:p-8 relative selection:bg-red-200 dark:selection:bg-red-900/50 transition-colors duration-500" translate="no">
      
      {/* BACKGROUND PATTERN : Double calque (Jour/Nuit) */}
      <div className="fixed inset-0 z-0 pointer-events-none opacity-40 dark:hidden transition-opacity duration-500 bg-[radial-gradient(#CBD5E1_1px,transparent_1px)] bg-[size:24px_24px]"></div>
      <div className="fixed inset-0 z-0 pointer-events-none hidden dark:block opacity-40 transition-opacity duration-500 bg-[radial-gradient(#1E293B_1px,transparent_1px)] bg-[size:24px_24px]"></div>

      <div className="max-w-7xl mx-auto relative z-10 pb-20 animate-in fade-in duration-500">
        
        {/* EN-TÊTE */}
        {/* DARK MODE : Boîte en-tête */}
        <div className="flex items-center justify-between mb-8 bg-white dark:bg-slate-900 p-4 rounded-2xl shadow-sm border border-slate-200/60 dark:border-slate-800/60 transition-colors">
          <div className="flex items-center gap-4">
            <Link to="/health" className="p-2.5 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700/80 text-slate-500 dark:text-slate-400 transition-colors">
              <ChevronLeft size={20} />
            </Link>
            <h1 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2 tracking-tight transition-colors">
              <CalendarIcon className="text-red-800 dark:text-red-500" size={24} /> Agenda Sportif
            </h1>
          </div>
          {isSessionActive && (
            // DARK MODE : Badge Entraînement en cours
            <div className="hidden md:flex items-center gap-2 bg-red-50 dark:bg-red-900/20 px-4 py-2 rounded-xl border border-red-200 dark:border-red-900/50 text-red-800 dark:text-red-400 font-bold text-sm animate-pulse transition-colors">
              <Activity size={18} /> Entraînement en cours
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          
          {/* CALENDRIER */}
          <div className="lg:col-span-4 flex flex-col gap-6">
            <MonthlyCalendar
              selectedDate={selectedDate} setSelectedDate={setSelectedDate}
              healthData={healthData} setIsSessionActive={setIsSessionActive}
            />
          </div>

          {/* DÉTAIL DU JOUR */}
          <div className="lg:col-span-8 flex flex-col gap-6">
            
            {/* BANNIÈRE DU JOUR */}
            {/* DARK MODE : Déjà sombre de base, on ajuste légèrement la bordure pour que ça respire la nuit */}
            <div className="flex items-center justify-between bg-slate-900 dark:bg-slate-950 text-white p-5 rounded-[2rem] shadow-xl border border-slate-800 transition-colors">
              <div>
                <h2 className="text-xl md:text-2xl font-black">
                  {isToday ? "Aujourd'hui" : selectedDate.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
                </h2>
                <p className="text-red-400 text-xs font-bold uppercase tracking-widest mt-1">Programme : {templateForDay.focus || "Repos"}</p>
              </div>
              <div className="p-3 bg-white/10 rounded-2xl backdrop-blur-sm border border-white/5">
                {getIconForType(templateForDay.type, 24)}
              </div>
            </div>

            {/* ROUTEUR DE SÉANCE */}
            {historyForDate ? (
              <SessionRecap historyForDate={historyForDate} />
            ) : isSessionActive && activeSession ? (
              <SessionActive
                activeSession={activeSession} setActiveSession={setActiveSession}
                finishAndSaveSession={finishAndSaveSession} sessionNote={sessionNote} setSessionNote={setSessionNote}
                healthData={healthData}
              />
            ) : (
              <SessionPreview
                templateForDay={templateForDay}
                startSession={startSession}
                startCustomSession={startCustomSession}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Agenda;
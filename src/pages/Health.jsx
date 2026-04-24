import React, { useState, useEffect } from 'react';
import { Flame, Dumbbell, History, RotateCw, Trash2, X, ChevronUp } from 'lucide-react';

import useHealthData from '../hooks/useHealthData';
import { useModulePalette } from '../hooks/useModulePalette';
import HealthHeader from '../components/health/HealthHeader';
import FocusCard from '../components/health/FocusCard';
import WeekWidget from '../components/health/WeekWidget';
import Metabolisme from '../components/health/metabolism/Metabolisme';
import Supplements from '../components/health/Supplements'; 
import Protocol from '../components/health/Protocol';
import Journal from '../components/health/Journal';
import ExerciseRegistry from '../components/health/ExerciseRegistry';
import HealthCharts from '../components/health/HealthCharts';

// ─── MODALE RESET (ADAPTÉE DARK MODE) ────────────────────────────────────────────────────────────
const ConfirmModal = ({ onConfirm, onCancel }) => (
  // DARK MODE : Fond et modale de confirmation
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/20 dark:bg-black/60 backdrop-blur-sm animate-in fade-in duration-200 transition-colors">
    <div className="bg-white dark:bg-slate-900 rounded-[2rem] shadow-2xl shadow-red-900/10 dark:shadow-none border border-slate-200 dark:border-slate-800 p-8 max-w-sm w-full mx-4 animate-in zoom-in-95 slide-in-from-bottom-4 duration-250 transition-colors">
      <div className="flex items-start justify-between mb-6">
        <div className="w-12 h-12 bg-red-50 dark:bg-red-900/20 rounded-2xl flex items-center justify-center animate-in zoom-in duration-300 ring-4 ring-red-50/50 dark:ring-red-900/10 transition-colors">
          <Trash2 size={20} className="text-red-500 dark:text-red-400" />
        </div>
        <button onClick={onCancel} className="text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 hover:rotate-90 transition-all duration-300 p-2 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full">
          <X size={18} />
        </button>
      </div>
      <h3 className="text-lg font-black text-slate-800 dark:text-white mb-2 transition-colors">Réinitialiser les données ?</h3>
      <p className="text-sm font-bold text-slate-500 dark:text-slate-400 mb-8 leading-relaxed transition-colors">Poids, nutrition, programme et historique seront remis à zéro. Le registre d'exercices est préservé.</p>
      <div className="flex gap-4">
        <button onClick={onCancel} className="flex-1 px-4 py-3.5 rounded-xl text-sm font-black border-2 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all duration-200 active:scale-95">
          Annuler
        </button>
        <button onClick={onConfirm} className="flex-1 px-4 py-3.5 rounded-xl text-sm font-black bg-red-500 dark:bg-red-600 text-white hover:bg-red-600 dark:hover:bg-red-700 hover:shadow-lg hover:shadow-red-500/30 transition-all duration-200 active:scale-95">
          Réinitialiser
        </button>
      </div>
    </div>
  </div>
);

// ─── PAGE HEALTH ─────────────────────────────────────────────────────────────
const Health = () => {
  const palette = useModulePalette('health');
  const { healthData, setHealthData, resetHealthData } = useHealthData();

  const [activeView, setActiveViewRaw] = useState(() => {
    return sessionStorage.getItem('health_active_view') || 'dashboard';
  });
  const setActiveView = (view) => {
    sessionStorage.setItem('health_active_view', view);
    setActiveViewRaw(view);
  };

  const [selectedDay, setSelectedDay] = useState(null);

  const [collapsedWidgets, setCollapsedWidgets] = useState({
    metabolisme: false,
    journal: false
  });

  const toggleWidget = (key) => {
    setCollapsedWidgets(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleBack = () => {
    if (activeView !== 'dashboard') {
      setActiveView('dashboard');
      setSelectedDay(null);
    }
  };
  
  const [isNavOpen, setIsNavOpen] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);

  const days = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];
  const todayName = days[new Date().getDay()];

  useEffect(() => {
    const handleKeyDown = (e) => { if (e.key === 'Escape') setIsNavOpen(false); };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleConfirmReset = () => {
    resetHealthData();
    setShowResetModal(false);
  };

  return (
    // DARK MODE : Fond global (slate-950)
    <div data-theme={palette} className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 text-slate-800 dark:text-slate-200 font-sans p-4 md:p-8 relative selection:bg-red-200 dark:selection:bg-red-900/50 transition-colors duration-500" translate="no">
      
      {/* BACKGROUND PATTERN : Double calque (Jour/Nuit) */}
      <div className="fixed inset-0 z-0 pointer-events-none opacity-40 dark:hidden transition-opacity duration-500 bg-[radial-gradient(#CBD5E1_1px,transparent_1px)] bg-[size:24px_24px]"></div>
      <div className="fixed inset-0 z-0 pointer-events-none hidden dark:block opacity-40 transition-opacity duration-500 bg-[radial-gradient(#1E293B_1px,transparent_1px)] bg-[size:24px_24px]"></div>

      {showResetModal && (
        <ConfirmModal onConfirm={handleConfirmReset} onCancel={() => setShowResetModal(false)} />
      )}

      <div className="max-w-[1400px] mx-auto relative z-10 animate-in fade-in duration-500">

        <HealthHeader
          healthData={healthData}
          setHealthData={setHealthData}
          activeView={activeView}
          setActiveView={setActiveView}
          isNavOpen={isNavOpen}
          setIsNavOpen={setIsNavOpen}
          onBack={handleBack}
        />

        <div key={activeView} className="w-full relative z-0 animate-in fade-in slide-in-from-bottom-2 duration-300">

          {/* ── SYNTHÈSE (Main + Sidebar) ── */}
          {activeView === 'dashboard' && (
            <div className="flex flex-col gap-6 lg:gap-8 pb-24">

              {/* LIGNE 1 : Focus */}
              <div className="w-full">
                <FocusCard healthData={healthData} todayName={todayName} />
              </div>

              {/* LIGNE 2 : Colonnes GAUCHE et DROITE */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 lg:gap-8 items-start">
                
                {/* ── COLONNE GAUCHE (8/12) ── */}
                <div className="xl:col-span-8">
                  <WeekWidget 
                    healthData={healthData} 
                    todayName={todayName} 
                    onEditClick={() => setActiveView('workout')}
                    onDayClick={(day) => { setSelectedDay(day); setActiveView('workout'); }}
                  />
                </div>
                
                {/* ── COLONNE DROITE (4/12) : LA SIDEBAR ── */}
                <div className="xl:col-span-4 flex flex-col gap-6 lg:gap-8">
                  
                  {/* Widget 1 : MÉTABOLISME */}
                  {/* DARK MODE : Boîte Métabolisme */}
                  <div className="flex flex-col bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 rounded-[2.5rem] shadow-sm relative overflow-hidden transition-all duration-500 hover:-translate-y-1 hover:shadow-xl hover:shadow-orange-900/5 dark:hover:shadow-none hover:border-orange-200/50 dark:hover:border-orange-900/50 group">
                    <div className="absolute -right-6 -top-6 w-32 h-32 bg-orange-50 dark:bg-orange-900/10 rounded-full blur-3xl pointer-events-none transition-transform duration-700 group-hover:scale-150" />
                    
                    <div 
                      onClick={() => toggleWidget('metabolisme')}
                      className={`flex items-center justify-between relative z-10 cursor-pointer p-6 md:p-8 transition-all duration-300 ${collapsedWidgets.metabolisme ? 'pb-6 md:pb-8' : 'pb-0'}`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-orange-50 dark:bg-orange-900/20 text-orange-500 dark:text-orange-400 rounded-2xl group-hover:bg-orange-100 dark:group-hover:bg-orange-900/40 group-hover:scale-110 group-hover:rotate-12 transition-all">
                          <Flame size={20} strokeWidth={2.5} />
                        </div>
                        <h2 className="text-sm font-black text-slate-800 dark:text-white uppercase tracking-widest flex items-center gap-2 transition-colors">
                          Métabolisme
                          <span className="text-slate-300 dark:text-slate-600 transition-transform duration-300" style={{ transform: collapsedWidgets.metabolisme ? 'rotate(-180deg)' : 'rotate(0deg)' }}>
                            <ChevronUp size={16} />
                          </span>
                        </h2>
                      </div>
                    </div>

                    <div className={`grid transition-all duration-300 ease-in-out ${collapsedWidgets.metabolisme ? 'grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr] opacity-100'}`}>
                      <div className="overflow-hidden">
                        <div className="px-6 pb-6 md:px-8 md:pb-8 pt-6 relative z-10">
                          <Metabolisme healthData={healthData} setHealthData={setHealthData} />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Widget 2 : COMPLÉMENTS */}
                  <Supplements />
                  
                  {/* Widget 3 : JOURNAL MINI */}
                  {/* DARK MODE : Boîte Journal Mini */}
                  <div className="flex flex-col bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 rounded-[2.5rem] shadow-sm transition-all duration-500 hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-900/5 dark:hover:shadow-none hover:border-slate-300 dark:hover:border-slate-700 group">
                    
                    <div 
                      onClick={() => toggleWidget('journal')}
                      className={`flex items-center justify-between cursor-pointer p-6 md:p-8 transition-all duration-300 ${collapsedWidgets.journal ? 'pb-6 md:pb-8' : 'pb-0'}`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-slate-100 dark:bg-slate-800 rounded-2xl text-slate-500 dark:text-slate-400 group-hover:bg-slate-200 dark:group-hover:bg-slate-700 group-hover:scale-110 transition-all">
                          <History size={20} strokeWidth={2.5} />
                        </div>
                        <h2 className="text-sm font-black text-slate-800 dark:text-white uppercase tracking-widest flex items-center gap-2 transition-colors">
                          Journal
                          <span className="text-slate-300 dark:text-slate-600 transition-transform duration-300" style={{ transform: collapsedWidgets.journal ? 'rotate(-180deg)' : 'rotate(0deg)' }}>
                            <ChevronUp size={16} />
                          </span>
                        </h2>
                      </div>
                      <button
                        onClick={(e) => { e.stopPropagation(); setActiveView('history'); }}
                        className="text-[10px] font-black text-slate-400 dark:text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors uppercase tracking-widest bg-slate-50 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 px-4 py-2 rounded-xl"
                      >
                        Tout voir
                      </button>
                    </div>

                    <div className={`grid transition-all duration-300 ease-in-out ${collapsedWidgets.journal ? 'grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr] opacity-100'}`}>
                      <div className="overflow-hidden">
                        <div className="px-6 pb-6 md:px-8 md:pb-8 pt-8 max-h-[300px] overflow-y-auto custom-scrollbar">
                          <Journal healthData={healthData} />
                        </div>
                      </div>
                    </div>

                  </div>
                </div>

              </div>
            </div>
          )}

          {/* ── AUTRES VUES ── */}
          
          {/* PROTOCOLE (Entraînement) */}
          {activeView === 'workout' && (
            <div className="w-full pb-24">
              {/* DARK MODE : Boîte Protocole */}
              <div className="flex flex-col bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 p-6 md:p-8 rounded-[2.5rem] shadow-sm min-h-[600px] transition-all duration-500 hover:shadow-lg dark:hover:shadow-none relative overflow-hidden group/workout">
                <div className="absolute -left-20 -top-20 w-64 h-64 bg-red-50 dark:bg-red-900/10 rounded-full blur-[80px] pointer-events-none transition-transform duration-1000 group-hover/workout:scale-150" />
                <div className="flex items-center gap-4 mb-8 relative z-10">
                  <div className="p-4 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-2xl group-hover/workout:bg-red-100 dark:group-hover/workout:bg-red-900/40 group-hover/workout:-rotate-12 transition-all">
                    <Dumbbell size={28} />
                  </div>
                  <div>
                    <h2 className="text-2xl font-black text-slate-900 dark:text-white uppercase tracking-widest transition-colors">Protocole</h2>
                    <span className="text-sm font-bold text-slate-500 dark:text-slate-400 transition-colors">Mode Focus</span>
                  </div>
                </div>
                <div className="relative z-10">
                  <Protocol healthData={healthData} setHealthData={setHealthData} selectedDay={selectedDay} />
                </div>
              </div>
            </div>
          )}

          {/* ── MÉTABOLISME & NUTRITION (Vue dédiée) ── */}
          {activeView === 'nutrition' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 lg:gap-8 items-start pb-24">
              
              {/* Colonne Gauche (8/12) : Métabolisme Complet */}
              {/* DARK MODE : Boîte Suivi Métabolique */}
              <div className="xl:col-span-8 flex flex-col bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 p-6 md:p-8 rounded-[2.5rem] shadow-sm transition-all duration-500 hover:shadow-lg dark:hover:shadow-none group">
                <div className="flex items-center gap-3 mb-8">
                  <div className="p-3.5 bg-orange-50 dark:bg-orange-900/20 text-orange-500 dark:text-orange-400 rounded-2xl group-hover:scale-110 group-hover:rotate-12 group-hover:bg-orange-100 dark:group-hover:bg-orange-900/40 transition-all">
                    <Flame size={24} strokeWidth={2.5} />
                  </div>
                  <div>
                    <h2 className="text-xl font-black text-slate-800 dark:text-white uppercase tracking-widest transition-colors">Suivi Métabolique</h2>
                    <p className="text-xs font-bold text-slate-400 dark:text-slate-500 mt-1 transition-colors">Macros, hydratation et journal des repas</p>
                  </div>
                </div>
                <div className="relative z-10">
                  <Metabolisme healthData={healthData} setHealthData={setHealthData} />
                </div>
              </div>

              {/* Colonne Droite (4/12) : Compléments */}
              <div className="xl:col-span-4 flex flex-col gap-6">
                <Supplements />
              </div>

            </div>
          )}

          {/* BIBLIOTHÈQUE D'EXERCICES */}
          {activeView === 'registry' && (
            <div className="w-full pb-24">
              <ExerciseRegistry healthData={healthData} setHealthData={setHealthData} />
            </div>
          )}

          {/* TENDANCES & JOURNAL COMPLET */}
          {activeView === 'history' && (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 pb-24 items-start">
              
              {/* DARK MODE : Boîte Tendances */}
              <div className="flex flex-col bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 p-6 md:p-8 rounded-[2.5rem] shadow-sm transition-all duration-500 hover:-translate-y-1 hover:shadow-lg dark:hover:shadow-none group">
                <div className="flex items-center gap-3 mb-8">
                  <div className="p-3 bg-indigo-50 dark:bg-indigo-900/20 rounded-2xl text-indigo-600 dark:text-indigo-400 group-hover:scale-110 group-hover:bg-indigo-100 dark:group-hover:bg-indigo-900/40 transition-all">
                    <History size={20} strokeWidth={2.5} />
                  </div>
                  <div>
                    <h2 className="text-lg font-black text-slate-800 dark:text-white uppercase tracking-widest transition-colors">Tendances</h2>
                    <p className="text-xs text-slate-400 dark:text-slate-500 font-bold transition-colors">30 derniers jours</p>
                  </div>
                </div>
                <HealthCharts healthData={healthData} />
              </div>

              {/* DARK MODE : Boîte Journal Historique */}
              <div className="flex flex-col bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 p-6 md:p-8 rounded-[2.5rem] shadow-sm transition-all duration-500 hover:-translate-y-1 hover:shadow-lg dark:hover:shadow-none group">
                <div className="flex items-center gap-3 mb-8">
                  <div className="p-3 bg-slate-100 dark:bg-slate-800 rounded-2xl text-slate-600 dark:text-slate-400 group-hover:scale-110 group-hover:bg-slate-200 dark:group-hover:bg-slate-700 transition-all">
                    <History size={20} strokeWidth={2.5} />
                  </div>
                  <div>
                    <h2 className="text-lg font-black text-slate-800 dark:text-white uppercase tracking-widest transition-colors">Journal</h2>
                    <p className="text-xs text-slate-400 dark:text-slate-500 font-bold transition-colors">{(healthData?.history || []).length} jours archivés</p>
                  </div>
                </div>
                <Journal healthData={healthData} />
              </div>

            </div>
          )}

        </div>
      </div>

      {/* DARK MODE : Bouton Reset Flottant */}
      <button
        onClick={() => setShowResetModal(true)}
        className="fixed bottom-6 right-6 p-4 bg-white dark:bg-slate-800 text-slate-400 dark:text-slate-500 border border-slate-200 dark:border-slate-700 rounded-2xl hover:bg-red-500 dark:hover:bg-red-600 hover:text-white dark:hover:text-white hover:border-red-500 dark:hover:border-red-600 hover:scale-110 hover:shadow-xl hover:shadow-red-500/30 transition-all duration-300 shadow-sm z-50 active:scale-95 group"
        title="Réinitialiser les données santé"
      >
        <RotateCw size={20} className="group-hover:-rotate-180 transition-transform duration-500" />
      </button>
    </div>
  );
};

export default Health;
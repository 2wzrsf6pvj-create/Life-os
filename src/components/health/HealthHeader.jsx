import React from 'react';
import {
  Activity, ChevronLeft, Flame, Dumbbell, History,
  ChevronDown, Plus, Minus, Droplets, Calendar as CalendarIcon, Library, LayoutDashboard
} from 'lucide-react';
import { Link } from 'react-router-dom';

const TABS = [
  { id: 'dashboard', label: 'Synthèse',     icon: LayoutDashboard, color: 'text-indigo-600', bg: 'bg-indigo-50' },
  { id: 'workout',   label: 'Protocole',    icon: Dumbbell,        color: 'text-red-600',    bg: 'bg-red-50' },
  { id: 'nutrition', label: 'Métabolisme',  icon: Flame,           color: 'text-orange-600', bg: 'bg-orange-50' },
  { id: 'registry',  label: 'Bibliothèque', icon: Library,         color: 'text-emerald-600',bg: 'bg-emerald-50' },
  { id: 'history',   label: 'Journal',      icon: History,         color: 'text-slate-600',  bg: 'bg-slate-100' },
];

const HealthHeader = ({ healthData, setHealthData, activeView, setActiveView, isNavOpen, setIsNavOpen, onBack }) => {
  const n = healthData?.nutrition || {};
  const safeWeight = Number(healthData?.weight || 75);

  const activeTab = TABS.find(t => t.id === activeView) || TABS[0];
  const ActiveIcon = activeTab.icon;

  return (
    <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-10 gap-6">

      {/* ── Gauche : Titre + Bouton Retour + Macros Rapides ── */}
      <div className="flex items-start gap-4 w-full lg:w-auto">
        
        {/* Bouton Retour Premium */}
        {activeView !== 'dashboard' ? (
          <button
            onClick={onBack}
            className="mt-1 p-3 bg-white rounded-2xl shadow-sm border border-slate-200 hover:bg-slate-50 text-slate-500 hover:text-slate-800 transition-all duration-300 active:scale-95 group"
          >
            <ChevronLeft size={20} className="group-hover:-translate-x-1 transition-transform" strokeWidth={2.5} />
          </button>
        ) : (
          <Link
            to="/dashboard"
            className="mt-1 p-3 bg-white rounded-2xl shadow-sm border border-slate-200 hover:bg-slate-50 text-slate-500 hover:text-slate-800 transition-all duration-300 active:scale-95 group"
          >
            <ChevronLeft size={20} className="group-hover:-translate-x-1 transition-transform" strokeWidth={2.5} />
          </Link>
        )}

        <div className="flex-1">
          {/* Titre Premium */}
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 bg-red-50 text-red-600 rounded-2xl shadow-inner border border-red-100">
              <Activity size={24} strokeWidth={2.5} />
            </div>
            <div>
              <h1 className="text-2xl font-black text-slate-900 uppercase tracking-widest leading-none">Santé</h1>
              <p className="text-[10px] font-bold text-slate-400 tracking-wider">Dashboard Physique</p>
            </div>
          </div>

          {/* Tes Bulles de Macros (Restylées) */}
          <div className="flex flex-wrap items-center gap-3">
            
            {/* Poids */}
            <div className="flex items-center gap-2 bg-white px-3 py-2 rounded-xl border border-slate-200 shadow-sm transition-all hover:shadow-md">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest hidden sm:inline">Poids</span>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setHealthData(prev => ({ ...prev, weight: Math.max(0, Number((prev.weight - 0.1).toFixed(1))) }))}
                  className="w-6 h-6 rounded-md bg-slate-50 text-slate-400 flex items-center justify-center hover:bg-slate-100 hover:text-red-500 transition-all active:scale-90"
                >
                  <Minus size={14} strokeWidth={3} />
                </button>
                <span className="font-black text-slate-800 tabular-nums">
                  {safeWeight.toFixed(1)} <span className="text-[10px] text-slate-400 font-bold">kg</span>
                </span>
                <button
                  onClick={() => setHealthData(prev => ({ ...prev, weight: Number((prev.weight + 0.1).toFixed(1)) }))}
                  className="w-6 h-6 rounded-md bg-slate-50 text-slate-400 flex items-center justify-center hover:bg-slate-100 hover:text-emerald-500 transition-all active:scale-90"
                >
                  <Plus size={14} strokeWidth={3} />
                </button>
              </div>
            </div>

            {/* Protéines */}
            <div className="flex items-center gap-2 bg-white px-3 py-2.5 rounded-xl border border-slate-200 shadow-sm transition-all hover:shadow-md">
              <Dumbbell size={16} className="text-red-500" />
              <span className="font-black text-slate-800 text-sm">
                {n.protein || 0} <span className="text-[10px] text-slate-400 font-bold">/ {n.targetProtein || 180}g</span>
              </span>
            </div>

            {/* Calories */}
            <div className="flex items-center gap-2 bg-white px-3 py-2.5 rounded-xl border border-slate-200 shadow-sm transition-all hover:shadow-md">
              <Flame size={16} className="text-orange-500" />
              <span className="font-black text-slate-800 text-sm">
                {n.calories || 0} <span className="text-[10px] text-slate-400 font-bold">/ {n.targetCalories || 2500} kcal</span>
              </span>
            </div>

            {/* Eau */}
            <div className="flex items-center gap-2 bg-white px-3 py-2.5 rounded-xl border border-slate-200 shadow-sm transition-all hover:shadow-md">
              <Droplets size={16} className="text-blue-500" />
              <span className="font-black text-slate-800 text-sm">
                {n.water || 0} <span className="text-[10px] text-slate-400 font-bold">/ {n.targetWater || 3}L</span>
              </span>
            </div>

          </div>
        </div>
      </div>

      {/* ── Droite : Bouton Agenda + Menu Dropdown ── */}
      <div className="relative w-full lg:w-auto z-50 flex items-center gap-3">
        
        <Link
          to="/health/calendar"
          className="hidden sm:flex items-center gap-2 px-6 py-4 bg-slate-900 text-white rounded-2xl text-xs uppercase tracking-widest font-black shadow-md hover:bg-slate-800 hover:shadow-xl hover:scale-105 transition-all duration-300 active:scale-95 group"
        >
          <CalendarIcon size={16} className="transition-transform duration-300 group-hover:rotate-12 group-hover:scale-110" />
          <span>Agenda</span>
        </Link>

        {/* Le bouton principal du Menu */}
        <button
          onClick={() => setIsNavOpen(prev => !prev)}
          className={`w-full lg:w-auto flex items-center justify-between gap-3 px-6 py-4 border rounded-2xl text-sm font-black uppercase tracking-widest transition-all duration-300 active:scale-95 ${
            isNavOpen ? 'bg-slate-50 border-slate-300 shadow-inner' : 'bg-white border-slate-200 shadow-sm hover:shadow-md hover:border-slate-300'
          }`}
        >
          <div className="flex items-center gap-2">
            <ActiveIcon size={18} className={activeTab.color} strokeWidth={2.5} />
            <span className="text-slate-800">{activeTab.label}</span>
          </div>
          <ChevronDown size={16} className={`text-slate-400 transition-transform duration-300 ${isNavOpen ? 'rotate-180' : ''}`} />
        </button>

        {/* Le Dropdown */}
        {isNavOpen && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setIsNavOpen(false)} />
            <div className="absolute right-0 top-[calc(100%+12px)] w-full lg:w-64 bg-white border border-slate-200 rounded-3xl shadow-2xl shadow-slate-900/10 overflow-hidden z-50 p-2 animate-in fade-in slide-in-from-top-4 duration-300">
              
              {TABS.map((tab, i) => {
                const TabIcon = tab.icon;
                const isActive = activeView === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => { setActiveView(tab.id); setIsNavOpen(false); }}
                    style={{ animationDelay: `${i * 40}ms` }}
                    className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl text-xs uppercase tracking-widest font-black transition-all duration-200 animate-in fade-in slide-in-from-right-2 active:scale-95 ${
                      isActive 
                        ? `${tab.bg} ${tab.color} shadow-sm` 
                        : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900 hover:pl-6'
                    }`}
                  >
                    <TabIcon size={16} strokeWidth={2.5} className={isActive ? tab.color : 'text-slate-400'} />
                    {tab.label}
                  </button>
                );
              })}

              <Link
                to="/health/calendar"
                className="sm:hidden w-full mt-2 flex items-center gap-3 px-4 py-3.5 bg-slate-900 text-white rounded-2xl text-xs uppercase tracking-widest font-black transition-all duration-200 active:scale-95"
              >
                <CalendarIcon size={16} /> Agenda
              </Link>

            </div>
          </>
        )}
      </div>
    </div>
  );
};

export { TABS };
export default HealthHeader;
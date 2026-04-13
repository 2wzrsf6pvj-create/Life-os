import React from 'react';
import { Mountain, Repeat, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

const PerformancePill = ({ activeGoals = 3, systemScore = 66 }) => {
    // Verrouillage mathématique : le score ne peut jamais être sous 0 ou au-dessus de 100
    const safeScore = Math.min(100, Math.max(0, systemScore || 0));

    return (
        <Link 
            to="/discipline" 
            className="group inline-flex items-center bg-white/80 backdrop-blur-md p-1 rounded-2xl border border-slate-200/60 shadow-sm hover:shadow-md hover:border-indigo-200/60 transition-all duration-300 cursor-pointer select-none active:scale-95"
            title="Ouvrir le QG de Performance"
        >
            {/* --- PILULE GAUCHE : LA VISION (Objectifs) --- */}
            <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl transition-colors group-hover:bg-slate-50/50">
                <div className="p-1.5 bg-indigo-50 rounded-lg text-indigo-500 group-hover:scale-110 transition-transform duration-300">
                    <Mountain size={14} strokeWidth={2.5} />
                </div>
                {/* Suppression de la div flex-col inutile */}
                <span className="text-xs font-bold text-slate-700 leading-none">
                    {activeGoals} <span className="hidden sm:inline">Objectifs</span>
                </span>
            </div>

            {/* --- SÉPARATEUR --- */}
            <div className="w-px h-6 bg-slate-200 mx-1"></div>

            {/* --- PILULE DROITE : LA MACHINE (Systèmes) --- */}
            <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl transition-colors group-hover:bg-slate-50/50">
                <div className="p-1.5 bg-amber-50 rounded-lg text-amber-500 group-hover:scale-110 transition-transform duration-300">
                    <Repeat size={14} strokeWidth={2.5} />
                </div>
                <div className="flex items-center gap-2.5">
                    <span className="text-xs font-bold text-slate-700 leading-none">
                        {safeScore}% <span className="hidden sm:inline">Systèmes</span>
                    </span>
                    
                    {/* Micro-jauge de progression intégrée */}
                    <div className="w-12 h-1.5 bg-slate-100 rounded-full overflow-hidden hidden md:block">
                        <div 
                            className="h-full bg-gradient-to-r from-amber-400 to-amber-500 rounded-full transition-all duration-1000 ease-out" 
                            style={{ width: `${safeScore}%` }}
                        ></div>
                    </div>
                </div>
            </div>

            {/* --- INDICATEUR DE NAVIGATION --- */}
            <div className="pr-3 pl-1 text-slate-300 group-hover:text-indigo-500 group-hover:translate-x-0.5 transition-all duration-300">
                <ChevronRight size={14} strokeWidth={2.5} />
            </div>
        </Link>
    );
};

export default PerformancePill;
import React, { useEffect, useRef, useState } from 'react';
import { Wind, Zap, Target, Coffee, Play } from 'lucide-react';
import { Link } from 'react-router-dom';

// IMPORT DU HOOK CENTRALISÉ
import useCountUp from '../../hooks/useCountUp';

const FocusCard = ({ healthData, todayName }) => {
  const program    = healthData?.weekProgram || [];
  const endurance  = healthData?.endurance || { weeklyKm: 0, targetKm: 20, lastSession: '—' };
  const todayWorkout = program.find(w => w.day === todayName) || program[0] || { focus: 'Repos', type: 'rest' };
  const kmProgress = Math.min(100, (endurance.weeklyKm / (endurance.targetKm || 1)) * 100);
  const isTrainingDay = todayWorkout.type !== 'rest';

  const animatedKm  = useCountUp(endurance.weeklyKm, 1000);
  const barRef      = useRef(null);
  const [barVisible, setBarVisible] = useState(false);

  // Déclenche l'animation de la barre quand elle entre dans le viewport
  useEffect(() => {
    const el = barRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setBarVisible(true); observer.disconnect(); }
    }, { threshold: 0.5 });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    // DARK MODE : Ajustement des bordures et fonds pour coller au thème
    <div className="bg-slate-900 dark:bg-slate-950/80 rounded-[2.5rem] p-6 md:p-10 shadow-xl relative overflow-hidden border border-slate-800 animate-in fade-in slide-in-from-top-4 duration-500 transition-colors">
      
      {/* Blobs décoratifs — léger mouvement */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-red-900/40 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none animate-pulse" style={{ animationDuration: '4s' }} />
      <div className="absolute bottom-0 left-0 w-48 h-48 bg-blue-600/10 rounded-full blur-3xl -ml-20 -mb-20 pointer-events-none animate-pulse" style={{ animationDuration: '6s' }} />

      <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12">

        {/* Focus du jour */}
        <div className="flex flex-col justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2 animate-in fade-in duration-700 transition-colors">
              <Zap size={14} className="text-amber-400" /> Focus Aujourd'hui ({todayName})
            </p>
            <h2 className="text-2xl md:text-3xl font-black text-white mb-4 leading-tight animate-in slide-in-from-left-4 duration-500">
              {todayWorkout.focus}
            </h2>
            <div className="animate-in fade-in duration-700" style={{ animationDelay: '200ms' }}>
              {isTrainingDay ? (
                <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm px-3 py-1.5 rounded-lg text-xs font-bold text-slate-200 border border-white/5">
                  <Target size={14} className="text-red-500" /> Surcharge Progressive
                </div>
              ) : (
                <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm px-3 py-1.5 rounded-lg text-xs font-bold text-slate-200 border border-white/5">
                  <Coffee size={14} className="text-amber-400" /> Récupération & Mobilité
                </div>
              )}
            </div>
          </div>

          {isTrainingDay && (
            <div className="animate-in slide-in-from-bottom-2 duration-500" style={{ animationDelay: '300ms' }}>
              <Link
                to="/health/calendar"
                className="self-start inline-flex items-center gap-2 px-6 py-3 bg-white text-slate-900 rounded-2xl text-sm font-black hover:bg-slate-100 transition-all duration-200 active:scale-95 hover:scale-105 shadow-lg hover:shadow-xl"
              >
                <Play size={14} fill="currentColor" /> Lancer la séance
              </Link>
            </div>
          )}
        </div>

        {/* Endurance */}
        <div className="md:border-l md:border-slate-700/50 md:pl-12 flex flex-col justify-center gap-3 animate-in slide-in-from-right-4 duration-500" style={{ animationDelay: '150ms' }}>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2 transition-colors">
            <Wind size={14} className="text-blue-400" /> Endurance & Course
          </p>
          <div className="flex items-end gap-2">
            <span className="text-3xl font-black text-white leading-none tabular-nums">
              {animatedKm}
            </span>
            <span className="text-sm font-bold text-slate-400 mb-1 transition-colors">/ {endurance.targetKm} km hebdo</span>
          </div>

          {/* Barre animée au mount */}
          <div ref={barRef} className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden transition-colors">
            <div
              className="h-full bg-blue-500 rounded-full shadow-[0_0_10px_rgba(59,130,246,0.5)]"
              style={{
                width: barVisible ? `${kmProgress}%` : '0%',
                transition: 'width 1s cubic-bezier(0.4, 0, 0.2, 1)'
              }}
            />
          </div>

          <div className="text-[10px] font-medium text-slate-400 flex justify-between items-center transition-colors">
            <span>Dernière Sortie :</span>
            <span className="text-slate-200 font-bold">{endurance.lastSession}</span>
          </div>
        </div>

      </div>
    </div>
  );
};

export default FocusCard;
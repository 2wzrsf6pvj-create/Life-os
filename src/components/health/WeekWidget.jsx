import React, { useEffect, useRef } from 'react';
import { Dumbbell, Wind, Coffee, ChevronRight, Zap } from 'lucide-react';
import { Link } from 'react-router-dom';

const TYPE_CONFIG = {
  muscu:  { icon: Dumbbell, bg: 'bg-red-50',   text: 'text-red-600',  dot: 'bg-red-400',  label: 'Force'  },
  cardio: { icon: Wind,     bg: 'bg-blue-50',  text: 'text-blue-600', dot: 'bg-blue-400', label: 'Cardio' },
  rest:   { icon: Coffee,   bg: 'bg-slate-50', text: 'text-slate-400',dot: 'bg-slate-300',label: 'Repos'  },
};

const DAY_SHORT = { Lundi: 'Lu', Mardi: 'Ma', Mercredi: 'Me', Jeudi: 'Je', Vendredi: 'Ve', Samedi: 'Sa', Dimanche: 'Di' };

const WeekWidget = ({ healthData, todayName, onEditClick, onDayClick }) => {
  const program      = healthData?.weekProgram || [];
  const todayWorkout = program.find(w => w.day === todayName) || program[0];
  const todayConfig  = TYPE_CONFIG[todayWorkout?.type] || TYPE_CONFIG.rest;
  const TodayIcon    = todayConfig.icon;
  const cardRef      = useRef(null);

  const days = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
  const todayIndex = days.indexOf(todayName);
  const upcoming = [...program]
    .filter(w => w.type !== 'rest' && w.day !== todayName)
    .sort((a, b) => {
      const ai = (days.indexOf(a.day) - todayIndex + 7) % 7;
      const bi = (days.indexOf(b.day) - todayIndex + 7) % 7;
      return ai - bi;
    })
    .slice(0, 2);

  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        el.style.opacity = '1';
        el.style.transform = 'translateY(0)';
        observer.disconnect();
      }
    }, { threshold: 0.1 });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={cardRef}
      className="bg-white border border-slate-200/60 rounded-[2.5rem] p-6 md:p-8 shadow-sm group relative overflow-hidden h-full flex flex-col"
      style={{ opacity: 0, transform: 'translateY(16px)', transition: 'opacity 0.4s ease, transform 0.4s ease' }}
    >
      {/* Halo lumineux de fond (comme sur les autres cartes) */}
      <div className="absolute -left-10 -top-10 w-40 h-40 bg-amber-50 rounded-full blur-3xl pointer-events-none transition-transform duration-700 group-hover:scale-150" />

      {/* HEADER HOMOGÈNE */}
      <div className="flex items-center justify-between mb-8 relative z-10">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-amber-50 rounded-2xl text-amber-500 group-hover:bg-amber-100 group-hover:scale-110 group-hover:rotate-12 transition-all">
            <Zap size={20} strokeWidth={2.5} />
          </div>
          <h2 className="text-sm font-black text-slate-800 uppercase tracking-widest">
            Programme Semaine
          </h2>
        </div>
        <button
          onClick={onEditClick}
          className="text-[10px] font-black text-slate-400 hover:text-indigo-600 transition-colors uppercase tracking-widest bg-slate-50 hover:bg-indigo-50 px-4 py-2 rounded-xl flex items-center gap-1"
        >
          Modifier <ChevronRight size={14} />
        </button>
      </div>

      <div className="relative z-10 flex-1 flex flex-col">
        {/* 7 cases jour */}
        <div className="grid grid-cols-7 gap-1.5 mb-8">
          {days.map((day, i) => {
            const workout  = program.find(w => w.day === day);
            const cfg      = TYPE_CONFIG[workout?.type] || TYPE_CONFIG.rest;
            const isToday  = day === todayName;
            const exoCount = (workout?.exercises || []).length;
            const hasExos  = workout?.type !== 'rest' && exoCount > 0;

            return (
              <button
                key={day}
                onClick={() => onDayClick?.(day)}
                style={{ animationDelay: `${i * 40}ms` }}
                className={`flex flex-col items-center gap-1 py-3 px-1 rounded-2xl transition-all duration-300 cursor-pointer animate-in fade-in slide-in-from-top-2 relative overflow-hidden ${
                  isToday
                    ? 'bg-red-50 border-2 border-red-400 shadow-md shadow-red-500/10 scale-105 z-10'
                    : `${cfg.bg} border-2 border-transparent hover:border-slate-200 hover:scale-105 active:scale-95`
                }`}
              >
                {isToday && <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/50 to-white/0 pointer-events-none" />}

                <span className={`text-[10px] font-black uppercase tracking-wider relative z-10 ${isToday ? 'text-red-700' : 'text-slate-400'}`}>
                  {DAY_SHORT[day]}
                </span>
                
                <div className={`w-2 h-2 rounded-full relative z-10 ${isToday ? 'bg-red-500 shadow-sm shadow-red-500/50 animate-pulse' : cfg.dot}`} />
                
                {hasExos ? (
                  <span className={`text-[9px] font-black leading-none mt-0.5 relative z-10 ${isToday ? 'text-red-800' : cfg.text}`}>
                    {exoCount}
                  </span>
                ) : workout?.type !== 'rest' ? (
                  <span className={`text-[9px] font-bold leading-none mt-0.5 relative z-10 ${isToday ? 'text-red-400' : 'text-slate-300'}`}>
                    —
                  </span>
                ) : (
                  <div className="h-[9px] mt-0.5" /> 
                )}
              </button>
            );
          })}
        </div>

        {/* Focus aujourd'hui */}
        <div className="flex items-center gap-4 p-5 rounded-3xl mb-8 border border-slate-100 shadow-sm bg-white">
          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-sm transition-transform duration-500 hover:rotate-12 ${
              todayWorkout?.type === 'rest' 
                ? 'bg-slate-100 text-slate-500' 
                : 'bg-red-500 text-white shadow-md shadow-red-500/20'
            }`}
          >
            <TodayIcon size={22} strokeWidth={2.5} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1 flex items-center gap-2">
              Aujourd'hui
              {todayWorkout?.type !== 'rest' && <span className="w-1.5 h-1.5 bg-red-400 rounded-full animate-pulse"></span>}
            </div>
            <div className={`font-black text-lg leading-tight truncate ${todayWorkout?.type === 'rest' ? 'text-slate-400' : 'text-slate-800'}`}>
              {todayWorkout?.focus || 'Repos total'}
            </div>
          </div>
          {todayWorkout?.type !== 'rest' && (
            <Link
              to="/health/calendar"
              className="shrink-0 px-5 py-3 bg-red-600 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-red-500 hover:shadow-xl hover:shadow-red-500/30 transition-all duration-300 active:scale-95 flex items-center gap-2 group/btn"
            >
              Lancer
              <ChevronRight size={14} className="group-hover/btn:translate-x-1 transition-transform" />
            </Link>
          )}
        </div>

        {/* Prochaines séances (poussées vers le bas) */}
        <div className="mt-auto">
          {upcoming.length > 0 && (
            <div className="space-y-3 pt-6 border-t border-slate-100">
              <div className="text-[10px] font-black text-slate-300 uppercase tracking-widest px-2 mb-2">Prochaines Séances</div>
              {upcoming.map((w, i) => {
                const cfg  = TYPE_CONFIG[w.type] || TYPE_CONFIG.rest;
                const Icon = cfg.icon;
                return (
                  <div
                    key={w.day}
                    style={{ animationDelay: `${i * 80}ms` }}
                    className="flex items-center gap-4 px-3 py-2.5 rounded-2xl hover:bg-slate-50 hover:scale-[1.02] transition-all duration-300 cursor-default group/next"
                  >
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${cfg.bg} ${cfg.text} transition-transform duration-300 group-hover/next:rotate-12`}>
                      <Icon size={16} strokeWidth={2.5} />
                    </div>
                    <div className="flex flex-col">
                      <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-0.5">{w.day}</span>
                      <span className="text-sm font-bold text-slate-700 truncate">{w.focus}</span>
                    </div>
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

export default WeekWidget;
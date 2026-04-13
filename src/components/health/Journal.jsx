import React, { useState } from 'react';
import { History, Dumbbell, CalendarDays, Flame, Droplets, Scale, ChevronDown, Activity, Wind, Coffee, Target, Zap, Wheat } from 'lucide-react';
import { Link } from 'react-router-dom';

const formatDateFR = (isoDate) => {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('fr-FR', {
    weekday: 'long', day: 'numeric', month: 'long'
  });
};

const MacroPill = ({ icon: Icon, value, unit, color }) => (
  value > 0 || typeof value === 'string' ? (
    <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[10px] font-black uppercase tracking-widest ${color}`}>
      <Icon size={12} strokeWidth={2.5} />
      <span>{value}{unit}</span>
    </div>
  ) : null
);

const SnapshotCard = ({ entry, index }) => {
  const [open, setOpen] = useState(false);
  
  // 1. NUTRITION
  const n = entry.nutrition || {};
  const cals = n.calories || 0;
  const prot = n.protein || 0;
  const carbs = n.carbs || 0;
  const fat = n.fat || 0;
  const water = n.water || 0;
  const hasNutrition = (cals > 0) || (prot > 0) || (carbs > 0) || (fat > 0) || (water > 0);

  // 2. POIDS
  const safeWeight = entry.weight > 0 ? Number(entry.weight).toFixed(1) : null;

  // 3. ACTIVITÉ & SPORT
  const w = entry.workout;
  const e = entry.endurance;
  const hasActivity = w?.completed || (e?.distance > 0);

  const hasDetails = hasNutrition || hasActivity;

  // 4. ÉTAT DU SLIDER
  const [activeTab, setActiveTab] = useState(hasNutrition ? 'nutrition' : 'workout');

  const DayIcon = hasActivity ? (w?.type === 'cardio' ? Wind : Activity) : Scale;

  return (
    <div
      style={{ animationDelay: `${index * 40}ms` }}
      className={`bg-white border rounded-3xl transition-all duration-300 animate-in fade-in slide-in-from-bottom-2 ${
        open ? 'border-slate-300 shadow-xl shadow-slate-900/5' : 'border-slate-200/60 shadow-sm hover:border-slate-300 hover:shadow-md'
      }`}
    >
      {/* ─── EN-TÊTE CLIQUABLE ─── */}
      <button
        type="button"
        disabled={!hasDetails}
        onClick={() => setOpen(p => !p)}
        className={`w-full flex items-center justify-between p-5 text-left transition-colors ${hasDetails ? 'hover:bg-slate-50 cursor-pointer rounded-3xl' : 'cursor-default'} ${open ? 'rounded-b-none bg-slate-50/50' : ''}`}
      >
        <div className="flex items-center gap-4">
          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-sm ${
            hasActivity && w?.type === 'muscu' ? 'bg-red-50 text-red-500 border border-red-100' :
            hasActivity && w?.type === 'cardio' ? 'bg-blue-50 text-blue-500 border border-blue-100' :
            hasNutrition ? 'bg-orange-50 text-orange-500 border border-orange-100' :
            'bg-slate-100 text-slate-500 border border-slate-200'
          }`}>
            <DayIcon size={20} strokeWidth={2.5} />
          </div>
          
          <div className="flex flex-col gap-1">
            <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
              {formatDateFR(entry.date)}
              {w?.completed && <span className="text-red-500 tracking-wider">• {w.focus}</span>}
            </div>
            
            <div className="flex flex-wrap items-center gap-2">
              {safeWeight && (
                <span className="text-xs font-black text-slate-700 bg-slate-100 px-2.5 py-1 rounded-xl border border-slate-200/60 shadow-sm">
                  {safeWeight} kg
                </span>
              )}
              
              {/* Badges Sport uniformisés avec WeekWidget */}
              {w?.completed && w.type === 'muscu' && (
                <MacroPill icon={Dumbbell} value="Musculation" unit="" color="text-red-700 bg-red-50 border border-red-100 shadow-sm" />
              )}
              {w?.completed && w.type === 'cardio' && (
                <MacroPill icon={Wind} value="Cardio" unit="" color="text-blue-700 bg-blue-50 border border-blue-100 shadow-sm" />
              )}
              {w?.type === 'rest' && (
                <MacroPill icon={Coffee} value="Repos" unit="" color="text-slate-500 bg-slate-100 border border-slate-200 shadow-sm" />
              )}

              {/* Badges Nutrition condensés */}
              {cals > 0 && <MacroPill icon={Flame} value={cals} unit=" kcal" color="text-orange-600 bg-orange-50 shadow-sm border border-orange-100" />}
            </div>
          </div>
        </div>

        {hasDetails && (
          <div className={`w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300 ${open ? 'bg-slate-200 text-slate-600 rotate-180' : 'bg-slate-100 text-slate-400'}`}>
            <ChevronDown size={16} strokeWidth={2.5} />
          </div>
        )}
      </button>

      {/* ─── DÉTAIL DÉPLIÉ AVEC SLIDER PREMIUM ─── */}
      {open && hasDetails && (
        <div className="border-t border-slate-100 bg-white p-6 rounded-b-3xl animate-in fade-in slide-in-from-top-2 duration-300">
          
          {/* SLIDER MODERNISÉ */}
          {hasNutrition && hasActivity && (
            <div className="flex bg-slate-100/80 p-1.5 rounded-2xl mb-6 relative">
              <button
                onClick={() => setActiveTab('nutrition')}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-xs font-black uppercase tracking-widest rounded-xl transition-all duration-300 relative z-10 ${
                  activeTab === 'nutrition' ? 'text-orange-600 shadow-md bg-white' : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                <Flame size={16} strokeWidth={2.5} /> Nutrition
              </button>
              <button
                onClick={() => setActiveTab('workout')}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-xs font-black uppercase tracking-widest rounded-xl transition-all duration-300 relative z-10 ${
                  activeTab === 'workout' ? 'text-red-600 shadow-md bg-white' : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                <Dumbbell size={16} strokeWidth={2.5} /> Entraînement
              </button>
            </div>
          )}

          {/* VUE 1 : NUTRITION EN GRILLE PREMIUM */}
          {activeTab === 'nutrition' && hasNutrition && (
            <div className="animate-in fade-in duration-300">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: 'Protéines', icon: Dumbbell, value: prot, unit: 'g', color: 'text-red-500', bg: 'bg-red-50' },
                  { label: 'Glucides', icon: Wheat, value: carbs, unit: 'g', color: 'text-amber-500', bg: 'bg-amber-50' },
                  { label: 'Lipides', icon: Zap, value: fat, unit: 'g', color: 'text-blue-500', bg: 'bg-blue-50' },
                  { label: 'Hydratation', icon: Droplets, value: water, unit: 'L', color: 'text-cyan-500', bg: 'bg-cyan-50' },
                ].filter(r => r.value > 0).map(({ label, icon: Icon, value, unit, color, bg }) => (
                  <div key={label} className={`flex flex-col items-center justify-center p-4 rounded-2xl border border-slate-100 ${bg}`}>
                    <Icon size={18} className={`mb-2 ${color}`} strokeWidth={2.5} />
                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">{label}</span>
                    <span className={`text-xl font-black tabular-nums leading-none ${color}`}>
                      {value}<span className="text-xs font-bold opacity-60 ml-0.5">{unit}</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* VUE 2 : ENTRAÎNEMENT MODERNISÉ */}
          {activeTab === 'workout' && hasActivity && (
            <div className="animate-in fade-in duration-300">
               
               {/* Titre de la séance */}
               <div className="flex items-center gap-4 mb-6">
                 <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-500 flex items-center justify-center shadow-sm border border-red-100">
                   {w?.type === 'cardio' ? <Wind size={20} strokeWidth={2.5} /> : w?.type === 'rest' ? <Coffee size={20} strokeWidth={2.5} /> : <Dumbbell size={20} strokeWidth={2.5} />}
                 </div>
                 <div>
                   <h4 className="text-sm font-black text-slate-800 uppercase tracking-widest">{w?.focus || 'Séance validée'}</h4>
                   {e?.distance > 0 ? (
                     <p className="text-xs font-bold text-slate-500 mt-1">Distance parcourue : <span className="text-blue-500">{e.distance} km</span></p>
                   ) : (
                     <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-widest">{w?.exercises?.length || 0} Exercices complétés</p>
                   )}
                 </div>
               </div>

               {/* Affichage des exercices avec des badges stylés */}
               {w?.exercises && w.exercises.length > 0 && (
                 <div className="flex flex-col gap-2">
                   {w.exercises.map((ex, i) => (
                     <div key={i} className="flex items-center justify-between p-3.5 bg-slate-50 rounded-xl border border-slate-100 hover:bg-white hover:border-slate-200 hover:shadow-sm transition-all group">
                        <div className="flex items-center gap-3">
                          <div className="w-2 h-2 rounded-full bg-red-400 group-hover:scale-150 transition-transform" />
                          <span className="text-xs font-bold text-slate-700">{ex.name}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Séries x Reps</span>
                          <span className="text-xs font-black text-red-600 bg-red-50 px-3 py-1.5 rounded-lg border border-red-100 shadow-sm tabular-nums">
                            {ex.sets} × {ex.reps}
                          </span>
                        </div>
                     </div>
                   ))}
                 </div>
               )}
            </div>
          )}

        </div>
      )}
    </div>
  );
};

const Journal = ({ healthData }) => {
  const safeHistory = Array.isArray(healthData?.history)
    ? [...healthData.history].reverse()
    : [];

  if (safeHistory.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center text-center py-12 px-4 bg-slate-50/50 rounded-3xl border border-slate-100 border-dashed">
        <div className="w-16 h-16 bg-white rounded-3xl shadow-sm border border-slate-100 flex items-center justify-center mb-6">
          <History size={28} strokeWidth={2.5} className="text-slate-300" />
        </div>
        <h3 className="text-sm font-black text-slate-700 uppercase tracking-widest mb-2">Aucune journée archivée</h3>
        <p className="text-xs text-slate-400 font-bold mb-6 max-w-xs leading-relaxed">
          Les données de chaque jour sont automatiquement sauvegardées ici à minuit.
        </p>
        <Link
          to="/health/calendar"
          className="flex items-center gap-2 px-6 py-3.5 bg-slate-900 text-white rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-slate-800 hover:shadow-lg hover:-translate-y-0.5 transition-all active:scale-95 shadow-sm"
        >
          <CalendarDays size={16} strokeWidth={2.5} />
          Ouvrir l'Agenda
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {safeHistory.map((entry, index) => (
        <SnapshotCard key={`${entry.date || 'entry'}-${index}`} entry={entry} index={index} />
      ))}
    </div>
  );
};

export default Journal;
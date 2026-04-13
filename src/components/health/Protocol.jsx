import React, { useState, useCallback, useEffect, useRef } from 'react';
import { Edit3, Save, Activity, ChevronRight } from 'lucide-react';
import { TYPE_CONFIG, DEFAULT_STRATEGY } from './protocol/protocolUtils';
import DayDetail from './protocol/DayDetail';
import StrategyPanel from './protocol/StrategyPanel';

const Protocol = ({ healthData, setHealthData, selectedDay }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [activeDayId, setActiveDayId] = useState(null);
  const dayRefs = useRef({});

  const safeWeekProgram = healthData?.weekProgram || [];
  const safeStrategy    = healthData?.strategy    || DEFAULT_STRATEGY;

  const flatRegistry = (healthData?.exerciseRegistry || []).flatMap(cat =>
    (cat.items || []).map(item =>
      typeof item === 'string' ? { id: `${cat.id}_${item}`, name: item } : item
    )
  );

  useEffect(() => {
    if (!selectedDay) return;
    const workout = safeWeekProgram.find(d => d.day === selectedDay);
    if (!workout) return;
    setActiveDayId(workout.id);
    const el = dayRefs.current[selectedDay];
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [selectedDay]);

  const updateDayFocus = useCallback((id, val) => {
    setHealthData(prev => ({ ...prev, weekProgram: (prev.weekProgram || []).map(d => d.id === id ? { ...d, focus: val } : d) }));
  }, [setHealthData]);

  const updateDayType = useCallback((id, val) => {
    setHealthData(prev => ({ ...prev, weekProgram: (prev.weekProgram || []).map(d => d.id === id ? { ...d, type: val } : d) }));
  }, [setHealthData]);

  const addExercise = useCallback((dayId, ex) => {
    setHealthData(prev => ({ ...prev, weekProgram: (prev.weekProgram || []).map(d => d.id === dayId ? { ...d, exercises: [...(d.exercises || []), ex] } : d) }));
  }, [setHealthData]);

  const removeExercise = useCallback((dayId, index) => {
    setHealthData(prev => ({ ...prev, weekProgram: (prev.weekProgram || []).map(d => {
        if (d.id !== dayId) return d;
        const exos = [...(d.exercises || [])];
        exos.splice(index, 1);
        return { ...d, exercises: exos };
      })
    }));
  }, [setHealthData]);

  const updateObjective = useCallback((val) => {
    setHealthData(prev => ({ ...prev, strategy: { ...(prev.strategy || DEFAULT_STRATEGY), objective: val } }));
  }, [setHealthData]);

  const updateRule = useCallback((id, field, val) => {
    setHealthData(prev => ({ ...prev, strategy: { ...(prev.strategy || DEFAULT_STRATEGY), rules: (prev.strategy?.rules || []).map(r => r.id === id ? { ...r, [field]: val } : r) } }));
  }, [setHealthData]);

  const addRule = useCallback(() => {
    setHealthData(prev => {
      const rules = prev.strategy?.rules || [];
      const newId = rules.length > 0 ? Math.max(...rules.map(r => r.id)) + 1 : 1;
      return { ...prev, strategy: { ...(prev.strategy || DEFAULT_STRATEGY), rules: [...rules, { id: newId, title: 'Nouvelle règle', desc: '' }] } };
    });
  }, [setHealthData]);

  const deleteRule = useCallback((id) => {
    setHealthData(prev => ({ ...prev, strategy: { ...(prev.strategy || DEFAULT_STRATEGY), rules: (prev.strategy?.rules || []).filter(r => r.id !== id) } }));
  }, [setHealthData]);

  return (
    <div className="w-full animate-in fade-in duration-500">
      
      {/* ── TOOLBAR (Juste le bouton, aligné à droite) ── */}
      <div className="flex justify-end mb-8 relative z-10">
        <button
          onClick={() => setIsEditing(prev => !prev)}
          className={`px-6 py-3.5 rounded-2xl text-xs font-black uppercase tracking-widest transition-all duration-300 flex items-center gap-2 active:scale-95 ${
            isEditing 
              ? 'bg-slate-900 text-white shadow-lg shadow-slate-900/20' 
              : 'bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          {isEditing ? <Save size={16} /> : <Edit3 size={16} />}
          <span>{isEditing ? 'Verrouiller le plan' : 'Modifier le plan'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* ── COLONNE GAUCHE : Split hebdo ── */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-4">
          <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-2 px-2">
            <Activity size={14} className="text-red-500" /> Répartition Hebdomadaire
          </h3>

          <div className="flex flex-col gap-3">
            {safeWeekProgram.map((day, i) => {
              const cfg      = TYPE_CONFIG[day.type] || TYPE_CONFIG.rest;
              const Icon     = cfg.icon;
              const isActive = activeDayId === day.id;
              const isSelected = selectedDay === day.day;
              const exoCount = (day.exercises || []).length;

              return (
                <div key={day.id} ref={el => dayRefs.current[day.day] = el} style={{ animationDelay: `${i * 40}ms` }} className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                  <div
                    onClick={() => !isEditing && setActiveDayId(prev => prev === day.id ? null : day.id)}
                    className={`w-full flex items-center gap-4 p-4 rounded-2xl transition-all duration-300 border text-left ${
                      !isEditing ? 'cursor-pointer active:scale-[0.98]' : 'cursor-default'
                    } ${
                      isActive 
                        ? 'bg-white border-slate-300 shadow-xl shadow-slate-900/5 scale-[1.02] relative z-10' 
                        : isSelected 
                          ? 'bg-red-50/50 border-red-200' 
                          : 'bg-slate-50/50 border-slate-100 hover:bg-white hover:border-slate-200 hover:shadow-sm'
                    }`}
                  >
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-300 ${isActive ? 'rotate-12 scale-110 shadow-sm' : ''} ${cfg.bg} ${cfg.text}`}>
                      <Icon size={20} strokeWidth={2.5} />
                    </div>
                    
                    <div className={`w-28 text-sm font-black uppercase tracking-widest shrink-0 ${isActive ? cfg.text : 'text-slate-800'}`}>
                      {day.day}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      {isEditing ? (
                        <div className="flex gap-2 w-full max-w-sm" onClick={e => e.stopPropagation()}>
                          <input type="text" value={day.focus} onChange={(e) => updateDayFocus(day.id, e.target.value)} className="w-full font-bold text-sm bg-white border border-slate-200 rounded-xl px-4 py-2 outline-none focus:border-red-400 focus:ring-2 focus:ring-red-50 transition-all" />
                          <select value={day.type} onChange={(e) => updateDayType(day.id, e.target.value)} className="bg-white border border-slate-200 rounded-xl px-3 font-bold text-xs outline-none focus:border-red-400 cursor-pointer transition-all">
                            <option value="muscu">Muscu</option>
                            <option value="cardio">Cardio</option>
                            <option value="rest">Repos</option>
                          </select>
                        </div>
                      ) : (
                        <span className={`font-bold text-sm truncate block ${isActive ? cfg.text : 'text-slate-500'}`}>
                          {day.focus || 'Repos'}
                        </span>
                      )}
                    </div>
                    
                    {day.type !== 'rest' && !isEditing && (
                      <span className={`text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-xl shrink-0 ${exoCount > 0 ? `${cfg.bg} ${cfg.text}` : 'bg-slate-100 text-slate-400'}`}>
                        {exoCount > 0 ? `${exoCount} exos` : 'Vide'}
                      </span>
                    )}
                    
                    {!isEditing && (
                      <ChevronRight size={18} className={`shrink-0 transition-transform duration-300 ${isActive ? 'rotate-90 text-slate-800' : 'text-slate-300'}`} />
                    )}
                  </div>

                  {isActive && !isEditing && (
                    <div className="mt-4 mb-6 ml-4 animate-in slide-in-from-top-4 fade-in duration-300">
                      <DayDetail day={day} registry={flatRegistry} onAddExercise={addExercise} onRemoveExercise={removeExercise} onClose={() => setActiveDayId(null)} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* ── COLONNE DROITE : Manifeste isolé dans son composant ── */}
        <div className="lg:col-span-5 xl:col-span-4">
          <StrategyPanel 
            strategy={safeStrategy} 
            isEditing={isEditing} 
            updateObjective={updateObjective} 
            updateRule={updateRule} 
            addRule={addRule} 
            deleteRule={deleteRule} 
          />
        </div>
      </div>
    </div>
  );
};

export default Protocol;
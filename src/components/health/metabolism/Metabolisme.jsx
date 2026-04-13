import React, { useCallback, useState, useEffect } from 'react';
import { Dumbbell, Wheat, Zap, Droplets, Settings, X, Save } from 'lucide-react';

import MealsManager from './MealsManager'; 
import useCountUp from '../../../hooks/useCountUp';

// ─── ANNEAU SVG CALORIES ─────────────────────────────────────────────────────
const CalorieRing = ({ consumed, target }) => {
  const radius = 70;
  const stroke = 10;
  const r      = radius - stroke / 2;
  const circ   = 2 * Math.PI * r;
  const progress = Math.min(1, consumed / (target || 1));
  const isOver = consumed > target;
  const color  = isOver ? '#ef4444' : progress > 0.8 ? '#22c55e' : progress > 0.4 ? '#f97316' : '#e11d48';

  const animatedConsumed = useCountUp(consumed);
  const remaining        = Math.max(0, target - animatedConsumed);

  return (
    <div className="relative flex items-center justify-center shrink-0" style={{ width: radius * 2, height: radius * 2 }}>
      <svg height={radius * 2} width={radius * 2} className="-rotate-90">
        <circle stroke="#f1f5f9" fill="transparent" strokeWidth={stroke} r={r} cx={radius} cy={radius} />
        <circle
          stroke={color} fill="transparent" strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={`${circ} ${circ}`}
          strokeDashoffset={circ - progress * circ}
          r={r} cx={radius} cy={radius}
          style={{ transition: 'stroke-dashoffset 0.8s cubic-bezier(0.4,0,0.2,1), stroke 0.4s ease' }}
        />
      </svg>
      <div className="absolute flex flex-col items-center justify-center">
        <span className="text-2xl font-black text-slate-900 leading-none tabular-nums">{remaining}</span>
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">
          {isOver ? 'dépassé' : 'restant'}
        </span>
      </div>
    </div>
  );
};

// ─── BARRE MACRO ─────────────────────────────────────────────────────────────
const MacroBar = ({ label, icon: Icon, color, consumed, target, unit = 'g' }) => {
  const pct = Math.min(100, Math.round((consumed / (target || 1)) * 100));
  const barColor = pct >= 80 ? '#22c55e' : pct >= 40 ? '#f97316' : '#e11d48';
  const animated = useCountUp(consumed);
  const [mounted, setMounted] = useState(false);
  
  useEffect(() => { setTimeout(() => setMounted(true), 50); }, []);

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Icon size={12} className={color} strokeWidth={2.5} />
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{label}</span>
        </div>
        <span className="text-[10px] font-bold text-slate-700 tabular-nums">
          {animated}<span className="text-slate-400 font-medium"> / {target}{unit}</span>
        </span>
      </div>
      <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
        <div className="h-full rounded-full" style={{ width: mounted ? `${pct}%` : '0%', backgroundColor: barColor, transition: 'width 0.8s cubic-bezier(0.4,0,0.2,1), background-color 0.3s ease' }} />
      </div>
    </div>
  );
};

// ─── VERRE D'EAU ─────────────────────────────────────────────────────────────
const WaterGlass = ({ filled, onClick, index }) => (
  <button
    onClick={onClick}
    style={{ animationDelay: `${index * 30}ms` }}
    className={`w-8 h-10 rounded-b-xl rounded-t-sm border-2 transition-all duration-300 active:scale-90 flex items-end overflow-hidden animate-in fade-in ${
      filled ? 'border-blue-400 bg-blue-50 scale-105' : 'border-slate-200 bg-white hover:border-blue-200 hover:scale-105'
    }`}
  >
    <div className="w-full bg-blue-400 rounded-b-lg" style={{ height: filled ? '70%' : '0%', transition: 'height 0.3s cubic-bezier(0.4,0,0.2,1)' }} />
  </button>
);

// ─── MODALE D'OBJECTIFS ──────────────────────────────────────────────────────
const TargetModal = ({ currentData, onSave, onClose }) => {
  const [targets, setTargets] = useState({
    targetCalories: currentData?.targetCalories || 2500,
    targetProtein: currentData?.targetProtein || 180,
    targetCarbs: currentData?.targetCarbs || 250,
    targetFat: currentData?.targetFat || 80,
    targetWater: currentData?.targetWater || 3,
  });

  const handleChange = (field, val) => {
    setTargets(prev => ({ ...prev, [field]: Number(val) }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/20 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-[2rem] shadow-2xl shadow-purple-900/10 border border-slate-200 p-8 max-w-sm w-full mx-4 animate-in zoom-in-95 slide-in-from-bottom-4 duration-250">
        
        <div className="flex items-start justify-between mb-8">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-slate-100 text-slate-600 rounded-xl">
              <Settings size={20} strokeWidth={2.5} />
            </div>
            <h3 className="text-lg font-black text-slate-800 uppercase tracking-widest">Objectifs</h3>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-500 rounded-full transition-colors">
            <X size={20} strokeWidth={2.5} />
          </button>
        </div>

        <div className="space-y-4 mb-8">
          {[
            { key: 'targetCalories', label: 'Calories cibles', unit: 'kcal' },
            { key: 'targetProtein', label: 'Protéines', unit: 'g' },
            { key: 'targetCarbs', label: 'Glucides', unit: 'g' },
            { key: 'targetFat', label: 'Lipides', unit: 'g' },
            { key: 'targetWater', label: 'Hydratation', unit: 'L' },
          ].map(({ key, label, unit }) => (
            <div key={key} className="flex items-center justify-between bg-slate-50 p-3 rounded-2xl border border-slate-100">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">{label}</label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  value={targets[key]}
                  onChange={(e) => handleChange(key, e.target.value)}
                  className="w-20 bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-sm font-black text-slate-800 text-right focus:outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-50 transition-all shadow-sm"
                />
                <span className="text-[10px] font-bold text-slate-400 w-6">{unit}</span>
              </div>
            </div>
          ))}
        </div>

        <button 
          onClick={() => { onSave(targets); onClose(); }} 
          className="w-full py-4 bg-slate-900 text-white rounded-2xl text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-purple-600 transition-colors active:scale-95 shadow-lg"
        >
          <Save size={18} strokeWidth={2.5} /> Enregistrer les cibles
        </button>
      </div>
    </div>
  );
};

// ─── COMPOSANT PRINCIPAL (DASHBOARD) ─────────────────────────────────────────
const Metabolisme = ({ healthData, setHealthData }) => {
  const n          = healthData?.nutrition || {};
  const calories   = n.calories      || 0;
  const targetCal  = n.targetCalories || 2500;
  const protein    = n.protein        || 0;
  const targetProt = n.targetProtein  || 180;
  const carbs      = n.carbs          || 0;
  const targetCarb = n.targetCarbs    || 250;
  const fat        = n.fat            || 0;
  const targetFat  = n.targetFat      || 80;
  const water      = n.water          || 0;
  const targetWat  = n.targetWater    || 3;

  const [showTargetModal, setShowTargetModal] = useState(false);

  const GLASS_SIZE    = 0.25;
  const totalGlasses  = Math.round(targetWat / GLASS_SIZE);
  const filledGlasses = Math.round(water / GLASS_SIZE);

  const updateNutrition = useCallback((patch) => {
    setHealthData(prev => ({ ...prev, nutrition: { ...(prev.nutrition || {}), ...patch } }));
  }, [setHealthData]);

  const toggleGlass = useCallback((index) => {
    const newFilled = index < filledGlasses ? index : index + 1;
    updateNutrition({ water: Number((newFilled * GLASS_SIZE).toFixed(2)) });
  }, [filledGlasses, updateNutrition]);

  const adjustMacro = useCallback((field, delta) => {
    setHealthData(prev => {
      const cur = prev.nutrition?.[field] || 0;
      return { ...prev, nutrition: { ...(prev.nutrition || {}), [field]: Math.max(0, Number((cur + delta).toFixed(field === 'water' ? 2 : 0))) } };
    });
  }, [setHealthData]);

  return (
    <div className="space-y-5">
      
      {showTargetModal && (
        <TargetModal 
          currentData={n} 
          onSave={updateNutrition} 
          onClose={() => setShowTargetModal(false)} 
        />
      )}

      {/* 1. ANNEAU CALORIES */}
      <div className="flex items-center gap-6 animate-in fade-in duration-500">
        <CalorieRing consumed={calories} target={targetCal} />
        <div className="flex-1 space-y-2">
          {[
            { label: 'Consommé', val: calories, unit: ' kcal' },
            { label: 'Objectif', val: targetCal, unit: ' kcal' },
          ].map(({ label, val, unit }) => (
            <div key={label} className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-500">{label}</span>
              <span className="font-black text-slate-900 tabular-nums">{val}{unit}</span>
            </div>
          ))}
          <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100">
            <span className="font-bold text-slate-500">Brûlé</span>
            <span className="font-black text-slate-900 tabular-nums">{n.burned || 0} kcal</span>
          </div>
          <div className="flex items-center gap-2 pt-1">
            {[[-50,'slate'], [100,'red'], [500,'red']].map(([delta, color]) => (
              <button key={delta} onClick={() => adjustMacro('calories', delta)}
                className={`flex-1 py-1.5 rounded-lg text-xs font-black transition-all duration-150 active:scale-90 hover:scale-105 ${
                  color === 'red' ? 'bg-rose-50 text-rose-600 hover:bg-rose-100' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}>
                {delta > 0 ? `+${delta}` : delta}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 2. MACROS */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-500" style={{ animationDelay: '100ms' }}>
        
        <div className="flex items-center justify-between mb-1">
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Macronutriments</span>
          <button 
            onClick={() => setShowTargetModal(true)} 
            className="p-1.5 bg-slate-50 text-slate-400 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-colors border border-slate-100"
            title="Modifier les objectifs"
          >
            <Settings size={14} strokeWidth={2.5} />
          </button>
        </div>

        <MacroBar label="Protéines" icon={Dumbbell} color="text-rose-500"  consumed={protein} target={targetProt} />
        <MacroBar label="Glucides"  icon={Wheat}    color="text-amber-500" consumed={carbs}   target={targetCarb} />
        <MacroBar label="Lipides"   icon={Zap}      color="text-blue-500"  consumed={fat}     target={targetFat} />
        
        <div className="grid grid-cols-3 gap-3 pt-3 border-t border-slate-100">
          {[
            { field: 'protein', label: 'Prot.', delta: 10, color: 'text-rose-600 bg-rose-50 hover:bg-rose-100' },
            { field: 'carbs',   label: 'Gluc.', delta: 20, color: 'text-amber-600 bg-amber-50 hover:bg-amber-100' },
            { field: 'fat',     label: 'Lip.',  delta: 5,  color: 'text-blue-600 bg-blue-50 hover:bg-blue-100' },
          ].map(({ field, label, delta, color }) => (
            <div key={field} className="flex flex-col gap-1.5">
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest text-center">{label}</span>
              <div className="flex gap-1">
                <button onClick={() => adjustMacro(field, -delta)} className={`flex-1 py-1.5 rounded-lg text-xs font-black ${color} transition-all duration-150 active:scale-90`}>−</button>
                <button onClick={() => adjustMacro(field, +delta)} className={`flex-1 py-1.5 rounded-lg text-xs font-black ${color} transition-all duration-150 active:scale-90`}>+</button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3. EAU */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 animate-in fade-in slide-in-from-bottom-2 duration-500" style={{ animationDelay: '200ms' }}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Droplets size={16} strokeWidth={2.5} className="text-blue-500 animate-bounce" style={{ animationDuration: '2s' }} />
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Hydratation</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-black text-blue-600 tabular-nums transition-all duration-300">{water.toFixed(2)}L</span>
            <span className="text-xs font-bold text-slate-400">/ {targetWat}L</span>
          </div>
        </div>
        <div className="flex items-end gap-1.5 flex-wrap">
          {Array.from({ length: totalGlasses }).map((_, i) => (
            <WaterGlass key={i} index={i} filled={i < filledGlasses} onClick={() => toggleGlass(i)} />
          ))}
        </div>
        <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest mt-3">Chaque verre = {GLASS_SIZE}L</p>
      </div>

      {/* 4. IMPORT DU GESTIONNAIRE DE REPAS */}
      <MealsManager healthData={healthData} setHealthData={setHealthData} />

    </div>
  );
};

export default Metabolisme;
import React, { useState, useCallback } from 'react';
import { Plus, X, Check, Utensils } from 'lucide-react';
import useCountUp from '../../../hooks/useCountUp';

// ─── RACCOURCIS REPAS ────────────────────────────────────────────────────────
const QUICK_FOODS = [
  { name: 'Œufs (2)',        calories: 140, protein: 12, carbs: 1,  fat: 10 },
  { name: 'Blanc de poulet', calories: 165, protein: 31, carbs: 0,  fat: 4  },
  { name: 'Riz cuit (150g)', calories: 195, protein: 4,  carbs: 43, fat: 1  },
  { name: 'Flocons avoine',  calories: 150, protein: 5,  carbs: 27, fat: 3  },
  { name: 'Banane',          calories: 90,  protein: 1,  carbs: 23, fat: 0  },
  { name: 'Yaourt grec',     calories: 100, protein: 10, carbs: 6,  fat: 3  },
];

const MEAL_CONFIG = [
  { key: 'breakfast', label: 'Petit-déjeuner', icon: '🌅' },
  { key: 'lunch',     label: 'Déjeuner',       icon: '☀️' },
  { key: 'dinner',    label: 'Dîner',          icon: '🌙' },
  { key: 'snack',     label: 'Collation',      icon: '🍎' },
];

// ─── MODALE AJOUT ALIMENT ────────────────────────────────────────────────────
const AddFoodModal = ({ mealLabel, onConfirm, onCancel }) => {
  const [name, setName]         = useState('');
  const [calories, setCalories] = useState('');
  const [protein, setProtein]   = useState('');
  const [carbs, setCarbs]       = useState('');
  const [fat, setFat]           = useState('');

  const fillQuick = (food) => {
    setName(food.name);
    setCalories(String(food.calories));
    setProtein(String(food.protein));
    setCarbs(String(food.carbs));
    setFat(String(food.fat));
  };

  const handleConfirm = () => {
    const cal = parseInt(calories, 10);
    if (!name.trim() || isNaN(cal) || cal <= 0) return;
    onConfirm({ name: name.trim(), calories: cal, protein: parseInt(protein,10)||0, carbs: parseInt(carbs,10)||0, fat: parseInt(fat,10)||0 });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/30 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-t-[2.5rem] sm:rounded-[2rem] shadow-2xl shadow-purple-900/10 border border-slate-200 p-8 w-full max-w-sm mx-0 sm:mx-4 animate-in slide-in-from-bottom-6 sm:zoom-in-95 duration-300">
        
        <div className="flex items-center justify-between mb-6">
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Ajouter à</p>
            <p className="text-lg font-black text-slate-800">{mealLabel}</p>
          </div>
          <button onClick={onCancel} className="p-2.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-2xl transition-all hover:rotate-90 duration-300 active:scale-95">
            <X size={20} strokeWidth={2.5} />
          </button>
        </div>

        <div className="mb-6">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Raccourcis Rapides</p>
          <div className="flex flex-wrap gap-2">
            {QUICK_FOODS.map((f, i) => (
              <button
                key={f.name}
                onClick={() => fillQuick(f)}
                style={{ animationDelay: `${i * 30}ms` }}
                className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-900 hover:text-white hover:border-slate-900 transition-all duration-200 active:scale-95 animate-in fade-in slide-in-from-bottom-2"
              >
                {f.name}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3 mb-8">
          <input type="text" placeholder="Nom de l'aliment *" value={name} onChange={e => setName(e.target.value)} autoFocus
            className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-black text-slate-800 placeholder-slate-400 outline-none focus:border-rose-400 focus:ring-4 focus:ring-rose-50 focus:bg-white transition-all duration-200 shadow-inner" />
          <input type="number" placeholder="Calories (kcal) *" value={calories} onChange={e => setCalories(e.target.value)}
            className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-black text-slate-800 placeholder-slate-400 outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-50 focus:bg-white transition-all duration-200 shadow-inner" />
          <div className="grid grid-cols-3 gap-3">
            {[
              { val: protein, set: setProtein, ph: 'Prot(g)', cls: 'focus:border-rose-300 focus:ring-rose-50' },
              { val: carbs,   set: setCarbs,   ph: 'Gluc(g)', cls: 'focus:border-amber-300 focus:ring-amber-50' },
              { val: fat,     set: setFat,     ph: 'Lip(g)',  cls: 'focus:border-blue-300 focus:ring-blue-50' },
            ].map(({ val, set, ph, cls }) => (
              <input key={ph} type="number" placeholder={ph} value={val} onChange={e => set(e.target.value)}
                className={`px-3 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 placeholder-slate-400 outline-none focus:ring-4 ${cls} focus:bg-white transition-all duration-200 text-center shadow-inner`} />
            ))}
          </div>
        </div>

        <div className="flex gap-3">
          <button onClick={onCancel} className="flex-1 px-4 py-3.5 rounded-2xl text-xs font-black uppercase tracking-widest border-2 border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors active:scale-95">Annuler</button>
          <button onClick={handleConfirm} disabled={!name.trim() || !calories}
            className="flex-1 px-4 py-3.5 rounded-2xl text-xs font-black uppercase tracking-widest bg-slate-900 text-white hover:bg-slate-800 transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 shadow-md">
            <Check size={16} strokeWidth={2.5} /> Ajouter
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── SECTION REPAS (UI) ──────────────────────────────────────────────────────
const MealSection = ({ label, icon, calories, items, onAdd, onRemove, index }) => {
  const animatedCal = useCountUp(calories);
  return (
    <div
      style={{ animationDelay: `${index * 80}ms` }}
      className="bg-white rounded-[2rem] border border-slate-200/60 overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-500 shadow-sm hover:shadow-md transition-shadow group/section"
    >
      <div className="flex items-center justify-between p-4 border-b border-slate-50 bg-slate-50/30">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white shadow-sm border border-slate-100 flex items-center justify-center text-lg">
            {icon}
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-black text-slate-800">{label}</span>
            {calories > 0 && (
              <span className="text-[10px] font-black text-rose-500 uppercase tracking-widest animate-in fade-in">
                {animatedCal} kcal
              </span>
            )}
          </div>
        </div>
        <button onClick={onAdd}
          className="w-10 h-10 bg-slate-100 border border-slate-200 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-900 hover:text-white hover:border-slate-900 hover:rotate-90 transition-all duration-300 active:scale-90 group-hover/section:bg-white group-hover/section:shadow-sm">
          <Plus size={16} strokeWidth={2.5} />
        </button>
      </div>

      {items && items.length > 0 && (
        <div className="divide-y divide-slate-50">
          {items.map((item, i) => (
            <div key={i} style={{ animationDelay: `${i * 40}ms` }} className="flex items-center justify-between px-5 py-3 group animate-in slide-in-from-right-2 duration-300 hover:bg-slate-50 transition-colors">
              <div className="flex flex-col">
                 <span className="text-xs font-black text-slate-700">{item.name}</span>
                 {(item.protein > 0 || item.carbs > 0 || item.fat > 0) && (
                   <span className="text-[9px] font-bold text-slate-400">
                     P:{item.protein}g · G:{item.carbs}g · L:{item.fat}g
                   </span>
                 )}
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs font-black text-slate-500 tabular-nums bg-white px-2 py-1 rounded-lg border border-slate-100 shadow-sm">{item.calories} kcal</span>
                <button onClick={() => onRemove(i)} className="opacity-0 group-hover:opacity-100 p-1.5 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-all duration-200 active:scale-95">
                  <X size={14} strokeWidth={2.5} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ─── COMPOSANT MANAGER EXPORTÉ ───────────────────────────────────────────────
const MealsManager = ({ healthData, setHealthData }) => {
  const [addingTo, setAddingTo] = useState(null);
  const meals = healthData?.nutrition?.meals || { breakfast: [], lunch: [], dinner: [], snack: [] };

  const handleAddFood = useCallback((mealKey, food) => {
    setHealthData(prev => {
      const pn = prev.nutrition || {};
      const pm = pn.meals || {};
      return {
        ...prev,
        nutrition: {
          ...pn,
          calories: (pn.calories || 0) + food.calories,
          protein:  (pn.protein  || 0) + food.protein,
          carbs:    (pn.carbs    || 0) + food.carbs,
          fat:      (pn.fat      || 0) + food.fat,
          meals: { ...pm, [mealKey]: [...(pm[mealKey] || []), food] }
        }
      };
    });
    setAddingTo(null);
  }, [setHealthData]);

  const handleRemoveFood = useCallback((mealKey, index) => {
    setHealthData(prev => {
      const pn   = prev.nutrition || {};
      const pm   = pn.meals || {};
      const list = [...(pm[mealKey] || [])];
      const removed = list.splice(index, 1)[0];
      return {
        ...prev,
        nutrition: {
          ...pn,
          calories: Math.max(0, (pn.calories || 0) - (removed?.calories || 0)),
          protein:  Math.max(0, (pn.protein  || 0) - (removed?.protein  || 0)),
          carbs:    Math.max(0, (pn.carbs    || 0) - (removed?.carbs    || 0)),
          fat:      Math.max(0, (pn.fat      || 0) - (removed?.fat      || 0)),
          meals: { ...pm, [mealKey]: list }
        }
      };
    });
  }, [setHealthData]);

  return (
    <>
      {addingTo && (
        <AddFoodModal
          mealLabel={MEAL_CONFIG.find(m => m.key === addingTo)?.label || ''}
          onConfirm={(food) => handleAddFood(addingTo, food)}
          onCancel={() => setAddingTo(null)}
        />
      )}

      <div className="bg-white rounded-[2.5rem] border border-slate-200/60 p-6 md:p-8 shadow-sm animate-in fade-in slide-in-from-bottom-4 duration-500 mt-6" style={{ animationDelay: '300ms' }}>
        
        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 bg-rose-50 text-rose-500 rounded-2xl shadow-inner border border-rose-100">
            <Utensils size={20} strokeWidth={2.5} />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest">Journal des Repas</h3>
            <p className="text-[10px] font-bold text-slate-400">Suivi journalier</p>
          </div>
        </div>

        <div className="space-y-4">
          {MEAL_CONFIG.map(({ key, label, icon }, i) => (
            <MealSection
              key={key}
              index={i}
              label={label}
              icon={icon}
              calories={(meals[key] || []).reduce((s, x) => s + (x.calories || 0), 0)}
              items={meals[key] || []}
              onAdd={() => setAddingTo(key)}
              onRemove={(index) => handleRemoveFood(key, index)}
            />
          ))}
        </div>
      </div>
    </>
  );
};

export default MealsManager;
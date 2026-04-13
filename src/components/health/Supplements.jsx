import React, { useState, useEffect } from 'react';
import { Pill, Check, Flame, Edit3, Trash2, Plus, X, ChevronUp } from 'lucide-react';

// --- LISTE PAR DÉFAUT ---
const DEFAULT_SUPPS = [
  { id: 'creatine', name: 'Créatine', dose: '5g (Post-workout)', checked: false },
  { id: 'whey', name: 'Whey Protein', dose: '30g', checked: false },
  { id: 'omega3', name: 'Oméga 3', dose: '2 gélules (Midi)', checked: false },
  { id: 'magnesium', name: 'Magnésium', dose: '1 gélule (Soir)', checked: false }
];

// --- RACCOURCIS STRUCTURÉS ---
const PREDEFINED_SUPPS = [
  { name: 'Vitamine D3', amount: '1', unit: 'gélule(s)', timing: 'Matin' },
  { name: 'Multivitamines', amount: '1', unit: 'gélule(s)', timing: 'Matin' },
  { name: 'Citrulline', amount: '8', unit: 'g', timing: 'Pré-workout' },
  { name: 'Zinc', amount: '15', unit: 'mg', timing: 'Soir' },
  { name: 'Collagène', amount: '10', unit: 'g', timing: 'Matin' },
  { name: 'Ashwagandha', amount: '600', unit: 'mg', timing: 'Soir' },
  { name: 'BCAA / EAA', amount: '10', unit: 'g', timing: 'Intra-workout' }
];

const Supplements = () => {
  const todayStr = new Date().toLocaleDateString('fr-FR');
  
  const [supps, setSupps] = useState(() => {
    const saved = localStorage.getItem('life_os_supps_list');
    return saved ? JSON.parse(saved) : DEFAULT_SUPPS;
  });

  const [streak, setStreak] = useState(() => parseInt(localStorage.getItem('life_os_supps_streak')) || 0);
  const [lastDate, setLastDate] = useState(() => localStorage.getItem('life_os_supps_date') || "");

  // État de réduction (Collapsed)
  const [isCollapsed, setIsCollapsed] = useState(false);

  // Mode Édition
  const [isEditing, setIsEditing] = useState(false);
  const [newName, setNewName] = useState("");
  const [newAmount, setNewAmount] = useState("");
  const [newUnit, setNewUnit] = useState("g");
  const [newTiming, setNewTiming] = useState("");

  useEffect(() => {
    if (lastDate !== "" && lastDate !== todayStr) {
      const allCheckedYesterday = supps.length > 0 && supps.every(s => s.checked);
      if (!allCheckedYesterday) {
        setStreak(0);
        localStorage.setItem('life_os_supps_streak', 0);
      }
      const resetSupps = supps.map(s => ({ ...s, checked: false }));
      setSupps(resetSupps);
      setLastDate(todayStr);
      localStorage.setItem('life_os_supps_date', todayStr);
      localStorage.setItem('life_os_supps_list', JSON.stringify(resetSupps));
    } else if (lastDate === "") {
      setLastDate(todayStr);
      localStorage.setItem('life_os_supps_date', todayStr);
    }
  }, [todayStr, lastDate, supps]);

  const toggleSupp = (id) => {
    if (isEditing) return; 
    const updated = supps.map(s => s.id === id ? { ...s, checked: !s.checked } : s);
    setSupps(updated);
    localStorage.setItem('life_os_supps_list', JSON.stringify(updated));

    if (updated.length > 0 && updated.every(s => s.checked)) {
      const newStreak = streak + 1;
      setStreak(newStreak);
      localStorage.setItem('life_os_supps_streak', newStreak);
    } else if (supps.length > 0 && supps.every(s => s.checked) && !updated.every(s => s.checked)) {
      const newStreak = Math.max(0, streak - 1);
      setStreak(newStreak);
      localStorage.setItem('life_os_supps_streak', newStreak);
    }
  };

  const handleAddSupp = (e) => {
    e.preventDefault();
    if (!newName.trim() || !newAmount) return;
    
    const unitDisplay = newUnit === 'gélule(s)' ? ' gélule(s)' : newUnit;
    const timingDisplay = newTiming ? ` (${newTiming})` : '';
    const finalDose = `${newAmount}${unitDisplay}${timingDisplay}`;

    const newSupp = { id: Date.now().toString(), name: newName.trim(), dose: finalDose, checked: false };
    const updated = [...supps, newSupp];
    
    setSupps(updated);
    localStorage.setItem('life_os_supps_list', JSON.stringify(updated));
    
    setNewName("");
    setNewAmount("");
    setNewUnit("g");
    setNewTiming("");
  };

  const handleDeleteSupp = (id) => {
    const updated = supps.filter(s => s.id !== id);
    setSupps(updated);
    localStorage.setItem('life_os_supps_list', JSON.stringify(updated));
  };

  const fillQuick = (supp) => {
    setNewName(supp.name);
    setNewAmount(supp.amount);
    setNewUnit(supp.unit);
    setNewTiming(supp.timing);
  };

  const progress = supps.length > 0 ? Math.round((supps.filter(s => s.checked).length / supps.length) * 100) : 0;

  return (
    <div className="flex flex-col bg-white border border-slate-200/60 rounded-[2.5rem] shadow-sm relative overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-teal-900/5 hover:border-teal-200/50 group/main">
      <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-teal-50 rounded-full blur-3xl pointer-events-none transition-transform duration-700 group-hover/main:scale-150" />
      
      {/* HEADER CLICQUABLE */}
      <div 
        onClick={() => setIsCollapsed(!isCollapsed)}
        className={`flex items-center justify-between relative z-10 cursor-pointer p-6 md:p-8 transition-all duration-300 ${isCollapsed ? 'pb-6 md:pb-8' : 'pb-0'}`}
      >
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-teal-50 rounded-2xl text-teal-500 group-hover/main:rotate-12 group-hover/main:scale-110 transition-all">
            <Pill size={20} strokeWidth={2.5} />
          </div>
          <div>
            <h2 className="text-sm font-black text-slate-800 uppercase tracking-widest flex items-center gap-2">
              Compléments
              <span className="text-slate-300 transition-transform duration-300" style={{ transform: isCollapsed ? 'rotate(-180deg)' : 'rotate(0deg)' }}>
                <ChevronUp size={16} />
              </span>
            </h2>
            {streak > 0 && !isEditing && (
              <div className="flex items-center gap-1 text-[10px] font-black text-orange-500 animate-in fade-in mt-0.5">
                <Flame size={10} fill="currentColor" />
                <span>{streak} JOURS DE SÉRIE</span>
              </div>
            )}
          </div>
        </div>
        
        <div className="flex items-center gap-4" onClick={(e) => e.stopPropagation()}>
          {!isEditing && (
            <div className="flex flex-col items-end">
                <span className={`text-xs font-black ${progress === 100 ? 'text-teal-500' : 'text-slate-400'} transition-colors`}>
                {progress}%
                </span>
                <div className="w-16 h-1.5 bg-slate-100 rounded-full mt-1 overflow-hidden">
                    <div className="h-full bg-teal-500 transition-all duration-500 ease-out" style={{ width: `${progress}%` }} />
                </div>
            </div>
          )}
          <button 
            onClick={() => setIsEditing(!isEditing)} 
            className={`p-2 rounded-xl transition-all ${isEditing ? 'bg-teal-500 text-white shadow-md' : 'bg-slate-50 text-slate-400 hover:bg-slate-100 hover:text-slate-700'}`}
          >
            {isEditing ? <Check size={16} strokeWidth={3} /> : <Edit3 size={16} />}
          </button>
        </div>
      </div>

      {/* CONTENU ANIMÉ (Rétractable) */}
      <div className={`grid transition-all duration-300 ease-in-out ${isCollapsed ? 'grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr] opacity-100'}`}>
        <div className="overflow-hidden">
          <div className="px-6 pb-6 md:px-8 md:pb-8 pt-6 relative z-10">
            
            {/* LISTE */}
            <div className="space-y-3">
              {supps.map((supp) => (
                <div key={supp.id} className="relative flex items-center">
                  <button
                    onClick={() => toggleSupp(supp.id)}
                    className={`w-full flex items-center justify-between p-3.5 rounded-2xl border transition-all duration-300 group ${
                      isEditing ? 'bg-slate-50/50 border-slate-100 cursor-default' : 
                      supp.checked 
                        ? 'bg-teal-50 border-teal-200 shadow-sm' 
                        : 'bg-white border-slate-100 hover:border-slate-200 hover:shadow-sm active:scale-95'
                    }`}
                  >
                    <div className="flex flex-col items-start text-left">
                      <span className={`text-sm font-bold transition-colors ${supp.checked && !isEditing ? 'text-teal-800' : 'text-slate-700'}`}>
                        {supp.name}
                      </span>
                      <span className={`text-[10px] font-bold uppercase tracking-wider ${supp.checked && !isEditing ? 'text-teal-500' : 'text-slate-400'}`}>
                        {supp.dose}
                      </span>
                    </div>
                    
                    {!isEditing && (
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center transition-all duration-300 ${
                        supp.checked ? 'bg-teal-500 text-white scale-110 rotate-[360deg] shadow-md shadow-teal-500/30' : 'bg-slate-100 text-transparent group-hover:bg-slate-200'
                      }`}>
                        <Check size={14} strokeWidth={3} />
                      </div>
                    )}
                  </button>
                  
                  {/* BOUTON SUPPRIMER */}
                  {isEditing && (
                    <button 
                      onClick={() => handleDeleteSupp(supp.id)}
                      className="absolute right-3 p-2 bg-white text-red-400 hover:text-white hover:bg-red-500 rounded-xl shadow-sm border border-slate-100 transition-all animate-in fade-in zoom-in"
                    >
                      <Trash2 size={14} strokeWidth={2.5} />
                    </button>
                  )}
                </div>
              ))}

              {/* FORMULAIRE D'AJOUT */}
              {isEditing && (
                <div className="pt-4 mt-2 border-t border-slate-100 animate-in fade-in slide-in-from-top-2">
                  <div className="mb-4">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Ajout rapide</span>
                    <div className="flex flex-wrap gap-1.5">
                      {PREDEFINED_SUPPS.map((supp) => (
                        <button
                          key={supp.name}
                          onClick={() => fillQuick(supp)}
                          className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-600 hover:bg-teal-500 hover:text-white hover:border-teal-500 transition-all duration-150 active:scale-95 shadow-sm"
                        >
                          {supp.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  <form onSubmit={handleAddSupp} className="flex flex-col gap-3 p-4 bg-slate-50 border border-slate-200 rounded-2xl">
                    <input 
                      type="text" value={newName} onChange={e => setNewName(e.target.value)} 
                      placeholder="Nom (ex: Créatine)" 
                      className="w-full text-sm font-bold text-slate-800 bg-white border border-slate-200 rounded-xl px-3 py-2.5 outline-none focus:border-teal-400 placeholder:text-slate-400 transition-colors" 
                    />
                    <div className="flex gap-2 items-center">
                      <input 
                        type="number" value={newAmount} onChange={e => setNewAmount(e.target.value)}
                        placeholder="Qté" min="0" step="0.1"
                        className="w-20 text-sm font-bold text-slate-800 bg-white border border-slate-200 rounded-xl px-3 py-2.5 outline-none focus:border-teal-400 text-center transition-colors"
                      />
                      <select 
                        value={newUnit} onChange={e => setNewUnit(e.target.value)}
                        className="flex-1 text-xs font-bold text-slate-600 bg-white border border-slate-200 rounded-xl px-2 py-2.5 outline-none focus:border-teal-400 transition-colors cursor-pointer"
                      >
                        <option value="g">grammes (g)</option>
                        <option value="mg">mg</option>
                        <option value="gélule(s)">gélule(s)</option>
                        <option value="scoop">scoop</option>
                      </select>
                      <select 
                        value={newTiming} onChange={e => setNewTiming(e.target.value)}
                        className="flex-1 text-xs font-bold text-slate-600 bg-white border border-slate-200 rounded-xl px-2 py-2.5 outline-none focus:border-teal-400 transition-colors cursor-pointer"
                      >
                        <option value="">Moment ?</option>
                        <option value="Matin">Matin</option>
                        <option value="Midi">Midi</option>
                        <option value="Soir">Soir</option>
                        <option value="Pré-workout">Pré-workout</option>
                        <option value="Intra-workout">Intra-workout</option>
                        <option value="Post-workout">Post-workout</option>
                      </select>
                    </div>
                    <button 
                      type="submit" 
                      disabled={!newName.trim() || !newAmount}
                      className="w-full mt-1 p-3 bg-slate-900 text-white font-black text-xs uppercase tracking-widest rounded-xl hover:bg-slate-800 active:scale-95 transition-all flex items-center justify-center gap-2 shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Plus size={16} strokeWidth={3} /> Ajouter
                    </button>
                  </form>
                </div>
              )}
            </div>

          </div>
        </div>
      </div>
    </div>
  );
};

export default Supplements;
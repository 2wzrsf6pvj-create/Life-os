import React, { useState } from 'react';
import { X, Check, Plus, Dumbbell, Coffee } from 'lucide-react';
import { TYPE_CONFIG } from './protocolUtils';

const DayDetail = ({ day, registry, onAddExercise, onRemoveExercise, onClose }) => {
  const [search, setSearch] = useState('');
  const [showPicker, setShowPicker] = useState(false);
  const [configuringEx, setConfiguringEx] = useState(null);
  const [sets, setSets] = useState('4');
  const [reps, setReps] = useState('10');

  const cfg = TYPE_CONFIG[day.type] || TYPE_CONFIG.rest;
  const Icon = cfg.icon;
  const exercises = day.exercises || [];

  const filtered = (registry || []).filter(ex =>
    ex.name?.toLowerCase().includes(search.toLowerCase()) &&
    !exercises.find(e => e.id === ex.id)
  );

  const handleFinalAdd = () => {
    if (configuringEx) {
      onAddExercise(day.id, { ...configuringEx, sets, reps });
      setConfiguringEx(null);
      setShowPicker(false);
      setSearch('');
    }
  };

  return (
    <div className="bg-white rounded-[2rem] border border-slate-200/60 shadow-sm overflow-hidden animate-in fade-in slide-in-from-right-4 duration-200">
      <div className={`flex items-center justify-between p-5 ${cfg.bg} border-b ${cfg.border}`}>
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center bg-white shadow-sm ${cfg.text}`}>
            <Icon size={20} />
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Programme</p>
            <p className={`font-black text-slate-900`}>{day.day} — {day.focus}</p>
          </div>
        </div>
        <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-700 hover:bg-white/60 rounded-xl transition-colors cursor-pointer">
          <X size={16} />
        </button>
      </div>

      <div className="p-5 space-y-4">
        {day.type === 'rest' ? (
          <div className="text-center py-6">
            <Coffee size={32} className="text-amber-300 mx-auto mb-2" />
            <p className="text-sm font-bold text-slate-500">Jour de repos — récupération active</p>
            <p className="text-xs text-slate-400 mt-1">Mobilité, stretching, marche légère</p>
          </div>
        ) : (
          <>
            {exercises.length === 0 ? (
              <div className="text-center py-4">
                <p className="text-sm font-bold text-slate-400">Aucun exercice configuré</p>
                <p className="text-xs text-slate-400 mt-1">Ajoutez des exercices depuis votre bibliothèque</p>
              </div>
            ) : (
              <div className="space-y-2">
                {exercises.map((ex, i) => (
                  <div key={ex.id || i} className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl group">
                    <div className="w-7 h-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0">
                      <Dumbbell size={13} className="text-slate-400" />
                    </div>
                    <span className="flex-1 text-sm font-bold text-slate-700">{ex.name}</span>
                    {ex.sets && <span className="text-xs font-black text-slate-500 bg-white px-2 py-1 rounded-md border border-slate-200">{ex.sets} × {ex.reps}</span>}
                    <button onClick={() => onRemoveExercise(day.id, i)} className="opacity-0 group-hover:opacity-100 p-1.5 text-slate-300 hover:text-red-400 hover:bg-red-50 rounded-lg transition-all cursor-pointer">
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {configuringEx ? (
              <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl space-y-3 animate-in fade-in zoom-in-95">
                <p className="text-sm font-bold text-slate-800 border-b border-slate-200 pb-2">{configuringEx.name}</p>
                <div className="flex gap-3">
                  <div className="flex-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 block">Séries</label>
                    <input type="number" value={sets} onChange={e => setSets(e.target.value)} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm font-bold text-slate-700 outline-none focus:border-slate-400" />
                  </div>
                  <div className="flex-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 block">Reps</label>
                    <input type="text" value={reps} onChange={e => setReps(e.target.value)} placeholder="ex: 8-10" className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm font-bold text-slate-700 outline-none focus:border-slate-400" />
                  </div>
                </div>
                <div className="flex gap-2 pt-2">
                  <button onClick={() => setConfiguringEx(null)} className="flex-1 py-2 text-xs font-bold text-slate-500 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer">Annuler</button>
                  <button onClick={handleFinalAdd} className="flex-1 py-2 bg-slate-900 text-white rounded-lg text-xs font-bold hover:bg-slate-800 transition-colors cursor-pointer">Valider</button>
                </div>
              </div>
            ) : showPicker ? (
              <div className="space-y-2">
                <input type="text" placeholder="Rechercher un exercice..." value={search} onChange={e => setSearch(e.target.value)} autoFocus className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-800 placeholder-slate-400 outline-none focus:border-slate-400 transition-colors" />
                <div className="max-h-48 overflow-y-auto space-y-1">
                  {filtered.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-3">{(registry || []).length === 0 ? 'Bibliothèque vide' : 'Aucun résultat'}</p>
                  ) : filtered.map(ex => (
                    <button key={ex.id} onClick={() => setConfiguringEx(ex)} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold text-slate-700 hover:bg-slate-50 transition-colors text-left cursor-pointer">
                      <Plus size={14} className="text-slate-300 shrink-0" />{ex.name}
                    </button>
                  ))}
                </div>
                <button onClick={() => setShowPicker(false)} className="w-full py-2 text-xs font-bold text-slate-400 hover:text-slate-600 transition-colors cursor-pointer">Annuler</button>
              </div>
            ) : (
              <button onClick={() => setShowPicker(true)} className="w-full flex items-center justify-center gap-2 py-3 bg-slate-50 border border-slate-200 border-dashed rounded-xl text-sm font-bold text-slate-500 hover:bg-slate-100 hover:border-slate-300 transition-colors active:scale-[0.98] cursor-pointer">
                <Plus size={16} /> Ajouter un exercice
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default DayDetail;
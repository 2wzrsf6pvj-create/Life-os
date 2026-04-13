import React from 'react';
import { Play, Dumbbell, Wind, Coffee } from 'lucide-react';

// Fix #1 : getIconForType extrait hors du composant — cohérent avec Agenda.jsx et SessionActive.jsx
const getIconForType = (type, size = 40) => {
  if (type === 'muscu') return <Dumbbell size={size} className="text-red-800" />;
  if (type === 'cardio') return <Wind size={size} className="text-blue-500" />;
  return <Coffee size={size} className="text-slate-300" />;
};

const SessionPreview = ({ templateForDay, startSession, startCustomSession }) => {
  const safeTemplate = templateForDay || { type: 'rest', focus: 'Repos', exercises: [] };
  const isRest = safeTemplate.type === 'rest';
  // Fix #3 : Filtre les exercices sans nom avant l'affichage des badges
  const namedExercises = (safeTemplate.exercises || []).filter(e => e.name?.trim());

  return (
    <div className="bg-white rounded-[2.5rem] p-8 md:p-12 border border-slate-200/60 shadow-sm flex flex-col items-center justify-center text-center min-h-[500px]">

      {/* Icône centrale */}
      <div className={`w-24 h-24 rounded-full flex items-center justify-center mb-6 shadow-inner ${isRest ? 'bg-slate-50' : safeTemplate.type === 'muscu' ? 'bg-red-50' : 'bg-blue-50'}`}>
        {/* Fix #2 : getIconForType utilisé partout — plus de Coffee hardcodé */}
        {getIconForType(safeTemplate.type, 40)}
      </div>

      {isRest ? (
        <>
          <h3 className="text-3xl font-black text-slate-800 mb-4">Jour de Repos</h3>
          <p className="text-slate-500 max-w-sm mb-8">La récupération est essentielle. Profitez-en pour vous étirer ou marcher.</p>

          <div className="mt-8 pt-8 border-t border-slate-100 w-full max-w-sm">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4">Créer une séance imprévue</p>
            <div className="flex gap-3 justify-center">
              <button onClick={() => startCustomSession('muscu')} className="flex-1 py-3 px-4 bg-white border border-slate-200 text-red-800 rounded-xl text-xs font-bold hover:bg-red-50 hover:border-red-200 transition-colors flex flex-col items-center gap-1.5 shadow-sm active:scale-95">
                <Dumbbell size={18} /> Force
              </button>
              <button onClick={() => startCustomSession('cardio')} className="flex-1 py-3 px-4 bg-white border border-slate-200 text-blue-600 rounded-xl text-xs font-bold hover:bg-blue-50 hover:border-blue-200 transition-colors flex flex-col items-center gap-1.5 shadow-sm active:scale-95">
                <Wind size={18} /> Cardio
              </button>
            </div>
          </div>
        </>
      ) : (
        <>
          <h3 className="text-3xl font-black text-slate-900 mb-2">{safeTemplate.focus || "Séance non définie"}</h3>
          <p className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-8">
            {(safeTemplate.exercises || []).length} exercices configurés
          </p>

          <button
            onClick={startSession}
            className="bg-slate-900 text-white px-12 py-5 rounded-[2rem] text-lg font-black flex items-center gap-3 shadow-2xl shadow-slate-900/20 hover:scale-[1.02] transition-all active:scale-95"
          >
            <Play size={24} fill="currentColor" /> Let's Go
          </button>

          {/* Fix #3 : Seuls les exercices avec un nom s'affichent */}
          {namedExercises.length > 0 && (
            <div className="mt-8 flex flex-wrap justify-center gap-2 max-w-lg">
              {namedExercises.map((e, i) => (
                <span key={i} className="text-[10px] font-bold bg-slate-100 text-slate-500 px-3 py-1.5 rounded-lg border border-slate-200">
                  {e.name}
                </span>
              ))}
            </div>
          )}

          <div className="mt-10 pt-8 border-t border-slate-100 w-full max-w-sm">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4">Ou créer une séance libre</p>
            <div className="flex gap-3 justify-center">
              <button onClick={() => startCustomSession('muscu')} className="flex-1 py-2 px-3 bg-white border border-slate-200 text-red-800 rounded-xl text-xs font-bold hover:bg-red-50 hover:border-red-200 transition-colors flex justify-center items-center gap-2 shadow-sm active:scale-95">
                <Dumbbell size={14} /> Force
              </button>
              <button onClick={() => startCustomSession('cardio')} className="flex-1 py-2 px-3 bg-white border border-slate-200 text-blue-600 rounded-xl text-xs font-bold hover:bg-blue-50 hover:border-blue-200 transition-colors flex justify-center items-center gap-2 shadow-sm active:scale-95">
                <Wind size={14} /> Cardio
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default SessionPreview;
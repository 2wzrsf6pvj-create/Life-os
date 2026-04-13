import React, { useState, useEffect, useCallback } from 'react';
import { Timer, RotateCcw, Target, Trash2, Dumbbell, Wind, Check, Search } from 'lucide-react';

// Fix #3 : Config des champs cardio — évite la duplication de 6 inputs identiques
const CARDIO_FIELDS = [
  { key: 'distance', label: 'Distance', placeholder: 'ex: 10km' },
  { key: 'time', label: 'Temps', placeholder: 'ex: 50:00' },
  { key: 'pace', label: 'Allure', placeholder: 'ex: 5:00/km' },
  { key: 'hr', label: 'FC Moy.', placeholder: 'ex: 135 bpm' },
  { key: 'elevation', label: 'Dénivelé (D+)', placeholder: 'ex: 200m' },
  { key: 'cadence', label: 'Cadence', placeholder: 'ex: 175 spm' },
];

// Fix #2 : Durées de repos configurables
const REST_DURATIONS = [60, 90, 120];

const SessionActive = ({ activeSession, setActiveSession, finishAndSaveSession, sessionNote, setSessionNote, healthData }) => {
  const [restTimer, setRestTimer] = useState(0);
  const [isResting, setIsResting] = useState(false);
  // Fix #2 : Durée de repos sélectionnable
  const [restDuration, setRestDuration] = useState(90);
  const [activeDropdown, setActiveDropdown] = useState(null);

  const EXERCISE_DB = healthData?.exerciseRegistry || [];

  // Fix #1 : Ajout de `&& isResting` — évite le setIsResting(false) inutile au montage
  useEffect(() => {
    let interval = null;
    if (isResting && restTimer > 0) {
      interval = setInterval(() => setRestTimer(prev => prev - 1), 1000);
    } else if (restTimer === 0 && isResting) {
      setIsResting(false);
    }
    return () => clearInterval(interval);
  }, [isResting, restTimer]);

  const startRest = useCallback(() => {
    setRestTimer(restDuration);
    setIsResting(true);
  }, [restDuration]);

  const formatTime = (s) => `${Math.floor(s / 60)}:${s % 60 < 10 ? '0' : ''}${s % 60}`;

  const updateActiveExercise = useCallback((exoId, field, value) => {
    setActiveSession(prev => ({
      ...prev,
      exercises: (prev.exercises || []).map(exo =>
        exo.id === exoId ? { ...exo, [field]: value } : exo
      )
    }));
  }, [setActiveSession]);

  const addActiveExercise = useCallback((type) => {
    const newExo = type === 'muscu'
      ? { id: Date.now(), type: "muscu", name: "", target: "", set1: "", set2: "", set3: "" }
      : { id: Date.now(), type: "cardio", name: "", target: "", distance: "", time: "", pace: "", hr: "", elevation: "", cadence: "" };
    setActiveSession(prev => ({ ...prev, exercises: [...(prev?.exercises || []), newExo] }));
  }, [setActiveSession]);

  const removeActiveExercise = useCallback((id) => {
    setActiveSession(prev => ({ ...prev, exercises: prev.exercises.filter(e => e.id !== id) }));
  }, [setActiveSession]);

  if (!activeSession) return null;

  return (
    <div className="bg-white rounded-[2.5rem] p-6 md:p-8 border border-red-200 shadow-xl shadow-red-900/5 relative overflow-hidden animate-in fade-in zoom-in-95">

      {/* EN-TÊTE SÉANCE & CHRONO */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-8 bg-slate-50 p-4 rounded-2xl border border-slate-200">
        <div className="font-black text-slate-800 text-lg">{activeSession.focus || "Séance Active"}</div>
        <div className="flex items-center gap-2">
          {/* Fix #2 : Sélecteur de durée de repos */}
          <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-xl p-1">
            {REST_DURATIONS.map(d => (
              <button
                key={d}
                onClick={() => setRestDuration(d)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${restDuration === d ? 'bg-slate-900 text-white' : 'text-slate-500 hover:bg-slate-100'}`}
              >
                {d}s
              </button>
            ))}
          </div>
          <button
            onClick={startRest}
            className={`px-6 py-3 rounded-xl text-sm font-black border-2 transition-all flex items-center gap-3 ${isResting ? 'bg-amber-400 border-amber-500 text-slate-900 shadow-lg animate-pulse' : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'}`}
          >
            {isResting ? <Timer size={20} /> : <RotateCcw size={20} />}
            <span className="w-12 text-center">{isResting ? formatTime(restTimer) : "Repos"}</span>
          </button>
        </div>
      </div>

      {/* LISTE DES EXERCICES */}
      <div className="space-y-6 mb-8">
        {(activeSession.exercises || []).map((exo, index) => (
          <div key={exo.id} className="p-5 bg-white border-2 border-slate-100 rounded-2xl focus-within:border-red-800 transition-colors shadow-sm relative">

            {/* EN-TÊTE DE L'EXERCICE */}
            <div className="flex flex-wrap gap-3 justify-between items-center mb-5 pb-4 border-b border-slate-100 relative">
              <div className="flex items-center gap-3 flex-1 min-w-[200px] relative">
                <span className="flex items-center justify-center w-8 h-8 rounded-full bg-slate-900 text-white font-black text-xs shrink-0">{index + 1}</span>
                <input
                  type="text"
                  value={exo.name}
                  onChange={(e) => updateActiveExercise(exo.id, 'name', e.target.value)}
                  onFocus={() => exo.type === 'muscu' && setActiveDropdown(exo.id)}
                  // Fix #4 : Commentaire propre — onMouseDown sur les items utilise preventDefault
                  // pour empêcher le onBlur de fermer le dropdown avant la sélection
                  onBlur={() => setActiveDropdown(null)}
                  className="font-black text-lg text-slate-900 outline-none placeholder-slate-300 w-full bg-transparent"
                  placeholder={exo.type === 'cardio' ? "Cardio / Course" : "Nom de l'exercice..."}
                />

                {/* DROPDOWN BIBLIOTHÈQUE */}
                {activeDropdown === exo.id && exo.type === 'muscu' && (
                  <div className="absolute top-full left-11 right-0 mt-2 bg-white border border-slate-200 shadow-2xl rounded-2xl z-[100] max-h-64 overflow-y-auto overflow-x-hidden">
                    {(!EXERCISE_DB || EXERCISE_DB.length === 0) ? (
                      <div className="p-4 text-xs font-bold text-red-500 text-center bg-red-50 rounded-2xl m-2">
                        ⚠️ Votre registre d'exercices est vide.<br />
                        <span className="font-medium text-slate-500">Ajoutez-en dans votre Bibliothèque !</span>
                      </div>
                    ) : (
                      EXERCISE_DB.map(cat => {
                        const filteredItems = cat.items.filter(item =>
                          item.toLowerCase().includes(exo.name.toLowerCase())
                        );
                        if (filteredItems.length === 0) return null;
                        return (
                          <div key={cat.id}>
                            <div className="text-[10px] font-black text-red-800 uppercase tracking-widest px-4 py-2 bg-red-50/90 border-b border-red-100 backdrop-blur-sm sticky top-0 z-10">
                              {cat.category}
                            </div>
                            {filteredItems.map((item, i) => (
                              <div
                                key={i}
                                className="px-4 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 hover:text-red-700 cursor-pointer transition-colors border-b border-slate-100/50 last:border-b-0 flex items-center gap-2"
                                onMouseDown={(e) => {
                                  e.preventDefault(); // Empêche onBlur avant la sélection
                                  updateActiveExercise(exo.id, 'name', item);
                                  setActiveDropdown(null);
                                }}
                              >
                                <Search size={14} className="text-slate-300" /> {item}
                              </div>
                            ))}
                          </div>
                        );
                      })
                    )}
                    {EXERCISE_DB?.length > 0 && EXERCISE_DB.every(cat =>
                      cat.items.filter(item => item.toLowerCase().includes(exo.name.toLowerCase())).length === 0
                    ) && (
                      <div className="px-4 py-4 text-xs font-medium text-slate-500 text-center italic">
                        Aucun exercice ne correspond à "{exo.name}"
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-3">
                {exo.target && (
                  <div className="flex items-center gap-1.5 bg-red-50 text-red-800 px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-widest border border-red-200">
                    <Target size={12} /> Objectif: {exo.target}
                  </div>
                )}
                <button onClick={() => removeActiveExercise(exo.id)} className="p-2 text-slate-300 hover:text-red-800 hover:bg-red-50 rounded-lg transition-colors">
                  <Trash2 size={16} />
                </button>
              </div>
            </div>

            {/* Fix #3 : Grilles de saisie — muscu inchangée, cardio factorisée */}
            {exo.type === 'muscu' ? (
              <div className="grid grid-cols-3 gap-4">
                {[1, 2, 3].map(setNum => (
                  <div key={setNum} className="flex flex-col">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1.5 text-center">Série {setNum}</span>
                    <input
                      type="text"
                      value={exo[`set${setNum}`] || ""}
                      onChange={(e) => updateActiveExercise(exo.id, `set${setNum}`, e.target.value)}
                      placeholder="ex: 10x 80kg"
                      className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-center text-sm font-bold outline-none focus:bg-white focus:border-red-800 focus:ring-2 focus:ring-red-100 transition-all placeholder:font-medium"
                    />
                  </div>
                ))}
              </div>
            ) : (
              // Fix #3 : 6 inputs identiques remplacés par un .map() sur CARDIO_FIELDS
              <div className="grid grid-cols-3 gap-4">
                {CARDIO_FIELDS.map(({ key, label, placeholder }) => (
                  <div key={key} className="flex flex-col">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1.5 text-center">{label}</span>
                    <input
                      type="text"
                      value={exo[key] || ""}
                      onChange={(e) => updateActiveExercise(exo.id, key, e.target.value)}
                      placeholder={placeholder}
                      className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-center text-sm font-bold outline-none focus:bg-white focus:border-red-800 focus:ring-2 focus:ring-red-100 transition-all"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}

        <div className="flex gap-3 mt-4">
          <button onClick={() => addActiveExercise('muscu')} className="py-3 px-6 bg-red-50 text-red-800 rounded-xl text-xs font-bold hover:bg-red-100 transition-colors flex items-center gap-2 border border-red-200">
            <Dumbbell size={14} /> + Ex. Force
          </button>
          <button onClick={() => addActiveExercise('cardio')} className="py-3 px-6 bg-blue-50 text-blue-600 rounded-xl text-xs font-bold hover:bg-blue-100 transition-colors flex items-center gap-2 border border-blue-100">
            <Wind size={14} /> + Ex. Cardio
          </button>
        </div>
      </div>

      {/* CLÔTURE SÉANCE */}
      <div className="p-6 bg-slate-900 rounded-3xl mt-8">
        <h4 className="text-white font-bold mb-3 flex items-center gap-2">
          <Check size={18} className="text-emerald-400" /> Clôturer la séance
        </h4>
        <textarea
          value={sessionNote}
          onChange={(e) => setSessionNote(e.target.value)}
          className="w-full bg-slate-800 text-white rounded-xl p-4 text-sm border border-slate-700 outline-none focus:border-red-800 resize-none h-24 mb-4 placeholder-slate-500"
          placeholder="Note personnelle (Douleurs, sensations, progression...)"
        />
        <button
          onClick={finishAndSaveSession}
          className="w-full bg-red-800 text-white py-4 rounded-xl text-base font-black shadow-lg shadow-red-900/30 hover:bg-red-900 transition-all active:scale-[0.98]"
        >
          Sauvegarder l'entraînement
        </button>
      </div>
    </div>
  );
};

export default SessionActive;
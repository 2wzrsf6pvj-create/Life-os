import React, { useState, useCallback } from 'react';
import { Plus, Trash2, Library, Dumbbell, Database, X } from 'lucide-react';

// ─── BASE PAR DÉFAUT ──────────────────────────────────────────────────────────
// Les items sont des objets {id, name} pour permettre la synchronisation avec weekProgram
const makeItem = (catId, name, index) => ({ id: `${catId}_${index}`, name });

const DEFAULT_REGISTRY = [
  { id: 1, category: "Pectoraux",              items: ["Développé couché barre","Développé incliné haltères","Écartés poulie vis-à-vis","Dips (Buste penché)","Pompes (Poids du corps)"] },
  { id: 2, category: "Dos",                    items: ["Tractions (Poids du corps)","Tirage vertical poulie","Rowing barre (Buste penché)","Tirage horizontal","Soulevé de terre (Deadlift)","Pull-over"] },
  { id: 3, category: "Jambes & Fessiers",      items: ["Squat barre libre","Presse à cuisses","Fentes marchées","Leg Extension","Leg Curl","Soulevé de terre Jambes Tendues (SDTJT)","Mollets à la machine"] },
  { id: 4, category: "Épaules",                items: ["Développé militaire barre","Développé haltères assis","Élévations latérales","Oiseau (Faisceau postérieur)","Face Pull"] },
  { id: 5, category: "Bras (Biceps/Triceps)",  items: ["Curl barre EZ","Curl haltères alterné","Curl marteau","Barre au front (Triceps)","Extension poulie haute","Dips banc"] },
  { id: 6, category: "Tronc & Core (Poids du corps)", items: ["Gainage (Planche)","Crunch","Relevé de jambes suspendu","Roulette abdos (Ab Wheel)","Burpees","Mountain Climbers"] },
].map(cat => ({ ...cat, items: cat.items.map((name, i) => makeItem(cat.id, name, i)) }));

// ─── MIGRATION : convertit les anciens string[] en {id, name}[] ───────────────
export const migrateRegistry = (registry) => {
  if (!Array.isArray(registry)) return [];
  return registry.map(cat => ({
    ...cat,
    items: (cat.items || []).map((item, i) =>
      typeof item === 'string' ? makeItem(cat.id, item, i) : item
    )
  }));
};

// ─── MODALE CONFIRMATION ──────────────────────────────────────────────────────
const ConfirmModal = ({ message, onConfirm, onCancel }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/20 backdrop-blur-sm animate-in fade-in duration-200">
    <div className="bg-white rounded-2xl shadow-xl border border-slate-200 p-6 max-w-sm w-full mx-4 animate-in zoom-in-95 slide-in-from-bottom-4 duration-250">
      <div className="flex items-start justify-between mb-4">
        <div className="w-10 h-10 bg-red-50 rounded-xl flex items-center justify-center">
          <Trash2 size={18} className="text-red-500" />
        </div>
        <button onClick={onCancel} className="text-slate-400 hover:text-slate-600 hover:rotate-90 transition-all duration-200 p-1">
          <X size={18} />
        </button>
      </div>
      <p className="text-sm font-bold text-slate-800 mb-1">Supprimer cette zone ?</p>
      <p className="text-xs text-slate-500 mb-6">{message}</p>
      <div className="flex gap-3">
        <button onClick={onCancel} className="flex-1 px-4 py-2.5 rounded-xl text-sm font-bold border border-slate-200 text-slate-600 hover:bg-slate-50 transition-all duration-150 active:scale-95">
          Annuler
        </button>
        <button onClick={onConfirm} className="flex-1 px-4 py-2.5 rounded-xl text-sm font-bold bg-red-500 text-white hover:bg-red-600 hover:shadow-lg hover:shadow-red-500/30 transition-all duration-150 active:scale-95">
          Supprimer
        </button>
      </div>
    </div>
  </div>
);

// ─── COMPOSANT PRINCIPAL ──────────────────────────────────────────────────────
const ExerciseRegistry = ({ healthData, setHealthData }) => {
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newExerciseName, setNewExerciseName] = useState({});
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  // Migration transparente au rendu
  const safeRegistry = migrateRegistry(healthData?.exerciseRegistry || []);

  const loadDefaultDatabase = useCallback(() => {
    setHealthData(prev => ({ ...prev, exerciseRegistry: DEFAULT_REGISTRY }));
  }, [setHealthData]);

  const addCategory = useCallback(() => {
    if (!newCategoryName.trim()) return;
    const newCat = { id: Date.now(), category: newCategoryName.trim(), items: [] };
    setHealthData(prev => ({ ...prev, exerciseRegistry: migrateRegistry([...(prev.exerciseRegistry || []), newCat]) }));
    setNewCategoryName('');
  }, [newCategoryName, setHealthData]);

  // Supprime la catégorie ET retire ses exercices de toutes les séances
  const confirmDelete = useCallback(() => {
    if (!confirmDeleteId) return;
    setHealthData(prev => {
      const registry = migrateRegistry(prev.exerciseRegistry || []);
      const cat      = registry.find(c => c.id === confirmDeleteId);
      const catItemIds = new Set((cat?.items || []).map(i => i.id));

      return {
        ...prev,
        exerciseRegistry: registry.filter(c => c.id !== confirmDeleteId),
        // Sync : retire les exercices de cette catégorie de toutes les séances
        weekProgram: (prev.weekProgram || []).map(day => ({
          ...day,
          exercises: (day.exercises || []).filter(ex => !catItemIds.has(ex.id))
        }))
      };
    });
    setConfirmDeleteId(null);
  }, [confirmDeleteId, setHealthData]);

  const addExercise = useCallback((categoryId) => {
    const exoName = newExerciseName[categoryId];
    if (!exoName?.trim()) return;
    setHealthData(prev => {
      const registry = migrateRegistry(prev.exerciseRegistry || []);
      return {
        ...prev,
        exerciseRegistry: registry.map(cat => {
          if (cat.id !== categoryId) return cat;
          const newId = `${cat.id}_${Date.now()}`;
          return { ...cat, items: [...cat.items, { id: newId, name: exoName.trim() }] };
        })
      };
    });
    setNewExerciseName(prev => ({ ...prev, [categoryId]: '' }));
  }, [newExerciseName, setHealthData]);

  // Supprime l'exercice ET le retire des séances
  const deleteExercise = useCallback((categoryId, itemId) => {
    setHealthData(prev => {
      const registry = migrateRegistry(prev.exerciseRegistry || []);
      return {
        ...prev,
        exerciseRegistry: registry.map(cat =>
          cat.id !== categoryId ? cat : { ...cat, items: cat.items.filter(i => i.id !== itemId) }
        ),
        // Sync : retire cet exercice de toutes les séances
        weekProgram: (prev.weekProgram || []).map(day => ({
          ...day,
          exercises: (day.exercises || []).filter(ex => ex.id !== itemId)
        }))
      };
    });
  }, [setHealthData]);

  const categoryToDelete = safeRegistry.find(c => c.id === confirmDeleteId);

  return (
    <div className="flex flex-col bg-slate-100/50 backdrop-blur-sm border border-slate-200/60 p-6 md:p-8 rounded-[2.5rem] shadow-sm min-h-[600px]">

      {confirmDeleteId && (
        <ConfirmModal
          message={`La zone "${categoryToDelete?.category}" et ses ${categoryToDelete?.items.length} exercice(s) seront supprimés des séances également.`}
          onConfirm={confirmDelete}
          onCancel={() => setConfirmDeleteId(null)}
        />
      )}

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-3">
          <Library size={28} className="text-red-800" />
          <div>
            <h2 className="text-xl font-black text-red-950 uppercase tracking-widest">Bibliothèque</h2>
            <span className="text-sm font-bold text-slate-400">Registre d'exercices</span>
          </div>
        </div>

        <div className="flex items-center gap-2 bg-white p-2 rounded-2xl border border-slate-200 shadow-sm">
          <input
            type="text"
            value={newCategoryName}
            onChange={e => setNewCategoryName(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && addCategory()}
            placeholder="Nouvelle zone..."
            className="bg-transparent border-none outline-none text-sm font-bold text-slate-700 px-2 w-full md:w-48 placeholder-slate-400"
          />
          <button onClick={addCategory} className="p-2 bg-red-50 text-red-800 hover:bg-red-800 hover:text-white hover:rotate-90 rounded-xl transition-all duration-200 active:scale-90 shrink-0">
            <Plus size={16} strokeWidth={3} />
          </button>
        </div>
      </div>

      {safeRegistry.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-white/50 border-2 border-dashed border-slate-200 rounded-[2rem]">
          <div className="bg-red-50 w-20 h-20 rounded-full flex items-center justify-center mb-6 shadow-sm border border-red-100 animate-in zoom-in duration-500">
            <Database size={32} className="text-red-700" />
          </div>
          <h3 className="text-xl font-black text-slate-800 mb-2">Votre registre est vide</h3>
          <p className="text-slate-500 font-medium mb-8 max-w-md">
            Chargez notre base pré-configurée avec les meilleurs exercices de musculation et poids du corps.
          </p>
          <button
            onClick={loadDefaultDatabase}
            className="bg-slate-900 text-white px-8 py-4 rounded-2xl font-bold text-sm shadow-xl shadow-slate-900/20 hover:bg-red-800 hover:shadow-red-900/20 hover:scale-105 transition-all duration-200 flex items-center gap-3 active:scale-95"
          >
            <Database size={18} /> Générer la base classique
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {safeRegistry.map((cat, i) => (
            <div
              key={cat.id}
              style={{ animationDelay: `${i * 60}ms` }}
              className="bg-white border border-slate-200 rounded-[2rem] p-6 shadow-sm flex flex-col animate-in fade-in slide-in-from-bottom-3 duration-300 hover:shadow-md hover:-translate-y-0.5 transition-all"
            >
              <div className="flex items-center justify-between mb-4 pb-4 border-b border-slate-100">
                <h3 className="font-black text-slate-800 flex items-center gap-2">
                  <Dumbbell size={16} className="text-red-700" /> {cat.category}
                  <span className="text-[10px] font-bold text-slate-400 bg-slate-50 px-1.5 py-0.5 rounded-lg">{cat.items.length}</span>
                </h3>
                <button
                  onClick={() => setConfirmDeleteId(cat.id)}
                  className="text-slate-300 hover:text-red-600 hover:scale-110 transition-all duration-150 active:scale-90 p-1"
                  title="Supprimer la catégorie"
                >
                  <Trash2 size={16} />
                </button>
              </div>

              <div className="space-y-2 mb-6 flex-1 max-h-56 overflow-y-auto pr-1">
                {cat.items.map((ex, index) => (
                  <div
                    key={ex.id}
                    style={{ animationDelay: `${index * 25}ms` }}
                    className="flex justify-between items-center group bg-slate-50 px-3 py-2.5 rounded-xl border border-transparent hover:border-slate-200 hover:bg-white hover:shadow-sm transition-all duration-150 animate-in fade-in"
                  >
                    <span className="text-sm font-bold text-slate-700">{ex.name}</span>
                    <button
                      onClick={() => deleteExercise(cat.id, ex.id)}
                      className="opacity-0 group-hover:opacity-100 text-slate-300 hover:text-red-500 hover:scale-110 transition-all duration-150 active:scale-90"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
                {cat.items.length === 0 && (
                  <div className="text-xs text-slate-400 italic text-center py-4">Aucun exercice</div>
                )}
              </div>

              <div className="flex items-center gap-2 mt-auto pt-4 border-t border-slate-50">
                <input
                  type="text"
                  value={newExerciseName[cat.id] || ''}
                  onChange={e => setNewExerciseName(prev => ({ ...prev, [cat.id]: e.target.value }))}
                  onKeyDown={e => e.key === 'Enter' && addExercise(cat.id)}
                  placeholder="Ajouter à cette zone..."
                  className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold outline-none focus:border-red-400 focus:bg-white transition-all duration-200"
                />
                <button onClick={() => addExercise(cat.id)} className="p-2 bg-slate-900 text-white hover:bg-red-800 hover:rotate-90 hover:scale-110 rounded-xl transition-all duration-200 active:scale-90 shrink-0">
                  <Plus size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ExerciseRegistry;
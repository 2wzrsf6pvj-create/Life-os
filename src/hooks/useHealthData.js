import { useState, useEffect, useCallback } from 'react';

// ─── VALEUR PAR DÉFAUT COMPLÈTE ──────────────────────────────────────────────
export const DEFAULT_HEALTH_DATA = {
  weight: 75,
  nutrition: {
    calories: 0, targetCalories: 2500,
    protein: 0,  targetProtein: 180,
    carbs: 0,    targetCarbs: 250,
    fat: 0,      targetFat: 80,
    water: 0,    targetWater: 3,
    burned: 0,
    meals: { breakfast: [], lunch: [], dinner: [], snack: [] }
  },
  endurance: { weeklyKm: 0, targetKm: 20, lastSession: "—" },
  weekProgram: [
    { id: 1, day: "Lundi",    focus: "Séance Force",        type: "muscu",  status: "pending", exercises: [] },
    { id: 2, day: "Mardi",    focus: "Séance Hypertrophie", type: "muscu",  status: "pending", exercises: [] },
    { id: 3, day: "Mercredi", focus: "Repos Actif",         type: "rest",   status: "rest",    exercises: [] },
    { id: 4, day: "Jeudi",    focus: "Séance Force",        type: "muscu",  status: "pending", exercises: [] },
    { id: 5, day: "Vendredi", focus: "Full Body",           type: "muscu",  status: "pending", exercises: [] },
    { id: 6, day: "Samedi",   focus: "Run / Cardio",        type: "cardio", status: "pending", exercises: [] },
    { id: 7, day: "Dimanche", focus: "Repos Total",         type: "rest",   status: "rest",    exercises: [] },
  ],
  // AJOUT : Une journée factice avec du sport pour tester l'affichage du Journal !
  history: [
    {
      date: "2026-02-22",
      weight: 75.2,
      nutrition: { calories: 2450, protein: 160, carbs: 220, fat: 75, water: 2.5 },
      workout: { 
        focus: "Séance Force", 
        type: "muscu", 
        completed: true, 
        exercises: [
          { name: "Développé Couché", sets: 4, reps: 8 },
          { name: "Tirage Buste", sets: 3, reps: 10 }
        ] 
      },
      endurance: { distance: 0 }
    }
  ],
  exerciseRegistry: [],
  lastUpdated: null,
};

const STORAGE_KEY = 'life_os_health_v23';

// ─── MIGRATION ────────────────────────────────────────────────────────────────
const migrateData = (stored) => {
  if (!stored) return { ...DEFAULT_HEALTH_DATA };
  return {
    ...DEFAULT_HEALTH_DATA,
    ...stored,
    nutrition: {
      ...DEFAULT_HEALTH_DATA.nutrition,
      ...(stored.nutrition || {}),
      meals: {
        ...DEFAULT_HEALTH_DATA.nutrition.meals,
        ...(stored.nutrition?.meals || {}),
      },
    },
    endurance: { ...DEFAULT_HEALTH_DATA.endurance, ...(stored.endurance || {}) },
    weekProgram: stored.weekProgram?.length > 0 ? stored.weekProgram : DEFAULT_HEALTH_DATA.weekProgram,
    history: stored.history || [],
    exerciseRegistry: stored.exerciseRegistry || [],
  };
};

// ─── HOOK PRINCIPAL ───────────────────────────────────────────────────────────
const useHealthData = () => {
  const [healthData, setHealthDataRaw] = useState(() => {
    try {
      const item = window.localStorage.getItem(STORAGE_KEY);
      return item ? migrateData(JSON.parse(item)) : { ...DEFAULT_HEALTH_DATA };
    } catch { return { ...DEFAULT_HEALTH_DATA }; }
  });

  const setHealthData = useCallback((value) => {
    setHealthDataRaw(prev => {
      const next = value instanceof Function ? value(prev) : value;
      try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); }
      catch (e) { console.error('localStorage write error', e); }
      return next;
    });
  }, []);

  // ─── MOTEUR TEMPOREL ────────────────────────────────────────────────────────
  useEffect(() => {
    const today = new Date().toLocaleDateString('en-CA');
    const lastUpdated = healthData.lastUpdated;

    if (!lastUpdated) {
      setHealthData(prev => ({ ...prev, lastUpdated: today }));
      return;
    }

    if (lastUpdated === today) return;

    setHealthData(prev => {
      // Pour trouver quel était le programme d'entraînement du jour qu'on archive
      const days = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];
      // On récupère le nom du jour de "hier" (la date de lastUpdated)
      const archiveDate = new Date(prev.lastUpdated);
      const archiveDayName = days[archiveDate.getDay()];
      const dayWorkout = prev.weekProgram.find(w => w.day === archiveDayName);

      // On construit le snapshot COMPLET (Nutrition + Sport + Détail des exercices)
      const snapshot = {
        date: prev.lastUpdated,
        weight: prev.weight,
        nutrition: {
          calories: prev.nutrition?.calories || 0,
          protein: prev.nutrition?.protein || 0,
          carbs: prev.nutrition?.carbs || 0,
          fat: prev.nutrition?.fat || 0,
          water: prev.nutrition?.water || 0,
        },
        workout: dayWorkout ? {
          focus: dayWorkout.focus,
          type: dayWorkout.type,
          completed: dayWorkout.status === 'completed',
          exercises: dayWorkout.exercises || [] 
        } : null,
        endurance: {
          distance: prev.endurance?.lastSession === prev.lastUpdated ? prev.endurance.weeklyKm : 0
        }
      };

      const resetNutrition = {
        ...prev.nutrition,
        calories: 0, protein: 0, carbs: 0,
        fat: 0, water: 0, burned: 0,
        meals: { breakfast: [], lunch: [], dinner: [], snack: [] },
      };

      // Si on est lundi, on réinitialise aussi l'endurance hebdomadaire
      let resetEndurance = { ...prev.endurance };
      if (new Date(today).getDay() === 1) { // 1 = Lundi
        resetEndurance.weeklyKm = 0;
      }

      // On réinitialise le statut des entraînements (tout repasse en "pending" pour la nouvelle semaine)
      let resetWeekProgram = [...prev.weekProgram];
      if (new Date(today).getDay() === 1) {
        resetWeekProgram = resetWeekProgram.map(w => ({ ...w, status: w.type === 'rest' ? 'rest' : 'pending' }));
      }

      const newHistory = [...(prev.history || []), snapshot].slice(-90);

      return { 
        ...prev, 
        lastUpdated: today, 
        nutrition: resetNutrition, 
        endurance: resetEndurance,
        weekProgram: resetWeekProgram,
        history: newHistory 
      };
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [healthData.lastUpdated]);

  // ─── RESET ───────────────────────────────────────────────────────────────
  const resetHealthData = useCallback(() => {
    setHealthData(prev => ({
      ...DEFAULT_HEALTH_DATA,
      lastUpdated: new Date().toLocaleDateString('en-CA'),
      exerciseRegistry: prev.exerciseRegistry || [],
    }));
  }, [setHealthData]);

  return { healthData, setHealthData, resetHealthData };
};

export default useHealthData;
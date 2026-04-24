import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import useHealthData, { DEFAULT_HEALTH_DATA } from './useHealthData';

const STORAGE_KEY = 'life_os_health_v23';

// Helper : construit un état health avec `lastUpdated` donné et des données live
// pré-remplies, pour simuler un utilisateur qui revient après N jours.
const seedHealthData = (overrides = {}) => ({
  ...DEFAULT_HEALTH_DATA,
  lastUpdated: '2026-04-17', // la veille
  weight: 74.5,
  nutrition: {
    ...DEFAULT_HEALTH_DATA.nutrition,
    calories: 2100,
    protein: 150,
    carbs: 200,
    fat: 70,
    water: 2.4,
    meals: {
      breakfast: [{ name: 'Oats' }],
      lunch: [],
      dinner: [],
      snack: [],
    },
  },
  weekProgram: [
    { id: 1, day: 'Lundi',    focus: 'Force',    type: 'muscu',  status: 'completed', exercises: [{ name: 'Squat', sets: 4, reps: 8 }] },
    { id: 2, day: 'Mardi',    focus: 'Hyper',    type: 'muscu',  status: 'completed', exercises: [] },
    { id: 3, day: 'Mercredi', focus: 'Repos',    type: 'rest',   status: 'rest',      exercises: [] },
    { id: 4, day: 'Jeudi',    focus: 'Force',    type: 'muscu',  status: 'completed', exercises: [] },
    { id: 5, day: 'Vendredi', focus: 'Full Body', type: 'muscu', status: 'completed', exercises: [] },
    { id: 6, day: 'Samedi',   focus: 'Run',      type: 'cardio', status: 'pending',   exercises: [] },
    { id: 7, day: 'Dimanche', focus: 'Repos',    type: 'rest',   status: 'rest',      exercises: [] },
  ],
  endurance: { weeklyKm: 12, targetKm: 20, lastSession: '—' },
  history: [],
  ...overrides,
});

describe('useHealthData', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('lecture initiale', () => {
    it('retourne les defaults si rien en localStorage', () => {
      // Samedi 18 avril 2026 (jour hors lundi pour éviter les resets week)
      vi.setSystemTime(new Date('2026-04-18T10:00:00'));

      const { result } = renderHook(() => useHealthData());
      expect(result.current.healthData.weight).toBe(DEFAULT_HEALTH_DATA.weight);
      expect(result.current.healthData.nutrition.targetCalories).toBe(2500);
    });

    it('migre une donnée partielle en fusionnant avec les defaults', () => {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ weight: 80, nutrition: { calories: 500 } }),
      );
      vi.setSystemTime(new Date('2026-04-18T10:00:00'));

      const { result } = renderHook(() => useHealthData());
      expect(result.current.healthData.weight).toBe(80);
      expect(result.current.healthData.nutrition.calories).toBe(500);
      // Champs manquants remplis depuis DEFAULT
      expect(result.current.healthData.nutrition.targetProtein).toBe(180);
      expect(result.current.healthData.weekProgram).toHaveLength(7);
    });
  });

  describe('moteur temporel — snapshot quotidien', () => {
    it('initialise lastUpdated au jour courant sans ajouter de snapshot', () => {
      vi.setSystemTime(new Date('2026-04-18T10:00:00'));
      const { result } = renderHook(() => useHealthData());

      expect(result.current.healthData.lastUpdated).toBe('2026-04-18');
      // L'history reste inchangé (les defaults contiennent une entrée factice)
      expect(result.current.healthData.history).toEqual(DEFAULT_HEALTH_DATA.history);
    });

    it('ne fait rien si lastUpdated === today', () => {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ ...DEFAULT_HEALTH_DATA, lastUpdated: '2026-04-18', history: ['existing'] }),
      );
      vi.setSystemTime(new Date('2026-04-18T10:00:00'));

      const { result } = renderHook(() => useHealthData());
      expect(result.current.healthData.history).toEqual(['existing']);
    });

    it('crée un snapshot du jour précédent avec nutrition + workout', () => {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seedHealthData()));
      // Samedi 18 avril → hier = vendredi 17
      vi.setSystemTime(new Date('2026-04-18T10:00:00'));

      const { result } = renderHook(() => useHealthData());
      const hist = result.current.healthData.history;

      expect(hist).toHaveLength(1);
      expect(hist[0]).toMatchObject({
        date: '2026-04-17',
        weight: 74.5,
        nutrition: { calories: 2100, protein: 150, carbs: 200, fat: 70, water: 2.4 },
        workout: {
          focus: 'Full Body', // Vendredi 17 avril 2026
          type: 'muscu',
          completed: true,
        },
      });
    });

    it('réinitialise la nutrition du jour (calories, macros, meals)', () => {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seedHealthData()));
      vi.setSystemTime(new Date('2026-04-18T10:00:00'));

      const { result } = renderHook(() => useHealthData());
      const n = result.current.healthData.nutrition;

      expect(n.calories).toBe(0);
      expect(n.protein).toBe(0);
      expect(n.meals.breakfast).toEqual([]);
      // Cibles préservées
      expect(n.targetCalories).toBe(2500);
    });

    it('reset hebdo le lundi : weeklyKm → 0 et tous les muscu → pending', () => {
      // Seed : dimanche 19 → on arrive lundi 20
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(seedHealthData({ lastUpdated: '2026-04-19' })),
      );
      vi.setSystemTime(new Date('2026-04-20T10:00:00')); // Lundi

      const { result } = renderHook(() => useHealthData());
      const h = result.current.healthData;

      expect(h.endurance.weeklyKm).toBe(0);
      const muscuDays = h.weekProgram.filter(w => w.type === 'muscu');
      expect(muscuDays.every(w => w.status === 'pending')).toBe(true);
      // Les jours de repos gardent leur status 'rest'
      const restDays = h.weekProgram.filter(w => w.type === 'rest');
      expect(restDays.every(w => w.status === 'rest')).toBe(true);
    });

    it('reset quotidien (hors lundi) ne touche ni weeklyKm ni weekProgram', () => {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seedHealthData()));
      vi.setSystemTime(new Date('2026-04-18T10:00:00')); // Samedi, pas lundi

      const { result } = renderHook(() => useHealthData());
      const h = result.current.healthData;

      expect(h.endurance.weeklyKm).toBe(12); // préservé
      // Les statuts 'completed' ne sont pas remis en pending
      expect(h.weekProgram.find(w => w.day === 'Lundi').status).toBe('completed');
    });

    it('plafonne l\'historique à 90 entrées (les plus anciennes tombent)', () => {
      const ninetyEntries = Array.from({ length: 90 }, (_, i) => ({
        date: `2026-01-${String(i + 1).padStart(2, '0')}`,
        weight: 75,
      }));
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(seedHealthData({ history: ninetyEntries })),
      );
      vi.setSystemTime(new Date('2026-04-18T10:00:00'));

      const { result } = renderHook(() => useHealthData());
      const hist = result.current.healthData.history;

      expect(hist).toHaveLength(90);
      // La plus ancienne (2026-01-01) a dégagé, la dernière est le snapshot du 17
      expect(hist[0].date).toBe('2026-01-02');
      expect(hist[hist.length - 1].date).toBe('2026-04-17');
    });
  });

  describe('resetHealthData', () => {
    it('restaure les defaults et préserve exerciseRegistry', () => {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          ...DEFAULT_HEALTH_DATA,
          weight: 80,
          exerciseRegistry: [{ name: 'Custom Lift' }],
          lastUpdated: '2026-04-18',
        }),
      );
      vi.setSystemTime(new Date('2026-04-18T10:00:00'));

      const { result } = renderHook(() => useHealthData());
      act(() => result.current.resetHealthData());

      expect(result.current.healthData.weight).toBe(DEFAULT_HEALTH_DATA.weight);
      expect(result.current.healthData.exerciseRegistry).toEqual([{ name: 'Custom Lift' }]);
      expect(result.current.healthData.lastUpdated).toBe('2026-04-18');
    });
  });
});

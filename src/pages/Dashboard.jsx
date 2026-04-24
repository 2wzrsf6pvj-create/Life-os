import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';

// IMPORT DES COMPOSANTS DÉCOUPÉS
import Header from '../components/dashboard/Header';
import Fab from '../components/dashboard/Fab';
import { SortableGrid } from '../components/dashboard/SortableGrid';
import { HealthCard } from '../components/dashboard/cards/HealthCard';
import { CareerCard } from '../components/dashboard/cards/CareerCard';
import { FinanceCard } from '../components/dashboard/cards/FinanceCard';
import { LogisticsCard } from '../components/dashboard/cards/LogisticsCard';
import { NetworkCard } from '../components/dashboard/cards/NetworkCard';
import { MentalCard } from '../components/dashboard/cards/MentalCard';

import { useAppContext } from '../context/AppContext';
import { STORAGE_KEYS } from '../constants/storageKeys';
import { migrateDeal } from '../lib/dealHelpers';

const FINANCE_GOAL = 10000;

const getInitialState = () => ({
  activeGoals: 0,
  systemScore: 0,
  health: { weight: 75, calories: 0, targetCalories: 2500, protein: 0, water: 0, workoutsDone: 0 },
  career: { deals: [] },
  finance: { current: 0, invested: 0 },
  logistics: { supplies: [], maintenance: [], adminTasks: [] },
  network: { contacts: [] },
  mental: { deepWorkTime: "0h00", mood: "😁", flashcardsDue: 0, journalCount: 0, libraryCount: 0 }
});

// ─────────────────────────────────────────────────────────────────────────────
// Loaders séparés par domaine — permet de ne recharger que ce qui change
// ─────────────────────────────────────────────────────────────────────────────
const loadLogistics = () => {
  const result = { supplies: [], maintenance: [], adminTasks: [] };
  try {
    const suppliesRaw    = window.localStorage.getItem('life_os_supplies_v1');
    const maintenanceRaw = window.localStorage.getItem('life_os_maintenance_v1');
    const adminRaw       = window.localStorage.getItem('life_os_admin_v1');
    if (suppliesRaw)    result.supplies    = JSON.parse(suppliesRaw);
    if (maintenanceRaw) result.maintenance = JSON.parse(maintenanceRaw);
    if (adminRaw)       result.adminTasks  = JSON.parse(adminRaw);
  } catch (e) { console.error('Sync Error Logistics', e); }
  return result;
};

const loadAll = () => {
  const state = getInitialState();

  try {
    const goalsRaw = window.localStorage.getItem('life_os_goals_v7'); // FIX — v7 depuis migration useDisciplineEngine
    if (goalsRaw) state.activeGoals = JSON.parse(goalsRaw).filter(g => !g.archived).length;
    const historyRaw = window.localStorage.getItem('life_os_habit_history');
    if (historyRaw) {
      const todayData = JSON.parse(historyRaw)[new Date().toLocaleDateString('en-CA')];
      state.systemScore = typeof todayData === 'object' ? (todayData?.score || 0) : (todayData || 0);
    }
  } catch (e) { console.error('Sync Error', e); }

  try {
    const accountsRaw = window.localStorage.getItem(STORAGE_KEYS.ACCOUNTS);
    if (accountsRaw) state.finance.current = JSON.parse(accountsRaw).reduce((acc, item) =>
      acc + (isNaN(parseFloat(String(item.balance).replace(/ /g, '').replace(',', '.'))) ? 0
        : parseFloat(String(item.balance).replace(/ /g, '').replace(',', '.'))), 0);

    const assetsRaw = window.localStorage.getItem(STORAGE_KEYS.ASSETS);
    if (assetsRaw) state.finance.invested = JSON.parse(assetsRaw).reduce((acc, item) =>
      acc + (isNaN(parseFloat(String(item.qty).replace(',', '.')) * parseFloat(String(item.price).replace(',', '.'))) ? 0
        : parseFloat(String(item.qty).replace(',', '.')) * parseFloat(String(item.price).replace(',', '.'))), 0);
  } catch (e) { console.error('Sync Error Finance', e); }

  try {
    const flashcardsRaw = window.localStorage.getItem('mental_flashcards');
    if (flashcardsRaw) state.mental.flashcardsDue = JSON.parse(flashcardsRaw).filter(c => c.nextReview <= Date.now()).length;
    const journalRaw = window.localStorage.getItem('mental_journal');
    if (journalRaw) state.mental.journalCount = JSON.parse(journalRaw).length;
    const libraryRaw = window.localStorage.getItem('mental_library');
    if (libraryRaw) state.mental.libraryCount = JSON.parse(libraryRaw).length;
    const moodRaw = window.localStorage.getItem('mental_mood');
    if (moodRaw) {
      try { state.mental.mood = JSON.parse(moodRaw); }
      catch { state.mental.mood = moodRaw; }
    }
    const deepWorkRaw = window.localStorage.getItem('mental_deepwork');
    if (deepWorkRaw) state.mental.deepWorkTime = JSON.parse(deepWorkRaw);
  } catch (e) { console.error('Sync Error Mental', e); }

  try {
    const healthRaw = window.localStorage.getItem('life_os_health_v22');
    if (healthRaw) {
      const health = JSON.parse(healthRaw);
      state.health.weight          = health.weight || 78.5;
      state.health.calories        = health.nutrition?.calories || 0;
      state.health.targetCalories  = health.nutrition?.targetCalories || 2500;
      state.health.protein         = health.nutrition?.protein || 0;
      state.health.water           = health.nutrition?.water || 0;
      state.health.workoutsDone    = health.weekProgram
        ? health.weekProgram.filter(w => w.status === 'done').length : 0;
    }
  } catch (e) { console.error('Sync Error Health', e); }

  // Logistics chargé via loader dédié
  state.logistics = loadLogistics();

  try {
    const dealsRaw    = window.localStorage.getItem('life_os_deals_v1');
    const contactsRaw = window.localStorage.getItem('life_os_contacts_v2');
    if (dealsRaw)    state.career.deals      = JSON.parse(dealsRaw).map(migrateDeal);
    if (contactsRaw) state.network.contacts  = JSON.parse(contactsRaw);
  } catch (e) { console.error('Sync Error Career/Network', e); }

  return state;
};

// ─── FIX — Loader discipline : goals + score du jour ─────────────────────────
// loadAll() lit la clé v7, mais ne s'exécute qu'au montage.
// Ce loader permet de rafraîchir uniquement activeGoals et systemScore
// quand useDisciplineEngine écrit (même tab → pas de storage event natif,
// on utilise le custom event life_os_data_update dispatchée par useLocalStorage).
const loadDiscipline = () => {
  let activeGoals = 0;
  let systemScore = 0;
  try {
    const goalsRaw = window.localStorage.getItem('life_os_goals_v7');
    if (goalsRaw) activeGoals = JSON.parse(goalsRaw).filter(g => !g.archived).length;
    const historyRaw = window.localStorage.getItem('life_os_habit_history');
    if (historyRaw) {
      const todayData = JSON.parse(historyRaw)[new Date().toLocaleDateString('en-CA')];
      systemScore = typeof todayData === 'object' ? (todayData?.score || 0) : (todayData || 0);
    }
  } catch (e) { console.error('Sync Error Discipline', e); }
  return { activeGoals, systemScore };
};

// Clés qui déclenchent un rechargement discipline dans le Header
const DISCIPLINE_KEYS = new Set([
  'life_os_goals_v7',
  'life_os_habit_history',
]);

// Clés localStorage qui déclenchent un rechargement partiel de la logistique
const LOGISTICS_KEYS = new Set([
  'life_os_supplies_v1',
  'life_os_maintenance_v1',
  'life_os_admin_v1',
]);

// ─────────────────────────────────────────────────────────────────────────────
const Dashboard = () => {
  const { userProfile } = useAppContext();

  const [dashboardState, setDashboardState] = useState(getInitialState);
  const [isLoading,      setIsLoading]      = useState(true);

  useEffect(() => {
    document.documentElement.style.setProperty('--sb-thumb', '#cbd5e1');
    document.documentElement.style.setProperty('--sb-hover', '#94a3b8');
  }, []);

  // ── Chargement initial complet ────────────────────────────────────────────
  useEffect(() => {
    setDashboardState(loadAll());
    setIsLoading(false);
  }, []);

  // ── Listener storage : rechargement ciblé logistique ─────────────────────
  // Déclenché par :
  //   - AddTaskInline (contact → tâche) via StorageEvent dispatch
  //   - Operations.jsx quand une tâche est complétée/supprimée
  //   - Tout autre composant qui écrit dans les clés logistique
  useEffect(() => {
    const handleStorage = (e) => {
      if (!e.key || !LOGISTICS_KEYS.has(e.key)) return;
      setDashboardState(prev => ({
        ...prev,
        logistics: loadLogistics(),
      }));
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  // ── FIX — Listener discipline : goals + habitHistory ─────────────────────
  // Déclenché par life_os_data_update (custom event de useLocalStorage).
  // Le storage event natif ne se déclenche que cross-tab ; pour le même onglet
  // (ex. créer un objectif depuis /discipline), on utilise ce custom event.
  // On filtre sur DISCIPLINE_KEYS pour ne recalculer que ce qui a changé.
  useEffect(() => {
    const handleDiscipline = (e) => {
      const key = e.detail?.key;
      // Si le détail contient une clé et qu'elle ne concerne pas la discipline → ignorer
      if (key && !DISCIPLINE_KEYS.has(key)) return;
      setDashboardState(prev => ({ ...prev, ...loadDiscipline() }));
    };
    window.addEventListener('life_os_data_update', handleDiscipline);
    return () => window.removeEventListener('life_os_data_update', handleDiscipline);
  }, []);

  const financeGoal     = userProfile?.financeGoal || FINANCE_GOAL;
  const financeProgress = Math.max(0, Math.min(100,
    Math.round((dashboardState.finance.current / financeGoal) * 100)
  ));

  const cardsContent = {
    health   : <HealthCard    data={dashboardState.health} weightStart={userProfile?.weightStart || dashboardState.health.weight} weightTarget={userProfile?.weightTarget || 0} />,
    career   : <CareerCard    data={dashboardState.career} />,
    finance  : <FinanceCard   data={dashboardState.finance} progress={financeProgress} />,
    logistics: <LogisticsCard data={dashboardState.logistics} />,
    network  : <NetworkCard   contacts={dashboardState.network.contacts} />,
    mental   : <MentalCard    data={dashboardState.mental} />,
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 text-slate-800 dark:text-slate-200 font-sans p-4 md:p-8 relative selection:bg-blue-100 dark:selection:bg-blue-900/50 overflow-x-hidden transition-colors duration-150" translate="no">
      <div className="fixed inset-0 z-0 pointer-events-none opacity-40 dark:hidden bg-[radial-gradient(#CBD5E1_1px,transparent_1px)] bg-size-[24px_24px]" />
      <div className="fixed inset-0 z-0 pointer-events-none hidden dark:block opacity-40 bg-[radial-gradient(#1E293B_1px,transparent_1px)] bg-size-[24px_24px]" />
      <div className="fixed top-0 left-0 right-0 h-96 bg-gradient-to-b from-white via-white/50 to-transparent dark:from-slate-950 dark:via-slate-950/50 pointer-events-none z-0" />

      <div className="relative z-10 max-w-7xl mx-auto">
        <Header activeGoals={dashboardState.activeGoals} systemScore={dashboardState.systemScore} />

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 mt-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm h-52 animate-pulse">
                <div className="p-5 space-y-3">
                  <div className="h-4 bg-slate-100 dark:bg-slate-800 rounded w-1/3" />
                  <div className="h-3 bg-slate-100 dark:bg-slate-800 rounded w-1/2" />
                  <div className="h-3 bg-slate-100 dark:bg-slate-800 rounded w-2/3" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <SortableGrid cardsContent={cardsContent} />
        )}
      </div>
      <Fab />
    </div>
  );
};

export default Dashboard;
import { useState, useCallback } from 'react';

const VISIT_KEY = 'life_os_tool_visits_v1';

const readAll = () => {
  try { return JSON.parse(localStorage.getItem(VISIT_KEY) || '{}'); }
  catch { return {}; }
};

/**
 * Hook centralisé pour les statistiques de visite des outils.
 * Expose : recordVisit(toolId), getStats(toolId), allStats
 */
const useVisitStats = () => {
  const [allStats, setAllStats] = useState(readAll);

  const recordVisit = useCallback((toolId) => {
    setAllStats(prev => {
      const current = prev[toolId] || { count: 0, lastVisit: null };
      const updated  = { ...prev, [toolId]: { count: current.count + 1, lastVisit: new Date().toISOString() } };
      try { localStorage.setItem(VISIT_KEY, JSON.stringify(updated)); } catch {}
      return updated;
    });
  }, []);

  const getStats = useCallback((toolId) => {
    return allStats[toolId] || { count: 0, lastVisit: null };
  }, [allStats]);

  return { recordVisit, getStats, allStats };
};

export default useVisitStats;
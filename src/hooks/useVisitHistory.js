import { useState, useCallback, useMemo } from 'react';

const HISTORY_KEY = 'life_os_visit_history_v1';
const MAX_ENTRIES = 2000;

/**
 * Structure d'une entrée :
 * { id, toolId, toolName, toolUrl, toolIcon, timestamp: ISO string }
 */

const readHistory = () => {
  try { return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]'); }
  catch { return []; }
};

const writeHistory = (entries) => {
  try { localStorage.setItem(HISTORY_KEY, JSON.stringify(entries)); } catch {}
};

/**
 * Retourne le lundi de la semaine contenant `date`.
 * FIX — formule correcte pour toutes les langues/jours incluant dimanche.
 * getDay() retourne 0 (dim) → 6 (sam). On veut 0 = lundi.
 * ((getDay() + 6) % 7) transforme : lun=0 mar=1 … dim=6
 */
const getMondayOf = (date) => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
};

const useVisitHistory = () => {
  const [history, setHistory] = useState(readHistory);

  const recordVisit = useCallback((tool) => {
    const entry = {
      id       : `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      toolId   : tool.id,
      toolName : tool.name,
      toolUrl  : tool.url  || '',
      toolIcon : tool.icon || '🌐',
      timestamp: new Date().toISOString(),
    };
    setHistory(prev => {
      const updated = [entry, ...prev].slice(0, MAX_ENTRIES);
      writeHistory(updated);
      return updated;
    });
  }, []);

  const clearAll = useCallback(() => {
    setHistory([]);
    writeHistory([]);
  }, []);

  const clearTool = useCallback((toolId) => {
    setHistory(prev => {
      const updated = prev.filter(e => e.toolId !== toolId);
      writeHistory(updated);
      return updated;
    });
  }, []);

  // Stats par outil
  const getToolStats = useCallback((toolId) => {
    const entries = history.filter(e => e.toolId === toolId);
    return {
      count    : entries.length,
      lastVisit: entries[0]?.timestamp ?? null,
    };
  }, [history]);

  /**
   * FIX — topTools et weeklyData sont maintenant des fonctions stables
   * qui prennent history en paramètre, plutôt que de le capturer dans
   * la closure useCallback. Les useMemo de VisitHistoryPanel peuvent ainsi
   * déclarer history (et non topTools/weeklyData) comme dépendance,
   * ce qui évite de recalculer à chaque nouvelle référence de fonction.
   *
   * Rétrocompatibilité préservée : l'API appelante reste topTools(n) / weeklyData(n).
   */

  // Pré-calcul des compteurs par toolId — réutilisé par topTools
  const _counts = useMemo(() => {
    const counts = {};
    const meta   = {}; // { name, icon }
    history.forEach(e => {
      counts[e.toolId] = (counts[e.toolId] || 0) + 1;
      meta[e.toolId]   = { toolName: e.toolName, toolIcon: e.toolIcon };
    });
    return { counts, meta };
  }, [history]);

  // topTools(n) — stable : dépend de _counts (lui-même stable tant que history ne change pas)
  const topTools = useCallback((n = 5) =>
    Object.entries(_counts.counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, n)
      .map(([toolId, count]) => ({
        toolId,
        toolName: _counts.meta[toolId]?.toolName ?? '',
        toolIcon: _counts.meta[toolId]?.toolIcon ?? '🌐',
        count,
      })),
  [_counts]);

  // weeklyData(n) — FIX : utilise getMondayOf() qui gère correctement le dimanche
  const weeklyData = useCallback((n = 8) => {
    const todayMonday = getMondayOf(new Date());
    const weeks = [];

    for (let i = n - 1; i >= 0; i--) {
      const start = new Date(todayMonday);
      start.setDate(start.getDate() - i * 7);          // lundi de la semaine i
      const end = new Date(start);
      end.setDate(end.getDate() + 6);
      end.setHours(23, 59, 59, 999);                   // dimanche soir

      const count = history.filter(e => {
        const t = new Date(e.timestamp);
        return t >= start && t <= end;
      }).length;

      weeks.push({
        label: start.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }),
        start,
        count,
      });
    }
    return weeks;
  }, [history]);

  return {
    history,
    recordVisit,
    clearAll,
    clearTool,
    getToolStats,
    topTools,
    weeklyData,
    totalVisits: history.length,
  };
};

export default useVisitHistory;
/**
 * xpHistory — suivi agrégé par jour de l'XP gagnée (ou reperdue).
 *
 * Format : Array<{ date: 'YYYY-MM-DD', xp: number }>
 *   - Un seul entry par jour (agrégation automatique en cas de double toggle)
 *   - xp peut être négatif (si l'utilisateur décoche une étape, on retire l'XP)
 *   - Trié par date croissante après chaque opération
 *
 * Limité à 90 jours — au-delà, les plus anciennes entrées sont élaguées.
 * Taille max : 90 entrées ≈ quelques Ko en localStorage.
 */

export const HISTORY_MAX_DAYS = 90;

/**
 * Date ISO (YYYY-MM-DD) pour le fuseau local — cohérent avec le reste de l'app
 * qui utilise déjà `toLocaleDateString('en-CA')`.
 */
export const todayISO = (date = new Date()) => date.toLocaleDateString('en-CA');

/**
 * Ajoute delta XP au jour donné. Si une entrée existe déjà pour ce jour, elle
 * est incrémentée. Si le résultat est 0, l'entrée est supprimée (noise).
 *
 * @param {Array<{date: string, xp: number}>} history
 * @param {number} delta       Peut être négatif
 * @param {string} [date]      YYYY-MM-DD ; par défaut aujourd'hui
 * @returns {Array<{date: string, xp: number}>}
 */
export const addXpToHistory = (history, delta, date = todayISO()) => {
  if (!Number.isFinite(delta) || delta === 0) return history;

  const safeHistory = Array.isArray(history) ? history : [];
  const idx = safeHistory.findIndex((e) => e.date === date);

  if (idx === -1) {
    const next = [...safeHistory, { date, xp: delta }];
    next.sort((a, b) => a.date.localeCompare(b.date));
    return next;
  }

  const updated = [...safeHistory];
  const newXp = updated[idx].xp + delta;
  if (newXp === 0) {
    updated.splice(idx, 1);
  } else {
    updated[idx] = { date, xp: newXp };
  }
  return updated;
};

/**
 * Somme les XP depuis une date incluse (format YYYY-MM-DD).
 * Si la date de cutoff est invalide ou vide, retourne la somme totale.
 */
export const sumXpSince = (history, sinceISO) => {
  if (!Array.isArray(history)) return 0;
  return history
    .filter((e) => !sinceISO || e.date >= sinceISO)
    .reduce((acc, e) => acc + (Number(e.xp) || 0), 0);
};

/**
 * Calcule la date de début de la semaine courante (lundi à 00:00) en ISO.
 * Convention française : semaine commence le lundi.
 */
export const weekStartISO = (date = new Date()) => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  // getDay() : 0=dim, 1=lun, …, 6=sam → on veut reculer jusqu'au lundi
  const day = d.getDay();
  const offset = day === 0 ? 6 : day - 1; // dim → 6j en arrière, lun → 0, mar → 1
  d.setDate(d.getDate() - offset);
  return todayISO(d);
};

/**
 * Calcule la date de début du mois courant.
 */
export const monthStartISO = (date = new Date()) => {
  const d = new Date(date.getFullYear(), date.getMonth(), 1);
  return todayISO(d);
};

/**
 * Élague les entrées plus anciennes que `maxDays` jours à partir d'une date de
 * référence. Par défaut 90 jours depuis aujourd'hui.
 */
export const pruneHistory = (history, maxDays = HISTORY_MAX_DAYS, now = new Date()) => {
  if (!Array.isArray(history)) return [];
  const cutoff = new Date(now);
  cutoff.setDate(cutoff.getDate() - maxDays);
  const cutoffISO = todayISO(cutoff);
  return history.filter((e) => e.date >= cutoffISO);
};

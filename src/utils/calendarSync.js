/**
 * calendarSync.js
 * Utilitaire partagé pour la synchronisation tâches → calendrier
 *
 * syncToCalendar(task, taskId)
 *   task.parentTaskId (optionnel) — si présent, l'event stocke _parentTaskId
 *   pour permettre à CalendarTaskModal de naviguer vers la tâche parente
 *   (utile pour les sous-tâches dont l'id est `parentId_sub_subId`)
 */

export const CALENDAR_KEY = 'life_os_calendar_events_v1';

export const CAT_MAP = {
  'Santé'     : 'sante',
  'Finance'   : 'finance',
  'Famille'   : 'perso',
  'Travail'   : 'discipline',
  'Bien-être' : 'mental',
  'Logistique': 'logistique',
};

const notify = () => {
  try { window.dispatchEvent(new CustomEvent('life_os_calendar_update')); } catch {}
};

const readEvents = () => {
  try { return JSON.parse(localStorage.getItem(CALENDAR_KEY) || '[]'); }
  catch { return []; }
};

const writeEvents = (events) => {
  try {
    localStorage.setItem(CALENDAR_KEY, JSON.stringify(events));
    notify();
  } catch {}
};

/**
 * Crée ou met à jour un event calendrier pour une tâche.
 *
 * @param {object} task     — objet tâche (task, category, notes, due, scheduledTime, parentTaskId?)
 * @param {string} taskId   — id unique de l'event (= id tâche, ou `parentId_sub_subId` pour sous-tâche)
 */
export const syncToCalendar = (task, taskId) => {
  if (!task.due) return;

  const events  = readEvents();
  const existing = events.findIndex(e => e._taskId === taskId);

  const event = {
    id      : existing >= 0 ? events[existing].id : `task_${taskId}`,
    title   : task.task || task.title || 'Tâche',
    date    : task.due,
    dateEnd : '',
    time    : task.scheduledTime || '',
    timeEnd : '',
    category: CAT_MAP[task.category] ?? 'perso',
    recurrence: 'none',
    reminder  : false,
    note    : task.notes || '',
    _taskId : taskId,
    _isTask : true,
    // Lien vers la tâche parente (pour les sous-tâches)
    // Si task.parentTaskId est fourni → on le stocke
    // Sinon on utilise taskId lui-même (c'est déjà la tâche parente)
    _parentTaskId: task.parentTaskId || taskId,
  };

  if (existing >= 0) {
    events[existing] = event;
  } else {
    events.push(event);
  }

  writeEvents(events);
};

/**
 * Supprime l'event calendrier associé à un taskId.
 */
export const removeFromCalendar = (taskId) => {
  const events  = readEvents();
  const filtered = events.filter(e => e._taskId !== taskId);
  if (filtered.length !== events.length) writeEvents(filtered);
};
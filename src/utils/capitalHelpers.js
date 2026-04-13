import { useState, useCallback } from 'react';
import { Moon, Coffee, Zap, Clock, Target, Dumbbell, Brain, Briefcase, BookOpen, Activity } from 'lucide-react';

// --- HOOK DE SAUVEGARDE ---
export const useLocalStorage = (key, initialValue) => {
  const [storedValue, setStoredValue] = useState(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) { return initialValue; }
  });
  const setValue = useCallback((value) => {
    try {
      setStoredValue(prev => {
        const valueToStore = value instanceof Function ? value(prev) : value;
        window.localStorage.setItem(key, JSON.stringify(valueToStore));
        return valueToStore;
      });
    } catch (error) { console.error(error); }
  }, [key]);
  return [storedValue, setValue];
};

// --- LOGIQUE TEMPORELLE ---
export const timeToMinutes = (timeString) => {
  const [h, m] = timeString.split(':').map(Number);
  return h * 60 + m;
};

export const calculateHours = (start, end) => {
  let diff = timeToMinutes(end) - timeToMinutes(start);
  if (diff <= 0) diff += 24 * 60;
  return Math.round((diff / 60) * 10) / 10;
};

export const getLogicalSortMinutes = (timeStr) => {
  const mins = timeToMinutes(timeStr);
  return mins < 4 * 60 ? mins + 24 * 60 : mins;
};

export const getLogicalDate = (dateObj) => {
  const d = new Date(dateObj);
  if (d.getHours() < 4) d.setDate(d.getDate() - 1);
  return d;
};

export const isBlockActive = (startStr, endStr, currentMins) => {
  const start = timeToMinutes(startStr);
  const end = timeToMinutes(endStr);
  if (start < end) return currentMins >= start && currentMins < end;
  return currentMins >= start || currentMins < end;
};

export const hasOverlap = (blocks) => {
  let overlaps = false;
  const normalized = blocks.map(b => {
     let start = timeToMinutes(b.startTime);
     let end = timeToMinutes(b.endTime);
     if (start < 4 * 60) start += 1440;
     if (end <= start) end += 1440;
     return { start, end };
  }).sort((a,b) => a.start - b.start);

  for (let i = 0; i < normalized.length - 1; i++) {
     if (normalized[i].end > normalized[i+1].start) {
        overlaps = true;
        break;
     }
  }
  return overlaps;
};

// --- CONSTANTES ET DONNÉES PAR DÉFAUT ---
export const ICON_MAP = { Moon, Coffee, Zap, Clock, Target, Dumbbell, Brain, Briefcase, BookOpen, Activity };
export const AVAILABLE_ICONS = Object.keys(ICON_MAP);
export const AVAILABLE_COLORS = ["slate", "red", "orange", "amber", "emerald", "teal", "blue", "indigo", "purple", "rose"];

export const DAYS_OF_WEEK = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];

export const BASE_TEMPLATE = [
  { id: 1, title: "Sommeil & Récupération",  startTime: "23:00", endTime: "07:00", type: "sleep",   iconName: "Moon",     color: "indigo" },
  { id: 2, title: "Routine Matinale & Focus", startTime: "07:00", endTime: "09:00", type: "routine", iconName: "Coffee",   color: "orange" },
  { id: 3, title: "Deep Work (Business)",     startTime: "09:00", endTime: "13:00", type: "work",    iconName: "Zap",      color: "amber"  },
  { id: 4, title: "Déjeuner & Logistique",    startTime: "13:00", endTime: "14:30", type: "life",    iconName: "Clock",    color: "slate"  },
  { id: 5, title: "Prospection & Appels",     startTime: "14:30", endTime: "17:30", type: "work",    iconName: "Target",   color: "blue"   },
  { id: 6, title: "Sport / Repos",            startTime: "17:30", endTime: "19:30", type: "sport",   iconName: "Dumbbell", color: "red"    },
  { id: 7, title: "Dîner & Quartier Libre",   startTime: "19:30", endTime: "23:00", type: "life",    iconName: "Moon",     color: "slate"  },
];

export const DEFAULT_WEEKLY_BLOCKS = DAYS_OF_WEEK.reduce(
  (acc, day) => ({ ...acc, [day]: [...BASE_TEMPLATE] }), {}
);

// ── CONNEXION LOGISTIQUE → CAPITAL 24H ─────────────────────────────────────

// Couleur Tailwind par catégorie (doit correspondre aux classes whitelistées)
export const CAT_TO_COLOR = {
  'Logistique': 'amber',
  'Santé'     : 'rose',
  'Finance'   : 'green',
  'Famille'   : 'pink',
  'Travail'   : 'blue',
  'Bien-être' : 'teal',
};

const CAT_TO_ICON = {
  'Santé'     : 'Activity',
  'Finance'   : 'Briefcase',
  'Travail'   : 'Briefcase',
  'Bien-être' : 'Dumbbell',
  'Famille'   : 'BookOpen',
};

/**
 * Convertit une tâche logistique en bloc Capital24h.
 * Retourne null si scheduledTime ou duration manquent.
 */
export const taskToCapitalBlock = (task) => {
  if (!task.scheduledTime || !task.duration) return null;

  const [h, m] = task.scheduledTime.split(':').map(Number);
  const endMins = h * 60 + m + Number(task.duration);
  const endH    = Math.floor(endMins / 60) % 24;
  const endM    = endMins % 60;
  const endTime = `${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}`;

  return {
    id       : `logistics_${task.id}`,
    title    : task.task,
    startTime: task.scheduledTime,
    endTime,
    type     : 'logistics',
    iconName : CAT_TO_ICON[task.category] ?? 'Clock',
    color    : CAT_TO_COLOR[task.category] ?? 'slate',
    _taskRef : task,
  };
};

/**
 * Retourne la date ISO (YYYY-MM-DD) du jour sélectionné
 * par rapport à la date logique d'aujourd'hui.
 */
export const getDateForDay = (selectedDay, todayName, logicalDate) => {
  const todayIdx    = DAYS_OF_WEEK.indexOf(todayName);
  const selectedIdx = DAYS_OF_WEEK.indexOf(selectedDay);
  const diff        = selectedIdx - todayIdx;
  const d           = new Date(logicalDate);
  d.setDate(d.getDate() + diff);
  return d.toISOString().split('T')[0];
};

// ── INTÉGRATION CALENDAR → CAPITAL 24H ──────────────────────────────────────

// Mapping catégorie calendar → couleur Capital24h
const CAL_CAT_TO_COLOR = {
  perso:      'blue',
  finance:    'emerald',
  sante:      'rose',
  logistique: 'amber',
  discipline: 'indigo',
  mental:     'purple',
};

const CAL_CAT_TO_ICON = {
  perso:      'BookOpen',
  finance:    'Briefcase',
  sante:      'Activity',
  logistique: 'Clock',
  discipline: 'Target',
  mental:     'Brain',
};

const DEFAULT_DURATION = 60; // minutes si timeEnd absent

/**
 * Convertit un événement Calendar en bloc Capital24h (lecture seule).
 * Retourne null si l'event n'a pas d'heure (all-day).
 */
export const calendarEventToBlock = (ev) => {
  if (!ev.time) return null; // événements all-day ignorés (affichés séparément)

  // Calcul endTime
  let endTime = ev.timeEnd || null;
  if (!endTime) {
    const [h, m] = ev.time.split(':').map(Number);
    const endMins = h * 60 + m + DEFAULT_DURATION;
    endTime = `${String(Math.floor(endMins / 60) % 24).padStart(2,'0')}:${String(endMins % 60).padStart(2,'0')}`;
  }

  return {
    id       : `cal_${ev.id}`,
    title    : ev.title,
    startTime: ev.time,
    endTime,
    type     : 'calendar',
    iconName : CAL_CAT_TO_ICON[ev.category] ?? 'Clock',
    color    : CAL_CAT_TO_COLOR[ev.category] ?? 'blue',
    note     : ev.note || '',
    _calRef  : ev,   // référence original pour navigation
  };
};

/**
 * Filtre les events Calendar pour un ISO date donné.
 * Délègue à eventMatchesDate de calendarHelpers pour éviter la duplication
 * de logique récurrence (source de vérité unique).
 *
 * Import dynamique évite la dépendance circulaire — on importe la fonction
 * directement depuis le même localStorage (pas besoin d'import cross-module).
 * La logique est inline mais IDENTIQUE à eventMatchesDate.
 */
export const getCalendarEventsForDate = (events, isoDate) => {
  if (!events?.length) return [];
  return events.filter(ev => {
    // Multi-jours
    if (ev.dateEnd && ev.dateEnd > ev.date) {
      return isoDate >= ev.date && isoDate <= ev.dateEnd;
    }
    // Jour exact
    if (ev.date === isoDate) return true;
    // Récurrence
    if (!ev.recurrence || ev.recurrence === 'none') return false;
    const evDate  = new Date(ev.date + 'T00:00:00');
    const curDate = new Date(isoDate + 'T00:00:00');
    if (curDate < evDate) return false;
    if (ev.recurrence === 'daily')   return true;
    if (ev.recurrence === 'weekly')  return evDate.getDay() === curDate.getDay();
    if (ev.recurrence === 'monthly') return evDate.getDate() === curDate.getDate();
    return false;
  });
};

// ── PONT BIDIRECTIONNEL CAPITAL ↔ CALENDAR ──────────────────────────────────

// Clé d'override par jour+bloc
export const blockOverrideKey = (isoDate, blockId) => `${isoDate}_${blockId}`;

// Mapping type de bloc Capital → catégorie Calendar
const BLOCK_TYPE_TO_CAT = {
  sleep:    'perso',
  routine:  'perso',
  work:     'discipline',
  life:     'perso',
  sport:    'sante',
  logistics:'logistique',
};
export const blockTypeToCat = type => BLOCK_TYPE_TO_CAT[type] ?? 'perso';

/**
 * Lit tous les overrides pour un jour donné.
 * Retourne un objet { [blockId]: { startTime, endTime } }
 */
export const getDayOverrides = (allOverrides, isoDate) => {
  const prefix = isoDate + '_';
  const result = {};
  for (const key of Object.keys(allOverrides)) {
    if (key.startsWith(prefix)) {
      const blockId = key.slice(prefix.length);
      result[blockId] = allOverrides[key];
    }
  }
  return result;
};

/**
 * Applique les overrides du jour sur les blocs du template.
 * Retourne les blocs avec startTime/endTime remplacés si override existe.
 */
export const applyDayOverrides = (blocks, overrides) =>
  blocks.map(b => {
    const ov = overrides[String(b.id)];
    return ov ? { ...b, startTime: ov.startTime, endTime: ov.endTime } : b;
  });

/**
 * Convertit un bloc Capital en event Calendar (pour la création lors d'un drag).
 * _capitalBlockId permet au Calendar de retrouver le bloc source.
 */
export const capitalBlockToCalendarEvent = (block, isoDate, genIdFn) => ({
  id:              genIdFn(),
  title:           block.title,
  date:            isoDate,
  dateEnd:         '',
  time:            block.startTime,
  timeEnd:         block.endTime,
  category:        blockTypeToCat(block.type),
  recurrence:      'none',
  reminder:        false,
  note:            '',
  _capitalBlockId: String(block.id),  // lien vers le bloc source
});
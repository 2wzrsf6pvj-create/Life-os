import { useState, useEffect, useCallback } from 'react';

// ── HOOK LOCAL STORAGE ──────────────────────────────────────────────────────
export const useLocalStorage = (key, init) => {
  const [val, setVal] = useState(() => {
    try { const s = localStorage.getItem(key); return s ? JSON.parse(s) : init; }
    catch { return init; }
  });

  // Écoute les écritures externes via CustomEvent (ex: syncToCalendar depuis useLogistics)
  useEffect(() => {
    const calHandler = () => {
      try {
        const s = localStorage.getItem(key);
        setVal(s ? JSON.parse(s) : init);
      } catch {}
    };
    window.addEventListener('life_os_calendar_update', calHandler);
    return () => window.removeEventListener('life_os_calendar_update', calHandler);
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = useCallback(v => {
    const next = typeof v === 'function' ? v(val) : v;
    setVal(next);
    try { localStorage.setItem(key, JSON.stringify(next)); } catch {}
  }, [key, val]);

  return [val, set];
};

// ── UTILITAIRES DATE ────────────────────────────────────────────────────────
export const genId    = () => `ev_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
export const pad      = n  => String(n).padStart(2, '0');
export const toIso    = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;
export const parseIso = iso => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
export const sameDay  = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
export const weekdayMon = d => (d.getDay() + 6) % 7;
export const isMultiDay = ev => ev.dateEnd && ev.dateEnd > ev.date;

// ── LABELS FRANÇAIS ─────────────────────────────────────────────────────────
export const FR_DAYS_SHORT   = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
export const FR_DAYS_LONG    = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
export const FR_MONTHS       = ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];
export const FR_MONTHS_SHORT = ['Jan','Fév','Mar','Avr','Mai','Juin','Juil','Août','Sep','Oct','Nov','Déc'];

// ── CATÉGORIES ───────────────────────────────────────────────────────────────
export const CATEGORIES = [
  { id: 'perso',      label: 'Personnel',  dot: 'bg-blue-400',    pill: 'bg-blue-100 dark:bg-blue-500/25 text-blue-700 dark:text-blue-200',           border: 'border-blue-200 dark:border-blue-500/40' },
  { id: 'finance',    label: 'Finance',    dot: 'bg-emerald-400', pill: 'bg-emerald-100 dark:bg-emerald-500/25 text-emerald-700 dark:text-emerald-200', border: 'border-emerald-200 dark:border-emerald-500/40' },
  { id: 'sante',      label: 'Santé',      dot: 'bg-rose-400',    pill: 'bg-rose-100 dark:bg-rose-500/25 text-rose-700 dark:text-rose-200',             border: 'border-rose-200 dark:border-rose-500/40' },
  { id: 'logistique', label: 'Logistique', dot: 'bg-amber-400',   pill: 'bg-amber-100 dark:bg-amber-500/25 text-amber-700 dark:text-amber-200',         border: 'border-amber-200 dark:border-amber-500/40' },
  { id: 'discipline', label: 'Discipline', dot: 'bg-indigo-400',  pill: 'bg-indigo-100 dark:bg-indigo-500/25 text-indigo-700 dark:text-indigo-200',     border: 'border-indigo-200 dark:border-indigo-500/40' },
  { id: 'mental',     label: 'Mental',     dot: 'bg-violet-400',  pill: 'bg-violet-100 dark:bg-violet-500/25 text-violet-700 dark:text-violet-200',     border: 'border-violet-200 dark:border-violet-500/40' },
];
export const getCat = id => CATEGORIES.find(c => c.id === id) ?? CATEGORIES[0];

// ── RÉCURRENCES ──────────────────────────────────────────────────────────────
export const RECURRENCES = [
  { id: 'none',    label: 'Aucune' },
  { id: 'daily',   label: 'Quotidien' },
  { id: 'weekly',  label: 'Hebdomadaire' },
  { id: 'monthly', label: 'Mensuel' },
];

// ── LOGIQUE CORRESPONDANCE DATE ───────────────────────────────────────────────
export const eventMatchesDate = (ev, isoDate) => {
  if (isMultiDay(ev)) return isoDate >= ev.date && isoDate <= ev.dateEnd;
  if (ev.date === isoDate) return true;
  if (!ev.recurrence || ev.recurrence === 'none') return false;
  const evDate  = parseIso(ev.date);
  const curDate = parseIso(isoDate);
  if (curDate < evDate) return false;
  if (ev.recurrence === 'daily')   return true;
  if (ev.recurrence === 'weekly')  return weekdayMon(evDate) === weekdayMon(curDate);
  if (ev.recurrence === 'monthly') return evDate.getDate() === curDate.getDate();
  return false;
};

export const getSpanPos = (ev, isoDate) => {
  if (!isMultiDay(ev)) return null;
  if (isoDate === ev.date)    return 'start';
  if (isoDate === ev.dateEnd) return 'end';
  return 'middle';
};

// ── EXPORT iCAL ──────────────────────────────────────────────────────────────
const icsDate = iso => iso.replace(/-/g, '');

export const exportICS = (events) => {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Life OS//Calendar//FR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
  ];
  events.forEach(ev => {
    const dtStart = icsDate(ev.date) + (ev.time ? `T${ev.time.replace(':', '')}00` : '');
    const dtEnd   = ev.dateEnd ? icsDate(ev.dateEnd) : dtStart;
    lines.push(
      'BEGIN:VEVENT',
      `UID:${ev.id}@life-os`,
      `DTSTART${ev.time ? '' : ';VALUE=DATE'}:${dtStart}`,
      `DTEND${ev.time ? '' : ';VALUE=DATE'}:${dtEnd}`,
      `SUMMARY:${ev.title}`,
      `CATEGORIES:${getCat(ev.category).label}`,
      ev.note ? `DESCRIPTION:${ev.note}` : '',
      ev.reminder ? 'BEGIN:VALARM\nTRIGGER:-PT30M\nACTION:DISPLAY\nEND:VALARM' : '',
      'END:VEVENT',
    ).filter(Boolean);
  });
  lines.push('END:VCALENDAR');
  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a'); a.href = url; a.download = 'life-os-calendar.ics';
  a.click(); URL.revokeObjectURL(url);
};

// ── ÉVÉNEMENTS PAR DÉFAUT ─────────────────────────────────────────────────────
export const DEFAULT_EVENTS = [
  { id: genId(), title: 'Paiement loyer', date: toIso(new Date().getFullYear(), new Date().getMonth(), 1), dateEnd: '', time: '09:00', category: 'finance', recurrence: 'monthly', reminder: true,  note: '' },
  { id: genId(), title: 'Sport',          date: toIso(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()), dateEnd: '', time: '07:00', category: 'sante', recurrence: 'weekly', reminder: false, note: '' },
];

// ── LAYOUT CHEVAUCHEMENTS ─────────────────────────────────────────────────────
export const timeToMins = t => {
  if (!t) return null;
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};

export const computeDayLayout = timedEvents => {
  if (!timedEvents.length) return {};
  const DEFAULT_DUR = 60;

  const ann = timedEvents
    .map(ev => ({
      id:    ev.id,
      start: timeToMins(ev.time),
      end:   ev.timeEnd ? timeToMins(ev.timeEnd) : (timeToMins(ev.time) ?? 0) + DEFAULT_DUR,
    }))
    .filter(a => a.start !== null)
    .sort((a, b) => a.start - b.start);

  const cols    = {};
  const colEnds = [];

  for (const ev of ann) {
    let assigned = -1;
    for (let c = 0; c < colEnds.length; c++) {
      if (colEnds[c] <= ev.start) { assigned = c; colEnds[c] = ev.end; break; }
    }
    if (assigned === -1) { assigned = colEnds.length; colEnds.push(ev.end); }
    cols[ev.id] = assigned;
  }

  const totalColsMap = {};
  for (const ev of ann) {
    const siblings = ann.filter(o => o.start < ev.end && o.end > ev.start);
    const maxCol   = Math.max(...siblings.map(o => cols[o.id]));
    siblings.forEach(o => {
      totalColsMap[o.id] = Math.max(totalColsMap[o.id] ?? 0, maxCol + 1);
    });
  }

  return Object.fromEntries(
    ann.map(ev => [ev.id, { col: cols[ev.id], totalCols: totalColsMap[ev.id] ?? 1 }])
  );
};

// ── FORMULAIRE VIDE ───────────────────────────────────────────────────────────
export const EMPTY_EV = { title: '', date: '', dateEnd: '', time: '', timeEnd: '', category: 'perso', recurrence: 'none', reminder: false, note: '' };
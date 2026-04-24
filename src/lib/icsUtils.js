// ── Générateur de fichiers .ics (iCalendar) ──────────────────────────────────
// Format universel compatible Google Calendar, Apple Calendar, Outlook, etc.

const pad = n => String(n).padStart(2, '0');

// Convertit une date ISO (YYYY-MM-DD) en format iCal DATE : YYYYMMDD
const toICalDate = (isoDate) => isoDate.replace(/-/g, '');

// Convertit un timestamp JS en format iCal DATETIME : YYYYMMDDTHHMMSSZ
const toICalDateTime = (ts = Date.now()) => {
  const d = new Date(ts);
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth()+1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
};

// Échappe les caractères spéciaux pour le format iCal
const escapeIcal = (str = '') =>
  str.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');

// Génère un UID unique pour l'événement
const genUID = (id) => `task-${id}@life-os`;

// ── Créer un VEVENT depuis une tâche ─────────────────────────────────────────
const taskToVEvent = (task) => {
  const now     = toICalDateTime();
  const uid     = genUID(task.id);
  const summary = escapeIcal(task.task || task.title || 'Tâche');
  const notes   = escapeIcal(task.notes || '');
  const cat     = escapeIcal(task.category || '');
  const due     = task.due || task.deadline || null;

  const lines = [
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${now}`,
    `CREATED:${now}`,
    `SUMMARY:${summary}`,
  ];

  if (due) {
    // Événement sur une journée entière (DATE, pas DATETIME)
    lines.push(`DTSTART;VALUE=DATE:${toICalDate(due)}`);
    lines.push(`DTEND;VALUE=DATE:${toICalDate(due)}`);
    lines.push(`DUE;VALUE=DATE:${toICalDate(due)}`);
  }

  if (notes)   lines.push(`DESCRIPTION:${notes}`);
  if (cat)     lines.push(`CATEGORIES:${cat}`);

  // Alarme 1 jour avant si une date est définie
  if (due) {
    lines.push(
      'BEGIN:VALARM',
      'TRIGGER:-P1D',
      'ACTION:DISPLAY',
      `DESCRIPTION:Rappel : ${summary}`,
      'END:VALARM'
    );
  }

  lines.push('END:VEVENT');
  return lines.join('\r\n');
};

// ── Export d'une seule tâche ──────────────────────────────────────────────────
export const exportTaskToICS = (task) => {
  const content = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Life OS//FR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    taskToVEvent(task),
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url  = URL.createObjectURL(blob);
  const name = (task.task || task.title || 'tache').toLowerCase()
    .replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-').slice(0, 40);
  const a = Object.assign(document.createElement('a'), {
    href: url, download: `${name}.ics`,
  });
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};

// ── Export de plusieurs tâches en un seul fichier ────────────────────────────
export const exportAllTasksToICS = (tasks, filename = 'life-os-taches') => {
  if (!tasks?.length) return;
  const events = tasks.map(taskToVEvent).join('\r\n');
  const content = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Life OS//FR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    events,
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url  = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), {
    href: url, download: `${filename}.ics`,
  });
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};
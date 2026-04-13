/**
 * googleCalendar.js
 * Gestion OAuth Google + CRUD Google Calendar API v3
 *
 * Prérequis :
 *   - VITE_GOOGLE_CLIENT_ID dans .env
 *   - Google Calendar API activée sur le projet Google Cloud
 *   - http://localhost:5173 dans les origines OAuth autorisées
 */

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;
const SCOPES    = 'https://www.googleapis.com/auth/calendar';
const DISCOVERY = 'https://www.googleapis.com/discovery/v1/apis/calendar/v3/rest';

// ── Chargement du script GAPI ────────────────────────────────────────────────
let gapiLoaded = false;
let gisLoaded  = false;
let tokenClient = null;

export const loadGapi = () => new Promise((resolve, reject) => {
  if (gapiLoaded) { resolve(); return; }
  const script = document.createElement('script');
  script.src = 'https://apis.google.com/js/api.js';
  script.onload = () => {
    window.gapi.load('client', async () => {
      await window.gapi.client.init({});
      await window.gapi.client.load(DISCOVERY);
      gapiLoaded = true;
      resolve();
    });
  };
  script.onerror = reject;
  document.body.appendChild(script);
});

export const loadGis = () => new Promise((resolve, reject) => {
  if (gisLoaded) { resolve(); return; }
  const script = document.createElement('script');
  script.src = 'https://accounts.google.com/gsi/client';
  script.onload = () => { gisLoaded = true; resolve(); };
  script.onerror = reject;
  document.body.appendChild(script);
});

// ── Token stocké en mémoire (pas localStorage pour la sécurité) ─────────────
let _accessToken = null;

export const getAccessToken = () => _accessToken;
export const isSignedIn      = () => !!_accessToken;

/** Lance le flow OAuth et retourne un access token */
export const signIn = () => new Promise(async (resolve, reject) => {
  await loadGapi();
  await loadGis();

  tokenClient = window.google.accounts.oauth2.initTokenClient({
    client_id: CLIENT_ID,
    scope    : SCOPES,
    callback : (response) => {
      if (response.error) { reject(response); return; }
      _accessToken = response.access_token;
      window.gapi.client.setToken({ access_token: _accessToken });
      resolve(_accessToken);
    },
  });

  tokenClient.requestAccessToken({ prompt: 'consent' });
});

/** Révoque le token et déconnecte */
export const signOut = () => {
  if (_accessToken) {
    window.google.accounts.oauth2.revoke(_accessToken);
    _accessToken = null;
    window.gapi.client.setToken(null);
  }
};

// ── Helpers de conversion ────────────────────────────────────────────────────
/** Convertit un event Life OS → format Google Calendar */
export const toGoogleEvent = (ev) => {
  const isAllDay = !ev.time;
  const start = isAllDay
    ? { date: ev.date }
    : { dateTime: `${ev.date}T${ev.time}:00`, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone };

  let end;
  if (isAllDay) {
    // Google requiert une date de fin exclusive — on prend le lendemain
    const d = new Date(ev.date + 'T00:00:00');
    d.setDate(d.getDate() + (ev.dateEnd ? 0 : 1));
    end = { date: ev.dateEnd || d.toISOString().split('T')[0] };
  } else {
    const endTime = ev.timeEnd || (() => {
      const [h, m] = ev.time.split(':').map(Number);
      const total  = h * 60 + m + 60; // durée 1h par défaut
      return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
    })();
    end = { dateTime: `${ev.date}T${endTime}:00`, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone };
  }

  return {
    summary    : ev.title,
    description: ev.note || '',
    start,
    end,
    // Stocke l'id Life OS dans les propriétés étendues pour retrouver l'event
    extendedProperties: {
      private: { lifeOsId: ev.id, isTask: ev._isTask ? 'true' : 'false' },
    },
    ...(ev.reminder ? {
      reminders: { useDefault: false, overrides: [{ method: 'popup', minutes: 30 }] },
    } : { reminders: { useDefault: false, overrides: [] } }),
  };
};

/** Convertit un event Google Calendar → format Life OS */
export const fromGoogleEvent = (gev) => {
  const isAllDay = !!gev.start?.date;
  const date     = isAllDay ? gev.start.date : gev.start?.dateTime?.split('T')[0];
  const time     = isAllDay ? '' : gev.start?.dateTime?.split('T')[1]?.slice(0, 5) ?? '';
  const timeEnd  = isAllDay ? '' : gev.end?.dateTime?.split('T')[1]?.slice(0, 5)   ?? '';
  const dateEnd  = isAllDay && gev.end?.date && gev.end.date !== date
    ? (() => {
        // Google stocke la date de fin exclusive — on retire un jour
        const d = new Date(gev.end.date + 'T00:00:00');
        d.setDate(d.getDate() - 1);
        return d.toISOString().split('T')[0];
      })()
    : '';

  const lifeOsId = gev.extendedProperties?.private?.lifeOsId ?? null;
  const isTask   = gev.extendedProperties?.private?.isTask === 'true';

  return {
    id         : lifeOsId || `google_${gev.id}`,
    googleId   : gev.id,
    title      : gev.summary || '(sans titre)',
    date,
    dateEnd,
    time,
    timeEnd,
    category   : 'perso',
    recurrence : 'none',
    reminder   : !!(gev.reminders?.overrides?.length),
    note       : gev.description || '',
    _isGoogle  : true,
    _isTask    : isTask,
  };
};

// ── CRUD Google Calendar ─────────────────────────────────────────────────────
const CALENDAR_ID = 'primary';

/** Récupère tous les events Google du mois en cours ± 3 mois */
export const fetchGoogleEvents = async () => {
  const now       = new Date();
  const timeMin   = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString();
  const timeMax   = new Date(now.getFullYear(), now.getMonth() + 3, 0).toISOString();

  const response = await window.gapi.client.calendar.events.list({
    calendarId  : CALENDAR_ID,
    timeMin,
    timeMax,
    showDeleted : false,
    singleEvents: true,
    maxResults  : 500,
    orderBy     : 'startTime',
  });

  return (response.result.items || []).map(fromGoogleEvent);
};

/** Crée un event sur Google Calendar, retourne l'id Google */
export const createGoogleEvent = async (ev) => {
  const response = await window.gapi.client.calendar.events.insert({
    calendarId: CALENDAR_ID,
    resource  : toGoogleEvent(ev),
  });
  return response.result.id;
};

/** Met à jour un event Google existant */
export const updateGoogleEvent = async (googleId, ev) => {
  await window.gapi.client.calendar.events.update({
    calendarId: CALENDAR_ID,
    eventId   : googleId,
    resource  : toGoogleEvent(ev),
  });
};

/** Supprime un event Google */
export const deleteGoogleEvent = async (googleId) => {
  await window.gapi.client.calendar.events.delete({
    calendarId: CALENDAR_ID,
    eventId   : googleId,
  });
};

/** Trouve l'id Google d'un event Life OS via extendedProperties */
export const findGoogleIdByLifeOsId = async (lifeOsId) => {
  const response = await window.gapi.client.calendar.events.list({
    calendarId            : CALENDAR_ID,
    privateExtendedProperty: `lifeOsId=${lifeOsId}`,
    showDeleted           : false,
    maxResults            : 1,
  });
  return response.result.items?.[0]?.id ?? null;
};
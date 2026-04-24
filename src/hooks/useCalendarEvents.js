import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocalStorage } from './useLocalStorage';
import { useAuth } from './useAuth';
import { isSupabaseConfigured } from '../lib/supabase';
import { pullCalendarEvents, pushCalendarEvents } from '../lib/calendarCloudSync';

/**
 * useCalendarEvents — drop-in replacement pour `useLocalStorage(CAL_KEY, ...)`.
 *
 * Renvoie la même signature `[events, setEvents]`. Sous le capot :
 *
 *   1. localStorage reste la source de vérité UI (vitesse au boot)
 *   2. Au login, on pull le cloud :
 *      - si cloud a des events → hydrate le state depuis cloud
 *      - sinon, si local a des events → push local → cloud (migration one-shot)
 *   3. Chaque mutation déclenche un push debouncé 600 ms (coalesce drag-and-drop)
 *
 * Les events virtuels (_isDeal, _isTask) ne sont jamais pushés — ils sont
 * filtrés par pushCalendarEvents.
 *
 * Mode dev sans Supabase : se comporte comme useLocalStorage simple.
 */
const STORAGE_KEY = 'life_os_calendar_events_v1';
const PUSH_DEBOUNCE_MS = 600;

export const useCalendarEvents = (defaultValue = []) => {
  const [events, setEvents] = useLocalStorage(STORAGE_KEY, defaultValue);
  const { user } = useAuth();
  const [cloudHydrated, setCloudHydrated] = useState(false);
  const pushTimeoutRef = useRef(null);

  // PULL au login — ou migration locale→cloud si cloud vide
  useEffect(() => {
    if (!isSupabaseConfigured || !user?.id) {
      setCloudHydrated(false);
      return;
    }

    let cancelled = false;
    (async () => {
      const { events: cloudEvents, error } = await pullCalendarEvents(user.id);
      if (cancelled) return;
      if (error) {
        console.warn('[calendar] pull failed:', error);
        setCloudHydrated(true); // on continue en mode local
        return;
      }

      if (cloudEvents.length > 0) {
        // Cloud est authoritative au login
        setEvents(cloudEvents);
      } else if (events.length > 0) {
        // Migration one-shot : pousse le local vers le cloud
        const { error: pushErr } = await pushCalendarEvents(user.id, events);
        if (pushErr) console.warn('[calendar] initial migration push failed:', pushErr);
      }
      setCloudHydrated(true);
    })();

    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  // PUSH debouncé — à chaque changement de events, schedule un push 600 ms
  useEffect(() => {
    if (!isSupabaseConfigured || !user?.id || !cloudHydrated) return;
    if (pushTimeoutRef.current) clearTimeout(pushTimeoutRef.current);
    pushTimeoutRef.current = setTimeout(async () => {
      const { error } = await pushCalendarEvents(user.id, events);
      if (error) console.warn('[calendar] push failed:', error);
    }, PUSH_DEBOUNCE_MS);
    return () => { if (pushTimeoutRef.current) clearTimeout(pushTimeoutRef.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [events, cloudHydrated, user?.id]);

  // API identique à useLocalStorage
  const setEventsWrapped = useCallback((next) => {
    setEvents(next);
  }, [setEvents]);

  return [events, setEventsWrapped];
};

import { useState, useCallback, useRef } from 'react';
import {
  loadGapi, loadGis, signIn, signOut, isSignedIn,
  fetchGoogleEvents, createGoogleEvent, updateGoogleEvent,
  deleteGoogleEvent, findGoogleIdByLifeOsId, fromGoogleEvent,
} from '../utils/googleCalendar';

/**
 * useGoogleCalendar
 *
 * Gère la connexion OAuth Google et la synchronisation bidirectionnelle.
 *
 * API exposée :
 *   connected       — boolean
 *   syncing         — boolean
 *   lastSync        — Date | null
 *   error           — string | null
 *   connect()       — lance le flow OAuth
 *   disconnect()    — révoque le token
 *   syncFromGoogle(setEvents) — importe les events Google dans Life OS
 *   pushEvent(ev)   — crée ou met à jour un event sur Google
 *   removeEvent(ev) — supprime un event sur Google
 */
const useGoogleCalendar = () => {
  const [connected, setConnected] = useState(false);
  const [syncing,   setSyncing]   = useState(false);
  const [lastSync,  setLastSync]  = useState(null);
  const [error,     setError]     = useState(null);

  // Map lifeOsId → googleId pour éviter des requêtes de recherche répétées
  const idMapRef = useRef({});

  const connect = useCallback(async () => {
    setError(null);
    try {
      await signIn();
      setConnected(true);
    } catch (err) {
      setError('Connexion Google échouée. Vérifie ton Client ID et les origines autorisées.');
      console.error('[useGoogleCalendar] signIn error:', err);
    }
  }, []);

  const disconnect = useCallback(() => {
    signOut();
    setConnected(false);
    setLastSync(null);
    idMapRef.current = {};
  }, []);

  /**
   * Importe les events Google Calendar dans Life OS.
   * Les events déjà présents (via lifeOsId) sont mis à jour.
   * Les events purement Google (sans lifeOsId) sont ajoutés avec _isGoogle:true.
   */
  const syncFromGoogle = useCallback(async (setEvents) => {
    if (!isSignedIn()) return;
    setSyncing(true);
    setError(null);
    try {
      const googleEvents = await fetchGoogleEvents();

      // Met à jour la idMap
      googleEvents.forEach(ev => {
        if (ev.id && ev.googleId) idMapRef.current[ev.id] = ev.googleId;
      });

      setEvents(prev => {
        const lifeOsIds    = new Set(prev.map(e => e.id));
        const googleIdsMap = {}; // googleId → lifeOsId existant
        prev.forEach(e => { if (e.googleId) googleIdsMap[e.googleId] = e.id; });

        const toAdd    = [];
        const toUpdate = [];

        googleEvents.forEach(gev => {
          if (googleIdsMap[gev.googleId]) {
            // Déjà dans Life OS — on met à jour les champs Google
            toUpdate.push({ lifeOsId: googleIdsMap[gev.googleId], gev });
          } else if (!lifeOsIds.has(gev.id)) {
            // Nouvel event Google — on l'ajoute
            toAdd.push(gev);
          }
        });

        let updated = prev.map(ev => {
          const match = toUpdate.find(u => u.lifeOsId === ev.id);
          if (!match) return ev;
          // Fusionne en gardant les champs Life OS (category, reminder perso, etc.)
          return {
            ...ev,
            title  : match.gev.title,
            date   : match.gev.date,
            dateEnd: match.gev.dateEnd,
            time   : match.gev.time,
            timeEnd: match.gev.timeEnd,
            note   : match.gev.note || ev.note,
            googleId: match.gev.googleId,
            _isGoogle: true,
          };
        });

        updated = [...updated, ...toAdd];
        return updated;
      });

      setLastSync(new Date());
    } catch (err) {
      setError('Synchronisation Google échouée.');
      console.error('[useGoogleCalendar] syncFromGoogle error:', err);
    } finally {
      setSyncing(false);
    }
  }, []);

  /**
   * Pousse un event Life OS vers Google Calendar.
   * Crée si pas de googleId, met à jour sinon.
   * Retourne le googleId.
   */
  const pushEvent = useCallback(async (ev) => {
    if (!isSignedIn()) return null;
    setError(null);
    try {
      let googleId = ev.googleId || idMapRef.current[ev.id] || null;

      if (!googleId) {
        // Cherche via extendedProperties au cas où l'id n'est pas en cache
        googleId = await findGoogleIdByLifeOsId(ev.id).catch(() => null);
      }

      if (googleId) {
        await updateGoogleEvent(googleId, ev);
      } else {
        googleId = await createGoogleEvent(ev);
        idMapRef.current[ev.id] = googleId;
      }

      return googleId;
    } catch (err) {
      setError('Impossible de pousser l\'événement vers Google.');
      console.error('[useGoogleCalendar] pushEvent error:', err);
      return null;
    }
  }, []);

  /**
   * Supprime un event sur Google Calendar.
   */
  const removeEvent = useCallback(async (ev) => {
    if (!isSignedIn()) return;
    setError(null);
    try {
      const googleId = ev.googleId || idMapRef.current[ev.id]
        || await findGoogleIdByLifeOsId(ev.id).catch(() => null);
      if (googleId) {
        await deleteGoogleEvent(googleId);
        delete idMapRef.current[ev.id];
      }
    } catch (err) {
      setError('Impossible de supprimer l\'événement sur Google.');
      console.error('[useGoogleCalendar] removeEvent error:', err);
    }
  }, []);

  return {
    connected,
    syncing,
    lastSync,
    error,
    connect,
    disconnect,
    syncFromGoogle,
    pushEvent,
    removeEvent,
  };
};

export default useGoogleCalendar;
import { useState, useEffect, useRef, useCallback } from 'react';

/**
 * useLocalStorage — version synchronisée.
 *
 * Corrections vs version précédente :
 *
 * 1. SYNCHRONISATION INTER-INSTANCES (même onglet)
 *    Deux composants lisant la même clé partageaient un état React INDÉPENDANT.
 *    Quand l'un écrivait, l'autre ne le voyait pas jusqu'au prochain rechargement.
 *    → Un Map module-level enregistre tous les setters actifs par clé.
 *      setValue notifie chaque instance abonnée à cette clé après l'écriture.
 *
 * 2. SYNCHRONISATION INTER-ONGLETS
 *    L'event `storage` (natif du navigateur) se déclenche quand localStorage
 *    est modifié depuis un autre onglet. On y abonne chaque instance.
 *
 * 3. SIDE EFFECT SORTI DU setState UPDATER
 *    Écrire dans localStorage à l'intérieur de setStoredValue(prev => …) est
 *    un effet de bord dans un updater. En React StrictMode / Concurrent Mode,
 *    l'updater peut être appelé plusieurs fois → double-write localStorage.
 *    → La valeur suivante est calculée via un ref (toujours à jour), puis
 *      l'écriture et la notification se font hors de l'updater.
 */

// Registre module-level : clé → Set<setState>
// Survit aux re-renders, partagé entre toutes les instances du hook.
const subscribers = new Map();

const subscribe = (key, setState) => {
  if (!subscribers.has(key)) subscribers.set(key, new Set());
  subscribers.get(key).add(setState);
};

const unsubscribe = (key, setState) => {
  subscribers.get(key)?.delete(setState);
};

const notifySubscribers = (key, nextValue, origin) => {
  subscribers.get(key)?.forEach((setState) => {
    // Ne pas re-notifier l'instance qui vient d'écrire (déjà mise à jour)
    if (setState !== origin) setState(nextValue);
  });
};

// ─────────────────────────────────────────────────────────────────────────────
export const useLocalStorage = (key, initialValue) => {
  const [storedValue, setStoredValue] = useState(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item !== null ? JSON.parse(item) : initialValue;
    } catch {
      return initialValue;
    }
  });

  // Ref miroir — toujours synchrone avec l'état courant.
  // Permet à setValue de calculer la prochaine valeur sans lire localStorage
  // et sans créer de closure stale sur storedValue.
  const currentRef = useRef(storedValue);
  useEffect(() => { currentRef.current = storedValue; }, [storedValue]);

  // Abonnement de cette instance au registre
  useEffect(() => {
    subscribe(key, setStoredValue);
    return () => unsubscribe(key, setStoredValue);
  }, [key]);

  // Synchro inter-onglets via l'event natif `storage`
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== key || e.storageArea !== window.localStorage) return;
      try {
        const next = e.newValue !== null ? JSON.parse(e.newValue) : initialValue;
        setStoredValue(next);
        currentRef.current = next;
      } catch {
        // JSON invalide → on ignore
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [key, initialValue]);

  const setValue = useCallback(
    (value) => {
      try {
        // Calcul de la prochaine valeur HORS updater → pas de double-write StrictMode
        const next = value instanceof Function ? value(currentRef.current) : value;

        // 1. Mise à jour de l'état local de cette instance
        setStoredValue(next);
        currentRef.current = next;

        // 2. Écriture dans localStorage (hors updater → une seule fois)
        window.localStorage.setItem(key, JSON.stringify(next));

        // 3. Notification de toutes les autres instances abonnées à cette clé
        notifySubscribers(key, next, setStoredValue);
      } catch (e) {
        console.error(`[useLocalStorage] Erreur écriture "${key}":`, e);
      }
    },
    [key],
  );

  return [storedValue, setValue];
};
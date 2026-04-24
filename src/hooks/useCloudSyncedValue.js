import { useEffect, useRef, useState } from 'react';
import { useLocalStorage } from './useLocalStorage';
import { useAuth } from './useAuth';
import { isSupabaseConfigured } from '../lib/supabase';

/**
 * useCloudSyncedValue — drop-in pour `useLocalStorage` avec sync Supabase.
 *
 * Signature identique : `[value, setValue]`. Sous le capot :
 *   - localStorage = source UI (vitesse au boot)
 *   - Au login : pull cloud ; si non-vide → hydrate state.
 *                         Si vide ET local non-vide → migration local → cloud.
 *   - À chaque mutation : push debouncé (default 600 ms)
 *
 * `syncConfig` doit fournir :
 *   - pull(userId) → { data, error }   renvoie la valeur hydrate ou null
 *   - push(userId, value) → { error }
 *   - isEmpty(value) → boolean         permet au hook de décider qui gagne
 *                                        lors de la migration initiale
 *
 * Mode dev sans Supabase (env vars absentes) : identique à useLocalStorage.
 */
export const useCloudSyncedValue = (
  storageKey,
  defaultValue,
  syncConfig,
  { debounceMs = 600 } = {}
) => {
  const [value, setValue] = useLocalStorage(storageKey, defaultValue);
  const { user } = useAuth();
  const [cloudHydrated, setCloudHydrated] = useState(false);
  const pushTimeoutRef = useRef(null);

  // PULL
  useEffect(() => {
    if (!isSupabaseConfigured || !user?.id) {
      setCloudHydrated(false);
      return;
    }

    let cancelled = false;
    (async () => {
      const { data: cloudValue, error } = await syncConfig.pull(user.id);
      if (cancelled) return;

      if (error) {
        console.warn(`[cloudSync:${storageKey}] pull failed:`, error);
        setCloudHydrated(true);
        return;
      }

      const cloudEmpty = syncConfig.isEmpty(cloudValue);
      const localEmpty = syncConfig.isEmpty(value);

      if (!cloudEmpty) {
        setValue(cloudValue);
      } else if (!localEmpty) {
        const { error: pushErr } = await syncConfig.push(user.id, value);
        if (pushErr) console.warn(`[cloudSync:${storageKey}] initial push failed:`, pushErr);
      }
      setCloudHydrated(true);
    })();

    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  // PUSH debouncé
  useEffect(() => {
    if (!isSupabaseConfigured || !user?.id || !cloudHydrated) return;
    if (pushTimeoutRef.current) clearTimeout(pushTimeoutRef.current);
    pushTimeoutRef.current = setTimeout(async () => {
      const { error } = await syncConfig.push(user.id, value);
      if (error) console.warn(`[cloudSync:${storageKey}] push failed:`, error);
    }, debounceMs);
    return () => { if (pushTimeoutRef.current) clearTimeout(pushTimeoutRef.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, cloudHydrated, user?.id]);

  return [value, setValue];
};

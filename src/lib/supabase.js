/**
 * Client Supabase singleton.
 *
 * Une seule instance partagée dans toute l'app. Les variables viennent de
 * `.env.local` (préfixe VITE_ obligatoire pour être exposées au bundle client).
 *
 * Auth configurée pour magic link :
 *   - persistSession: localStorage (survit au reload + sessions multi-onglets)
 *   - autoRefreshToken: true (rafraîchit le JWT avant expiration silencieusement)
 *   - detectSessionInUrl: true (capte le ?access_token=… renvoyé par le lien email)
 *
 * En dev, si les variables sont manquantes, on log un warning explicite
 * plutôt que de crasher silencieusement. Le client reste créé avec des valeurs
 * placeholder pour ne pas faire exploser les imports, mais toute requête échouera.
 */

import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!url || !key) {
  // eslint-disable-next-line no-console
  console.warn(
    '[supabase] VITE_SUPABASE_URL ou VITE_SUPABASE_ANON_KEY manquant. ' +
    'Copie .env.example vers .env.local et remplis les valeurs.'
  );
}

export const supabase = createClient(
  url || 'https://placeholder.supabase.co',
  key || 'placeholder',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storageKey: 'life_os_auth',
    },
  }
);

// Helper : indique si la config est complète (pour afficher un état "dev local"
// dans l'UI si les credentials manquent, au lieu d'une erreur opaque).
export const isSupabaseConfigured = !!(url && key);

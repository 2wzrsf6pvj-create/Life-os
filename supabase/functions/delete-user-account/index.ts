/**
 * Edge Function : delete-user-account
 *
 * Supprime définitivement le compte utilisateur, y compris la row `auth.users`
 * — chose impossible depuis le client (nécessite la service_role key).
 *
 * Flow :
 *   1. Le client appelle cette fonction avec son JWT dans Authorization header
 *   2. On vérifie l'identité via getUser() avec la anon key + JWT
 *   3. On utilise la service_role key pour appeler admin.deleteUser(userId)
 *   4. Les tables avec FK `references auth.users(id) on delete cascade` sont
 *      automatiquement purgées.
 *
 * Sécurité :
 *   - L'user ne peut supprimer QUE son propre compte (on prend l'uid du JWT,
 *     pas un paramètre du body → impossible de cibler un autre compte).
 *   - service_role key reste côté serveur uniquement.
 *
 * Déploiement :
 *   - Via Supabase CLI : `supabase functions deploy delete-user-account`
 *   - Ou via Dashboard : Edge Functions → Deploy a new function → paste ce code
 *
 * Variables d'environnement (auto-injectées par Supabase Edge Runtime) :
 *   - SUPABASE_URL
 *   - SUPABASE_ANON_KEY
 *   - SUPABASE_SERVICE_ROLE_KEY
 */

// @ts-expect-error Deno-only import (TypeScript du projet ne résout pas les URL)
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
// @ts-expect-error Deno-only import
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const jsonResponse = (body: object, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

serve(async (req: Request) => {
  // Preflight CORS
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return jsonResponse({ error: 'Missing Authorization header' }, 401);
    }

    // Client utilisateur (anon key + JWT) — sert uniquement à vérifier l'identité
    // @ts-expect-error Deno globals
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    // @ts-expect-error Deno globals
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
    // @ts-expect-error Deno globals
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!supabaseUrl || !anonKey || !serviceRoleKey) {
      return jsonResponse({ error: 'Server misconfigured (missing env vars)' }, 500);
    }

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: userData, error: userError } = await userClient.auth.getUser();
    if (userError || !userData?.user) {
      return jsonResponse({ error: 'Not authenticated' }, 401);
    }

    const userId = userData.user.id;

    // Client admin (service_role) — peut supprimer des users
    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    // Supprime le user dans auth.users. Les FK `on delete cascade` pointant vers
    // auth.users(id) purgent automatiquement toutes les tables data.
    const { error: deleteError } = await adminClient.auth.admin.deleteUser(userId);
    if (deleteError) {
      return jsonResponse(
        { error: `Failed to delete auth user: ${deleteError.message}` },
        500
      );
    }

    return jsonResponse({ success: true, deleted_user_id: userId });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return jsonResponse({ error: `Unexpected error: ${message}` }, 500);
  }
});

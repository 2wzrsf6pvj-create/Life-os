-- ============================================================================
-- Migration 0011 — Delete user data (RPC + policies manquantes)
-- ============================================================================
-- Permet à un utilisateur de purger TOUTES ses données côté cloud en un appel.
--
-- Deux ajustements :
--   1. Policies DELETE manquantes sur `user_profiles` et `weekly_reviews`.
--      Les autres tables les avaient déjà depuis leurs migrations respectives.
--   2. Fonction RPC `delete_user_data()` : supprime les lignes de l'user
--      courant dans les 23 tables data en une seule transaction.
--
-- La fonction est SECURITY DEFINER → contourne RLS (sinon il faudrait 22 round-trips
-- depuis le client). Elle vérifie `auth.uid()` pour garantir qu'un user ne peut
-- purger QUE ses propres données.
--
-- Note RGPD : la row `auth.users` elle-même n'est pas supprimée (service key
-- requise). Le compte auth subsiste mais toutes les données personnelles
-- associées sont purgées. Pour une suppression totale, prévoir une Edge Function
-- avec service_role key dans une itération future.
--
-- Prérequis : 0001 à 0010 appliquées.
-- Idempotent : create or replace + drop policy if exists.
-- ============================================================================

-- ─── Policies DELETE manquantes ───────────────────────────────────────────
drop policy if exists "profiles_delete_own" on public.user_profiles;
create policy "profiles_delete_own"
  on public.user_profiles for delete
  using (auth.uid() = user_id);

drop policy if exists "weekly_reviews_delete_own" on public.weekly_reviews;
create policy "weekly_reviews_delete_own"
  on public.weekly_reviews for delete
  using (auth.uid() = user_id);

-- ─── RPC delete_user_data() ───────────────────────────────────────────────
-- L'user appelle supabase.rpc('delete_user_data') depuis le client.
-- Tout est supprimé en une transaction ; si une DELETE échoue, aucune ne
-- passe.
create or replace function public.delete_user_data()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not authenticated';
  end if;

  -- Calendar
  delete from public.calendar_events                     where user_id = uid;

  -- Discipline
  delete from public.goals                               where user_id = uid;
  delete from public.habits                              where user_id = uid;
  delete from public.habit_history                       where user_id = uid;
  delete from public.journal_entries                     where user_id = uid;
  delete from public.weekly_reviews                      where user_id = uid;

  -- Tools / Software
  delete from public.tools                               where user_id = uid;
  delete from public.apps                                where user_id = uid;

  -- Skills / Knowledge
  delete from public.skills                              where user_id = uid;
  delete from public.skills_xp_history                   where user_id = uid;
  delete from public.knowledge_domains                   where user_id = uid;
  delete from public.knowledge_activity                  where user_id = uid;

  -- Finance (10 tables)
  delete from public.finance_accounts                    where user_id = uid;
  delete from public.finance_assets                      where user_id = uid;
  delete from public.finance_subs                        where user_id = uid;
  delete from public.finance_charges                     where user_id = uid;
  delete from public.finance_revenus                     where user_id = uid;
  delete from public.finance_transactions                where user_id = uid;
  delete from public.finance_asset_transactions          where user_id = uid;
  delete from public.finance_monthly_totals              where user_id = uid;
  delete from public.finance_patrimoine_snapshots        where user_id = uid;
  delete from public.finance_patrimoine_daily_snapshots  where user_id = uid;

  -- Profile en dernier (il sera recréé par le trigger handle_new_user si l'user
  -- se reconnecte sans avoir supprimé son auth.users)
  delete from public.user_profiles                       where user_id = uid;
end;
$$;

-- Grant execute à tous les utilisateurs authentifiés
grant execute on function public.delete_user_data() to authenticated;
revoke execute on function public.delete_user_data() from anon;

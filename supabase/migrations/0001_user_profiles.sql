-- ============================================================================
-- Migration 0001 — user_profiles
-- ============================================================================
-- Phase 1 du backend : stocke le profil utilisateur + préférences d'app
-- (archétype, modules visibles, ordre des cartes, thème...).
-- Une ligne par user, FK sur auth.users avec ON DELETE CASCADE.
--
-- À exécuter dans Supabase → SQL Editor → New query → Run.
-- Idempotent : CREATE IF NOT EXISTS + DROP TRIGGER IF EXISTS.
-- ============================================================================

-- ───────────────────────────────────────────────────────────────────────────
-- Table principale
-- ───────────────────────────────────────────────────────────────────────────
create table if not exists public.user_profiles (
  user_id           uuid primary key references auth.users(id) on delete cascade,

  -- Identité
  name              text        default '',
  profession        text        default 'transaction',
  archetype         text,       -- nullable tant que l'onboarding n'est pas fait
  plan              text        default 'free',

  -- Santé / goals (déjà dans le profil React actuel)
  weight_start      numeric,
  weight_target     numeric,
  finance_goal      integer     default 10000,

  -- Préférences UI (toutes stockées en JSONB pour flexibilité)
  modules           jsonb       default '{"health":true,"career":true,"finance":true,"logistics":true,"network":true,"mental":true}'::jsonb,
  advanced_features jsonb       default '{}'::jsonb,
  card_order        jsonb       default '["health","career","finance","logistics","network","mental"]'::jsonb,
  card_colors       jsonb       default '{}'::jsonb,
  card_glows        jsonb       default '{}'::jsonb,
  theme             text        default 'system',

  -- Timestamps
  created_at        timestamptz default now(),
  updated_at        timestamptz default now()
);

-- ───────────────────────────────────────────────────────────────────────────
-- Row Level Security — chaque user ne voit QUE sa propre ligne
-- ───────────────────────────────────────────────────────────────────────────
alter table public.user_profiles enable row level security;

drop policy if exists "profiles_select_own" on public.user_profiles;
create policy "profiles_select_own"
  on public.user_profiles for select
  using (auth.uid() = user_id);

drop policy if exists "profiles_insert_own" on public.user_profiles;
create policy "profiles_insert_own"
  on public.user_profiles for insert
  with check (auth.uid() = user_id);

drop policy if exists "profiles_update_own" on public.user_profiles;
create policy "profiles_update_own"
  on public.user_profiles for update
  using (auth.uid() = user_id);

-- Pas de DELETE : géré par ON DELETE CASCADE depuis auth.users. L'user ne doit
-- pas pouvoir supprimer sa ligne indépendamment de son compte auth.

-- ───────────────────────────────────────────────────────────────────────────
-- Trigger auto : crée une ligne user_profiles à chaque signup
-- ───────────────────────────────────────────────────────────────────────────
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.user_profiles (user_id, name)
  values (new.id, coalesce(new.raw_user_meta_data->>'name', ''))
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ───────────────────────────────────────────────────────────────────────────
-- Trigger auto : met à jour updated_at à chaque modification
-- ───────────────────────────────────────────────────────────────────────────
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_user_profiles_updated_at on public.user_profiles;
create trigger set_user_profiles_updated_at
  before update on public.user_profiles
  for each row execute function public.set_updated_at();

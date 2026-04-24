-- ============================================================================
-- Migration 0006 — apps (Logiciels & Apps)
-- ============================================================================
-- Stocke les apps/logiciels que l'user utilise, avec leurs infos d'abonnement
-- embarquées (hasSub, subCost, subExpiry, billingCycle).
--
-- Non-sync (stays local per device) :
--   - Ordre drag manuel (life_os_software_order_v1)
--   - Mode d'affichage grid/table (life_os_software_viewmode)
--   - État des filtres, sélection bulk, modales
--
-- Bridge Finance :
--   - L'app écrit aussi dans `life_os_subs_v20` côté client (sub mirror).
--   - Cette table SUBS n'est PAS migrée ici (elle appartient au module Finance).
--     Tant que Finance n'est pas migré, le "Finance → subs depuis apps" reste
--     device-local. Les infos d'abonnement elles-mêmes (subCost, subExpiry...)
--     sont dans la row `apps` donc visibles cross-device au niveau du module
--     Software.
--
-- Prérequis : migration 0001 appliquée.
-- Idempotent.
-- ============================================================================

create table if not exists public.apps (
  id              text        primary key,
  user_id         uuid        not null references auth.users(id) on delete cascade,

  -- Identité
  name            text        not null default '',
  role            text        default '',
  url             text        default '',
  category        text        default '',
  icon            text        default '',
  color           text        default '',
  status          text        default 'actif',   -- actif | archivé
  notes           text        default '',
  tags            jsonb       default '[]'::jsonb,

  -- Abonnement
  has_sub         boolean     default false,
  sub_cost        text        default '',        -- stocké tel que saisi (string, le calcul se fait côté client)
  billing_cycle   text        default 'monthly', -- monthly | annual | weekly | ...
  sub_expiry      date,
  license_key     text,                          -- encrypté XOR+base64 côté client
  license_expiry  date,

  -- Historique d'évolution des prix (pour courbes dans Software/Finance)
  price_history   jsonb       default '[]'::jsonb,

  created_at      timestamptz default now(),
  updated_at      timestamptz default now()
);

create index if not exists apps_user_id_idx on public.apps(user_id);
-- Index partiel pour les requêtes "apps avec abonnement qui expirent bientôt"
-- (utilisé par le Header pour générer les notifs de renouvellement)
create index if not exists apps_sub_expiry_idx on public.apps(user_id, sub_expiry)
  where has_sub = true and sub_expiry is not null;

alter table public.apps enable row level security;

drop policy if exists "apps_select_own" on public.apps;
create policy "apps_select_own" on public.apps for select
  using (auth.uid() = user_id);

drop policy if exists "apps_insert_own" on public.apps;
create policy "apps_insert_own" on public.apps for insert
  with check (auth.uid() = user_id);

drop policy if exists "apps_update_own" on public.apps;
create policy "apps_update_own" on public.apps for update
  using (auth.uid() = user_id);

drop policy if exists "apps_delete_own" on public.apps;
create policy "apps_delete_own" on public.apps for delete
  using (auth.uid() = user_id);

drop trigger if exists set_apps_updated_at on public.apps;
create trigger set_apps_updated_at before update on public.apps
  for each row execute function public.set_updated_at();

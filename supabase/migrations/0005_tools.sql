-- ============================================================================
-- Migration 0005 — tools (Sites & Créateurs)
-- ============================================================================
-- Stocke la liste de bookmarks/outils de l'user (sites, créateurs, newsletters).
-- Liste plate — la catégorisation et la distinction site/créateur se font via
-- le champ `category` (valeurs contrôlées côté client).
--
-- Non-sync :
--   - Préférences UI (view/sort/tab/group) → par device, restent en localStorage
--   - Ordre drag-and-drop → reste en local pour Phase 1 (ordre naturel : pinned
--     d'abord, puis alphabétique ou récent)
--   - Historique de visites → hors scope initial
--
-- Prérequis : migration 0001 appliquée.
-- Idempotent : CREATE IF NOT EXISTS + DROP POLICY IF EXISTS.
-- ============================================================================

create table if not exists public.tools (
  id          text        primary key,
  user_id     uuid        not null references auth.users(id) on delete cascade,

  name        text        not null default '',
  url         text        not null default '',
  category    text        default '',
  icon        text        default '⚡',
  description text        default '',               -- renommé : 'desc' est réservé en Postgres
  tags        jsonb       default '[]'::jsonb,
  is_pinned   boolean     default false,

  created_at  timestamptz default now(),
  updated_at  timestamptz default now()
);

create index if not exists tools_user_id_idx on public.tools(user_id);

alter table public.tools enable row level security;

drop policy if exists "tools_select_own" on public.tools;
create policy "tools_select_own" on public.tools for select
  using (auth.uid() = user_id);

drop policy if exists "tools_insert_own" on public.tools;
create policy "tools_insert_own" on public.tools for insert
  with check (auth.uid() = user_id);

drop policy if exists "tools_update_own" on public.tools;
create policy "tools_update_own" on public.tools for update
  using (auth.uid() = user_id);

drop policy if exists "tools_delete_own" on public.tools;
create policy "tools_delete_own" on public.tools for delete
  using (auth.uid() = user_id);

drop trigger if exists set_tools_updated_at on public.tools;
create trigger set_tools_updated_at before update on public.tools
  for each row execute function public.set_updated_at();

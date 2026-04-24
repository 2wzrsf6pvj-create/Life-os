-- ============================================================================
-- Migration 0003 — calendar_events
-- ============================================================================
-- Première table de données métier (après user_profiles). Stocke les events
-- custom créés par l'user dans le module Calendar.
--
-- Design :
--   - `id` en text (pas uuid) pour compatibilité avec les IDs générés côté client
--     (genId() produit des strings, ex: 'ev_1718900000_abc'). Évite une migration
--     douloureuse des clés existantes.
--   - FK sur auth.users avec ON DELETE CASCADE : suppression du compte = purge auto.
--   - RLS stricte : un user ne voit que ses events (auth.uid() = user_id).
--   - Les events virtuels (deals avec dueDate, tâches Capital 24h, Google events)
--     ne sont PAS stockés ici — ils sont agrégés dynamiquement côté UI.
--
-- Prérequis : migration 0001 appliquée.
-- Idempotent : CREATE IF NOT EXISTS + DROP POLICY IF EXISTS.
-- ============================================================================

create table if not exists public.calendar_events (
  id              text        primary key,
  user_id         uuid        not null references auth.users(id) on delete cascade,

  -- Données de base
  title           text        not null,
  date            date        not null,
  date_end        date,
  event_time      text,         -- HH:MM format, nullable (event all-day)
  event_time_end  text,
  category        text        default 'perso',
  recurrence      text        default 'none',   -- none | daily | weekly | monthly
  reminder        boolean     default false,
  note            text,

  -- Bridges avec autres modules (stockés au cas où pour ne pas perdre le lien)
  capital_block_id text,        -- lien vers un bloc Capital 24h
  google_id        text,        -- lien vers un event Google Calendar

  -- Timestamps
  created_at      timestamptz default now(),
  updated_at      timestamptz default now()
);

-- Index sur user_id pour accélérer les requêtes "tous mes events"
create index if not exists calendar_events_user_id_idx on public.calendar_events(user_id);
create index if not exists calendar_events_date_idx    on public.calendar_events(user_id, date);

-- ─── Row Level Security ────────────────────────────────────────────────────
alter table public.calendar_events enable row level security;

drop policy if exists "calendar_events_select_own" on public.calendar_events;
create policy "calendar_events_select_own"
  on public.calendar_events for select
  using (auth.uid() = user_id);

drop policy if exists "calendar_events_insert_own" on public.calendar_events;
create policy "calendar_events_insert_own"
  on public.calendar_events for insert
  with check (auth.uid() = user_id);

drop policy if exists "calendar_events_update_own" on public.calendar_events;
create policy "calendar_events_update_own"
  on public.calendar_events for update
  using (auth.uid() = user_id);

drop policy if exists "calendar_events_delete_own" on public.calendar_events;
create policy "calendar_events_delete_own"
  on public.calendar_events for delete
  using (auth.uid() = user_id);

-- ─── Trigger auto-update updated_at (réutilise la fonction de 0001) ────────
drop trigger if exists set_calendar_events_updated_at on public.calendar_events;
create trigger set_calendar_events_updated_at
  before update on public.calendar_events
  for each row execute function public.set_updated_at();

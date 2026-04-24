-- ============================================================================
-- Migration 0004 — Discipline (goals + habits + history + journal + review)
-- ============================================================================
-- 5 tables pour le module Discipline :
--   - goals            : objectifs (metric|project|system, structures polymorphes
--                        stockées en JSONB dans 3 colonnes distinctes)
--   - habits           : habitudes actives + streaks
--   - habit_history    : snapshots quotidiens (PK composite user_id + date)
--   - journal_entries  : journal de bord (1 entrée/jour max, PK user_id + date)
--   - weekly_reviews   : rétrospective hebdo (singleton par user)
--
-- Toutes les tables : RLS stricte (auth.uid() = user_id), FK cascade delete
-- sur auth.users, trigger updated_at (réutilise la fonction de 0001).
--
-- Prérequis : migration 0001 appliquée.
-- Idempotent : CREATE IF NOT EXISTS + DROP POLICY IF EXISTS.
-- ============================================================================

-- ───────────────────────────────────────────────────────────────────────────
-- GOALS — structure polymorphe (3 branches selon `type`)
-- ───────────────────────────────────────────────────────────────────────────
create table if not exists public.goals (
  id             text        primary key,
  user_id        uuid        not null references auth.users(id) on delete cascade,

  type           text        not null default 'metric',  -- metric | project | system
  label          text        not null default '',
  anchor         text        default '',
  icon_key       text        default 'target',
  archived       boolean     default false,
  archive_reason text,                                   -- null | 'victory' | 'abandoned'

  -- Une seule branche remplie selon `type` — les autres restent null
  metric         jsonb,   -- { startValue, current, targetValue, unit, deadline }
  project        jsonb,   -- { deadline, milestones: [{id, label, completed}] }
  system_config  jsonb,   -- { frequency, timesPerPeriod }  (renommé : 'system' est réservé en Postgres)

  created_at     timestamptz default now(),
  updated_at     timestamptz default now()
);

create index if not exists goals_user_id_idx on public.goals(user_id);

alter table public.goals enable row level security;

drop policy if exists "goals_select_own" on public.goals;
create policy "goals_select_own" on public.goals for select
  using (auth.uid() = user_id);

drop policy if exists "goals_insert_own" on public.goals;
create policy "goals_insert_own" on public.goals for insert
  with check (auth.uid() = user_id);

drop policy if exists "goals_update_own" on public.goals;
create policy "goals_update_own" on public.goals for update
  using (auth.uid() = user_id);

drop policy if exists "goals_delete_own" on public.goals;
create policy "goals_delete_own" on public.goals for delete
  using (auth.uid() = user_id);

drop trigger if exists set_goals_updated_at on public.goals;
create trigger set_goals_updated_at before update on public.goals
  for each row execute function public.set_updated_at();

-- ───────────────────────────────────────────────────────────────────────────
-- HABITS — habitudes actives (streak courant, dernier check)
-- ───────────────────────────────────────────────────────────────────────────
create table if not exists public.habits (
  id                  text        primary key,
  user_id             uuid        not null references auth.users(id) on delete cascade,

  label               text        not null default '',
  time_slot           text        default 'Matin',        -- Matin | Soir | Anti | Système
  done                boolean     default false,
  streak              integer     default 0,
  last_completed_date date,
  is_auto_generated   boolean     default false,

  created_at          timestamptz default now(),
  updated_at          timestamptz default now()
);

create index if not exists habits_user_id_idx on public.habits(user_id);

alter table public.habits enable row level security;

drop policy if exists "habits_select_own" on public.habits;
create policy "habits_select_own" on public.habits for select
  using (auth.uid() = user_id);

drop policy if exists "habits_insert_own" on public.habits;
create policy "habits_insert_own" on public.habits for insert
  with check (auth.uid() = user_id);

drop policy if exists "habits_update_own" on public.habits;
create policy "habits_update_own" on public.habits for update
  using (auth.uid() = user_id);

drop policy if exists "habits_delete_own" on public.habits;
create policy "habits_delete_own" on public.habits for delete
  using (auth.uid() = user_id);

drop trigger if exists set_habits_updated_at on public.habits;
create trigger set_habits_updated_at before update on public.habits
  for each row execute function public.set_updated_at();

-- ───────────────────────────────────────────────────────────────────────────
-- HABIT_HISTORY — snapshots quotidiens (immutables une fois écrits)
-- PK composite (user_id, date) : une seule entrée par jour et par user
-- ───────────────────────────────────────────────────────────────────────────
create table if not exists public.habit_history (
  user_id         uuid        not null references auth.users(id) on delete cascade,
  date            date        not null,
  score           integer     default 0,    -- 0..100
  habits_snapshot jsonb       default '[]'::jsonb,  -- [{id, label, time, done}]
  created_at      timestamptz default now(),
  updated_at      timestamptz default now(),
  primary key (user_id, date)
);

create index if not exists habit_history_user_id_idx on public.habit_history(user_id);

alter table public.habit_history enable row level security;

drop policy if exists "habit_history_select_own" on public.habit_history;
create policy "habit_history_select_own" on public.habit_history for select
  using (auth.uid() = user_id);

drop policy if exists "habit_history_insert_own" on public.habit_history;
create policy "habit_history_insert_own" on public.habit_history for insert
  with check (auth.uid() = user_id);

drop policy if exists "habit_history_update_own" on public.habit_history;
create policy "habit_history_update_own" on public.habit_history for update
  using (auth.uid() = user_id);

drop policy if exists "habit_history_delete_own" on public.habit_history;
create policy "habit_history_delete_own" on public.habit_history for delete
  using (auth.uid() = user_id);

drop trigger if exists set_habit_history_updated_at on public.habit_history;
create trigger set_habit_history_updated_at before update on public.habit_history
  for each row execute function public.set_updated_at();

-- ───────────────────────────────────────────────────────────────────────────
-- JOURNAL_ENTRIES — entrées journal de bord (1 par jour max)
-- ───────────────────────────────────────────────────────────────────────────
create table if not exists public.journal_entries (
  user_id     uuid        not null references auth.users(id) on delete cascade,
  date        date        not null,
  content     text        default '',
  created_at  timestamptz default now(),
  updated_at  timestamptz default now(),
  primary key (user_id, date)
);

create index if not exists journal_entries_user_id_idx on public.journal_entries(user_id);

alter table public.journal_entries enable row level security;

drop policy if exists "journal_entries_select_own" on public.journal_entries;
create policy "journal_entries_select_own" on public.journal_entries for select
  using (auth.uid() = user_id);

drop policy if exists "journal_entries_insert_own" on public.journal_entries;
create policy "journal_entries_insert_own" on public.journal_entries for insert
  with check (auth.uid() = user_id);

drop policy if exists "journal_entries_update_own" on public.journal_entries;
create policy "journal_entries_update_own" on public.journal_entries for update
  using (auth.uid() = user_id);

drop policy if exists "journal_entries_delete_own" on public.journal_entries;
create policy "journal_entries_delete_own" on public.journal_entries for delete
  using (auth.uid() = user_id);

drop trigger if exists set_journal_entries_updated_at on public.journal_entries;
create trigger set_journal_entries_updated_at before update on public.journal_entries
  for each row execute function public.set_updated_at();

-- ───────────────────────────────────────────────────────────────────────────
-- WEEKLY_REVIEWS — rétrospective hebdo (singleton par user)
-- PK = user_id (un seul review courant)
-- ───────────────────────────────────────────────────────────────────────────
create table if not exists public.weekly_reviews (
  user_id     uuid        primary key references auth.users(id) on delete cascade,
  wins        text        default '',
  blocks      text        default '',
  focus       text        default '',
  created_at  timestamptz default now(),
  updated_at  timestamptz default now()
);

alter table public.weekly_reviews enable row level security;

drop policy if exists "weekly_reviews_select_own" on public.weekly_reviews;
create policy "weekly_reviews_select_own" on public.weekly_reviews for select
  using (auth.uid() = user_id);

drop policy if exists "weekly_reviews_insert_own" on public.weekly_reviews;
create policy "weekly_reviews_insert_own" on public.weekly_reviews for insert
  with check (auth.uid() = user_id);

drop policy if exists "weekly_reviews_update_own" on public.weekly_reviews;
create policy "weekly_reviews_update_own" on public.weekly_reviews for update
  using (auth.uid() = user_id);

drop trigger if exists set_weekly_reviews_updated_at on public.weekly_reviews;
create trigger set_weekly_reviews_updated_at before update on public.weekly_reviews
  for each row execute function public.set_updated_at();

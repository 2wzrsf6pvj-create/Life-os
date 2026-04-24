-- ============================================================================
-- Migration 0007 — Compétences (skills + xp_history + badges)
-- ============================================================================
-- 3 stores migrés :
--   - skills              (1 ligne par compétence, subSkills imbriqué en JSONB)
--   - skills_xp_history   (1 ligne par (user_id, date), XP agrégé du jour)
--   - skills_badges       (colonne JSONB dans user_profiles — liste d'IDs débloqués)
--
-- Non-sync (restent locales) :
--   - life_os_skills_sort         (tri UI par device)
--   - life_os_skills_starter_seen (flag onboarding vu une fois)
--
-- Bridges préservés :
--   - linkedHabitIds reste dans chaque facette (JSONB array de strings)
--   - useHabitSupports(habitId) continuera de reverse-lookup dans subSkills.
--
-- Prérequis : migration 0001 appliquée.
-- Idempotent.
-- ============================================================================

-- ───────────────────────────────────────────────────────────────────────────
-- SKILLS — compétences + facettes imbriquées
-- ───────────────────────────────────────────────────────────────────────────
create table if not exists public.skills (
  id           text        primary key,
  user_id      uuid        not null references auth.users(id) on delete cascade,

  title        text        not null default '',
  icon         text        default '',
  color        text        default '',
  -- Facettes (subSkills) avec resources et linkedHabitIds imbriqués.
  -- Shape conservée telle qu'elle est côté client pour éviter une transformation
  -- côté SQL — les helpers (migrateSkill, xpForStatus) tournent sur cette forme.
  sub_skills   jsonb       default '[]'::jsonb,

  created_at   timestamptz default now(),
  updated_at   timestamptz default now()
);

create index if not exists skills_user_id_idx on public.skills(user_id);

alter table public.skills enable row level security;

drop policy if exists "skills_select_own" on public.skills;
create policy "skills_select_own" on public.skills for select using (auth.uid() = user_id);
drop policy if exists "skills_insert_own" on public.skills;
create policy "skills_insert_own" on public.skills for insert with check (auth.uid() = user_id);
drop policy if exists "skills_update_own" on public.skills;
create policy "skills_update_own" on public.skills for update using (auth.uid() = user_id);
drop policy if exists "skills_delete_own" on public.skills;
create policy "skills_delete_own" on public.skills for delete using (auth.uid() = user_id);

drop trigger if exists set_skills_updated_at on public.skills;
create trigger set_skills_updated_at before update on public.skills
  for each row execute function public.set_updated_at();

-- ───────────────────────────────────────────────────────────────────────────
-- SKILLS_XP_HISTORY — 1 ligne par (user, date). xp peut être négatif
-- (si on décoche une étape). Pruning 90j effectué côté client.
-- ───────────────────────────────────────────────────────────────────────────
create table if not exists public.skills_xp_history (
  user_id     uuid        not null references auth.users(id) on delete cascade,
  date        date        not null,
  xp          integer     default 0,
  created_at  timestamptz default now(),
  updated_at  timestamptz default now(),
  primary key (user_id, date)
);

create index if not exists skills_xp_history_user_id_idx on public.skills_xp_history(user_id);

alter table public.skills_xp_history enable row level security;

drop policy if exists "skills_xp_history_select_own" on public.skills_xp_history;
create policy "skills_xp_history_select_own" on public.skills_xp_history for select using (auth.uid() = user_id);
drop policy if exists "skills_xp_history_insert_own" on public.skills_xp_history;
create policy "skills_xp_history_insert_own" on public.skills_xp_history for insert with check (auth.uid() = user_id);
drop policy if exists "skills_xp_history_update_own" on public.skills_xp_history;
create policy "skills_xp_history_update_own" on public.skills_xp_history for update using (auth.uid() = user_id);
drop policy if exists "skills_xp_history_delete_own" on public.skills_xp_history;
create policy "skills_xp_history_delete_own" on public.skills_xp_history for delete using (auth.uid() = user_id);

drop trigger if exists set_skills_xp_history_updated_at on public.skills_xp_history;
create trigger set_skills_xp_history_updated_at before update on public.skills_xp_history
  for each row execute function public.set_updated_at();

-- ───────────────────────────────────────────────────────────────────────────
-- SKILLS_BADGES — dans user_profiles (singleton par user, petit tableau d'IDs)
-- Même pattern que notifs_read / notifs_dismissed (migration 0002).
-- ───────────────────────────────────────────────────────────────────────────
alter table public.user_profiles
  add column if not exists skills_badges jsonb default '[]'::jsonb;

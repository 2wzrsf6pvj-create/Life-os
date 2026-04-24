-- ============================================================================
-- Migration 0008 — Connaissances (knowledge_domains + activity + badges)
-- ============================================================================
-- 3 stores (pattern miroir de Skills 0007) :
--   - knowledge_domains   (1 ligne par domaine, chapitres imbriqués en JSONB)
--   - knowledge_activity  (1 ligne par (user_id, date), XP d'activité)
--   - knowledge_badges    (colonne JSONB dans user_profiles)
--
-- Bridges préservés (stockés tels quels dans sub-objects JSONB) :
--   - chapter.linkedHabitIds  → reverse-lookup Discipline
--   - domain.linkedBookIds    → bridge Mental/Library
--
-- Non-sync (local per device) :
--   - life_os_knowledge_starter_seen (flag onboarding vu)
--
-- Prérequis : migration 0001 + 0007 (pattern badges). Idempotent.
-- ============================================================================

-- ───────────────────────────────────────────────────────────────────────────
-- KNOWLEDGE_DOMAINS — domaine + chapitres imbriqués
-- ───────────────────────────────────────────────────────────────────────────
create table if not exists public.knowledge_domains (
  id               text        primary key,
  user_id          uuid        not null references auth.users(id) on delete cascade,

  title            text        not null default '',
  description      text        default '',
  icon             text        default '',
  color            text        default '',

  -- Chapitres imbriqués — chaque chapter a {id, label, status, notes,
  -- flashcardCount, linkedHabitIds[], resources[]}
  chapters         jsonb       default '[]'::jsonb,
  -- FK non-stricts vers les livres (module Mental/Library)
  linked_book_ids  jsonb       default '[]'::jsonb,

  created_at       timestamptz default now(),
  updated_at       timestamptz default now()
);

create index if not exists knowledge_domains_user_id_idx on public.knowledge_domains(user_id);

alter table public.knowledge_domains enable row level security;

drop policy if exists "knowledge_domains_select_own" on public.knowledge_domains;
create policy "knowledge_domains_select_own" on public.knowledge_domains for select using (auth.uid() = user_id);
drop policy if exists "knowledge_domains_insert_own" on public.knowledge_domains;
create policy "knowledge_domains_insert_own" on public.knowledge_domains for insert with check (auth.uid() = user_id);
drop policy if exists "knowledge_domains_update_own" on public.knowledge_domains;
create policy "knowledge_domains_update_own" on public.knowledge_domains for update using (auth.uid() = user_id);
drop policy if exists "knowledge_domains_delete_own" on public.knowledge_domains;
create policy "knowledge_domains_delete_own" on public.knowledge_domains for delete using (auth.uid() = user_id);

drop trigger if exists set_knowledge_domains_updated_at on public.knowledge_domains;
create trigger set_knowledge_domains_updated_at before update on public.knowledge_domains
  for each row execute function public.set_updated_at();

-- ───────────────────────────────────────────────────────────────────────────
-- KNOWLEDGE_ACTIVITY — 1 ligne par (user, date). Utilisé pour streak badge.
-- ───────────────────────────────────────────────────────────────────────────
create table if not exists public.knowledge_activity (
  user_id     uuid        not null references auth.users(id) on delete cascade,
  date        date        not null,
  xp          integer     default 0,
  created_at  timestamptz default now(),
  updated_at  timestamptz default now(),
  primary key (user_id, date)
);

create index if not exists knowledge_activity_user_id_idx on public.knowledge_activity(user_id);

alter table public.knowledge_activity enable row level security;

drop policy if exists "knowledge_activity_select_own" on public.knowledge_activity;
create policy "knowledge_activity_select_own" on public.knowledge_activity for select using (auth.uid() = user_id);
drop policy if exists "knowledge_activity_insert_own" on public.knowledge_activity;
create policy "knowledge_activity_insert_own" on public.knowledge_activity for insert with check (auth.uid() = user_id);
drop policy if exists "knowledge_activity_update_own" on public.knowledge_activity;
create policy "knowledge_activity_update_own" on public.knowledge_activity for update using (auth.uid() = user_id);
drop policy if exists "knowledge_activity_delete_own" on public.knowledge_activity;
create policy "knowledge_activity_delete_own" on public.knowledge_activity for delete using (auth.uid() = user_id);

drop trigger if exists set_knowledge_activity_updated_at on public.knowledge_activity;
create trigger set_knowledge_activity_updated_at before update on public.knowledge_activity
  for each row execute function public.set_updated_at();

-- ───────────────────────────────────────────────────────────────────────────
-- KNOWLEDGE_BADGES — dans user_profiles (même pattern que skills_badges)
-- ───────────────────────────────────────────────────────────────────────────
alter table public.user_profiles
  add column if not exists knowledge_badges jsonb default '[]'::jsonb;

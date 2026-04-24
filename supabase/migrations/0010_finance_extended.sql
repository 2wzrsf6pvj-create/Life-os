-- ============================================================================
-- Migration 0010 — Finance Extended (history + snapshots + singletons)
-- ============================================================================
-- Complète la migration 0009 avec :
--   - finance_asset_transactions       (mouvements d'actifs : buy/sell)
--   - finance_monthly_totals           (3 maps mensuelles fusionnées : subs/charges/revenus)
--   - finance_patrimoine_snapshots     (snapshots mensuels patrimoine)
--   - finance_patrimoine_daily_snapshots (snapshots quotidiens patrimoine)
--
-- + 4 singletons stockés dans user_profiles (pattern déjà utilisé pour notifs/badges) :
--   - finance_budget_limit   (integer)
--   - finance_cat_budgets    (jsonb : { category: limit })
--   - finance_ca_mensuel     (text)
--   - finance_targets        (jsonb : { realestate, stock, crypto, commodity, other })
--
-- Design clé :
--   - `finance_monthly_totals` consolide 3 clés localStorage en 1 table.
--     PK composite (user_id, month) + 3 colonnes nullable subs/charges/revenus.
--   - Les snapshots patrimoine gardent month/day comme natural PK composite.
--
-- Prérequis : 0001 + 0009.
-- Idempotent.
-- ============================================================================

-- ───────────────────────────────────────────────────────────────────────────
-- FINANCE_ASSET_TRANSACTIONS — mouvements buy/sell sur actifs
-- ───────────────────────────────────────────────────────────────────────────
create table if not exists public.finance_asset_transactions (
  id            text        primary key,
  user_id       uuid        not null references auth.users(id) on delete cascade,

  asset_name    text        not null default '',
  asset_short   text        default '',
  tx_type       text        default 'buy',    -- buy|sell
  tx_date       text        default '',       -- "DD/MM/YYYY"
  qty           numeric     default 0,
  price         numeric     default 0,
  total         numeric     default 0,
  platform      text        default '',

  created_at    timestamptz default now(),
  updated_at    timestamptz default now()
);
create index if not exists finance_asset_tx_user_id_idx on public.finance_asset_transactions(user_id);
alter table public.finance_asset_transactions enable row level security;
drop policy if exists "finance_asset_tx_select_own" on public.finance_asset_transactions;
create policy "finance_asset_tx_select_own" on public.finance_asset_transactions for select using (auth.uid() = user_id);
drop policy if exists "finance_asset_tx_insert_own" on public.finance_asset_transactions;
create policy "finance_asset_tx_insert_own" on public.finance_asset_transactions for insert with check (auth.uid() = user_id);
drop policy if exists "finance_asset_tx_update_own" on public.finance_asset_transactions;
create policy "finance_asset_tx_update_own" on public.finance_asset_transactions for update using (auth.uid() = user_id);
drop policy if exists "finance_asset_tx_delete_own" on public.finance_asset_transactions;
create policy "finance_asset_tx_delete_own" on public.finance_asset_transactions for delete using (auth.uid() = user_id);
drop trigger if exists set_finance_asset_tx_updated_at on public.finance_asset_transactions;
create trigger set_finance_asset_tx_updated_at before update on public.finance_asset_transactions
  for each row execute function public.set_updated_at();

-- ───────────────────────────────────────────────────────────────────────────
-- FINANCE_MONTHLY_TOTALS — 3 maps mensuelles en 1 seule table
-- PK composite (user_id, month). Chaque colonne nullable : si un seul des 3
-- historiques a un total pour ce mois, l'upsert ne touche que sa colonne.
-- ───────────────────────────────────────────────────────────────────────────
create table if not exists public.finance_monthly_totals (
  user_id         uuid        not null references auth.users(id) on delete cascade,
  month           text        not null,        -- "YYYY-MM" (format client)
  subs_total      numeric,
  charges_total   numeric,
  revenus_total   numeric,
  created_at      timestamptz default now(),
  updated_at      timestamptz default now(),
  primary key (user_id, month)
);
create index if not exists finance_monthly_totals_user_id_idx on public.finance_monthly_totals(user_id);
alter table public.finance_monthly_totals enable row level security;
drop policy if exists "finance_monthly_totals_select_own" on public.finance_monthly_totals;
create policy "finance_monthly_totals_select_own" on public.finance_monthly_totals for select using (auth.uid() = user_id);
drop policy if exists "finance_monthly_totals_insert_own" on public.finance_monthly_totals;
create policy "finance_monthly_totals_insert_own" on public.finance_monthly_totals for insert with check (auth.uid() = user_id);
drop policy if exists "finance_monthly_totals_update_own" on public.finance_monthly_totals;
create policy "finance_monthly_totals_update_own" on public.finance_monthly_totals for update using (auth.uid() = user_id);
drop policy if exists "finance_monthly_totals_delete_own" on public.finance_monthly_totals;
create policy "finance_monthly_totals_delete_own" on public.finance_monthly_totals for delete using (auth.uid() = user_id);
drop trigger if exists set_finance_monthly_totals_updated_at on public.finance_monthly_totals;
create trigger set_finance_monthly_totals_updated_at before update on public.finance_monthly_totals
  for each row execute function public.set_updated_at();

-- ───────────────────────────────────────────────────────────────────────────
-- FINANCE_PATRIMOINE_SNAPSHOTS — snapshots mensuels (ring buffer 12 mois)
-- ───────────────────────────────────────────────────────────────────────────
create table if not exists public.finance_patrimoine_snapshots (
  user_id     uuid        not null references auth.users(id) on delete cascade,
  month       text        not null,            -- "YYYY-MM"
  net_worth   numeric     default 0,
  created_at  timestamptz default now(),
  updated_at  timestamptz default now(),
  primary key (user_id, month)
);
create index if not exists finance_patrimoine_snap_user_id_idx on public.finance_patrimoine_snapshots(user_id);
alter table public.finance_patrimoine_snapshots enable row level security;
drop policy if exists "finance_patrimoine_snap_select_own" on public.finance_patrimoine_snapshots;
create policy "finance_patrimoine_snap_select_own" on public.finance_patrimoine_snapshots for select using (auth.uid() = user_id);
drop policy if exists "finance_patrimoine_snap_insert_own" on public.finance_patrimoine_snapshots;
create policy "finance_patrimoine_snap_insert_own" on public.finance_patrimoine_snapshots for insert with check (auth.uid() = user_id);
drop policy if exists "finance_patrimoine_snap_update_own" on public.finance_patrimoine_snapshots;
create policy "finance_patrimoine_snap_update_own" on public.finance_patrimoine_snapshots for update using (auth.uid() = user_id);
drop policy if exists "finance_patrimoine_snap_delete_own" on public.finance_patrimoine_snapshots;
create policy "finance_patrimoine_snap_delete_own" on public.finance_patrimoine_snapshots for delete using (auth.uid() = user_id);
drop trigger if exists set_finance_patrimoine_snap_updated_at on public.finance_patrimoine_snapshots;
create trigger set_finance_patrimoine_snap_updated_at before update on public.finance_patrimoine_snapshots
  for each row execute function public.set_updated_at();

-- ───────────────────────────────────────────────────────────────────────────
-- FINANCE_PATRIMOINE_DAILY_SNAPSHOTS — snapshots quotidiens (ring 365j)
-- ───────────────────────────────────────────────────────────────────────────
create table if not exists public.finance_patrimoine_daily_snapshots (
  user_id     uuid        not null references auth.users(id) on delete cascade,
  day         date        not null,
  net_worth   numeric     default 0,
  created_at  timestamptz default now(),
  updated_at  timestamptz default now(),
  primary key (user_id, day)
);
create index if not exists finance_patrimoine_daily_user_id_idx on public.finance_patrimoine_daily_snapshots(user_id);
alter table public.finance_patrimoine_daily_snapshots enable row level security;
drop policy if exists "finance_patrimoine_daily_select_own" on public.finance_patrimoine_daily_snapshots;
create policy "finance_patrimoine_daily_select_own" on public.finance_patrimoine_daily_snapshots for select using (auth.uid() = user_id);
drop policy if exists "finance_patrimoine_daily_insert_own" on public.finance_patrimoine_daily_snapshots;
create policy "finance_patrimoine_daily_insert_own" on public.finance_patrimoine_daily_snapshots for insert with check (auth.uid() = user_id);
drop policy if exists "finance_patrimoine_daily_update_own" on public.finance_patrimoine_daily_snapshots;
create policy "finance_patrimoine_daily_update_own" on public.finance_patrimoine_daily_snapshots for update using (auth.uid() = user_id);
drop policy if exists "finance_patrimoine_daily_delete_own" on public.finance_patrimoine_daily_snapshots;
create policy "finance_patrimoine_daily_delete_own" on public.finance_patrimoine_daily_snapshots for delete using (auth.uid() = user_id);
drop trigger if exists set_finance_patrimoine_daily_updated_at on public.finance_patrimoine_daily_snapshots;
create trigger set_finance_patrimoine_daily_updated_at before update on public.finance_patrimoine_daily_snapshots
  for each row execute function public.set_updated_at();

-- ───────────────────────────────────────────────────────────────────────────
-- SINGLETONS FINANCE → dans user_profiles (même pattern que notifs/badges)
-- ───────────────────────────────────────────────────────────────────────────
alter table public.user_profiles
  add column if not exists finance_budget_limit integer,
  add column if not exists finance_cat_budgets  jsonb default '{}'::jsonb,
  add column if not exists finance_ca_mensuel   text   default '',
  add column if not exists finance_targets      jsonb default '{"realestate":20,"stock":40,"crypto":25,"commodity":5,"other":10}'::jsonb;

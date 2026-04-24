-- ============================================================================
-- Migration 0009 — Finance Core (6 tables)
-- ============================================================================
-- 6 collections de base du module Finance :
--   - finance_accounts       (comptes bancaires / liquidités)
--   - finance_assets         (patrimoine : crypto, actions, immo, etc.)
--   - finance_subs           (abonnements récurrents)
--   - finance_charges        (charges fixes non-subs : URSSAF, CFE, etc.)
--   - finance_revenus        (sources de revenus)
--   - finance_transactions   (transactions bancaires saisies/importées)
--
-- Design :
--   - `id` en text pour compat avec les IDs numériques (Date.now()) ET string
--     (ex. charges predefinies 'urssaf', 'cfe')
--   - Tous les montants sont numeric (pas float pour éviter l'arrondi IEEE754)
--   - `date` des transactions reste en text (format "DD/MM/YYYY" ou "Aujourd'hui")
--     — converti côté client au rendu. Pas de parsing SQL nécessaire.
--
-- Prérequis : 0001 appliqué.
-- Idempotent.
-- ============================================================================

-- ───────────────────────────────────────────────────────────────────────────
-- FINANCE_ACCOUNTS — liquidités
-- ───────────────────────────────────────────────────────────────────────────
create table if not exists public.finance_accounts (
  id          text        primary key,
  user_id     uuid        not null references auth.users(id) on delete cascade,

  name        text        not null default '',
  balance     numeric     default 0,
  type        text        default '',
  color       text        default '',

  created_at  timestamptz default now(),
  updated_at  timestamptz default now()
);
create index if not exists finance_accounts_user_id_idx on public.finance_accounts(user_id);
alter table public.finance_accounts enable row level security;
drop policy if exists "finance_accounts_select_own" on public.finance_accounts;
create policy "finance_accounts_select_own" on public.finance_accounts for select using (auth.uid() = user_id);
drop policy if exists "finance_accounts_insert_own" on public.finance_accounts;
create policy "finance_accounts_insert_own" on public.finance_accounts for insert with check (auth.uid() = user_id);
drop policy if exists "finance_accounts_update_own" on public.finance_accounts;
create policy "finance_accounts_update_own" on public.finance_accounts for update using (auth.uid() = user_id);
drop policy if exists "finance_accounts_delete_own" on public.finance_accounts;
create policy "finance_accounts_delete_own" on public.finance_accounts for delete using (auth.uid() = user_id);
drop trigger if exists set_finance_accounts_updated_at on public.finance_accounts;
create trigger set_finance_accounts_updated_at before update on public.finance_accounts
  for each row execute function public.set_updated_at();

-- ───────────────────────────────────────────────────────────────────────────
-- FINANCE_ASSETS — patrimoine
-- ───────────────────────────────────────────────────────────────────────────
create table if not exists public.finance_assets (
  id          text        primary key,
  user_id     uuid        not null references auth.users(id) on delete cascade,

  name        text        not null default '',
  short       text        default '',
  qty         numeric     default 0,
  price       numeric     default 0,
  avg_price   numeric,
  type        text        default 'other',  -- crypto|stock|realestate|commodity|other
  api_id      text,
  platform    text        default '',

  created_at  timestamptz default now(),
  updated_at  timestamptz default now()
);
create index if not exists finance_assets_user_id_idx on public.finance_assets(user_id);
alter table public.finance_assets enable row level security;
drop policy if exists "finance_assets_select_own" on public.finance_assets;
create policy "finance_assets_select_own" on public.finance_assets for select using (auth.uid() = user_id);
drop policy if exists "finance_assets_insert_own" on public.finance_assets;
create policy "finance_assets_insert_own" on public.finance_assets for insert with check (auth.uid() = user_id);
drop policy if exists "finance_assets_update_own" on public.finance_assets;
create policy "finance_assets_update_own" on public.finance_assets for update using (auth.uid() = user_id);
drop policy if exists "finance_assets_delete_own" on public.finance_assets;
create policy "finance_assets_delete_own" on public.finance_assets for delete using (auth.uid() = user_id);
drop trigger if exists set_finance_assets_updated_at on public.finance_assets;
create trigger set_finance_assets_updated_at before update on public.finance_assets
  for each row execute function public.set_updated_at();

-- ───────────────────────────────────────────────────────────────────────────
-- FINANCE_SUBS — abonnements récurrents
-- ───────────────────────────────────────────────────────────────────────────
create table if not exists public.finance_subs (
  id          text        primary key,
  user_id     uuid        not null references auth.users(id) on delete cascade,

  name        text        not null default '',
  cost        numeric     default 0,
  freq        text        default 'monthly',  -- monthly|annual|weekly
  type        text        default 'Fixe',     -- Fixe|Plaisir|Pro
  recurring   boolean     default false,
  added_at    bigint,                          -- timestamp ms (Date.now())

  created_at  timestamptz default now(),
  updated_at  timestamptz default now()
);
create index if not exists finance_subs_user_id_idx on public.finance_subs(user_id);
alter table public.finance_subs enable row level security;
drop policy if exists "finance_subs_select_own" on public.finance_subs;
create policy "finance_subs_select_own" on public.finance_subs for select using (auth.uid() = user_id);
drop policy if exists "finance_subs_insert_own" on public.finance_subs;
create policy "finance_subs_insert_own" on public.finance_subs for insert with check (auth.uid() = user_id);
drop policy if exists "finance_subs_update_own" on public.finance_subs;
create policy "finance_subs_update_own" on public.finance_subs for update using (auth.uid() = user_id);
drop policy if exists "finance_subs_delete_own" on public.finance_subs;
create policy "finance_subs_delete_own" on public.finance_subs for delete using (auth.uid() = user_id);
drop trigger if exists set_finance_subs_updated_at on public.finance_subs;
create trigger set_finance_subs_updated_at before update on public.finance_subs
  for each row execute function public.set_updated_at();

-- ───────────────────────────────────────────────────────────────────────────
-- FINANCE_CHARGES — charges fiscales / sociales
-- ───────────────────────────────────────────────────────────────────────────
create table if not exists public.finance_charges (
  id          text        primary key,
  user_id     uuid        not null references auth.users(id) on delete cascade,

  label       text        not null default '',
  amount      numeric     default 0,
  freq        text        default 'monthly',
  rate        numeric,                          -- nullable (null si charge fixe sans taux × CA)

  created_at  timestamptz default now(),
  updated_at  timestamptz default now()
);
create index if not exists finance_charges_user_id_idx on public.finance_charges(user_id);
alter table public.finance_charges enable row level security;
drop policy if exists "finance_charges_select_own" on public.finance_charges;
create policy "finance_charges_select_own" on public.finance_charges for select using (auth.uid() = user_id);
drop policy if exists "finance_charges_insert_own" on public.finance_charges;
create policy "finance_charges_insert_own" on public.finance_charges for insert with check (auth.uid() = user_id);
drop policy if exists "finance_charges_update_own" on public.finance_charges;
create policy "finance_charges_update_own" on public.finance_charges for update using (auth.uid() = user_id);
drop policy if exists "finance_charges_delete_own" on public.finance_charges;
create policy "finance_charges_delete_own" on public.finance_charges for delete using (auth.uid() = user_id);
drop trigger if exists set_finance_charges_updated_at on public.finance_charges;
create trigger set_finance_charges_updated_at before update on public.finance_charges
  for each row execute function public.set_updated_at();

-- ───────────────────────────────────────────────────────────────────────────
-- FINANCE_REVENUS — sources de revenus (avec bridge Career via source_deal_id)
-- ───────────────────────────────────────────────────────────────────────────
create table if not exists public.finance_revenus (
  id              text        primary key,
  user_id         uuid        not null references auth.users(id) on delete cascade,

  name            text        not null default '',
  amount          numeric     default 0,
  freq            text        default 'monthly',
  cat             text        default 'autre',  -- salaire|prime|complementaire|passif|autre
  source_deal_id  text,                           -- bridge Career : empêche doublons d'archive
  added_at        bigint,                         -- timestamp ms

  created_at      timestamptz default now(),
  updated_at      timestamptz default now()
);
create index if not exists finance_revenus_user_id_idx on public.finance_revenus(user_id);
-- Recherche du bridge Career : "est-ce que ce deal est déjà synchronisé ?"
create index if not exists finance_revenus_source_deal_idx
  on public.finance_revenus(user_id, source_deal_id) where source_deal_id is not null;
alter table public.finance_revenus enable row level security;
drop policy if exists "finance_revenus_select_own" on public.finance_revenus;
create policy "finance_revenus_select_own" on public.finance_revenus for select using (auth.uid() = user_id);
drop policy if exists "finance_revenus_insert_own" on public.finance_revenus;
create policy "finance_revenus_insert_own" on public.finance_revenus for insert with check (auth.uid() = user_id);
drop policy if exists "finance_revenus_update_own" on public.finance_revenus;
create policy "finance_revenus_update_own" on public.finance_revenus for update using (auth.uid() = user_id);
drop policy if exists "finance_revenus_delete_own" on public.finance_revenus;
create policy "finance_revenus_delete_own" on public.finance_revenus for delete using (auth.uid() = user_id);
drop trigger if exists set_finance_revenus_updated_at on public.finance_revenus;
create trigger set_finance_revenus_updated_at before update on public.finance_revenus
  for each row execute function public.set_updated_at();

-- ───────────────────────────────────────────────────────────────────────────
-- FINANCE_TRANSACTIONS — transactions bancaires
-- ───────────────────────────────────────────────────────────────────────────
create table if not exists public.finance_transactions (
  id          text        primary key,
  user_id     uuid        not null references auth.users(id) on delete cascade,

  name        text        not null default '',
  tx_date     text        default '',          -- "DD/MM/YYYY" ou "Aujourd'hui"/"Hier" (format client)
  amount      numeric     default 0,
  category    text        default 'other_in',
  account_id  text,                             -- FK souple vers finance_accounts (ou null)
  auto        boolean     default false,

  created_at  timestamptz default now(),
  updated_at  timestamptz default now()
);
create index if not exists finance_transactions_user_id_idx on public.finance_transactions(user_id);
alter table public.finance_transactions enable row level security;
drop policy if exists "finance_transactions_select_own" on public.finance_transactions;
create policy "finance_transactions_select_own" on public.finance_transactions for select using (auth.uid() = user_id);
drop policy if exists "finance_transactions_insert_own" on public.finance_transactions;
create policy "finance_transactions_insert_own" on public.finance_transactions for insert with check (auth.uid() = user_id);
drop policy if exists "finance_transactions_update_own" on public.finance_transactions;
create policy "finance_transactions_update_own" on public.finance_transactions for update using (auth.uid() = user_id);
drop policy if exists "finance_transactions_delete_own" on public.finance_transactions;
create policy "finance_transactions_delete_own" on public.finance_transactions for delete using (auth.uid() = user_id);
drop trigger if exists set_finance_transactions_updated_at on public.finance_transactions;
create trigger set_finance_transactions_updated_at before update on public.finance_transactions
  for each row execute function public.set_updated_at();

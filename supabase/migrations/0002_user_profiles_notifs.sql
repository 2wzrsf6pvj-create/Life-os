-- ============================================================================
-- Migration 0002 — user_profiles : state des notifications du Header
-- ============================================================================
-- Ajoute deux colonnes JSONB pour tracker les notifs lues / dismissées par user.
--
-- Stockage : tableau de strings (IDs de notifs, ex: ["maint_3", "sub_Netflix"]).
-- Les notifs elles-mêmes sont générées dynamiquement par le Header à partir des
-- autres modules (logistics, software, network, calendar) — on ne stocke QUE
-- l'état "cette notif a été vue/supprimée" puisque les IDs restent stables.
--
-- Prérequis : migration 0001 appliquée.
-- Idempotent : ADD COLUMN IF NOT EXISTS.
-- Policies existantes (select/insert/update own) couvrent déjà ces colonnes.
-- ============================================================================

alter table public.user_profiles
  add column if not exists notifs_read      jsonb default '[]'::jsonb,
  add column if not exists notifs_dismissed jsonb default '[]'::jsonb;

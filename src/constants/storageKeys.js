/**
 * Clés localStorage centralisées.
 * Toute modification de version ici se propage automatiquement à tous les consommateurs.
 * Ne jamais écrire de string localStorage en dur dans les composants — toujours passer par ce fichier.
 */
export const STORAGE_KEYS = {
  // ── Modules non-finance ───────────────────────────────────────────────────
  GOALS:          'life_os_goals_v7',
  HABITS:         'life_os_habits_v5',
  HABIT_HISTORY:  'life_os_habit_history',
  JOURNAL:        'life_os_journal_v1',
  REVIEW:         'life_os_review_v1',

  // ── Finance — données live ────────────────────────────────────────────────
  ACCOUNTS:       'life_os_accounts_v20',
  ASSETS:         'life_os_assets_v21',
  SUBS:           'life_os_subs_v20',
  CHARGES:        'life_os_charges_v1',
  REVENUS:        'life_os_revenus_v1',
  CA_MENSUEL:     'life_os_ca_mensuel',

  // ── Finance — transactions ────────────────────────────────────────────────
  TRANSACTIONS:             'life_os_transactions_v1',
  TRANSACTIONS_PATRIMOINE:  'life_os_asset_transactions_v1',

  // ── Finance — budget ─────────────────────────────────────────────────────
  BUDGET_LIMIT:   'life_os_budget_limit_v1',
  CAT_BUDGETS:    'life_os_cat_budgets_v1',

  // ── Finance — historiques mensuels (snapshots automatiques) ──────────────
  SUBS_HISTORY:     'life_os_subs_history_v1',
  CHARGES_HISTORY:  'life_os_charges_history_v1',
  REVENUS_HISTORY:  'life_os_revenus_history_v1',

  // ── Finance — patrimoine ──────────────────────────────────────────────────
  SNAPSHOTS:      'life_os_patrimoine_snapshots',
  DAILY_SNAP:     'life_os_patrimoine_daily_snapshots',
  TARGETS:        'life_os_patrimoine_targets_v1',

  // ── UI persistée ─────────────────────────────────────────────────────────
  CHARGES_COLLAPSED:      'life_os_charges_collapsed',
  ONBOARDING:             'life_os_onboarding_v1',
  PATRIMOINE_VIEW_MODE:   'life_os_patrimoine_viewmode',
  // Masque les soldes/montants dans l'UI Finance (mode incognito)
  FINANCE_HIDE_BALANCES:  'life_os_finance_hide_balances',

  // ── Sync interne ──────────────────────────────────────────────────────────
  // Timestamp du dernier sync CoinGecko/Yahoo — contrôle le cooldown au montage
  LAST_SYNC:              'life_os_patrimoine_last_sync_ts',
  // Flag "abonnements récurrents déjà générés pour ce mois" (préfixe + YYYY-MM)
  RECURRING_GENERATED:    'life_os_recurring_generated_',
};
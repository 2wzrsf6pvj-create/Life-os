/**
 * Finance — sync configs Supabase.
 *
 * 10 stores au total :
 *   Collections (6) :
 *     - accounts, assets, subs, charges, revenus, transactions
 *     - asset_transactions
 *   Tables keyed (3) :
 *     - monthlyTotals (consolidation subs/charges/revenus par mois)
 *     - patrimoineSnapshots (mensuel)
 *     - patrimoineDailySnapshots (quotidien)
 *
 * Les 4 singletons (budget_limit, cat_budgets, ca_mensuel, targets) sont
 * synchronisés via AppContext → user_profiles. Pas ici.
 *
 * Pattern général : toutes les collections utilisent full-state sync
 * (upsert + delete des IDs/clés disparus).
 */

import { supabase } from './supabase';

// ─── Helpers de mapping id <-> text ─────────────────────────────────────────
const idToText = (id) => String(id);
const textToId = (id) => (isFinite(id) && String(Number(id)) === id ? Number(id) : id);

// ═══════════════════════════════════════════════════════════════════════════
// COLLECTIONS
// ═══════════════════════════════════════════════════════════════════════════

// ─── ACCOUNTS ─────────────────────────────────────────────────────────────
const accountToRow = (a, userId) => ({
  id:      idToText(a.id),
  user_id: userId,
  name:    a.name || '',
  balance: Number(a.balance) || 0,
  type:    a.type || '',
  color:   a.color || '',
});
const accountFromRow = (r) => ({
  id: textToId(r.id), name: r.name, balance: Number(r.balance) || 0,
  type: r.type, color: r.color,
});
export const accountsSync = buildCollectionSync('finance_accounts', accountToRow, accountFromRow);

// ─── ASSETS ───────────────────────────────────────────────────────────────
const assetToRow = (a, userId) => ({
  id:         idToText(a.id),
  user_id:    userId,
  name:       a.name || '',
  short:      a.short || '',
  qty:        Number(a.qty) || 0,
  price:      Number(a.price) || 0,
  avg_price:  a.avgPrice == null ? null : Number(a.avgPrice),
  type:       a.type || 'other',
  api_id:     a.apiId || null,
  platform:   a.platform || '',
});
const assetFromRow = (r) => ({
  id: textToId(r.id), name: r.name, short: r.short,
  qty: Number(r.qty) || 0, price: Number(r.price) || 0,
  avgPrice: r.avg_price == null ? undefined : Number(r.avg_price),
  type: r.type || 'other', apiId: r.api_id || null, platform: r.platform || '',
});
export const assetsSync = buildCollectionSync('finance_assets', assetToRow, assetFromRow);

// ─── SUBS ─────────────────────────────────────────────────────────────────
const subToRow = (s, userId) => ({
  id:         idToText(s.id),
  user_id:    userId,
  name:       s.name || '',
  cost:       Number(s.cost) || 0,
  freq:       s.freq || 'monthly',
  type:       s.type || 'Fixe',
  recurring:  !!s.recurring,
  added_at:   s.addedAt || null,
});
const subFromRow = (r) => ({
  id: textToId(r.id), name: r.name, cost: Number(r.cost) || 0,
  freq: r.freq, type: r.type, recurring: !!r.recurring,
  addedAt: r.added_at || undefined,
});
export const subsSync = buildCollectionSync('finance_subs', subToRow, subFromRow);

// ─── CHARGES ──────────────────────────────────────────────────────────────
const chargeToRow = (c, userId) => ({
  id:       idToText(c.id),
  user_id:  userId,
  label:    c.label || '',
  amount:   Number(c.amount) || 0,
  freq:     c.freq || 'monthly',
  rate:     c.rate == null ? null : Number(c.rate),
});
const chargeFromRow = (r) => ({
  id: textToId(r.id), label: r.label, amount: Number(r.amount) || 0,
  freq: r.freq, rate: r.rate == null ? null : Number(r.rate),
});
export const chargesSync = buildCollectionSync('finance_charges', chargeToRow, chargeFromRow);

// ─── REVENUS ──────────────────────────────────────────────────────────────
const revenuToRow = (r, userId) => ({
  id:              idToText(r.id),
  user_id:         userId,
  name:            r.name || '',
  amount:          Number(r.amount) || 0,
  freq:            r.freq || 'monthly',
  cat:             r.cat || 'autre',
  source_deal_id:  r.sourceDealId ? idToText(r.sourceDealId) : null,
  added_at:        r.addedAt || null,
});
const revenuFromRow = (r) => ({
  id: textToId(r.id), name: r.name, amount: Number(r.amount) || 0,
  freq: r.freq, cat: r.cat,
  sourceDealId: r.source_deal_id ? textToId(r.source_deal_id) : undefined,
  addedAt: r.added_at || undefined,
});
export const revenusSync = buildCollectionSync('finance_revenus', revenuToRow, revenuFromRow);

// ─── TRANSACTIONS ─────────────────────────────────────────────────────────
const txToRow = (t, userId) => ({
  id:         idToText(t.id),
  user_id:    userId,
  name:       t.name || '',
  tx_date:    t.date || '',
  amount:     Number(t.amount) || 0,
  category:   t.category || 'other_in',
  account_id: t.accountId ? idToText(t.accountId) : null,
  auto:       !!t.auto,
});
const txFromRow = (r) => ({
  id: textToId(r.id), name: r.name, date: r.tx_date || '',
  amount: Number(r.amount) || 0, category: r.category,
  accountId: r.account_id ? textToId(r.account_id) : null,
  auto: !!r.auto,
});
export const transactionsSync = buildCollectionSync('finance_transactions', txToRow, txFromRow);

// ─── ASSET_TRANSACTIONS ───────────────────────────────────────────────────
const assetTxToRow = (t, userId) => ({
  id:          idToText(t.id),
  user_id:     userId,
  asset_name:  t.assetName || '',
  asset_short: t.assetShort || '',
  tx_type:     t.type || 'buy',
  tx_date:     t.date || '',
  qty:         Number(t.qty) || 0,
  price:       Number(t.price) || 0,
  total:       Number(t.total) || 0,
  platform:    t.platform || '',
});
const assetTxFromRow = (r) => ({
  id: textToId(r.id), assetName: r.asset_name, assetShort: r.asset_short,
  type: r.tx_type, date: r.tx_date || '',
  qty: Number(r.qty) || 0, price: Number(r.price) || 0,
  total: Number(r.total) || 0, platform: r.platform || '',
});
export const assetTransactionsSync = buildCollectionSync(
  'finance_asset_transactions', assetTxToRow, assetTxFromRow
);

// ═══════════════════════════════════════════════════════════════════════════
// FACTORY pour les collections (DRY)
// ═══════════════════════════════════════════════════════════════════════════
function buildCollectionSync(tableName, toRow, fromRow) {
  return {
    async pull(userId) {
      const { data, error } = await supabase
        .from(tableName).select('*').eq('user_id', userId);
      if (error) return { data: null, error };
      return { data: (data || []).map(fromRow), error: null };
    },

    async push(userId, list) {
      const items = Array.isArray(list) ? list : [];

      const { data: existing, error: selErr } = await supabase
        .from(tableName).select('id').eq('user_id', userId);
      if (selErr) return { error: selErr };
      const existingIds = new Set((existing || []).map(r => r.id));
      const currentIds  = new Set(items.map(x => idToText(x.id)));

      const toDelete = [...existingIds].filter(id => !currentIds.has(id));
      if (toDelete.length > 0) {
        const { error } = await supabase.from(tableName).delete()
          .eq('user_id', userId).in('id', toDelete);
        if (error) return { error };
      }

      if (items.length > 0) {
        const { error } = await supabase.from(tableName)
          .upsert(items.map(x => toRow(x, userId)), { onConflict: 'id' });
        if (error) return { error };
      }
      return { error: null };
    },

    isEmpty: (v) => !Array.isArray(v) || v.length === 0,
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// MONTHLY TOTALS — 3 maps (subs/charges/revenus) → 1 table consolidée
// ═══════════════════════════════════════════════════════════════════════════
// La sync prend un type ('subs'|'charges'|'revenus') et manipule UNIQUEMENT sa
// colonne. Les 3 syncs coexistent sans se marcher dessus :
//   - pull : lit toute la table, renvoie uniquement la colonne demandée
//   - push : upsert (user_id, month) avec SEULEMENT sa colonne remplie
//   - delete : passe les colonnes à null (pas delete row) car 2 autres histos
//              peuvent encore y référer
function buildMonthlyTotalsSync(columnKey) {
  return {
    async pull(userId) {
      const { data, error } = await supabase
        .from('finance_monthly_totals')
        .select(`month, ${columnKey}`)
        .eq('user_id', userId);
      if (error) return { data: null, error };
      const map = {};
      for (const r of (data || [])) {
        if (r[columnKey] != null) map[r.month] = Number(r[columnKey]);
      }
      return { data: map, error: null };
    },

    async push(userId, history) {
      const map = history && typeof history === 'object' ? history : {};
      const currentMonths = new Set(Object.keys(map));

      // Lit les mois existants pour cette colonne
      const { data: existing, error: selErr } = await supabase
        .from('finance_monthly_totals')
        .select(`month, ${columnKey}`)
        .eq('user_id', userId)
        .not(columnKey, 'is', null);
      if (selErr) return { error: selErr };

      const toNull = (existing || [])
        .map(r => r.month)
        .filter(m => !currentMonths.has(m));

      // Met à null les mois disparus (ne supprime pas la row : autres colonnes
      // peuvent être non-null pour les autres histos)
      if (toNull.length > 0) {
        const { error } = await supabase
          .from('finance_monthly_totals')
          .update({ [columnKey]: null })
          .eq('user_id', userId)
          .in('month', toNull);
        if (error) return { error };
      }

      // Upsert les mois présents
      const rows = Object.entries(map).map(([month, value]) => ({
        user_id: userId, month, [columnKey]: Number(value) || 0,
      }));
      if (rows.length > 0) {
        const { error } = await supabase
          .from('finance_monthly_totals')
          .upsert(rows, { onConflict: 'user_id,month' });
        if (error) return { error };
      }
      return { error: null };
    },

    isEmpty: (v) => !v || typeof v !== 'object' || Object.keys(v).length === 0,
  };
}

export const subsHistorySync    = buildMonthlyTotalsSync('subs_total');
export const chargesHistorySync = buildMonthlyTotalsSync('charges_total');
export const revenusHistorySync = buildMonthlyTotalsSync('revenus_total');

// ═══════════════════════════════════════════════════════════════════════════
// PATRIMOINE SNAPSHOTS (mensuels + quotidiens)
// Client stocke :
//   monthly = Array<{m, v}>
//   daily   = Array<{d, v}>
// ═══════════════════════════════════════════════════════════════════════════
export const patrimoineSnapshotsSync = {
  async pull(userId) {
    const { data, error } = await supabase
      .from('finance_patrimoine_snapshots')
      .select('month, net_worth')
      .eq('user_id', userId);
    if (error) return { data: null, error };
    const arr = (data || []).map(r => ({ m: r.month, v: Number(r.net_worth) || 0 }));
    arr.sort((a, b) => a.m.localeCompare(b.m));
    return { data: arr, error: null };
  },

  async push(userId, snapshots) {
    const list = Array.isArray(snapshots) ? snapshots : [];

    const { data: existing, error: selErr } = await supabase
      .from('finance_patrimoine_snapshots').select('month').eq('user_id', userId);
    if (selErr) return { error: selErr };
    const existingMonths = new Set((existing || []).map(r => r.month));
    const currentMonths  = new Set(list.map(s => s.m));

    const toDelete = [...existingMonths].filter(m => !currentMonths.has(m));
    if (toDelete.length > 0) {
      const { error } = await supabase.from('finance_patrimoine_snapshots').delete()
        .eq('user_id', userId).in('month', toDelete);
      if (error) return { error };
    }

    if (list.length > 0) {
      const rows = list.map(s => ({
        user_id: userId, month: s.m, net_worth: Number(s.v) || 0,
      }));
      const { error } = await supabase.from('finance_patrimoine_snapshots')
        .upsert(rows, { onConflict: 'user_id,month' });
      if (error) return { error };
    }
    return { error: null };
  },

  isEmpty: (v) => !Array.isArray(v) || v.length === 0,
};

export const patrimoineDailySnapshotsSync = {
  async pull(userId) {
    const { data, error } = await supabase
      .from('finance_patrimoine_daily_snapshots')
      .select('day, net_worth')
      .eq('user_id', userId);
    if (error) return { data: null, error };
    const arr = (data || []).map(r => ({ d: r.day, v: Number(r.net_worth) || 0 }));
    arr.sort((a, b) => a.d.localeCompare(b.d));
    return { data: arr, error: null };
  },

  async push(userId, snapshots) {
    const list = Array.isArray(snapshots) ? snapshots : [];

    const { data: existing, error: selErr } = await supabase
      .from('finance_patrimoine_daily_snapshots').select('day').eq('user_id', userId);
    if (selErr) return { error: selErr };
    const existingDays = new Set((existing || []).map(r => r.day));
    const currentDays  = new Set(list.map(s => s.d));

    const toDelete = [...existingDays].filter(d => !currentDays.has(d));
    if (toDelete.length > 0) {
      const { error } = await supabase.from('finance_patrimoine_daily_snapshots').delete()
        .eq('user_id', userId).in('day', toDelete);
      if (error) return { error };
    }

    if (list.length > 0) {
      const rows = list.map(s => ({
        user_id: userId, day: s.d, net_worth: Number(s.v) || 0,
      }));
      const { error } = await supabase.from('finance_patrimoine_daily_snapshots')
        .upsert(rows, { onConflict: 'user_id,day' });
      if (error) return { error };
    }
    return { error: null };
  },

  isEmpty: (v) => !Array.isArray(v) || v.length === 0,
};

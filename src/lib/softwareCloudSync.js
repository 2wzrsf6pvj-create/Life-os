/**
 * Software (Logiciels & Apps) — sync config Supabase.
 *
 * Mapping client ↔ row :
 *   - `hasSub` → `has_sub`
 *   - `subCost` → `sub_cost`
 *   - `subExpiry` → `sub_expiry`  (nullable date)
 *   - `billingCycle` → `billing_cycle`
 *   - `licenseKey` / `licenseExpiry` → `license_key` / `license_expiry`
 *   - `priceHistory[]` → `price_history` (JSONB array)
 *
 * Les dates optionnelles vides côté client deviennent `null` côté Postgres
 * pour ne pas casser le type DATE.
 */

import { supabase } from './supabase';

const emptyToNull = (v) => (v && String(v).trim()) || null;

const toRow = (a, userId) => ({
  id:             String(a.id),
  user_id:        userId,
  name:           a.name  || '',
  role:           a.role  || '',
  url:            a.url   || '',
  category:       a.category || '',
  icon:           a.icon || '',
  color:          a.color || '',
  status:         a.status || 'actif',
  notes:          a.notes || '',
  tags:           Array.isArray(a.tags) ? a.tags : [],

  has_sub:        !!a.hasSub,
  sub_cost:       a.subCost != null ? String(a.subCost) : '',
  billing_cycle:  a.billingCycle || 'monthly',
  sub_expiry:     emptyToNull(a.subExpiry),
  license_key:    a.licenseKey || null,
  license_expiry: emptyToNull(a.licenseExpiry),

  price_history:  Array.isArray(a.priceHistory) ? a.priceHistory : [],
});

const fromRow = (row) => ({
  id:             isFinite(row.id) && String(Number(row.id)) === row.id ? Number(row.id) : row.id,
  name:           row.name || '',
  role:           row.role || '',
  url:            row.url || '',
  category:       row.category || '',
  icon:           row.icon || '',
  color:          row.color || '',
  status:         row.status || 'actif',
  notes:          row.notes || '',
  tags:           Array.isArray(row.tags) ? row.tags : [],

  hasSub:         !!row.has_sub,
  subCost:        row.sub_cost || '',
  billingCycle:   row.billing_cycle || 'monthly',
  subExpiry:      row.sub_expiry || '',
  licenseKey:     row.license_key || '',
  licenseExpiry:  row.license_expiry || '',

  priceHistory:   Array.isArray(row.price_history) ? row.price_history : [],
});

export const softwareSync = {
  async pull(userId) {
    const { data, error } = await supabase
      .from('apps').select('*').eq('user_id', userId);
    if (error) return { data: null, error };
    return { data: (data || []).map(fromRow), error: null };
  },

  async push(userId, apps) {
    const list = Array.isArray(apps) ? apps : [];

    const { data: existing, error: selErr } = await supabase
      .from('apps').select('id').eq('user_id', userId);
    if (selErr) return { error: selErr };
    const existingIds = new Set((existing || []).map(r => r.id));
    const currentIds  = new Set(list.map(a => String(a.id)));

    const toDelete = [...existingIds].filter(id => !currentIds.has(id));
    if (toDelete.length > 0) {
      const { error } = await supabase.from('apps').delete()
        .eq('user_id', userId).in('id', toDelete);
      if (error) return { error };
    }

    if (list.length > 0) {
      const { error } = await supabase.from('apps')
        .upsert(list.map(a => toRow(a, userId)), { onConflict: 'id' });
      if (error) return { error };
    }
    return { error: null };
  },

  isEmpty: (v) => !Array.isArray(v) || v.length === 0,
};

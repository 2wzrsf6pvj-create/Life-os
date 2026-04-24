/**
 * Tools (Sites & Créateurs) — sync config Supabase.
 *
 * Mapping client ↔ row :
 *   - `desc` côté client → `description` côté Postgres (mot réservé)
 *   - `isPinned` → `is_pinned`
 *   - `id` = timestamp Date.now() côté client, stocké en text pour homogénéité
 *     (même choix que goals/habits)
 */

import { supabase } from './supabase';

const toRow = (t, userId) => ({
  id:          String(t.id),
  user_id:     userId,
  name:        t.name || '',
  url:         t.url  || '',
  category:    t.category || '',
  icon:        t.icon || '⚡',
  description: t.desc || '',
  tags:        Array.isArray(t.tags) ? t.tags : [],
  is_pinned:   !!t.isPinned,
});

const fromRow = (row) => ({
  id:       isFinite(row.id) && String(Number(row.id)) === row.id ? Number(row.id) : row.id,
  name:     row.name || '',
  url:      row.url  || '',
  category: row.category || '',
  icon:     row.icon || '⚡',
  desc:     row.description || '',
  tags:     Array.isArray(row.tags) ? row.tags : [],
  isPinned: !!row.is_pinned,
});

export const toolsSync = {
  async pull(userId) {
    const { data, error } = await supabase
      .from('tools').select('*').eq('user_id', userId);
    if (error) return { data: null, error };
    return { data: (data || []).map(fromRow), error: null };
  },

  async push(userId, tools) {
    const list = Array.isArray(tools) ? tools : [];

    const { data: existing, error: selErr } = await supabase
      .from('tools').select('id').eq('user_id', userId);
    if (selErr) return { error: selErr };
    const existingIds = new Set((existing || []).map(r => r.id));
    const currentIds  = new Set(list.map(t => String(t.id)));

    const toDelete = [...existingIds].filter(id => !currentIds.has(id));
    if (toDelete.length > 0) {
      const { error } = await supabase.from('tools').delete()
        .eq('user_id', userId).in('id', toDelete);
      if (error) return { error };
    }

    if (list.length > 0) {
      const { error } = await supabase.from('tools')
        .upsert(list.map(t => toRow(t, userId)), { onConflict: 'id' });
      if (error) return { error };
    }
    return { error: null };
  },

  isEmpty: (v) => !Array.isArray(v) || v.length === 0,
};

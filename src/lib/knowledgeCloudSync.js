/**
 * Knowledge — sync configs Supabase.
 *
 * 2 stores (badges via AppContext → user_profiles.knowledge_badges) :
 *   - knowledgeDomainsSync  : collection de domaines (chapters en JSONB)
 *   - knowledgeActivitySync : Array<{date, xp}> ↔ rows (user_id, date, xp)
 *
 * Les sous-structures (chapters[], resources[], linkedHabitIds[], linkedBookIds[])
 * sont stockées telles quelles en JSONB — pas de transformation.
 */

import { supabase } from './supabase';

// ─── KNOWLEDGE_DOMAINS ─────────────────────────────────────────────────────
const domainToRow = (d, userId) => ({
  id:              String(d.id),
  user_id:         userId,
  title:           d.title || '',
  description:     d.description || '',
  icon:            d.icon  || '',
  color:           d.color || '',
  chapters:        Array.isArray(d.chapters) ? d.chapters : [],
  linked_book_ids: Array.isArray(d.linkedBookIds) ? d.linkedBookIds : [],
});

const domainFromRow = (row) => ({
  id:            isFinite(row.id) && String(Number(row.id)) === row.id ? Number(row.id) : row.id,
  title:         row.title || '',
  description:   row.description || '',
  icon:          row.icon || '',
  color:         row.color || '',
  chapters:      Array.isArray(row.chapters) ? row.chapters : [],
  linkedBookIds: Array.isArray(row.linked_book_ids) ? row.linked_book_ids : [],
});

export const knowledgeDomainsSync = {
  async pull(userId) {
    const { data, error } = await supabase
      .from('knowledge_domains').select('*').eq('user_id', userId);
    if (error) return { data: null, error };
    return { data: (data || []).map(domainFromRow), error: null };
  },

  async push(userId, domains) {
    const list = Array.isArray(domains) ? domains : [];

    const { data: existing, error: selErr } = await supabase
      .from('knowledge_domains').select('id').eq('user_id', userId);
    if (selErr) return { error: selErr };
    const existingIds = new Set((existing || []).map(r => r.id));
    const currentIds  = new Set(list.map(d => String(d.id)));

    const toDelete = [...existingIds].filter(id => !currentIds.has(id));
    if (toDelete.length > 0) {
      const { error } = await supabase.from('knowledge_domains').delete()
        .eq('user_id', userId).in('id', toDelete);
      if (error) return { error };
    }

    if (list.length > 0) {
      const { error } = await supabase.from('knowledge_domains')
        .upsert(list.map(d => domainToRow(d, userId)), { onConflict: 'id' });
      if (error) return { error };
    }
    return { error: null };
  },

  isEmpty: (v) => !Array.isArray(v) || v.length === 0,
};

// ─── KNOWLEDGE_ACTIVITY ────────────────────────────────────────────────────
export const knowledgeActivitySync = {
  async pull(userId) {
    const { data, error } = await supabase
      .from('knowledge_activity').select('*').eq('user_id', userId);
    if (error) return { data: null, error };
    const arr = (data || []).map(r => ({ date: r.date, xp: r.xp || 0 }));
    arr.sort((a, b) => a.date.localeCompare(b.date));
    return { data: arr, error: null };
  },

  async push(userId, activity) {
    const list = Array.isArray(activity) ? activity : [];

    const { data: existing, error: selErr } = await supabase
      .from('knowledge_activity').select('date').eq('user_id', userId);
    if (selErr) return { error: selErr };
    const existingDates = new Set((existing || []).map(r => r.date));
    const currentDates  = new Set(list.map(e => e.date));

    const toDelete = [...existingDates].filter(d => !currentDates.has(d));
    if (toDelete.length > 0) {
      const { error } = await supabase.from('knowledge_activity').delete()
        .eq('user_id', userId).in('date', toDelete);
      if (error) return { error };
    }

    if (list.length > 0) {
      const rows = list.map(e => ({ user_id: userId, date: e.date, xp: e.xp || 0 }));
      const { error } = await supabase.from('knowledge_activity')
        .upsert(rows, { onConflict: 'user_id,date' });
      if (error) return { error };
    }
    return { error: null };
  },

  isEmpty: (v) => !Array.isArray(v) || v.length === 0,
};

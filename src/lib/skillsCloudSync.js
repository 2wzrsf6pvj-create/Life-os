/**
 * Skills — sync configs Supabase.
 *
 * 2 stores indépendants (badges sont dans user_profiles, synced via AppContext) :
 *   - skillsSync            : collection de compétences
 *   - skillsXpHistorySync   : historique XP par date, Array<{date, xp}>
 *
 * Subtilité : `sub_skills` contient des facettes imbriquées avec `resources`
 * et `linkedHabitIds`. On ne transforme pas — on upsert le JSONB tel quel.
 */

import { supabase } from './supabase';

// ─── SKILLS ────────────────────────────────────────────────────────────────
const skillToRow = (s, userId) => ({
  id:         String(s.id),
  user_id:    userId,
  title:      s.title || '',
  icon:       s.icon  || '',
  color:      s.color || '',
  sub_skills: Array.isArray(s.subSkills) ? s.subSkills : [],
});

const skillFromRow = (row) => ({
  id:        isFinite(row.id) && String(Number(row.id)) === row.id ? Number(row.id) : row.id,
  title:     row.title || '',
  icon:      row.icon  || '',
  color:     row.color || '',
  subSkills: Array.isArray(row.sub_skills) ? row.sub_skills : [],
});

export const skillsSync = {
  async pull(userId) {
    const { data, error } = await supabase
      .from('skills').select('*').eq('user_id', userId);
    if (error) return { data: null, error };
    return { data: (data || []).map(skillFromRow), error: null };
  },

  async push(userId, skills) {
    const list = Array.isArray(skills) ? skills : [];

    const { data: existing, error: selErr } = await supabase
      .from('skills').select('id').eq('user_id', userId);
    if (selErr) return { error: selErr };
    const existingIds = new Set((existing || []).map(r => r.id));
    const currentIds  = new Set(list.map(s => String(s.id)));

    const toDelete = [...existingIds].filter(id => !currentIds.has(id));
    if (toDelete.length > 0) {
      const { error } = await supabase.from('skills').delete()
        .eq('user_id', userId).in('id', toDelete);
      if (error) return { error };
    }

    if (list.length > 0) {
      const { error } = await supabase.from('skills')
        .upsert(list.map(s => skillToRow(s, userId)), { onConflict: 'id' });
      if (error) return { error };
    }
    return { error: null };
  },

  isEmpty: (v) => !Array.isArray(v) || v.length === 0,
};

// ─── SKILLS_XP_HISTORY — Array<{date, xp}> ↔ rows(user_id, date, xp) ────────
export const skillsXpHistorySync = {
  async pull(userId) {
    const { data, error } = await supabase
      .from('skills_xp_history').select('*').eq('user_id', userId);
    if (error) return { data: null, error };
    // Client attend Array<{date, xp}> trié par date croissante
    const arr = (data || []).map(r => ({ date: r.date, xp: r.xp || 0 }));
    arr.sort((a, b) => a.date.localeCompare(b.date));
    return { data: arr, error: null };
  },

  async push(userId, history) {
    const list = Array.isArray(history) ? history : [];

    const { data: existing, error: selErr } = await supabase
      .from('skills_xp_history').select('date').eq('user_id', userId);
    if (selErr) return { error: selErr };
    const existingDates = new Set((existing || []).map(r => r.date));
    const currentDates  = new Set(list.map(e => e.date));

    const toDelete = [...existingDates].filter(d => !currentDates.has(d));
    if (toDelete.length > 0) {
      const { error } = await supabase.from('skills_xp_history').delete()
        .eq('user_id', userId).in('date', toDelete);
      if (error) return { error };
    }

    if (list.length > 0) {
      const rows = list.map(e => ({ user_id: userId, date: e.date, xp: e.xp || 0 }));
      const { error } = await supabase.from('skills_xp_history')
        .upsert(rows, { onConflict: 'user_id,date' });
      if (error) return { error };
    }
    return { error: null };
  },

  isEmpty: (v) => !Array.isArray(v) || v.length === 0,
};

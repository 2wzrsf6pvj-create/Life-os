/**
 * Calendar cloud sync — pull / push / delete vers Supabase.
 *
 * Contrat :
 *   - `events` côté client : objets avec les clés camelCase historiques
 *     (id, title, date, dateEnd, time, timeEnd, category, recurrence,
 *      reminder, note, _capitalBlockId, googleId).
 *   - Table Supabase : snake_case + `user_id`. Les fonctions ci-dessous font
 *     la traduction bidirectionnelle.
 *
 * Stratégie : sync full-state par user.
 *   - pull() → renvoie tous les events du user
 *   - push(events) → upsert l'ensemble + delete les IDs serveur absents du local
 *     (pour propager les suppressions)
 */

import { supabase } from './supabase';

// ─── Mapping client ↔ row ──────────────────────────────────────────────────
const toRow = (ev, userId) => ({
  id:               ev.id,
  user_id:          userId,
  title:            ev.title || '',
  date:             ev.date,
  date_end:         ev.dateEnd || null,
  event_time:       ev.time || null,
  event_time_end:   ev.timeEnd || null,
  category:         ev.category || 'perso',
  recurrence:       ev.recurrence || 'none',
  reminder:         !!ev.reminder,
  note:             ev.note || null,
  capital_block_id: ev._capitalBlockId || null,
  google_id:        ev.googleId || null,
});

const fromRow = (row) => ({
  id:               row.id,
  title:            row.title || '',
  date:             row.date,
  dateEnd:          row.date_end || undefined,
  time:             row.event_time || undefined,
  timeEnd:          row.event_time_end || undefined,
  category:         row.category || 'perso',
  recurrence:       row.recurrence || 'none',
  reminder:         !!row.reminder,
  note:             row.note || undefined,
  _capitalBlockId:  row.capital_block_id || undefined,
  googleId:         row.google_id || undefined,
  // _isGoogle recalculé côté client si googleId présent (pour cohérence avec
  // le flag hérité — le Calendar.jsx le set quand il push un event vers Google)
  _isGoogle:        !!row.google_id,
});

// ─── PULL ───────────────────────────────────────────────────────────────────
export const pullCalendarEvents = async (userId) => {
  if (!userId) return { events: [], error: new Error('missing userId') };
  const { data, error } = await supabase
    .from('calendar_events')
    .select('*')
    .eq('user_id', userId);
  if (error) return { events: [], error };
  return { events: (data || []).map(fromRow), error: null };
};

// ─── PUSH (full sync) ───────────────────────────────────────────────────────
// Upsert tous les events locaux et supprime ceux qui n'existent plus côté client.
// Ne pushe PAS les events virtuels (_isDeal, _isTask, _isGoogle sans googleId stable,
// _capitalBlockId sans edit) — ils sont générés ailleurs.
const isVirtual = (ev) => ev._isDeal || ev._isTask;

export const pushCalendarEvents = async (userId, events) => {
  if (!userId) return { error: new Error('missing userId') };

  const realEvents = (events || []).filter(ev => !isVirtual(ev) && ev.id);

  // 1. IDs actuellement en cloud
  const { data: existing, error: selectError } = await supabase
    .from('calendar_events')
    .select('id')
    .eq('user_id', userId);
  if (selectError) return { error: selectError };

  const existingIds = new Set((existing || []).map(r => r.id));
  const currentIds  = new Set(realEvents.map(e => e.id));

  // 2. Suppression des IDs disparus côté client
  const toDelete = [...existingIds].filter(id => !currentIds.has(id));
  if (toDelete.length > 0) {
    const { error: deleteError } = await supabase
      .from('calendar_events')
      .delete()
      .eq('user_id', userId)
      .in('id', toDelete);
    if (deleteError) return { error: deleteError };
  }

  // 3. Upsert du reste
  if (realEvents.length > 0) {
    const rows = realEvents.map(ev => toRow(ev, userId));
    const { error: upsertError } = await supabase
      .from('calendar_events')
      .upsert(rows, { onConflict: 'id' });
    if (upsertError) return { error: upsertError };
  }

  return { error: null };
};

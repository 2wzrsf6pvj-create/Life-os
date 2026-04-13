import React, { useState, useEffect, useRef, useCallback } from 'react';
import { X, Check, Trash2, Calendar, Clock, Tag, Repeat, Bell, CalendarRange, AlertCircle } from 'lucide-react';
import { CATEGORIES, RECURRENCES, EMPTY_EV, getCat } from './calendarHelpers';

// ── Couleurs top bar par catégorie (inline — non purgeable par Tailwind) ──────
const CAT_COLORS = {
  perso:      '#60A5FA',
  finance:    '#34D399',
  sante:      '#F87171',
  logistique: '#FBBF24',
  discipline: '#818CF8',
  mental:     '#A78BFA',
};

// ── Calcul durée entre deux heures HH:MM ─────────────────────────────────────
const getDuration = (start, end) => {
  if (!start || !end) return null;
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  const mins = (eh * 60 + em) - (sh * 60 + sm);
  if (mins <= 0) return null;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h${m > 0 ? String(m).padStart(2,'0') : ''}` : `${m}min`;
};

// ── Focus trap ────────────────────────────────────────────────────────────────
const FOCUSABLE = 'button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';

const CalendarEventModal = ({ ev, prefill, onSave, onDelete, onClose }) => {
  const [form, setForm]     = useState(() => ev
    ? { timeEnd: '', ...ev }
    : { ...EMPTY_EV, ...(prefill || {}) }
  );
  const [multiDay, setMultiDay] = useState(() => !!(ev?.dateEnd && ev.dateEnd > ev.date));
  const [errors, setErrors]     = useState({});
  const titleRef  = useRef(null);
  const modalRef  = useRef(null);

  // ── Focus initial ──────────────────────────────────────────────────
  useEffect(() => { titleRef.current?.focus(); }, []);

  // ── Escape ────────────────────────────────────────────────────────
  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  // ── Focus trap — Tab reste dans la modale ─────────────────────────
  const handleKeyDown = useCallback(e => {
    if (e.key !== 'Tab') return;
    const focusable = [...modalRef.current.querySelectorAll(FOCUSABLE)];
    if (!focusable.length) return;
    const first = focusable[0];
    const last  = focusable[focusable.length - 1];
    if (e.shiftKey) {
      if (document.activeElement === first) { e.preventDefault(); last.focus(); }
    } else {
      if (document.activeElement === last)  { e.preventDefault(); first.focus(); }
    }
  }, []);

  const set = (k, v) => {
    setForm(f => ({ ...f, [k]: v }));
    if (errors[k]) setErrors(er => ({ ...er, [k]: null }));
  };

  // ── Validation ────────────────────────────────────────────────────
  const validate = () => {
    const errs = {};
    if (!form.title.trim()) errs.title = 'Le titre est requis';
    if (!form.date)         errs.date  = 'La date est requise';
    if (multiDay) {
      if (!form.dateEnd)            errs.dateEnd = 'La date de fin est requise';
      else if (form.dateEnd < form.date) errs.dateEnd = 'La fin doit être après le début';
    }
    if (form.time && form.timeEnd && form.timeEnd <= form.time) {
      errs.timeEnd = 'L\'heure de fin doit être après le début';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = () => {
    if (!validate()) return;
    onSave({ ...form, dateEnd: multiDay ? form.dateEnd : '', timeEnd: multiDay ? '' : form.timeEnd });
  };

  const toggleMultiDay = () => {
    setMultiDay(m => {
      if (!m) { return true; }
      set('dateEnd', '');
      return false;
    });
    setErrors({});
  };

  const cat     = getCat(form.category);
  const topColor = CAT_COLORS[form.category] ?? CAT_COLORS.perso;
  const duration = !multiDay ? getDuration(form.time, form.timeEnd) : null;

  // ── Styles communs ────────────────────────────────────────────────
  const inputCn = (err) => `w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800/80 border rounded-xl text-sm font-bold
    text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500
    outline-none transition-colors
    ${err
      ? 'border-rose-400 dark:border-rose-500 focus:border-rose-400 dark:focus:border-rose-500'
      : 'border-slate-200 dark:border-slate-700 focus:border-indigo-400 dark:focus:border-indigo-500'
    }`;

  const labelCn = "text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-1 mb-1.5 select-none";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog" aria-modal="true" aria-label={ev ? "Modifier l'événement" : 'Nouvel événement'}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40 dark:bg-black/60 backdrop-blur-sm" />

      {/* Panel */}
      <div
        ref={modalRef}
        onKeyDown={handleKeyDown}
        onClick={e => e.stopPropagation()}
        className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200/60 dark:border-slate-800 animate-in fade-in zoom-in-95 duration-200 overflow-hidden"
      >
        {/* Top bar couleur catégorie — inline pour éviter la purge Tailwind */}
        <div style={{ height: 4, background: topColor, transition: 'background .2s' }} />

        <div className="p-6">

          {/* ── Header ── */}
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: `${topColor}22` }}>
                <Calendar size={14} style={{ color: topColor }} />
              </div>
              <h2 className="text-base font-black text-slate-900 dark:text-white">
                {ev ? "Modifier l'événement" : 'Nouvel événement'}
              </h2>
            </div>
            <button type="button" onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label="Fermer">
              <X size={16} />
            </button>
          </div>

          <div className="space-y-4">

            {/* ── Titre ── */}
            <div>
              <label className={labelCn}>Titre *</label>
              <input ref={titleRef} type="text" value={form.title}
                onChange={e => set('title', e.target.value)}
                placeholder="Ex: Réunion client, Vacances…"
                className={inputCn(errors.title)} />
              {errors.title && (
                <p className="mt-1 flex items-center gap-1 text-[10px] font-bold text-rose-500">
                  <AlertCircle size={10} /> {errors.title}
                </p>
              )}
            </div>

            {/* ── Toggle multi-jours ── */}
            <div className="flex items-center justify-between py-0.5">
              <label className={labelCn + ' cursor-pointer'}>
                <CalendarRange size={10} /> Événement multi-jours
              </label>
              <button type="button" onClick={toggleMultiDay}
                className={`relative w-10 h-5 rounded-full transition-colors ${multiDay ? 'bg-indigo-500' : 'bg-slate-200 dark:bg-slate-700'}`}
                role="switch" aria-checked={multiDay}>
                <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${multiDay ? 'translate-x-5' : 'translate-x-0.5'}`} />
              </button>
            </div>

            {/* ── Dates + Heure ── */}
            <div className="grid grid-cols-2 gap-3">
              {/* Date début */}
              <div>
                <label className={labelCn}>
                  <Calendar size={10} /> {multiDay ? 'Début *' : 'Date *'}
                </label>
                <input type="date" value={form.date} onChange={e => set('date', e.target.value)}
                  className={inputCn(errors.date)} />
                {errors.date && (
                  <p className="mt-1 flex items-center gap-1 text-[10px] font-bold text-rose-500">
                    <AlertCircle size={10} /> {errors.date}
                  </p>
                )}
              </div>

              {multiDay ? (
                /* Date fin */
                <div>
                  <label className={labelCn}><Calendar size={10} /> Fin *</label>
                  <input type="date" value={form.dateEnd} min={form.date}
                    onChange={e => set('dateEnd', e.target.value)}
                    className={inputCn(errors.dateEnd)} />
                  {errors.dateEnd && (
                    <p className="mt-1 flex items-center gap-1 text-[10px] font-bold text-rose-500">
                      <AlertCircle size={10} /> {errors.dateEnd}
                    </p>
                  )}
                </div>
              ) : (
                /* Heure début */
                <div>
                  <label className={labelCn}><Clock size={10} /> Heure début</label>
                  <input type="time" value={form.time} onChange={e => set('time', e.target.value)}
                    className={inputCn(false)} />
                </div>
              )}
            </div>

            {/* ── Heure de fin (si pas multi-jours et heure début renseignée) ── */}
            {!multiDay && form.time && (
              <div>
                <label className={labelCn}>
                  <Clock size={10} /> Heure de fin
                  {duration && (
                    <span className="ml-auto font-bold text-indigo-500 dark:text-indigo-400 normal-case tracking-normal">
                      {duration}
                    </span>
                  )}
                </label>
                <input type="time" value={form.timeEnd} min={form.time}
                  onChange={e => set('timeEnd', e.target.value)}
                  className={inputCn(errors.timeEnd)} />
                {errors.timeEnd && (
                  <p className="mt-1 flex items-center gap-1 text-[10px] font-bold text-rose-500">
                    <AlertCircle size={10} /> {errors.timeEnd}
                  </p>
                )}
              </div>
            )}

            {/* ── Catégorie ── */}
            <div>
              <label className={labelCn}><Tag size={10} /> Catégorie</label>
              <div className="flex flex-wrap gap-1.5">
                {CATEGORIES.map(c => (
                  <button key={c.id} type="button" onClick={() => set('category', c.id)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-all ${
                      form.category === c.id
                        ? `${c.pill} ${c.border}`
                        : 'bg-slate-50 dark:bg-slate-800 border-transparent text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${c.dot}`} />
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            {/* ── Récurrence + Rappel (hors multi-jours) ── */}
            {!multiDay && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCn}><Repeat size={10} /> Récurrence</label>
                  <select value={form.recurrence} onChange={e => set('recurrence', e.target.value)}
                    className={inputCn(false)}>
                    {RECURRENCES.map(r => <option key={r.id} value={r.id}>{r.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className={labelCn}><Bell size={10} /> Rappel</label>
                  <button type="button" onClick={() => set('reminder', !form.reminder)}
                    className={`w-full px-3 py-2.5 rounded-xl text-sm font-bold border transition-all flex items-center justify-center gap-2 ${
                      form.reminder
                        ? 'bg-indigo-50 dark:bg-indigo-900/30 border-indigo-300 dark:border-indigo-700 text-indigo-600 dark:text-indigo-400'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                    }`}>
                    <Bell size={14} className={form.reminder ? 'fill-current' : ''} />
                    {form.reminder ? 'Activé' : 'Désactivé'}
                  </button>
                </div>
              </div>
            )}

            {/* ── Note ── */}
            <div>
              <label className={labelCn}>Note (optionnel)</label>
              <textarea value={form.note} onChange={e => set('note', e.target.value)} rows={2}
                placeholder="Détails, liens, infos…"
                className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-700 dark:text-slate-300 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:border-indigo-400 dark:focus:border-indigo-500 transition-colors resize-none" />
            </div>
          </div>

          {/* ── Actions ── */}
          <div className="flex gap-2 mt-6">
            {ev && (
              <button type="button" onClick={() => onDelete(ev.id)}
                className="p-2.5 rounded-xl border border-rose-200 dark:border-rose-800/50 text-rose-500 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/20 transition-colors"
                aria-label="Supprimer l'événement">
                <Trash2 size={16} />
              </button>
            )}
            <button type="button" onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 text-sm font-bold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
              Annuler
            </button>
            <button type="button" onClick={handleSave}
              className="flex-1 py-2.5 rounded-xl text-white text-sm font-bold transition-colors flex items-center justify-center gap-2"
              style={{ background: topColor }}
            >
              <Check size={14} /> Enregistrer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CalendarEventModal;
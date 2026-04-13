import React, { useState, useEffect, useRef, useMemo } from 'react';
import { ICONS } from '../../utils/icons';
import CategoryGrid from './CategoryGrid';
import SubTaskList, { SubTaskProgress } from '../shared/SubTaskList';

const {
  Calendar, Clock, AlignLeft,
  ChevronLeft, ChevronRight, X, ChevronDown,
  User, Link2, ExternalLink,
} = ICONS;

const MONTHS_FR = ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];
const DAYS_FR   = ['L','M','M','J','V','S','D'];
const SHORTCUTS = [
  { label: "Aujourd'hui", days: 0 },
  { label: 'Demain',      days: 1 },
  { label: '+1 sem.',     days: 7 },
  { label: '+1 mois',     days: 30 },
];

// ── DATEPICKER ───────────────────────────────────────────────────────────────
const DatePicker = ({ value, onChange }) => {
  const today = useMemo(() => {
    const d = new Date(); d.setHours(0,0,0,0); return d;
  }, []);

  const selected = value ? new Date(value + 'T00:00:00') : null;

  const [display, setDisplay] = useState(() => {
    const base = selected ?? today;
    return { y: base.getFullYear(), m: base.getMonth() };
  });
  useEffect(() => {
    if (selected) setDisplay({ y: selected.getFullYear(), m: selected.getMonth() });
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps

  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  const prevMonth = () => setDisplay(d => d.m === 0 ? { y: d.y-1, m: 11 } : { y: d.y, m: d.m-1 });
  const nextMonth = () => setDisplay(d => d.m === 11 ? { y: d.y+1, m: 0 } : { y: d.y, m: d.m+1 });

  const firstDay    = new Date(display.y, display.m, 1).getDay();
  const padding     = firstDay === 0 ? 6 : firstDay - 1;
  const daysInMonth = new Date(display.y, display.m + 1, 0).getDate();
  const toISO = (d) =>
    `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;

  const handleShortcut = (days) => {
    const d = new Date(today); d.setDate(d.getDate() + days);
    onChange(toISO(d)); setDisplay({ y: d.getFullYear(), m: d.getMonth() }); setOpen(false);
  };
  const handleDay   = (day) => { onChange(toISO(new Date(display.y, display.m, day))); setOpen(false); };
  const handleClear = () => { onChange(''); };

  const isPast     = (day) => new Date(display.y, display.m, day) < today;
  const isToday    = (day) => new Date(display.y, display.m, day).getTime() === today.getTime();
  const isSelected = (day) => selected && new Date(display.y, display.m, day).getTime() === selected.getTime();

  const displayLabel = selected
    ? selected.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'long' })
    : 'Choisir une date...';

  return (
    <div className="relative" ref={wrapRef}>
      <div className="flex gap-2">
        <button type="button" onClick={() => setOpen(o => !o)}
          aria-label="Ouvrir le calendrier" aria-expanded={open}
          className={`flex-1 flex items-center gap-3 px-4 py-3 rounded-xl border text-sm font-medium transition-all cursor-pointer
            ${open
              ? 'border-indigo-300 dark:border-indigo-700 ring-2 ring-indigo-100 dark:ring-indigo-900/50 bg-white dark:bg-slate-800'
              : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 hover:border-indigo-200 dark:hover:border-indigo-800'
            }
            ${selected ? 'text-slate-800 dark:text-slate-100' : 'text-slate-400 dark:text-slate-500'}`}
        >
          <Calendar size={16} className={selected ? 'text-indigo-500' : 'text-slate-400'} aria-hidden="true" />
          <span className="flex-1 text-left">{displayLabel}</span>
        </button>
        {selected && (
          <button type="button" onClick={handleClear} aria-label="Effacer la date"
            className="px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-400 hover:text-rose-500 hover:border-rose-200 dark:hover:border-rose-800 transition-all cursor-pointer active:scale-95">
            <X size={14} aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="flex gap-1.5 flex-wrap mt-2">
        {SHORTCUTS.map(s => (
          <button key={s.label} type="button" onClick={() => handleShortcut(s.days)}
            className="px-2.5 py-1 text-[11px] font-bold bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-lg hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-colors border border-indigo-100 dark:border-indigo-800/50 cursor-pointer">
            {s.label}
          </button>
        ))}
      </div>

      {open && (
        <div className="absolute top-[calc(100%+6px)] left-0 right-0 z-50 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl shadow-slate-300/30 dark:shadow-none overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800">
            <button type="button" onClick={prevMonth} aria-label="Mois précédent"
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 transition-colors cursor-pointer">
              <ChevronLeft size={15} aria-hidden="true" />
            </button>
            <span className="text-sm font-black text-slate-700 dark:text-slate-200">
              {MONTHS_FR[display.m]} {display.y}
            </span>
            <button type="button" onClick={nextMonth} aria-label="Mois suivant"
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 transition-colors cursor-pointer">
              <ChevronRight size={15} aria-hidden="true" />
            </button>
          </div>
          <div className="px-3 pb-3 pt-1">
            <div className="grid grid-cols-7 mb-1">
              {DAYS_FR.map((d, i) => (
                <div key={i} className="text-center text-[10px] font-black text-slate-400 dark:text-slate-500 py-1">{d}</div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-y-0.5">
              {Array.from({ length: padding }).map((_, i) => <div key={`pad-${i}`} />)}
              {Array.from({ length: daysInMonth }, (_, i) => i + 1).map(day => (
                <button key={day} type="button"
                  onClick={() => !isPast(day) && handleDay(day)}
                  disabled={isPast(day)}
                  className={'w-full aspect-square flex items-center justify-center rounded-lg text-xs font-bold transition-all cursor-pointer ' + (
                    isSelected(day) ? 'bg-indigo-500 text-white shadow-md shadow-indigo-200 dark:shadow-none' :
                    isToday(day)    ? 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 ring-1 ring-indigo-300' :
                    isPast(day)     ? 'text-slate-300 dark:text-slate-600 cursor-not-allowed' :
                                      'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  )}>
                  {day}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ── BADGE CONTACT LIÉ ────────────────────────────────────────────────────────
const LinkedContactBadge = ({ contactId, contactName }) => {
  const [contact, setContact] = useState(null);

  useEffect(() => {
    if (!contactId) return;
    try {
      // Cherche dans les deux clés possibles (v1 et v2)
      const raw = localStorage.getItem('life_os_contacts_v2')
               || localStorage.getItem('life_os_contacts_v1');
      if (!raw) return;
      const contacts = JSON.parse(raw);
      const found    = contacts.find(c => c.id === contactId);
      setContact(found || null);
    } catch {}
  }, [contactId]);

  if (!contactId) return null;

  const displayName = contact?.name || contactName || 'Contact lié';
  const avatar      = contact?.avatar;
  const role        = contact?.role;

  return (
    <div className="flex items-center gap-3 px-3 py-2.5 bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-200 dark:border-indigo-700/50 rounded-xl animate-in fade-in duration-200">
      {/* Avatar ou icône fallback */}
      <div className="shrink-0">
        {avatar ? (
          <img
            src={avatar}
            alt={displayName}
            className="w-7 h-7 rounded-full border border-indigo-200 dark:border-indigo-700 object-cover"
            onError={e => { e.target.style.display = 'none'; }}
          />
        ) : (
          <div className="w-7 h-7 rounded-full bg-indigo-100 dark:bg-indigo-900/40 border border-indigo-200 dark:border-indigo-700 flex items-center justify-center">
            <User size={13} className="text-indigo-500 dark:text-indigo-400" aria-hidden="true" />
          </div>
        )}
      </div>

      <div className="flex-1 min-w-0">
        <p className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest mb-0.5 flex items-center gap-1">
          <Link2 size={9} aria-hidden="true" /> Contact lié
        </p>
        <p className="text-xs font-bold text-slate-700 dark:text-slate-200 truncate">{displayName}</p>
        {role && (
          <p className="text-[10px] text-slate-400 dark:text-slate-500 truncate">{role}</p>
        )}
      </div>

      {/* Lien vers la page Réseau (optionnel) */}
      <a
        href="/network"
        onClick={e => e.stopPropagation()}
        title="Voir dans le Réseau"
        aria-label="Voir le contact dans le Réseau"
        className="shrink-0 p-1.5 rounded-lg text-indigo-400 dark:text-indigo-500 hover:text-indigo-600 dark:hover:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/40 transition-all"
      >
        <ExternalLink size={12} aria-hidden="true" />
      </a>
    </div>
  );
};

// ── COMPOSANT PRINCIPAL ──────────────────────────────────────────────────────
const TaskFields = ({ formData, setFormData, labelClass, inputClass }) => {
  const iconInput = 'w-full pl-9 pr-3 py-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-900/50 transition-all placeholder:text-slate-400 dark:placeholder:text-slate-500';

  const [showSubTasks, setShowSubTasks] = useState(false);
  const subTasks = formData.subTasks || [];

  // Ouvre automatiquement si des sous-tâches existent (mode édition)
  useEffect(() => {
    if (subTasks.length > 0) setShowSubTasks(true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="space-y-6">

      {/* ── SECTION 1 : IDENTIFICATION ── */}
      <div className="space-y-4">
        <div>
          <label htmlFor="edit-task" className={labelClass}>Nom de la tâche / démarche</label>
          <input
            id="edit-task"
            required
            autoFocus
            value={formData.task || ''}
            onChange={e => setFormData({ ...formData, task: e.target.value })}
            className={inputClass('indigo') + ' font-bold text-base'}
            placeholder="Ex: Révision voiture, Déclaration TVA..."
          />
        </div>

        <div role="group" aria-labelledby="category-grid-label">
          <p id="category-grid-label" className={labelClass}>Catégorie de vie</p>
          <CategoryGrid
            selected={formData.category || 'Logistique'}
            onSelect={(val) => setFormData({ ...formData, category: val })}
          />
        </div>
      </div>

      {/* ── CONTACT LIÉ — affiché si la tâche est liée à un contact ── */}
      {formData.linkedContactId && (
        <div className="space-y-1.5">
          <p className={labelClass}>Contact associé</p>
          <LinkedContactBadge
            contactId={formData.linkedContactId}
            contactName={formData.linkedContactName}
          />
          {/* Option de dissociation */}
          <button
            type="button"
            onClick={() => setFormData({
              ...formData,
              linkedContactId  : null,
              linkedContactName: '',
            })}
            className="text-[10px] font-bold text-slate-400 dark:text-slate-500 hover:text-rose-500 dark:hover:text-rose-400 transition-colors cursor-pointer flex items-center gap-1 pl-1"
          >
            <X size={9} aria-hidden="true" /> Dissocier ce contact
          </button>
        </div>
      )}

      {/* ── SECTION 2 : ÉCHÉANCE & TEMPS ── */}
      <div className="p-4 bg-slate-50/50 dark:bg-slate-800/30 rounded-2xl border border-slate-100 dark:border-slate-700/50 space-y-4 transition-colors">
        <h4 className="text-[10px] font-black text-indigo-500 uppercase tracking-widest flex items-center gap-1.5">
          <Calendar size={12} aria-hidden="true" /> Échéance & Temps
        </h4>

        <div>
          <label className={labelClass}>
            Date prévue <span className="font-normal normal-case tracking-normal text-slate-400">(optionnel)</span>
          </label>
          <DatePicker
            value={formData.due || ''}
            onChange={val => setFormData({ ...formData, due: val })}
          />
        </div>

        <div>
          <label htmlFor="edit-duration-task" className={labelClass}>Durée estimée (min)</label>
          <div className="relative">
            <Clock size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" aria-hidden="true" />
            <input
              id="edit-duration-task"
              type="number"
              min="1"
              step="5"
              value={formData.duration || ''}
              onChange={e => setFormData({ ...formData, duration: e.target.value })}
              className={iconInput}
              placeholder="Ex: 30"
            />
          </div>
        </div>
      </div>

      {/* ── SECTION 3 : SOUS-TÂCHES ── */}
      <div className="space-y-2">
        <button
          type="button"
          onClick={() => setShowSubTasks(v => !v)}
          className="flex items-center gap-2 text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer w-full"
        >
          <ChevronDown
            size={12}
            className={`transition-transform duration-200 ${showSubTasks ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
          Sous-tâches
          {subTasks.length > 0 && (
            <span className="ml-1 px-1.5 py-0.5 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-md text-[9px] font-black">
              {subTasks.filter(s => s.done).length}/{subTasks.length}
            </span>
          )}
        </button>

        {showSubTasks && (
          <div className="animate-in fade-in slide-in-from-top-1 duration-150 pl-1">
            {subTasks.length > 0 && (
              <div className="mb-3">
                <SubTaskProgress subTasks={subTasks} />
              </div>
            )}
            <SubTaskList
              subTasks={subTasks}
              onChange={next => setFormData({ ...formData, subTasks: next })}
              parentId={formData.id || 'edit'}
              accentColor="indigo"
            />
          </div>
        )}
      </div>

      {/* ── SECTION 4 : NOTES ── */}
      <div>
        <label htmlFor="edit-notes-task" className={labelClass + ' flex items-center gap-1.5'}>
          <AlignLeft size={12} aria-hidden="true" /> Notes, Références & Contact
        </label>
        <textarea
          id="edit-notes-task"
          rows={2}
          value={formData.notes || ''}
          onChange={e => setFormData({ ...formData, notes: e.target.value })}
          className={inputClass('indigo') + ' resize-none'}
          placeholder="Ex: Numéro de contrat, lien impots.gouv, téléphone garage..."
        />
      </div>

    </div>
  );
};

export default TaskFields;
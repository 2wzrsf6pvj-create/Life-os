'use client';

import React, { useState, useEffect, useCallback, useRef, useId } from 'react';
import {
  BarChart2, Target, RefreshCw, X, Plus, Trash2,
  ChevronDown, Check, Zap,
  TrendingUp, Activity, Award, BookOpen, Briefcase,
  Coffee, DollarSign, Dumbbell, Heart, Home,
  Lightbulb, Map, Music, Rocket, Shield,
  Star, Users, ChevronUp, CalendarDays, ChevronLeft, ChevronRight,
} from 'lucide-react';

// ─── Types ────────────────────────────────────────────────────────────────────

export type GoalType = 'metric' | 'project' | 'system';
export type Frequency = 'daily' | 'weekly' | 'monthly';

export interface MetricConfig {
  startValue:   number | '';
  currentValue: number | '';
  targetValue:  number | '';
  unit:         string;
  deadline:     string;
}

export interface ProjectMilestone {
  id:        string;
  label:     string;
  completed: boolean;
}

export interface ProjectConfig {
  deadline:   string;
  milestones: ProjectMilestone[];
}

export interface SystemConfig {
  frequency:      Frequency;
  timesPerPeriod: number;
}

export interface StrategicGoalFormData {
  label:   string;
  anchor:  string;
  iconKey: string;
  type:    GoalType;
  metric:  MetricConfig;
  project: ProjectConfig;
  system:  SystemConfig;
}

export interface StrategicGoalFormProps {
  initialData?: Partial<StrategicGoalFormData>;
  onSubmit:     (data: StrategicGoalFormData) => void;
  onCancel:     () => void;
  mode?:        'create' | 'edit';
  embedded?:    boolean;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const MAX_MILESTONES = 10;

const GOAL_TYPES: { id: GoalType; icon: React.ReactNode; label: string; sublabel: string; defaultIcon: string }[] = [
  { id: 'metric',  icon: <BarChart2 size={15} strokeWidth={1.75} />, label: 'Métrique', sublabel: 'Objectif chiffré',   defaultIcon: 'trending' },
  { id: 'project', icon: <Target    size={15} strokeWidth={1.75} />, label: 'Projet',   sublabel: 'Livrable daté',     defaultIcon: 'rocket'   },
  { id: 'system',  icon: <RefreshCw size={15} strokeWidth={1.75} />, label: 'Système',  sublabel: 'Routine régulière', defaultIcon: 'activity' },
];

const ICON_OPTIONS: { key: string; icon: React.ReactNode; label: string }[] = [
  { key: 'trending',  icon: <TrendingUp  size={16} strokeWidth={1.5} />, label: 'Tendance'   },
  { key: 'target',    icon: <Target      size={16} strokeWidth={1.5} />, label: 'Cible'      },
  { key: 'rocket',    icon: <Rocket      size={16} strokeWidth={1.5} />, label: 'Fusée'      },
  { key: 'star',      icon: <Star        size={16} strokeWidth={1.5} />, label: 'Étoile'     },
  { key: 'award',     icon: <Award       size={16} strokeWidth={1.5} />, label: 'Récompense' },
  { key: 'briefcase', icon: <Briefcase   size={16} strokeWidth={1.5} />, label: 'Business'   },
  { key: 'dollar',    icon: <DollarSign  size={16} strokeWidth={1.5} />, label: 'Finance'    },
  { key: 'heart',     icon: <Heart       size={16} strokeWidth={1.5} />, label: 'Santé'      },
  { key: 'dumbbell',  icon: <Dumbbell    size={16} strokeWidth={1.5} />, label: 'Sport'      },
  { key: 'book',      icon: <BookOpen    size={16} strokeWidth={1.5} />, label: 'Lecture'    },
  { key: 'lightbulb', icon: <Lightbulb   size={16} strokeWidth={1.5} />, label: 'Idée'       },
  { key: 'users',     icon: <Users       size={16} strokeWidth={1.5} />, label: 'Équipe'     },
  { key: 'map',       icon: <Map         size={16} strokeWidth={1.5} />, label: 'Voyage'     },
  { key: 'music',     icon: <Music       size={16} strokeWidth={1.5} />, label: 'Musique'    },
  { key: 'home',      icon: <Home        size={16} strokeWidth={1.5} />, label: 'Maison'     },
  { key: 'coffee',    icon: <Coffee      size={16} strokeWidth={1.5} />, label: 'Lifestyle'  },
  { key: 'shield',    icon: <Shield      size={16} strokeWidth={1.5} />, label: 'Discipline' },
  { key: 'activity',  icon: <Activity    size={16} strokeWidth={1.5} />, label: 'Activité'   },
];

const FREQUENCY_OPTIONS: { id: Frequency; label: string; periods: string[] }[] = [
  { id: 'daily',   label: 'Par jour',    periods: ['1','2','3','4','5']                },
  { id: 'weekly',  label: 'Par semaine', periods: ['1','2','3','4','5','6','7']        },
  { id: 'monthly', label: 'Par mois',    periods: ['1','2','3','4','5','10','15','20'] },
];

const UNIT_SUGGESTIONS = [
  '€', 'k€', 'M€', '$', 'k$', '%',
  'kg', 'g', 'mg', 'L', 'mL',
  'km', 'm', 'cm', 'miles',
  'h', 'min', 's', 'jours', 'semaines', 'mois',
  'reps', 'séries', 'kcal', 'bpm', 'pas',
  'sessions', 'tâches', 'tickets', 'PR', 'commits',
  'pages', 'chapitres', 'livres', 'articles', 'vidéos',
  'clients', 'appels', 'leads', 'ventes', 'abonnés',
  'fois', 'pts', 'étoiles', 'niveaux',
];

const ANCHOR_PLACEHOLDERS: Record<GoalType, string> = {
  metric:  'Ex : Donner la liberté financière à ma famille dans 3 ans.',
  project: 'Ex : Valider ma stratégie de lancement avant le Q3.',
  system:  'Ex : Rester productif et en bonne santé sur le long terme.',
};

// ─── DatePicker inline ────────────────────────────────────────────────────────

const MONTHS_FR = ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];
const DAYS_FR   = ['L','M','M','J','V','S','D'];

const parseDateStr = (v: string): Date | null => {
  if (!v) return null;
  const [y, m, d] = v.split('-').map(Number);
  if (!y || !m || !d) return null;
  const dt = new Date(y, m - 1, d);
  return isNaN(dt.getTime()) ? null : dt;
};

const formatDateDisplay = (v: string): string => {
  const dt = parseDateStr(v);
  if (!dt) return '';
  return dt.toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
};

const toISO = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const getDaysInMonth    = (y: number, m: number) => new Date(y, m + 1, 0).getDate();
const getFirstDayOfWeek = (y: number, m: number) => (new Date(y, m, 1).getDay() + 6) % 7;

interface DatePickerProps {
  id?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  error?: boolean;
}

const DatePicker: React.FC<DatePickerProps> = ({ id, value, onChange, placeholder = 'Choisir une date', error = false }) => {
  const uid      = useId();
  const btnId    = id ?? `${uid}-dp`;
  const today    = new Date();
  const todayISO = toISO(today);
  const parsed   = parseDateStr(value);

  const [open,      setOpen]      = useState(false);
  const [year,      setYear]      = useState(parsed?.getFullYear()  ?? today.getFullYear());
  const [month,     setMonth]     = useState(parsed?.getMonth()     ?? today.getMonth());
  const [yearEdit,  setYearEdit]  = useState(false);
  const [yearInput, setYearInput] = useState(String(parsed?.getFullYear() ?? today.getFullYear()));
  const popupRef   = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (parsed) { setYear(parsed.getFullYear()); setMonth(parsed.getMonth()); }
  }, [value]); // eslint-disable-line

  useEffect(() => {
    if (!open) return;
    const onMouse = (e: MouseEvent) => {
      if (!popupRef.current?.contains(e.target as Node) && !triggerRef.current?.contains(e.target as Node))
        setOpen(false);
    };
    // Capture phase : stoppe la propagation avant les handlers de la modale parente
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); triggerRef.current?.focus(); }
    };
    document.addEventListener('mousedown', onMouse);
    document.addEventListener('keydown', onKey, true);
    return () => { document.removeEventListener('mousedown', onMouse); document.removeEventListener('keydown', onKey, true); };
  }, [open]);

  const prevMonth = () => month === 0  ? (setMonth(11), setYear(y => y - 1)) : setMonth(m => m - 1);
  const nextMonth = () => month === 11 ? (setMonth(0),  setYear(y => y + 1)) : setMonth(m => m + 1);

  const commitYear = () => {
    const y = parseInt(yearInput);
    if (!isNaN(y) && y >= 1900 && y <= 2100) setYear(y); else setYearInput(String(year));
    setYearEdit(false);
  };

  const cells: (number | null)[] = [
    ...Array(getFirstDayOfWeek(year, month)).fill(null),
    ...Array.from({ length: getDaysInMonth(year, month) }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const T_DAY_BASE = 'cursor-pointer h-8 w-full rounded-lg text-[12px] font-semibold transition-all duration-100 focus-visible:ring-2 focus-visible:ring-indigo-400/50 outline-none';

  return (
    <div className="relative">
      <button ref={triggerRef} id={btnId} type="button"
        aria-haspopup="dialog" aria-expanded={open}
        onClick={() => setOpen(v => !v)}
        className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm border transition-all duration-200 outline-none text-left ${
          error
            ? 'border-red-400 dark:border-red-500 bg-white dark:bg-slate-800/60'
            : open
              ? 'border-indigo-400 dark:border-indigo-500 ring-1 ring-indigo-400/20 dark:ring-indigo-500/20 bg-white dark:bg-slate-800/60'
              : 'bg-white dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-indigo-300 dark:hover:border-indigo-600'
        }`}
      >
        <CalendarDays size={15} strokeWidth={1.5}
          className={`shrink-0 transition-colors ${open ? 'text-indigo-500 dark:text-indigo-400' : 'text-slate-400 dark:text-slate-500'}`}
          aria-hidden="true"
        />
        <span className={`flex-1 truncate ${value ? 'text-slate-800 dark:text-slate-200 font-medium' : 'text-slate-400 dark:text-slate-500'}`}>
          {value ? formatDateDisplay(value) : placeholder}
        </span>
        {value && (
          <span role="button" aria-label="Effacer la date" tabIndex={0}
            onClick={e => { e.stopPropagation(); onChange(''); }}
            onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onChange(''); } }}
            className="shrink-0 p-0.5 rounded-md text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer">
            <X size={12} strokeWidth={2.5} />
          </span>
        )}
      </button>

      {open && (
        <div ref={popupRef} role="dialog" aria-label="Sélecteur de date"
          className="absolute top-full left-0 z-[200] mt-2 w-72 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xl shadow-slate-200/60 dark:shadow-black/50 overflow-hidden animate-in fade-in zoom-in-95 duration-150 transition-colors"
        >
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800">
            <button type="button" onClick={prevMonth} aria-label="Mois précédent"
              className="cursor-pointer p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-100 transition-colors">
              <ChevronLeft size={15} strokeWidth={2} />
            </button>
            <div className="flex items-center gap-1 text-sm font-bold text-slate-800 dark:text-slate-100">
              <span className="select-none">{MONTHS_FR[month]}</span>
              {yearEdit ? (
                <input autoFocus type="number"
                  className="w-16 text-center text-sm font-bold bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-300 dark:border-indigo-600 rounded-lg px-1 py-0.5 outline-none text-indigo-700 dark:text-indigo-300"
                  value={yearInput}
                  onChange={e => setYearInput(e.target.value)}
                  onBlur={commitYear}
                  onKeyDown={e => { if (e.key === 'Enter') commitYear(); if (e.key === 'Escape') { setYearEdit(false); setYearInput(String(year)); } }}
                />
              ) : (
                <button type="button" onClick={() => { setYearEdit(true); setYearInput(String(year)); }}
                  className="cursor-pointer px-1.5 py-0.5 rounded-lg hover:bg-indigo-50 dark:hover:bg-indigo-900/20 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors tabular-nums">
                  {year}
                </button>
              )}
            </div>
            <button type="button" onClick={nextMonth} aria-label="Mois suivant"
              className="cursor-pointer p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-100 transition-colors">
              <ChevronRight size={15} strokeWidth={2} />
            </button>
          </div>

          <div className="p-3">
            <div className="grid grid-cols-7 mb-1">
              {DAYS_FR.map((d, i) => (
                <div key={i} className="h-8 flex items-center justify-center text-[10px] font-bold text-slate-400 dark:text-slate-600 uppercase tracking-wider">{d}</div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-px">
              {cells.map((day, i) => {
                if (!day) return <div key={i} />;
                const sel = toISO(new Date(year, month, day)) === value;
                const tod = toISO(new Date(year, month, day)) === todayISO;
                return (
                  <button key={i} type="button"
                    onClick={() => { onChange(toISO(new Date(year, month, day))); setOpen(false); triggerRef.current?.focus(); }}
                    className={`${T_DAY_BASE} ${
                      sel ? 'bg-indigo-600 dark:bg-indigo-500 text-white shadow-sm'
                          : tod ? 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 font-bold'
                               : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >{day}</button>
                );
              })}
            </div>
          </div>

          <div className="px-3 pb-3">
            <button type="button" onClick={() => { onChange(todayISO); setOpen(false); }}
              className="cursor-pointer w-full py-2 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 rounded-xl border border-dashed border-indigo-200 dark:border-indigo-800/50 transition-colors duration-150">
              Aujourd'hui
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────

const DEFAULT_FORM: StrategicGoalFormData = {
  label:   '',
  anchor:  '',
  iconKey: 'target',
  type:    'metric',
  metric:  { startValue: '', currentValue: '', targetValue: '', unit: '€', deadline: '' },
  project: { deadline: '', milestones: [] },
  system:  { frequency: 'weekly', timesPerPeriod: 3 },
};

// ─── Tokens design system ─────────────────────────────────────────────────────

const T_CARD    = 'bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm';
const T_HEADER  = 'bg-white/50 dark:bg-slate-800/50';
const T_FOOTER  = 'bg-slate-50/50 dark:bg-slate-800/30';
const T_INPUT   = 'bg-white dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:border-indigo-400 dark:focus:border-indigo-500 focus:ring-1 focus:ring-indigo-400/20 dark:focus:ring-indigo-500/20';
const T_INPUT_E = 'border-red-400 dark:border-red-500 focus:border-red-400 focus:ring-1 focus:ring-red-400/20';
const T_DIVIDER = 'border-slate-200/60 dark:border-slate-700/50';
const T_LABEL   = 'text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400 dark:text-slate-500';
const T_SUBLABEL = 'text-[9px] uppercase tracking-wider text-slate-400 dark:text-slate-500';
const T_TYPE_ON  = 'bg-indigo-50 dark:bg-indigo-900/30 border-indigo-300 dark:border-indigo-600 text-indigo-600 dark:text-indigo-400';
const T_TYPE_OFF = 'bg-slate-50 dark:bg-slate-700/50 border-slate-200 dark:border-slate-600 text-slate-500 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 hover:border-slate-300 dark:hover:border-slate-500 hover:text-slate-700 dark:hover:text-slate-100';
const T_FREQ_ON  = 'bg-indigo-50 dark:bg-indigo-900/30 border-indigo-300 dark:border-indigo-600 text-indigo-600 dark:text-indigo-400';
const T_FREQ_OFF = 'bg-slate-50 dark:bg-slate-700/50 border-slate-200 dark:border-slate-600 text-slate-500 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 hover:text-slate-700 dark:hover:text-slate-100';
const T_BTN_PRIMARY   = 'cursor-pointer flex-1 py-2.5 rounded-xl text-xs font-bold text-white bg-indigo-600 dark:bg-indigo-500 hover:bg-indigo-700 dark:hover:bg-indigo-400 active:scale-[0.98] shadow-sm transition-all duration-150';
const T_BTN_DISABLED  = 'cursor-not-allowed flex-1 py-2.5 rounded-xl text-xs font-bold text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-slate-900/80 border border-dashed border-slate-200 dark:border-slate-700 transition-all duration-150';
const T_BTN_SECONDARY = 'cursor-pointer flex-1 py-2.5 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-600 hover:text-slate-900 dark:hover:text-white transition-all duration-150';

// ─── Sub-components ───────────────────────────────────────────────────────────

const FieldLabel: React.FC<{ htmlFor: string; step?: number; children: React.ReactNode }> = ({ htmlFor, step, children }) => (
  <label htmlFor={htmlFor} className={`block ${T_LABEL} mb-2 select-none`}>
    {step !== undefined && (
      <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 text-[9px] font-bold mr-1.5 align-middle">
        {step}
      </span>
    )}
    {children}
  </label>
);

const InputBase = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement> & { error?: boolean }
>(({ className = '', error, ...props }, ref) => (
  <input
    ref={ref}
    {...props}
    className={`w-full px-3 py-2.5 rounded-xl text-sm border outline-none transition-all duration-200 ${
      error ? T_INPUT_E : T_INPUT
    } ${className}`}
  />
));
InputBase.displayName = 'InputBase';

const TextareaBase = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className = '', ...props }, ref) => (
  <textarea
    ref={ref}
    {...props}
    className={`w-full px-3 py-2.5 rounded-xl text-sm border resize-none outline-none transition-all duration-200 ${T_INPUT} ${className}`}
  />
));
TextareaBase.displayName = 'TextareaBase';

// ─── PATCH 1 — DiscardModal : remplace window.confirm ────────────────────────
// window.confirm bloque le thread JS, est inaccessible aux lecteurs d'écran,
// ne peut pas être stylisé et est désactivé dans certains contextes (iframes).
const DiscardModal: React.FC<{ onConfirm: () => void; onCancel: () => void }> = ({ onConfirm, onCancel }) => {
  const cancelRef = useRef<HTMLButtonElement>(null);

  // Auto-focus sur l'action sûre (Continuer)
  useEffect(() => { cancelRef.current?.focus(); }, []);

  // Escape → ferme la modale d'abandon (ne propage pas au form)
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onCancel(); };
    document.addEventListener('keydown', h);
    return () => document.removeEventListener('keydown', h);
  }, [onCancel]);

  return (
    <div
      className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={onCancel}
      aria-hidden="true"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="discard-modal-title"
        className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl p-6 max-w-sm w-full animate-in zoom-in-95 duration-150 transition-colors"
        onClick={e => e.stopPropagation()}
      >
        <p id="discard-modal-title" className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-1">
          Abandonner la saisie ?
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-5 leading-relaxed">
          Les données non sauvegardées seront perdues.
        </p>
        <div className="flex gap-3">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            className="flex-1 px-4 py-2.5 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Continuer la saisie
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 px-4 py-2.5 rounded-xl text-xs font-bold bg-red-500 text-white hover:bg-red-600 transition-colors cursor-pointer"
          >
            Abandonner
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── Main Component ───────────────────────────────────────────────────────────

export const StrategicGoalForm: React.FC<StrategicGoalFormProps> = ({
  initialData,
  onSubmit,
  onCancel,
  mode = 'create',
  embedded = false,
}) => {
  const uid = useId();
  const [form, setForm] = useState<StrategicGoalFormData>({
    ...DEFAULT_FORM,
    ...initialData,
    metric:  { ...DEFAULT_FORM.metric,  ...(initialData?.metric  ?? {}) },
    project: { ...DEFAULT_FORM.project, ...(initialData?.project ?? {}) },
    system:  { ...DEFAULT_FORM.system,  ...(initialData?.system  ?? {}) },
  });
  const [iconOpen,       setIconOpen]       = useState(false);
  const [errors,         setErrors]         = useState<Partial<Record<string, string>>>({});
  const [milestoneInput, setMilestoneInput] = useState('');

  // PATCH 2 — state discard modal
  const [discardOpen, setDiscardOpen] = useState(false);

  const id = (suffix: string) => `${uid}-${suffix}`;

  // ── Focus trap ─────────────────────────────────────────────────────────────
  useEffect(() => {
    const FOCUSABLE = 'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;
      const dialog = document.querySelector('[role="dialog"]') as HTMLElement | null;
      if (!dialog) return;
      const nodes = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(el => !el.closest('[aria-hidden="true"]'));
      if (!nodes.length) return;
      const first = nodes[0];
      const last  = nodes[nodes.length - 1];
      if (e.shiftKey) {
        if (document.activeElement === first) { e.preventDefault(); last.focus(); }
      } else {
        if (document.activeElement === last)  { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  // PATCH 3 — Escape : dropdown → DiscardModal → annulation directe
  // Remplace les deux window.confirm précédents
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      // Si la DiscardModal est ouverte, elle gère son propre Escape — ne rien faire ici
      if (discardOpen) return;
      // Fermer le dropdown d'icônes en priorité
      if (iconOpen) { setIconOpen(false); return; }
      // Formulaire avec du contenu → demander confirmation via modale
      if (form.label.trim()) { setDiscardOpen(true); return; }
      // Formulaire vide → annuler directement
      onCancel();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onCancel, iconOpen, form.label, discardOpen]);

  // PATCH 4 — handleCancel sans window.confirm
  const handleCancel = useCallback(() => {
    if (form.label.trim()) { setDiscardOpen(true); return; }
    onCancel();
  }, [form.label, onCancel]);

  // ── Derived ───────────────────────────────────────────────────────────────
  const currentFreq  = FREQUENCY_OPTIONS.find(f => f.id === form.system.frequency)!;
  const selectedIcon = ICON_OPTIONS.find(i => i.key === form.iconKey) ?? ICON_OPTIONS[0];

  // ── Helpers ───────────────────────────────────────────────────────────────
  const set = <K extends keyof StrategicGoalFormData>(key: K, value: StrategicGoalFormData[K]) =>
    setForm(prev => ({ ...prev, [key]: value }));
  const setMetric  = <K extends keyof MetricConfig> (key: K, value: MetricConfig[K])  =>
    setForm(prev => ({ ...prev, metric:  { ...prev.metric,  [key]: value } }));
  const setProject = <K extends keyof ProjectConfig>(key: K, value: ProjectConfig[K]) =>
    setForm(prev => ({ ...prev, project: { ...prev.project, [key]: value } }));
  const setSystem  = <K extends keyof SystemConfig> (key: K, value: SystemConfig[K])  =>
    setForm(prev => ({ ...prev, system:  { ...prev.system,  [key]: value } }));

  // ── Type switch ────────────────────────────────────────────────────────────
  const handleTypeChange = (newType: GoalType) => {
    const defaults = { metric: 'trending', project: 'rocket', system: 'activity' };
    const isDefault = GOAL_TYPES.some(t => t.defaultIcon === form.iconKey);
    setForm(prev => ({
      ...prev,
      type:    newType,
      iconKey: isDefault ? defaults[newType] : prev.iconKey,
    }));
    setErrors({});
  };

  // ── Milestones ────────────────────────────────────────────────────────────
  const addMilestone = () => {
    const label = milestoneInput.trim();
    if (!label || form.project.milestones.length >= MAX_MILESTONES) return;
    if (form.project.milestones.some(m => m.label.toLowerCase() === label.toLowerCase())) {
      setMilestoneInput(''); return;
    }
    setProject('milestones', [...form.project.milestones, { id: Date.now().toString(), label, completed: false }]);
    setMilestoneInput('');
  };

  const removeMilestone = (mid: string) =>
    setProject('milestones', form.project.milestones.filter(m => m.id !== mid));

  const moveMilestone = (mid: string, dir: 'up' | 'down') => {
    const arr = [...form.project.milestones];
    const i   = arr.findIndex(m => m.id === mid);
    const j   = dir === 'up' ? i - 1 : i + 1;
    if (j < 0 || j >= arr.length) return;
    [arr[i], arr[j]] = [arr[j], arr[i]];
    setProject('milestones', arr);
  };

  // ── Validation ────────────────────────────────────────────────────────────
  const validate = (): boolean => {
    const next: typeof errors = {};
    if (!form.label.trim()) next.label = 'Champ requis';
    if (form.type === 'metric') {
      if (form.metric.targetValue === '') {
        next.targetValue = 'Cible requise';
      } else if (form.metric.startValue !== '' && form.metric.startValue === form.metric.targetValue) {
        next.targetValue = 'La cible doit être différente du départ';
      }
      if (!form.metric.unit.trim()) next.unit = 'Unité requise';
      if (!form.metric.deadline)    next.metricDeadline = 'Sans date limite, aucun countdown ne sera affiché';
    }
    if (form.type === 'project' && !form.project.deadline) {
      next.projectDeadline = 'Date limite recommandée pour un projet';
    }
    setErrors(next);
    const blocking = Object.keys(next).filter(k => k !== 'projectDeadline' && k !== 'metricDeadline');
    return blocking.length === 0;
  };

  const isReady = (() => {
    if (!form.label.trim()) return false;
    if (form.type === 'metric') {
      if (form.metric.targetValue === '') return false;
      if (!form.metric.unit.trim()) return false;
      if (form.metric.startValue !== '' && form.metric.startValue === form.metric.targetValue) return false;
    }
    return true;
  })();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validate()) onSubmit(form);
  };

  // ── Numérotation ──────────────────────────────────────────────────────────
  const steps = (() => {
    let n = 1;
    const s: Record<string, number> = { label: n++ };
    if (form.type === 'metric')  { s.measure = n++; s.deadline = n++; }
    if (form.type === 'project') { s.deadline = n++; s.milestones = n++; }
    if (form.type === 'system')  { s.frequency = n++; }
    s.anchor = n++;
    return s;
  })();

  // ── Barre de progression ──────────────────────────────────────────────────
  const progressFields: boolean[] = [
    !!form.label.trim(),
    !!form.anchor.trim(),
    ...(form.type === 'metric'  ? [form.metric.targetValue !== '' && !!form.metric.deadline] : []),
    ...(form.type === 'project' ? [!!form.project.deadline] : []),
  ];
  const pct = Math.round((progressFields.filter(Boolean).length / progressFields.length) * 100);

  // ─────────────────────────────────────────────────────────────────────────

  return (
    <>
      {/* PATCH 5 — DiscardModal montée hors du form (z-index supérieur garanti) */}
      {discardOpen && (
        <DiscardModal
          onConfirm={() => { setDiscardOpen(false); onCancel(); }}
          onCancel={() => setDiscardOpen(false)}
        />
      )}

      <div className={`${T_CARD} border ${T_DIVIDER} overflow-hidden transition-colors duration-300 ${
        embedded
          ? 'rounded-3xl shadow-sm w-full'
          : 'rounded-3xl shadow-xl shadow-slate-200/60 dark:shadow-black/40 w-full max-w-lg'
      }`}>

        {!embedded && (
          <div className={`px-4 sm:px-6 pt-5 sm:pt-6 pb-5 border-b ${T_DIVIDER} ${T_HEADER} transition-colors duration-300`}>
            <div className="flex items-center justify-between mb-1">
              <h2 id="goal-form-title" className="text-[13px] font-bold text-slate-800 dark:text-slate-100 tracking-wide transition-colors duration-300">
                {mode === 'create' ? 'Nouvel objectif stratégique' : "Modifier l'objectif"}
              </h2>
              <button type="button" onClick={handleCancel} aria-label="Fermer"
                className="cursor-pointer p-1.5 text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-all duration-150">
                <X size={15} strokeWidth={2} />
              </button>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 transition-colors duration-300">Concevoir un résultat inévitable</p>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className={`px-4 sm:px-6 py-5 space-y-6 ${embedded ? '' : 'max-h-[70vh] overflow-y-auto'}`}>

            {/* ── Type selector ── */}
            <div>
              <FieldLabel htmlFor={id('type')}>Type d'objectif</FieldLabel>
              <div id={id('type')} role="radiogroup" className="grid grid-cols-3 gap-1.5 sm:gap-2">
                {GOAL_TYPES.map(({ id: typeId, icon, label, sublabel }) => {
                  const active = form.type === typeId;
                  return (
                    <button key={typeId} type="button" role="radio" aria-checked={active}
                      onClick={() => handleTypeChange(typeId)}
                      className={`relative flex flex-col items-center gap-1.5 px-3 py-3 rounded-2xl border text-center transition-all duration-200 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/50 ${
                        active ? T_TYPE_ON : T_TYPE_OFF
                      }`}
                    >
                      <span className={active ? 'text-indigo-500 dark:text-indigo-400' : 'text-slate-400 dark:text-slate-500'}>{icon}</span>
                      <span className="text-[11px] font-bold tracking-wide leading-none">{label}</span>
                      <span className={`text-[9px] leading-none ${active ? 'text-indigo-400 dark:text-indigo-500' : 'text-slate-400 dark:text-slate-600'}`}>{sublabel}</span>
                      {active && <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-indigo-500 dark:bg-indigo-400" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* ── Label ── */}
            <div>
              <FieldLabel htmlFor={id('label')} step={steps.label}>
                L'objectif <span className="text-slate-400 dark:text-slate-600">(Le Quoi)</span>
              </FieldLabel>
              <InputBase id={id('label')} type="text" maxLength={100} autoFocus
                placeholder={
                  form.type === 'metric'  ? 'Ex : Atteindre 150 k€ de CA' :
                  form.type === 'project' ? 'Ex : Lancer la v2 du produit' :
                                            'Ex : Prospecter chaque matin'
                }
                value={form.label}
                onChange={e => { set('label', e.target.value); if (errors.label) setErrors(p => ({ ...p, label: undefined })); }}
                error={!!errors.label}
                aria-describedby={errors.label ? id('err-label') : undefined}
              />
              <div aria-live="polite" aria-atomic="true">
                {errors.label && <p id={id('err-label')} className="mt-1 text-[10px] text-red-500 dark:text-red-400">{errors.label}</p>}
              </div>
            </div>

            {/* ── Metric fields ── */}
            {form.type === 'metric' && (
              <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-200">
                <FieldLabel htmlFor={id('start')} step={steps.measure}>
                  La mesure <span className="text-slate-400 dark:text-slate-600">(De / À / Unité)</span>
                </FieldLabel>
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="flex-1">
                    <label htmlFor={id('start')} className={`block ${T_SUBLABEL} mb-1.5 ml-0.5`}>Départ</label>
                    <InputBase id={id('start')} type="number" placeholder="0"
                      value={form.metric.startValue}
                      onChange={e => setMetric('startValue', e.target.value === '' ? '' : parseFloat(e.target.value))}
                    />
                  </div>
                  <div className="flex-1">
                    <label htmlFor={id('target')} className={`block ${T_SUBLABEL} mb-1.5 ml-0.5`}>Cible</label>
                    <InputBase id={id('target')} type="number" placeholder="100 000"
                      value={form.metric.targetValue}
                      onChange={e => { setMetric('targetValue', e.target.value === '' ? '' : parseFloat(e.target.value)); if (errors.targetValue) setErrors(p => ({ ...p, targetValue: undefined })); }}
                      error={!!errors.targetValue}
                    />
                  </div>
                  <div className="sm:w-24">
                    <label htmlFor={id('unit')} className={`block ${T_SUBLABEL} mb-1.5 ml-0.5`}>Unité</label>
                    <InputBase id={id('unit')} type="text" list={id('unit-list')} maxLength={10} placeholder="€"
                      value={form.metric.unit}
                      onChange={e => { setMetric('unit', e.target.value); if (errors.unit) setErrors(p => ({ ...p, unit: undefined })); }}
                      error={!!errors.unit}
                    />
                    <datalist id={id('unit-list')}>
                      {UNIT_SUGGESTIONS.map(u => <option key={u} value={u} />)}
                    </datalist>
                  </div>
                </div>
                <div aria-live="polite" aria-atomic="true">
                  {(errors.targetValue || errors.unit) && (
                    <p className="text-[10px] text-red-500 dark:text-red-400">{errors.targetValue || errors.unit}</p>
                  )}
                </div>

                <div>
                  <FieldLabel htmlFor={id('m-deadline')} step={steps.deadline}>Date limite</FieldLabel>
                  <DatePicker
                    id={id('m-deadline')}
                    value={form.metric.deadline}
                    onChange={v => { setMetric('deadline', v); if (errors.metricDeadline) setErrors(p => ({ ...p, metricDeadline: undefined })); }}
                    placeholder="Choisir une date limite"
                    error={!!errors.metricDeadline}
                  />
                  <div aria-live="polite" aria-atomic="true">
                    {errors.metricDeadline && (
                      <p className="mt-1 text-[10px] text-amber-500 dark:text-amber-400">{errors.metricDeadline}</p>
                    )}
                  </div>
                </div>

                {mode === 'edit' && (
                  <div>
                    <FieldLabel htmlFor={id('current')}>
                      Valeur actuelle <span className="text-slate-400 dark:text-slate-600">(Progression courante)</span>
                    </FieldLabel>
                    <div className="flex gap-2 items-center">
                      <InputBase id={id('current')} type="number"
                        placeholder={String(typeof form.metric.startValue === 'number' ? form.metric.startValue : 0)}
                        value={form.metric.currentValue}
                        onChange={e => setMetric('currentValue', e.target.value === '' ? '' : parseFloat(e.target.value))}
                      />
                      {form.metric.unit && (
                        <span className="text-sm text-slate-400 dark:text-slate-500 shrink-0 font-medium">{form.metric.unit}</span>
                      )}
                    </div>
                    <p className="mt-1 text-[10px] text-slate-400 dark:text-slate-500">
                      Entre {typeof form.metric.startValue === 'number' ? form.metric.startValue : 0} et {typeof form.metric.targetValue === 'number' ? form.metric.targetValue : '?'} {form.metric.unit}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* ── Project fields ── */}
            {form.type === 'project' && (
              <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-200">
                <div>
                  <FieldLabel htmlFor={id('p-deadline')} step={steps.deadline}>
                    Date limite <span className="text-slate-400 dark:text-slate-600">(Livraison)</span>
                  </FieldLabel>
                  <DatePicker
                    id={id('p-deadline')}
                    value={form.project.deadline}
                    onChange={v => { setProject('deadline', v); if (errors.projectDeadline) setErrors(p => ({ ...p, projectDeadline: undefined })); }}
                    placeholder="Choisir une date de livraison"
                    error={!!errors.projectDeadline}
                  />
                  <div aria-live="polite" aria-atomic="true">
                    {errors.projectDeadline && (
                      <p className="mt-1 text-[10px] text-amber-500 dark:text-amber-400">{errors.projectDeadline}</p>
                    )}
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <FieldLabel htmlFor={id('milestone-input')} step={steps.milestones}>
                      Sous-étapes clés <span className="text-slate-400 dark:text-slate-600">(Optionnel)</span>
                    </FieldLabel>
                    <span className={`text-[10px] font-bold mb-2 ${
                      form.project.milestones.length >= MAX_MILESTONES
                        ? 'text-amber-500 dark:text-amber-400'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}>
                      {form.project.milestones.length}/{MAX_MILESTONES}
                    </span>
                  </div>
                  <div className="flex gap-2 mb-2">
                    <InputBase id={id('milestone-input')} type="text" maxLength={80}
                      placeholder="Ex : Finaliser le cahier des charges"
                      value={milestoneInput}
                      disabled={form.project.milestones.length >= MAX_MILESTONES}
                      onChange={e => setMilestoneInput(e.target.value)}
                      onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addMilestone(); } }}
                    />
                    <button type="button" onClick={addMilestone}
                      disabled={!milestoneInput.trim() || form.project.milestones.length >= MAX_MILESTONES}
                      className="cursor-pointer shrink-0 px-3 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 hover:text-indigo-600 dark:hover:text-indigo-400 hover:border-indigo-300 dark:hover:border-indigo-700 disabled:opacity-30 disabled:cursor-not-allowed transition-all duration-150">
                      <Plus size={15} strokeWidth={2} />
                    </button>
                  </div>
                  {form.project.milestones.length > 0 && (
                    <ul className="space-y-1.5 mt-2">
                      {form.project.milestones.map((m, i, arr) => (
                        <li key={m.id} className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60 group transition-colors duration-200">
                          <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 w-4 shrink-0 text-right">{i + 1}.</span>
                          <span className="flex-1 text-xs font-medium text-slate-700 dark:text-slate-300 truncate">{m.label}</span>
                          <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-all duration-150 shrink-0">
                            <button type="button" onClick={() => moveMilestone(m.id, 'up')} disabled={i === 0}
                              aria-label="Monter l'étape"
                              className="cursor-pointer p-1 text-slate-400 dark:text-slate-500 hover:text-indigo-500 dark:hover:text-indigo-400 disabled:opacity-20 disabled:cursor-default rounded transition-colors duration-100">
                              <ChevronUp size={12} strokeWidth={2} />
                            </button>
                            <button type="button" onClick={() => moveMilestone(m.id, 'down')} disabled={i === arr.length - 1}
                              aria-label="Descendre l'étape"
                              className="cursor-pointer p-1 text-slate-400 dark:text-slate-500 hover:text-indigo-500 dark:hover:text-indigo-400 disabled:opacity-20 disabled:cursor-default rounded transition-colors duration-100">
                              <ChevronDown size={12} strokeWidth={2} />
                            </button>
                            <button type="button" onClick={() => removeMilestone(m.id)}
                              aria-label="Supprimer l'étape"
                              className="cursor-pointer p-1 text-slate-400 dark:text-slate-500 hover:text-red-500 dark:hover:text-red-400 rounded transition-colors duration-100 ml-0.5">
                              <Trash2 size={12} strokeWidth={2} />
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}

            {/* ── System fields ── */}
            {form.type === 'system' && (
              <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-200">
                <div>
                  <FieldLabel htmlFor={id('freq')} step={steps.frequency}>
                    Fréquence <span className="text-slate-400 dark:text-slate-600">(Cadence)</span>
                  </FieldLabel>
                  <div id={id('freq')} className="grid grid-cols-3 gap-1.5 mb-4">
                    {FREQUENCY_OPTIONS.map(f => (
                      <button key={f.id} type="button"
                        onClick={() => setSystem('frequency', f.id)}
                        className={`cursor-pointer px-3 py-2 rounded-xl text-[11px] font-bold border transition-all duration-150 ${
                          form.system.frequency === f.id ? T_FREQ_ON : T_FREQ_OFF
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  <div>
                    <label className={`block ${T_SUBLABEL} mb-2`}>
                      Répétitions {currentFreq.label.toLowerCase()}
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {currentFreq.periods.map(n => {
                        const val    = parseInt(n);
                        const active = form.system.timesPerPeriod === val;
                        return (
                          <button key={n} type="button" onClick={() => setSystem('timesPerPeriod', val)}
                            className={`cursor-pointer min-w-9 h-9 px-3 rounded-xl text-xs font-bold border transition-all duration-150 ${
                              active ? T_FREQ_ON : T_FREQ_OFF
                            }`}
                          >
                            {n}×
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="mt-3 flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-50/50 dark:bg-indigo-900/10 border border-indigo-100 dark:border-indigo-800/40 transition-colors duration-300">
                    <Zap size={11} strokeWidth={2} className="text-indigo-500 dark:text-indigo-400 shrink-0" aria-hidden="true" />
                    <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
                      {form.system.timesPerPeriod}× {currentFreq.label.toLowerCase()}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* ── Anchor ── */}
            <div>
              <FieldLabel htmlFor={id('anchor')} step={steps.anchor}>
                L'ancrage <span className="text-slate-400 dark:text-slate-600">(Le Pourquoi)</span>
              </FieldLabel>
              <TextareaBase id={id('anchor')} rows={2} maxLength={200}
                placeholder={ANCHOR_PLACEHOLDERS[form.type]}
                value={form.anchor}
                onChange={e => set('anchor', e.target.value)}
              />
            </div>

            {/* ── Icon picker ── */}
            <div>
              <FieldLabel htmlFor={id('icon-btn')}>Icône visuelle</FieldLabel>
              <div className="relative">
                <button id={id('icon-btn')} type="button"
                  onClick={() => setIconOpen(v => !v)}
                  aria-haspopup="listbox"
                  aria-expanded={iconOpen}
                  className="cursor-pointer flex items-center gap-2.5 px-3 py-2.5 rounded-xl w-full border text-left transition-all duration-150 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-indigo-300 dark:hover:border-indigo-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <span className="text-indigo-600 dark:text-indigo-400">{selectedIcon.icon}</span>
                  <span className="text-sm font-medium text-slate-700 dark:text-slate-200 flex-1">{selectedIcon.label}</span>
                  <ChevronDown size={14} strokeWidth={2}
                    className={`text-slate-400 dark:text-slate-500 transition-transform duration-200 ${iconOpen ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                  />
                </button>
                {iconOpen && (
                  <div role="listbox" aria-label="Choisir une icône"
                    className="absolute top-full left-0 right-0 mt-1.5 z-50 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xl shadow-slate-200/60 dark:shadow-black/40 p-2 grid grid-cols-3 sm:grid-cols-4 gap-1 animate-in fade-in zoom-in-95 duration-150 transition-colors duration-300"
                  >
                    {ICON_OPTIONS.map(item => (
                      <button key={item.key} type="button" role="option" aria-selected={form.iconKey === item.key}
                        onClick={() => { set('iconKey', item.key); setIconOpen(false); }}
                        className={`cursor-pointer flex flex-col items-center gap-1 px-2 py-2.5 rounded-xl transition-all duration-150 ${
                          form.iconKey === item.key
                            ? 'bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400'
                            : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200'
                        }`}
                      >
                        {item.icon}
                        <span className="text-[9px] font-medium leading-none text-center">{item.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

          </div>

          {/* ── Footer ── */}
          <div className={`px-4 sm:px-6 py-4 border-t ${T_DIVIDER} ${T_FOOTER} transition-colors duration-300`}>
            <div className="flex items-center justify-between text-[10px] font-bold mb-2">
              <span className="text-slate-400 dark:text-slate-500 uppercase tracking-wider">Protocole rempli</span>
              <span className={pct === 100 ? 'text-emerald-500 dark:text-emerald-400' : 'text-indigo-500 dark:text-indigo-400'}>{pct}%</span>
            </div>
            <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mb-4 shadow-inner transition-colors duration-300">
              <div
                className={`h-full rounded-full transition-all duration-500 ease-out ${pct === 100 ? 'bg-emerald-400 dark:bg-emerald-500' : 'bg-indigo-500 dark:bg-indigo-400'}`}
                style={{ width: `${pct}%` }}
                role="progressbar"
                aria-valuenow={pct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Formulaire complété"
              />
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={handleCancel} className={T_BTN_SECONDARY}>
                {embedded ? '← Retour' : 'Annuler'}
              </button>
              <button type="submit" disabled={!isReady}
                className={isReady ? T_BTN_PRIMARY : T_BTN_DISABLED}>
                {mode === 'create' ? "Sceller l'objectif" : 'Mettre à jour'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </>
  );
};

export default StrategicGoalForm;
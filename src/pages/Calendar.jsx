import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronLeft, ChevronRight, Plus, Calendar, Clock, Bell, Repeat,
  LayoutGrid, Columns2, CalendarDays, Search, X, Download, ExternalLink,
  RefreshCw, LogOut, AlertCircle, ArrowRight, ChevronDown,
} from 'lucide-react';

import CalendarEventModal from '../components/calendar/CalendarEventModal';
import CalendarMonthView  from '../components/calendar/CalendarMonthView';
import CalendarWeekView   from '../components/calendar/CalendarWeekView';
import CalendarDayView    from '../components/calendar/CalendarDayView';
import CalendarDayPanel   from '../components/calendar/CalendarDayPanel';
import CalendarTaskModal  from '../components/calendar/CalendarTaskModal';
import useGoogleCalendar  from '../hooks/useGoogleCalendar';

import {
  useLocalStorage, genId, toIso, parseIso, weekdayMon, eventMatchesDate,
  getCat, CATEGORIES, FR_DAYS_SHORT, FR_MONTHS, FR_MONTHS_SHORT, DEFAULT_EVENTS, exportICS,
} from '../components/calendar/calendarHelpers';
import { useCalendarEvents } from '../hooks/useCalendarEvents';

import {
  DAYS_OF_WEEK, calculateHours, getLogicalDate, getLogicalSortMinutes,
  isBlockActive, ICON_MAP, getDayOverrides, applyDayOverrides,
} from '../lib/capitalHelpers';

// ─────────────────────────────────────────────────────────────────────────────
// CAPITAL 24H — PANNEAU SIDEBAR
// ─────────────────────────────────────────────────────────────────────────────
const CAP_COLORS = {
  slate:   { bg: 'bg-slate-100 dark:bg-slate-800',        text: 'text-slate-600 dark:text-slate-300',   dot: 'bg-slate-400'   },
  red:     { bg: 'bg-red-100 dark:bg-red-900/30',         text: 'text-red-600 dark:text-red-400',       dot: 'bg-red-500'     },
  orange:  { bg: 'bg-orange-100 dark:bg-orange-900/30',   text: 'text-orange-600 dark:text-orange-400', dot: 'bg-orange-500'  },
  amber:   { bg: 'bg-amber-100 dark:bg-amber-900/30',     text: 'text-amber-600 dark:text-amber-400',   dot: 'bg-amber-400'   },
  emerald: { bg: 'bg-emerald-100 dark:bg-emerald-900/30', text: 'text-emerald-600 dark:text-emerald-400', dot: 'bg-emerald-500' },
  teal:    { bg: 'bg-teal-100 dark:bg-teal-900/30',       text: 'text-teal-600 dark:text-teal-400',     dot: 'bg-teal-500'    },
  blue:    { bg: 'bg-blue-100 dark:bg-blue-900/30',       text: 'text-blue-600 dark:text-blue-400',     dot: 'bg-blue-500'    },
  indigo:  { bg: 'bg-indigo-100 dark:bg-indigo-900/30',   text: 'text-indigo-600 dark:text-indigo-400', dot: 'bg-indigo-500'  },
  purple:  { bg: 'bg-purple-100 dark:bg-purple-900/30',   text: 'text-purple-600 dark:text-purple-400', dot: 'bg-purple-500'  },
  rose:    { bg: 'bg-rose-100 dark:bg-rose-900/30',       text: 'text-rose-600 dark:text-rose-400',     dot: 'bg-rose-500'    },
};
const capColor = (c) => CAP_COLORS[c] ?? CAP_COLORS.slate;

function calculateHoursLocal(start, end) {
  const toMins = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  let diff = toMins(end) - toMins(start);
  if (diff <= 0) diff += 24 * 60;
  return Math.round((diff / 60) * 10) / 10;
}

const CapitalSidePanel = ({ selectedDay, today }) => {
  const [weeklyBlocks]   = useLocalStorage('life_os_weekly_agenda_v2', {});
  const [blockOverrides] = useLocalStorage('life_os_block_overrides_v1', {});

  const currentTime = new Date();
  const logicalDate = getLogicalDate(currentTime);
  const currentMins = currentTime.getHours() * 60 + currentTime.getMinutes();

  const isoDate = selectedDay || toIso(logicalDate.getFullYear(), logicalDate.getMonth(), logicalDate.getDate());
  const isToday = isoDate === toIso(today.getFullYear(), today.getMonth(), today.getDate());

  const dayName = useMemo(() => {
    const d = new Date(isoDate + 'T00:00:00');
    const idx = d.getDay();
    return DAYS_OF_WEEK[idx === 0 ? 6 : idx - 1];
  }, [isoDate]);

  const rawBlocks = weeklyBlocks[dayName] || [];
  const dayOvr    = getDayOverrides(blockOverrides, isoDate);
  const blocks    = applyDayOverrides(rawBlocks, dayOvr);

  const sorted = useMemo(() =>
    [...blocks].sort((a, b) => {
      const toLogical = t => { const [h, m] = t.split(':').map(Number); const mins = h * 60 + m; return mins < 4 * 60 ? mins + 24 * 60 : mins; };
      return toLogical(a.startTime) - toLogical(b.startTime);
    }),
    [blocks]
  );

  const isActive = (b) => {
    const toMins = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
    const s = toMins(b.startTime), e = toMins(b.endTime);
    return s < e ? currentMins >= s && currentMins < e : currentMins >= s || currentMins < e;
  };

  const activeBlock = isToday ? sorted.find(isActive) : null;
  const totalHours  = useMemo(() => blocks.reduce((s, b) => s + calculateHoursLocal(b.startTime, b.endTime), 0), [blocks]);

  const displayDate = useMemo(() => {
    if (isToday) return "Aujourd'hui";
    return new Date(isoDate + 'T00:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'short' });
  }, [isoDate, isToday]);

  return (
    <div className="p-3 flex flex-col gap-3">
      <div className="flex items-center justify-between px-1">
        <div>
          <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">Capital 24h</p>
          <p className="text-xs font-bold text-slate-700 dark:text-slate-200 capitalize mt-0.5">{displayDate}</p>
        </div>
        <Link to="/capital24h"
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 text-[10px] font-bold transition-all cursor-pointer"
          title="Ouvrir Capital 24h">
          <Clock size={11} aria-hidden="true" />
          <span>Ouvrir</span>
          <ArrowRight size={10} aria-hidden="true" />
        </Link>
      </div>

      {activeBlock && (
        <div className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl animate-in fade-in duration-200 ${capColor(activeBlock.color).bg} ${capColor(activeBlock.color).text}`}>
          <div className={`w-1.5 h-1.5 rounded-full ${capColor(activeBlock.color).dot} animate-pulse shrink-0`} />
          <div className="flex-1 min-w-0">
            <p className="text-[10px] font-black uppercase tracking-widest opacity-70 mb-0.5">En cours</p>
            <p className="text-xs font-bold truncate">{activeBlock.title}</p>
            <p className="text-[10px] opacity-60">{activeBlock.startTime} → {activeBlock.endTime}</p>
          </div>
        </div>
      )}

      <div className="flex gap-2">
        <div className="flex-1 bg-slate-50 dark:bg-slate-800/50 rounded-xl px-3 py-2 text-center border border-slate-100 dark:border-slate-700/50">
          <p className="text-sm font-black text-slate-800 dark:text-slate-100">{sorted.length}</p>
          <p className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mt-0.5">Blocs</p>
        </div>
        <div className={`flex-1 rounded-xl px-3 py-2 text-center border ${
          Math.round(totalHours) >= 24
            ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-100 dark:border-emerald-800/30'
            : 'bg-amber-50 dark:bg-amber-900/20 border-amber-100 dark:border-amber-800/30'
        }`}>
          <p className={`text-sm font-black ${Math.round(totalHours) >= 24 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
            {Math.round(totalHours * 10) / 10}h
          </p>
          <p className={`text-[9px] font-bold uppercase tracking-widest mt-0.5 ${Math.round(totalHours) >= 24 ? 'text-emerald-500 dark:text-emerald-400' : 'text-amber-500 dark:text-amber-400'}`}>
            / 24h
          </p>
        </div>
      </div>

      {sorted.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-6 text-center">
          <Clock size={24} className="text-slate-200 dark:text-slate-700 mb-2" aria-hidden="true" />
          <p className="text-xs text-slate-400 dark:text-slate-500 font-medium">Aucun bloc planifié</p>
          <Link to="/capital24h" className="mt-2 text-[10px] font-bold text-indigo-500 dark:text-indigo-400 hover:underline cursor-pointer">
            Configurer →
          </Link>
        </div>
      ) : (
        <div className="space-y-1 max-h-64 overflow-y-auto" style={{ scrollbarWidth: 'thin' }}>
          {sorted.map(block => {
            const active = isToday && isActive(block);
            const Icon   = ICON_MAP[block.iconName] || Clock;
            const col    = capColor(block.color || 'slate');
            const hours  = calculateHoursLocal(block.startTime, block.endTime);
            return (
              <div key={block.id}
                className={`flex items-center gap-2.5 px-2.5 py-2 rounded-xl border transition-all ${
                  active
                    ? `${col.bg} border-current/20 shadow-sm`
                    : 'bg-white dark:bg-slate-900/50 border-slate-100 dark:border-slate-800 hover:border-slate-200 dark:hover:border-slate-700'
                }`}>
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${col.bg} ${col.text}`}>
                  <Icon size={13} strokeWidth={2.5} aria-hidden="true" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`text-xs font-bold truncate ${active ? col.text : 'text-slate-700 dark:text-slate-200'}`}>{block.title}</p>
                  <p className="text-[10px] text-slate-400 dark:text-slate-500">{block.startTime} · {hours}h</p>
                </div>
                {active && <span className={`w-1.5 h-1.5 rounded-full ${col.dot} animate-pulse shrink-0`} aria-hidden="true" />}
              </div>
            );
          })}
        </div>
      )}

      <Link to="/capital24h"
        className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-400 dark:text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:border-indigo-300 dark:hover:border-indigo-700 hover:bg-indigo-50 dark:hover:bg-indigo-900/10 transition-all cursor-pointer">
        <Clock size={11} aria-hidden="true" /> Gérer mon Capital 24h
      </Link>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// SÉLECTEUR DE VUE — dropdown
// Fix : z-[200] pour passer au-dessus du panel sidebar (z-10 implicite)
// ─────────────────────────────────────────────────────────────────────────────
const VIEW_OPTIONS = [
  { id: 'month', icon: LayoutGrid,   label: 'Mois'    },
  { id: 'week',  icon: Columns2,     label: 'Semaine' },
  { id: 'day',   icon: CalendarDays, label: 'Jour'    },
];

const ViewDropdown = ({ view, onViewChange, onGoToday }) => {
  const [open, setOpen] = useState(false);
  const ref             = useRef(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  const current = VIEW_OPTIONS.find(v => v.id === view) || VIEW_OPTIONS[0];
  const Icon    = current.icon;

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`flex items-center gap-2 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border text-xs font-bold transition-all shadow-sm cursor-pointer active:scale-95 ${
          open
            ? 'border-indigo-400 dark:border-indigo-600 text-indigo-600 dark:text-indigo-400 ring-2 ring-indigo-100 dark:ring-indigo-900/50'
            : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-indigo-300 dark:hover:border-indigo-700 hover:text-indigo-600 dark:hover:text-indigo-400'
        }`}
      >
        <Icon size={14} aria-hidden="true" />
        <span>{current.label}</span>
        <ChevronDown size={12} className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>

      {open && (
        <div
          role="listbox"
          // Fix z-index : z-[200] > sidebar (z-10) et dropdown Google (z-50)
          className="absolute top-[calc(100%+6px)] right-0 min-w-[160px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl z-[200] overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150"
        >
          {/* Vues */}
          <div className="p-1.5 space-y-0.5">
            {VIEW_OPTIONS.map(v => {
              const VIcon    = v.icon;
              const isActive = view === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  role="option"
                  aria-selected={isActive}
                  onClick={() => { onViewChange(v.id); setOpen(false); }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-indigo-600 dark:hover:text-indigo-400'
                  }`}
                >
                  <VIcon size={14} aria-hidden="true" />
                  {v.label}
                </button>
              );
            })}
          </div>

          {/* Séparateur + Aujourd'hui */}
          <div className="border-t border-slate-100 dark:border-slate-800 p-1.5">
            <button
              type="button"
              onClick={() => { onGoToday(); setOpen(false); }}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold text-slate-500 dark:text-slate-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 hover:text-indigo-600 dark:hover:text-indigo-400 transition-all cursor-pointer"
            >
              <Calendar size={14} aria-hidden="true" />
              Aujourd'hui
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// ── BOUTON GOOGLE SYNC ────────────────────────────────────────────────────────
const GoogleSyncButton = ({ connected, syncing, lastSync, error, onConnect, onDisconnect, onSync }) => {
  const [open, setOpen] = useState(false);
  const lastSyncLabel   = lastSync ? lastSync.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : null;

  return (
    <div className="relative">
      <button type="button"
        onClick={() => connected ? setOpen(o => !o) : onConnect()}
        className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-bold transition-all shadow-sm cursor-pointer ${
          connected
            ? 'bg-white dark:bg-slate-900 border-emerald-300 dark:border-emerald-700 text-emerald-600 dark:text-emerald-400 hover:border-emerald-400'
            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:border-indigo-300 hover:text-indigo-500'
        }`}
        title={connected ? 'Google Calendar connecté' : 'Connecter Google Calendar'}>
        <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
          <path fill={connected ? '#22c55e' : '#94a3b8'} d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
          <path fill={connected ? '#22c55e' : '#94a3b8'} d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
          <path fill={connected ? '#22c55e' : '#94a3b8'} d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
          <path fill={connected ? '#22c55e' : '#94a3b8'} d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
        </svg>
        <span className="hidden sm:inline">{connected ? (lastSyncLabel ? `Sync ${lastSyncLabel}` : 'Connecté') : 'Google'}</span>
        {syncing && <RefreshCw size={12} className="animate-spin" />}
        {connected && !syncing && <ChevronRight size={12} className={`transition-transform ${open ? 'rotate-90' : ''}`} />}
      </button>

      {connected && open && (
        <div className="absolute top-[calc(100%+6px)] right-0 w-52 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Google Calendar</p>
            <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" /> Connecté
            </p>
            {lastSync && <p className="text-[10px] text-slate-400 mt-0.5">Dernière sync : {lastSync.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</p>}
          </div>
          {error && (
            <div className="px-4 py-2 bg-rose-50 dark:bg-rose-900/20 flex items-center gap-2 text-[10px] text-rose-600 dark:text-rose-400 border-b border-rose-100 dark:border-rose-900/30">
              <AlertCircle size={11} className="shrink-0" /> {error}
            </div>
          )}
          <button type="button" onClick={() => { onSync(); setOpen(false); }} disabled={syncing}
            className="w-full flex items-center gap-3 px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-bold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer disabled:opacity-50">
            <RefreshCw size={14} className={syncing ? 'animate-spin text-indigo-500' : 'text-slate-400'} />
            {syncing ? 'Synchronisation...' : 'Synchroniser maintenant'}
          </button>
          <button type="button" onClick={() => { onDisconnect(); setOpen(false); }}
            className="w-full flex items-center gap-3 px-4 py-3 hover:bg-rose-50 dark:hover:bg-rose-900/20 text-sm font-bold text-rose-500 transition-colors border-t border-slate-100 dark:border-slate-800 cursor-pointer">
            <LogOut size={14} /> Déconnecter
          </button>
        </div>
      )}
    </div>
  );
};

// ── MINI CALENDRIER ──────────────────────────────────────────────────────────
const MiniCalendar = ({ year, month, today, events, onSelectDay, selectedDay, onNavigate }) => {
  const firstDay    = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const offset      = weekdayMon(firstDay);
  const cells       = [];
  for (let i = 0; i < offset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/60 dark:border-slate-800 shadow-sm p-4">
      <div className="flex items-center justify-between mb-3">
        <button type="button" onClick={() => onNavigate(-1)}
          className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 transition-colors cursor-pointer">
          <ChevronLeft size={13} />
        </button>
        <span className="text-[12px] font-black text-slate-700 dark:text-slate-200 uppercase tracking-wide">
          {FR_MONTHS_SHORT[month]} {year}
        </span>
        <button type="button" onClick={() => onNavigate(1)}
          className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 transition-colors cursor-pointer">
          <ChevronRight size={13} />
        </button>
      </div>
      <div className="grid grid-cols-7 mb-1">
        {['L','M','M','J','V','S','D'].map((d, i) => (
          <div key={i} className="w-full text-center text-[9px] font-bold text-slate-300 dark:text-slate-600 py-1">{d}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-y-0.5">
        {cells.map((day, i) => {
          if (!day) return <div key={`e-${i}`} className="w-full aspect-square" />;
          const iso       = toIso(year, month, day);
          const isToday   = today.getFullYear() === year && today.getMonth() === month && today.getDate() === day;
          const isSel     = selectedDay === iso;
          const hasEvs    = events.some(ev => eventMatchesDate(ev, iso) && !ev._isTask);
          const hasTasks  = events.some(ev => eventMatchesDate(ev, iso) &&  ev._isTask);
          const hasGoogle = events.some(ev => eventMatchesDate(ev, iso) && ev._isGoogle && !ev._isTask);
          return (
            <button key={iso} type="button" onClick={() => onSelectDay(iso)}
              className={`w-full aspect-square flex flex-col items-center justify-center rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                isToday ? 'bg-indigo-600 text-white shadow-sm'
                : isSel ? 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400'
                : 'hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400'
              }`}>
              {day}
              {(hasEvs || hasTasks || hasGoogle) && !isToday && (
                <div className="flex gap-0.5 mt-0.5">
                  {hasEvs    && <span className={`w-1 h-1 rounded-full ${isSel ? 'bg-indigo-400' : 'bg-slate-300 dark:bg-slate-600'}`} />}
                  {hasTasks  && <span className="w-1 h-1 rounded-full bg-amber-400" />}
                  {hasGoogle && <span className="w-1 h-1 rounded-full bg-emerald-400" />}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

// ── PAGE PRINCIPALE ──────────────────────────────────────────────────────────
const CalendarPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const today    = useMemo(() => { const d = new Date(); d.setHours(0,0,0,0); return d; }, []);

  // useCalendarEvents = useLocalStorage + sync Supabase (pull au login, push debouncé).
  // Signature identique à useLocalStorage, donc le reste du composant est intouché.
  const [storedEvents, setEvents]     = useCalendarEvents(DEFAULT_EVENTS);
  // Deals Career avec dueDate → events virtuels (lecture seule, ne pas persister).
  const [dealsRaw] = useLocalStorage('life_os_deals_v1', []);
  const dealEvents = useMemo(() => {
    return (dealsRaw || [])
      .filter(d => d && !d.archived && d.dueDate)
      .map(d => ({
        id: `deal_${d.id}`,
        title: `📎 ${d.name}`,
        date: d.dueDate,
        category: 'perso',
        recurrence: 'none',
        reminder: false,
        note: d.nextAction || '',
        _isDeal: true,
        _dealId: d.id,
      }));
  }, [dealsRaw]);
  const events = useMemo(() => [...storedEvents, ...dealEvents], [storedEvents, dealEvents]);
  const [view,        setView]        = useState('month');
  const [curYear,     setCurYear]     = useState(today.getFullYear());
  const [curMonth,    setCurMonth]    = useState(today.getMonth());
  const [curDay,      setCurDay]      = useState(today);
  const [weekStart,   setWeekStart]   = useState(() => {
    const d = new Date(today); d.setDate(d.getDate() - weekdayMon(today)); return d;
  });
  const [selectedDay, setSelectedDay] = useState(null);
  const [modalData,   setModalData]   = useState(null);
  const [taskModal,   setTaskModal]   = useState(null);
  const [mounted,     setMounted]     = useState(false);
  const [search,      setSearch]      = useState('');
  const [showSearch,  setShowSearch]  = useState(false);
  const [toast,       setToast]       = useState(null);
  const [sideTab,     setSideTab]     = useState('day');
  const [miniYear,    setMiniYear]    = useState(today.getFullYear());
  const [miniMonth,   setMiniMonth]   = useState(today.getMonth());

  const { connected, syncing, lastSync, error: googleError, connect, disconnect, syncFromGoogle, pushEvent, removeEvent } = useGoogleCalendar();

  useEffect(() => { const t = setTimeout(() => setMounted(true), 30); return () => clearTimeout(t); }, []);
  useEffect(() => {
    if (location.state?.date) {
      const d = new Date(location.state.date);
      setCurYear(d.getFullYear()); setCurMonth(d.getMonth()); setCurDay(d);
      setSelectedDay(toIso(d.getFullYear(), d.getMonth(), d.getDate()));
    }
  }, [location.state]);
  useEffect(() => { if (connected) syncFromGoogle(setEvents); }, [connected]);
  useEffect(() => {
    const onKey = e => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.key === 'ArrowLeft')  { e.preventDefault(); handlePrev(); }
      if (e.key === 'ArrowRight') { e.preventDefault(); handleNext(); }
      if (e.key === 'Escape')     { setShowSearch(false); setTaskModal(null); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [view, curMonth, curYear, weekStart, curDay]);

  const prevMonth = () => { if (curMonth === 0) { setCurYear(y => y-1); setCurMonth(11); } else setCurMonth(m => m-1); };
  const nextMonth = () => { if (curMonth === 11) { setCurYear(y => y+1); setCurMonth(0); } else setCurMonth(m => m+1); };
  const prevWeek  = () => setWeekStart(d => { const n = new Date(d); n.setDate(n.getDate()-7); return n; });
  const nextWeek  = () => setWeekStart(d => { const n = new Date(d); n.setDate(n.getDate()+7); return n; });
  const prevDay   = () => setCurDay(d => { const n = new Date(d); n.setDate(n.getDate()-1); return n; });
  const nextDay   = () => setCurDay(d => { const n = new Date(d); n.setDate(n.getDate()+1); return n; });

  const handlePrev = useCallback(() => view === 'month' ? prevMonth() : view === 'week' ? prevWeek() : prevDay(), [view, curMonth, curYear, weekStart, curDay]);
  const handleNext = useCallback(() => view === 'month' ? nextMonth() : view === 'week' ? nextWeek() : nextDay(), [view, curMonth, curYear, weekStart, curDay]);

  const goToday = () => {
    setCurYear(today.getFullYear()); setCurMonth(today.getMonth()); setCurDay(new Date(today));
    const d = new Date(today); d.setDate(d.getDate() - weekdayMon(today)); setWeekStart(d);
    setSelectedDay(toIso(today.getFullYear(), today.getMonth(), today.getDate()));
  };

  const showToastMsg = (msg, type = 'success') => { setToast({ msg, type }); setTimeout(() => setToast(null), 2800); };
  const openAdd  = (iso, time = '') => setModalData({ ev: null, prefill: { date: iso, time } });
  const openEdit = (ev, iso) => {
    if (ev._isTask) { setTaskModal(ev); return; }
    if (ev._isDeal) { navigate('/career'); return; }
    setModalData({ ev, prefill: null });
    if (iso) { setSelectedDay(iso); setSideTab('day'); }
  };

  const handleSave = async (form) => {
    const isNew = !modalData.ev;
    const saved = isNew ? { ...form, id: genId() } : { ...form, id: modalData.ev.id, googleId: modalData.ev.googleId };
    setEvents(prev => isNew ? [saved, ...prev] : prev.map(e => e.id === saved.id ? saved : e));
    if (connected) {
      const googleId = await pushEvent(saved);
      if (googleId) setEvents(prev => prev.map(e => e.id === saved.id ? { ...e, googleId, _isGoogle: true } : e));
    }
    showToastMsg(isNew ? 'Événement créé' : 'Événement modifié');
    setModalData(null);
  };

  const handleDelete = async (id) => {
    const ev = events.find(e => e.id === id);
    setEvents(prev => prev.filter(e => e.id !== id));
    if (connected && ev) await removeEvent(ev);
    setModalData(null);
    showToastMsg('Événement supprimé', 'delete');
  };

  const handleDrop = async (evId, newIso) => {
    setEvents(prev => prev.map(e => e.id === evId ? { ...e, date: newIso } : e));
    if (connected) { const ev = events.find(e => e.id === evId); if (ev) await pushEvent({ ...ev, date: newIso }); }
    showToastMsg('Événement déplacé');
  };

  const syncCapitalOverride = (ev, newIso, newTime) => {
    if (!ev?._capitalBlockId || !newTime) return;
    let durMins = 60;
    if (ev.time && ev.timeEnd) {
      const [sh, sm] = ev.time.split(':').map(Number);
      const [eh, em] = ev.timeEnd.split(':').map(Number);
      durMins = Math.max((eh * 60 + em) - (sh * 60 + sm), 15);
    }
    const [nh, nm] = newTime.split(':').map(Number);
    const endMins  = nh * 60 + nm + durMins;
    const newEnd   = `${String(Math.floor(endMins / 60) % 24).padStart(2,'0')}:${String(endMins % 60).padStart(2,'0')}`;
    try {
      const key = `${newIso}_${ev._capitalBlockId}`;
      const overrides = JSON.parse(localStorage.getItem('life_os_block_overrides_v1') || '{}');
      overrides[key] = { startTime: newTime, endTime: newEnd };
      localStorage.setItem('life_os_block_overrides_v1', JSON.stringify(overrides));
    } catch {}
  };

  const handleReschedule = async (evId, newIso, newTime) => {
    const ev = events.find(e => e.id === evId);
    setEvents(prev => prev.map(e => e.id === evId ? { ...e, date: newIso, time: newTime } : e));
    syncCapitalOverride(ev, newIso, newTime);
    if (connected && ev) await pushEvent({ ...ev, date: newIso, time: newTime });
    showToastMsg('Événement déplacé');
  };

  const todayIso    = toIso(today.getFullYear(), today.getMonth(), today.getDate());
  const todayEvents = events.filter(ev => eventMatchesDate(ev, todayIso));
  const weekEndDate = new Date(weekStart); weekEndDate.setDate(weekEndDate.getDate() + 6);

  const weekEvents = useMemo(() => {
    const res = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(weekStart); d.setDate(d.getDate() + i);
      const iso = toIso(d.getFullYear(), d.getMonth(), d.getDate());
      events.filter(ev => eventMatchesDate(ev, iso)).forEach(ev => res.push({ ...ev, _iso: iso, _d: d }));
    }
    return res.sort((a, b) => a._iso.localeCompare(b._iso) || (a.time || '').localeCompare(b.time || ''));
  }, [events, weekStart]);

  const searchResults = useMemo(() => {
    if (!search.trim()) return [];
    const q = search.toLowerCase();
    return events.filter(ev => ev.title.toLowerCase().includes(q) || (ev.note || '').toLowerCase().includes(q)).slice(0, 8);
  }, [search, events]);

  const navTitle = view === 'month'
    ? `${FR_MONTHS[curMonth]} ${curYear}`
    : view === 'week'
    ? `${weekStart.getDate()} ${FR_MONTHS_SHORT[weekStart.getMonth()]} — ${weekEndDate.getDate()} ${FR_MONTHS_SHORT[weekEndDate.getMonth()]} ${weekEndDate.getFullYear()}`
    : `${curDay.getDate()} ${FR_MONTHS[curDay.getMonth()]} ${curDay.getFullYear()}`;

  const handleMiniNav = delta => {
    const m = miniMonth + delta;
    if (m < 0)       { setMiniYear(y => y-1); setMiniMonth(11); }
    else if (m > 11) { setMiniYear(y => y+1); setMiniMonth(0); }
    else setMiniMonth(m);
  };

  const handleMiniSelect = iso => {
    const d = parseIso(iso);
    setCurYear(d.getFullYear()); setCurMonth(d.getMonth()); setCurDay(d);
    setMiniYear(d.getFullYear()); setMiniMonth(d.getMonth());
    setSelectedDay(iso === selectedDay ? null : iso);
    setSideTab('day');
    if (view === 'week') { const ws = new Date(d); ws.setDate(ws.getDate() - weekdayMon(d)); setWeekStart(ws); }
  };

  const btnGhost        = "p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:border-indigo-300 dark:hover:border-indigo-700 hover:text-indigo-500 transition-all shadow-sm cursor-pointer";
  const todayEventCount = todayEvents.filter(e => !e._isTask).length;
  const todayTaskCount  = todayEvents.filter(e =>  e._isTask).length;

  const SIDE_TABS = [
    { id: 'day',     label: 'Jour'   },
    { id: 'week',    label: 'Sem.'   },
    { id: 'cats',    label: 'Catég.' },
    { id: 'capital', label: '24h'    },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 text-slate-800 dark:text-slate-200 font-sans p-4 md:p-8 relative selection:bg-indigo-100 dark:selection:bg-indigo-900/50 transition-colors duration-150 animate-in fade-in slide-in-from-bottom-2 duration-300" translate="no">
      <div className="fixed inset-0 z-0 pointer-events-none opacity-40 dark:hidden bg-[radial-gradient(#CBD5E1_1px,transparent_1px)] bg-size-[24px_24px]" />
      <div className="fixed inset-0 z-0 pointer-events-none hidden dark:block opacity-25 bg-[radial-gradient(#1E293B_1px,transparent_1px)] bg-size-[24px_24px]" />

      <div className="relative z-10 max-w-7xl mx-auto">

        {/* ── HEADER ── */}
        <div className={`relative z-20 flex justify-between items-center mb-6 gap-4 transition-all duration-300 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-3'}`}>

          {/* Gauche : retour + titre */}
          <div className="flex items-center gap-3 min-w-0">
            <Link to="/dashboard"
              className="shrink-0 p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:border-slate-300 hover:-translate-x-0.5 transition-all shadow-sm cursor-pointer">
              <ChevronLeft size={18} strokeWidth={2.5} />
            </Link>
            <div className="min-w-0">
              <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
                <Calendar size={22} className="text-indigo-500 shrink-0" />
                <span className="truncate">Calendrier</span>
              </h1>
              <p className="text-[11px] text-slate-400 dark:text-slate-500 font-medium mt-0.5">
                {todayEventCount === 0 && todayTaskCount === 0
                  ? "Aucun événement aujourd'hui"
                  : [
                      todayEventCount > 0 && `${todayEventCount} événement${todayEventCount > 1 ? 's' : ''}`,
                      todayTaskCount  > 0 && `${todayTaskCount} tâche${todayTaskCount > 1 ? 's' : ''}`,
                    ].filter(Boolean).join(' · ')}
              </p>
            </div>
          </div>

          {/* Droite — ordre logique :
              1. Recherche     (outil de consultation)
              2. Capital 24h   (lien vers outil lié)
              3. Google Sync   (service externe)
              4. Vue dropdown  (contrôle de la vue courante)
              5. + Événement   (action principale)
          */}
          <div className="flex items-center gap-2 shrink-0">

            {/* 1. Recherche */}
            <div className="relative">
              {showSearch ? (
                <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 border border-indigo-300 dark:border-indigo-700 rounded-xl px-3 py-2 shadow-sm">
                  <Search size={13} className="text-slate-400 shrink-0" />
                  <input autoFocus type="text" value={search} onChange={e => setSearch(e.target.value)}
                    placeholder="Rechercher…"
                    className="w-36 text-xs font-bold bg-transparent outline-none text-slate-700 dark:text-slate-200 placeholder:text-slate-400" />
                  <button type="button" onClick={() => { setShowSearch(false); setSearch(''); }} className="cursor-pointer">
                    <X size={13} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300" />
                  </button>
                </div>
              ) : (
                <button type="button" onClick={() => setShowSearch(true)} className={btnGhost} title="Rechercher">
                  <Search size={15} />
                </button>
              )}
              {search && searchResults.length > 0 && (
                <div className="absolute top-full right-0 mt-2 w-72 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150">
                  {searchResults.map(ev => {
                    const cat = getCat(ev.category);
                    return (
                      <div key={ev.id} onClick={() => { openEdit(ev); setSearch(''); setShowSearch(false); }}
                        className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer transition-colors">
                        <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${cat.dot}`} />
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate flex items-center gap-1.5">
                            {ev._isTask   && <span className="text-amber-500 text-[9px] font-black">✓</span>}
                            {ev._isGoogle && <span className="text-emerald-500 text-[9px] font-black">G</span>}
                            {ev.title}
                          </div>
                          <div className="text-[10px] text-slate-400">{ev.date}{ev.time ? ` · ${ev.time}` : ''}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
              {search && searchResults.length === 0 && (
                <div className="absolute top-full right-0 mt-2 w-48 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl z-50 px-4 py-3 text-xs text-slate-400 italic">
                  Aucun résultat
                </div>
              )}
            </div>

            {/* 2. Capital 24h */}
            <Link to="/capital24h"
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:border-indigo-300 dark:hover:border-indigo-700 hover:text-indigo-600 dark:hover:text-indigo-400 transition-all shadow-sm text-xs font-bold cursor-pointer"
              title="Capital 24h">
              <Clock size={14} aria-hidden="true" />
              <span className="hidden md:inline">Capital 24h</span>
            </Link>

            {/* 3. Google Sync */}
            <GoogleSyncButton
              connected={connected} syncing={syncing} lastSync={lastSync} error={googleError}
              onConnect={connect} onDisconnect={disconnect}
              onSync={() => syncFromGoogle(setEvents)}
            />

            {/* 4. Sélecteur de vue + Aujourd'hui */}
            <ViewDropdown view={view} onViewChange={setView} onGoToday={goToday} />

            {/* 5. Action principale */}
            <button type="button" onClick={() => setModalData({ ev: null, prefill: { date: todayIso } })}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-500 transition-all shadow-md shadow-indigo-500/20 active:scale-95 cursor-pointer">
              <Plus size={14} />
              <span className="hidden sm:inline">Événement</span>
            </button>
          </div>
        </div>

        {/* ── GRILLE PRINCIPALE ── */}
        <div className={`grid grid-cols-1 xl:grid-cols-[1fr_260px] gap-5 transition-all duration-300 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`} style={{ transitionDelay: '80ms' }}>

          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/60 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 dark:border-slate-800">
              <button type="button" onClick={handlePrev}
                className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 transition-colors active:scale-95 cursor-pointer">
                <ChevronLeft size={17} />
              </button>
              <h2 className="text-sm font-black text-slate-900 dark:text-white tracking-tight">{navTitle}</h2>
              <button type="button" onClick={handleNext}
                className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 transition-colors active:scale-95 cursor-pointer">
                <ChevronRight size={17} />
              </button>
            </div>
            <div className={view === 'month' ? '' : 'p-4'}>
              {view === 'month' && (
                <CalendarMonthView year={curYear} month={curMonth} events={events} today={today}
                  onDayClick={iso => setSelectedDay(iso === selectedDay ? null : iso)}
                  onEventClick={openEdit} onDrop={handleDrop} />
              )}
              {view === 'week' && (
                <CalendarWeekView weekStart={weekStart} events={events} today={today}
                  onSlotClick={openAdd} onEventClick={ev => openEdit(ev, null)}
                  onReschedule={handleReschedule} />
              )}
              {view === 'day' && (
                <CalendarDayView date={curDay} events={events}
                  onSlotClick={openAdd} onEventClick={ev => openEdit(ev, null)}
                  onReschedule={handleReschedule} />
              )}
            </div>
          </div>

          {/* ── SIDEBAR ── */}
          <div className="flex flex-col gap-4">
            <MiniCalendar year={miniYear} month={miniMonth} today={today} events={events}
              onSelectDay={handleMiniSelect} selectedDay={selectedDay} onNavigate={handleMiniNav} />

            <div className={`bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/60 dark:border-slate-800 shadow-sm overflow-hidden flex-1 transition-all duration-300 ${mounted ? 'opacity-100' : 'opacity-0'}`}
              style={{ transitionDelay: '160ms' }}>
              <div className="flex border-b border-slate-100 dark:border-slate-800 px-2 pt-2 gap-0.5">
                {SIDE_TABS.map(tab => (
                  <button key={tab.id} type="button" onClick={() => setSideTab(tab.id)}
                    className={`flex-1 pb-2.5 text-[11px] font-bold transition-colors rounded-t-lg cursor-pointer ${
                      sideTab === tab.id
                        ? 'text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-500'
                        : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'
                    }`}>
                    {tab.label}
                  </button>
                ))}
              </div>

              {sideTab === 'day' && (
                selectedDay ? (
                  <CalendarDayPanel iso={selectedDay} events={events} onAdd={openAdd}
                    onEventClick={ev => openEdit(ev, selectedDay)}
                    onClose={() => setSelectedDay(null)}
                    onReorder={() => {}} />
                ) : (
                  <div className="p-6 flex flex-col items-center justify-center text-center min-h-[140px]">
                    <Calendar size={28} className="text-slate-200 dark:text-slate-700 mb-3" />
                    <p className="text-xs font-semibold text-slate-400 dark:text-slate-500">Cliquez sur un jour</p>
                    <p className="text-[10px] text-slate-300 dark:text-slate-600 mt-0.5">pour afficher ses événements</p>
                  </div>
                )
              )}

              {sideTab === 'week' && (
                <div className="p-3 space-y-1 max-h-72 overflow-y-auto">
                  <div className="flex items-center justify-between px-1 pb-2">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Cette semaine</span>
                    <span className="text-[10px] font-bold text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">{weekEvents.length}</span>
                  </div>
                  {weekEvents.length === 0 ? (
                    <div className="text-center py-6"><p className="text-xs text-slate-400 italic">Semaine libre ✨</p></div>
                  ) : weekEvents.map(ev => {
                    const cat     = getCat(ev.category);
                    const isToday = ev._iso === todayIso;
                    return (
                      <div key={`${ev.id}-${ev._iso}`}
                        onClick={() => { openEdit(ev, ev._iso); setSideTab('day'); }}
                        className={`flex items-center gap-2.5 p-2.5 rounded-xl cursor-pointer transition-all hover:shadow-sm ${
                          isToday
                            ? `${cat.pill} border ${cat.border}`
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/50 border border-transparent hover:border-slate-100 dark:hover:border-slate-700/50'
                        }`}>
                        <span className={`w-2 h-2 rounded-full shrink-0 ${cat.dot}`} />
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-bold text-slate-700 dark:text-slate-200 truncate flex items-center gap-1.5">
                            {ev._isTask   && <span className="text-amber-500 text-[9px] font-black shrink-0">✓</span>}
                            {ev._isGoogle && !ev._isTask && <span className="text-emerald-500 text-[9px] font-black shrink-0">G</span>}
                            {ev.title}
                          </div>
                          <div className="text-[10px] text-slate-400 flex items-center gap-1">
                            {FR_DAYS_SHORT[weekdayMon(ev._d)]} {ev._d.getDate()}
                            {ev.time && <><span>·</span>{ev.time}</>}
                          </div>
                        </div>
                        {ev.reminder && <Bell size={10} className="text-indigo-400 shrink-0" />}
                        {ev.recurrence !== 'none' && !ev._isTask && <Repeat size={10} className="text-slate-300 shrink-0" />}
                      </div>
                    );
                  })}
                </div>
              )}

              {sideTab === 'cats' && (
                <div className="p-4">
                  <div className="space-y-0.5">
                    {CATEGORIES.map(cat => {
                      const count     = events.filter(ev => ev.category === cat.id && !ev._isTask).length;
                      const taskCount = events.filter(ev => ev.category === cat.id &&  ev._isTask).length;
                      return (
                        <div key={cat.id} className="flex items-center gap-2.5 px-2 py-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                          <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${cat.dot}`} />
                          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex-1 truncate">{cat.label}</span>
                          <div className="flex items-center gap-1.5">
                            {count > 0 && <span className="text-[10px] font-black text-slate-400 tabular-nums">{count}</span>}
                            {taskCount > 0 && (
                              <span className="text-[10px] font-black text-amber-500 tabular-nums flex items-center gap-0.5">
                                <span className="text-[8px]">✓</span>{taskCount}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex flex-wrap items-center gap-3 mt-3 px-2">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-indigo-100 dark:bg-indigo-500/20 border border-indigo-200" />
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Événement</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-amber-50 dark:bg-amber-900/20 border border-dashed border-amber-300" />
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Tâche</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-300" />
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Google</span>
                    </div>
                  </div>
                  <button type="button" onClick={() => exportICS(events)}
                    className="mt-4 w-full flex items-center justify-center gap-2 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-500 hover:border-emerald-300 hover:text-emerald-600 transition-all cursor-pointer">
                    <Download size={12} /> Exporter .ics
                  </button>
                </div>
              )}

              {sideTab === 'capital' && (
                <CapitalSidePanel selectedDay={selectedDay} today={today} />
              )}
            </div>
          </div>
        </div>
      </div>

      {modalData && (
        <CalendarEventModal ev={modalData.ev} prefill={modalData.prefill}
          onSave={handleSave} onDelete={handleDelete} onClose={() => setModalData(null)}
          key={modalData.ev?.id ?? 'new'} />
      )}
      {taskModal && (
        <CalendarTaskModal ev={taskModal} onClose={() => setTaskModal(null)} getCat={getCat} />
      )}
      {toast && (
        <div className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-[200] flex items-center gap-2.5 px-5 py-3 rounded-2xl shadow-xl text-sm font-bold animate-in fade-in slide-in-from-bottom-3 duration-300 ${
          toast.type === 'delete' ? 'bg-rose-600 text-white' : 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
        }`}>
          {toast.type === 'delete' ? '🗑' : '✓'} {toast.msg}
        </div>
      )}
    </div>
  );
};

export default CalendarPage;
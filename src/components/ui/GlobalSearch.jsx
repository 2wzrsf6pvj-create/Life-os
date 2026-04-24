import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search, X, Calendar, Globe, MonitorSmartphone,
  Users, ListTodo, ArrowRight,
} from 'lucide-react';

// ─────────────────────────────────────────────────────────────────────────────
// SOURCES DE DONNÉES
// ─────────────────────────────────────────────────────────────────────────────
const loadResults = (query) => {
  if (!query.trim()) return [];
  const q   = query.toLowerCase();
  const res = [];

  // Tâches logistiques
  try {
    const maintenance = JSON.parse(localStorage.getItem('life_os_maintenance_v1') || '[]');
    const adminTasks  = JSON.parse(localStorage.getItem('life_os_admin_v1') || '[]');
    [...maintenance, ...adminTasks].forEach(t => {
      const label = t.task || t.title || '';
      if (label.toLowerCase().includes(q)) {
        res.push({ id: `task_${t.id}`, type: 'Tâche', icon: ListTodo, color: 'text-orange-500', bg: 'bg-orange-50 dark:bg-orange-900/20', title: label, detail: t.category || '', path: '/logistics', state: { initialView: 'operations', openTaskId: t.id } });
      }
    });
  } catch {}

  // Contacts
  try {
    const contacts = JSON.parse(localStorage.getItem('life_os_contacts_v2') || localStorage.getItem('life_os_contacts_v1') || '[]');
    contacts.forEach(c => {
      if ((c.name || '').toLowerCase().includes(q) || (c.role || '').toLowerCase().includes(q)) {
        res.push({ id: `contact_${c.id}`, type: 'Contact', icon: Users, color: 'text-pink-500', bg: 'bg-pink-50 dark:bg-pink-900/20', title: c.name, detail: c.role || c.company || '', path: '/network', state: { openContactId: c.id } });
      }
    });
  } catch {}

  // Événements calendrier
  try {
    const events = JSON.parse(localStorage.getItem('life_os_calendar_events_v1') || '[]');
    events.forEach(ev => {
      if ((ev.title || '').toLowerCase().includes(q) || (ev.note || '').toLowerCase().includes(q)) {
        res.push({ id: `cal_${ev.id}`, type: 'Calendrier', icon: Calendar, color: 'text-indigo-500', bg: 'bg-indigo-50 dark:bg-indigo-900/20', title: ev.title, detail: ev.date + (ev.time ? ` · ${ev.time}` : ''), path: '/calendar', state: { date: ev.date } });
      }
    });
  } catch {}

  // Sites (Tools)
  try {
    // Clé v2 (v1 était orpheline — useToolsEngine écrit en v2 depuis un moment)
    const tools = JSON.parse(localStorage.getItem('life_os_tools_v2') || '[]');
    tools.forEach(t => {
      if ((t.name || '').toLowerCase().includes(q) || (t.desc || '').toLowerCase().includes(q) || (t.url || '').toLowerCase().includes(q)) {
        res.push({ id: `tool_${t.id}`, type: 'Site', icon: Globe, color: 'text-emerald-500', bg: 'bg-emerald-50 dark:bg-emerald-900/20', title: t.name, detail: t.url || '', path: '/tools', href: t.url ? (t.url.startsWith('http') ? t.url : `https://${t.url}`) : null });
      }
    });
  } catch {}

  // Apps (Software)
  try {
    const apps = JSON.parse(localStorage.getItem('life_os_appstack_v2') || '[]');
    apps.forEach(a => {
      if ((a.name || '').toLowerCase().includes(q) || (a.role || '').toLowerCase().includes(q) || (a.category || '').toLowerCase().includes(q)) {
        res.push({ id: `app_${a.id}`, type: 'App', icon: MonitorSmartphone, color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-900/20', title: a.name, detail: a.role || a.category || '', path: '/software' });
      }
    });
  } catch {}

  const ORDER = ['Tâche', 'Contact', 'Calendrier', 'Site', 'App'];
  return res.sort((a, b) => ORDER.indexOf(a.type) - ORDER.indexOf(b.type)).slice(0, 8);
};

// ─────────────────────────────────────────────────────────────────────────────
// COMPOSANT
// ─────────────────────────────────────────────────────────────────────────────
const GlobalSearch = () => {
  const [open,    setOpen]    = useState(false);
  const [query,   setQuery]   = useState('');
  const [focused, setFocused] = useState(0);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  const results = useMemo(() => loadResults(query), [query]);

  // ── Ouverture via ⌘K natif OU CustomEvent depuis le bouton Header ─────────
  useEffect(() => {
    const openSearch = () => {
      setOpen(v => !v);
    };

    const onKeydown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        openSearch();
      }
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };

    // ⌘K / Ctrl+K natif
    document.addEventListener('keydown', onKeydown);
    // CustomEvent dispatché par le bouton loupe du Header
    window.addEventListener('life_os_search_open', openSearch);

    return () => {
      document.removeEventListener('keydown', onKeydown);
      window.removeEventListener('life_os_search_open', openSearch);
    };
  }, []);

  // Focus input à l'ouverture
  useEffect(() => {
    if (open) {
      setQuery('');
      setFocused(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open]);

  // Navigation clavier dans les résultats
  useEffect(() => {
    if (!open || results.length === 0) return;
    const handler = (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); setFocused(f => Math.min(f + 1, results.length - 1)); }
      if (e.key === 'ArrowUp')   { e.preventDefault(); setFocused(f => Math.max(f - 1, 0)); }
      if (e.key === 'Enter') {
        e.preventDefault();
        if (results[focused]) handleSelect(results[focused]);
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [open, results, focused]);

  const handleSelect = useCallback((result) => {
    setOpen(false);
    if (result.href) {
      window.open(result.href, '_blank', 'noopener,noreferrer');
    } else {
      navigate(result.path, result.state ? { state: result.state } : undefined);
    }
  }, [navigate]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[300] flex items-start justify-center pt-[15vh] px-4"
      onClick={() => setOpen(false)}
    >
      {/* Overlay */}
      <div className="absolute inset-0 bg-slate-900/40 dark:bg-black/60 backdrop-blur-sm animate-in fade-in duration-150" />

      {/* Panel */}
      <div
        className="relative w-full max-w-xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden animate-in fade-in zoom-in-95 slide-in-from-top-4 duration-200"
        onClick={e => e.stopPropagation()}
      >
        {/* Input */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-100 dark:border-slate-800">
          <Search size={18} className="text-slate-400 dark:text-slate-500 shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={e => { setQuery(e.target.value); setFocused(0); }}
            placeholder="Rechercher une tâche, un contact, un événement…"
            className="flex-1 bg-transparent text-sm font-medium text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 outline-none"
            aria-label="Recherche globale"
          />
          {query && (
            <button type="button" onClick={() => setQuery('')}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer">
              <X size={14} aria-hidden="true" />
            </button>
          )}
          <kbd className="hidden sm:flex items-center px-1.5 py-0.5 text-[9px] font-black text-slate-400 border border-slate-200 dark:border-slate-700 rounded-md">
            ESC
          </kbd>
        </div>

        {/* Résultats */}
        {query.trim() ? (
          <div className="max-h-80 overflow-y-auto" style={{ scrollbarWidth: 'thin' }}>
            {results.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-slate-400 dark:text-slate-500">
                <Search size={24} className="mb-2 opacity-30" aria-hidden="true" />
                <p className="text-sm font-medium">Aucun résultat pour « {query} »</p>
              </div>
            ) : (
              <div className="p-1.5 space-y-0.5">
                {results.map((r, i) => {
                  const Icon = r.icon;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => handleSelect(r)}
                      onMouseEnter={() => setFocused(i)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all cursor-pointer ${
                        focused === i ? 'bg-indigo-50 dark:bg-indigo-900/30' : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${r.bg}`}>
                        <Icon size={14} className={r.color} aria-hidden="true" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-slate-800 dark:text-slate-200 truncate">{r.title}</p>
                        {r.detail && <p className="text-[10px] text-slate-400 dark:text-slate-500 truncate">{r.detail}</p>}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className={`text-[9px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded-md ${r.bg} ${r.color}`}>
                          {r.type}
                        </span>
                        <ArrowRight size={12} className={focused === i ? r.color : 'text-slate-300 dark:text-slate-600'} aria-hidden="true" />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          /* Hint sources */
          <div className="px-4 py-3 flex items-center gap-4 flex-wrap">
            {[
              { label: 'Tâches',     Icon: ListTodo,          color: 'text-orange-400'  },
              { label: 'Contacts',   Icon: Users,              color: 'text-pink-400'    },
              { label: 'Calendrier', Icon: Calendar,           color: 'text-indigo-400'  },
              { label: 'Sites',      Icon: Globe,              color: 'text-emerald-400' },
              { label: 'Apps',       Icon: MonitorSmartphone,  color: 'text-blue-400'    },
            ].map(({ label, Icon, color }) => (
              <span key={label} className={`flex items-center gap-1 text-[10px] font-bold ${color} opacity-60`}>
                <Icon size={11} aria-hidden="true" /> {label}
              </span>
            ))}
            <span className="ml-auto flex items-center gap-1 text-[10px] text-slate-300 dark:text-slate-600 font-bold">
              <kbd className="px-1 py-0.5 border border-slate-200 dark:border-slate-700 rounded text-[9px]">↑↓</kbd> naviguer
              <kbd className="px-1 py-0.5 border border-slate-200 dark:border-slate-700 rounded text-[9px] ml-1">↵</kbd> ouvrir
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

export default GlobalSearch;
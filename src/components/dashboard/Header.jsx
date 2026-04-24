import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bookmark, Bell, Calendar, Trophy, Repeat, Settings, AppWindow, Award,
  BookOpen, CheckCircle2, AlertTriangle, CreditCard, Users, ListTodo, X, Search, Trash2, LogOut,
} from 'lucide-react';
import { Logo } from '../Logo';
import { useAppContext } from '../../context/AppContext';
import { useAuth } from '../../hooks/useAuth';
import { nextRenewalDate } from '../../hooks/useSoftwareEngine';

// ─────────────────────────────────────────────────────────────────────────────
// TOOLTIP
// ─────────────────────────────────────────────────────────────────────────────
const Tooltip = ({ label, colorClass = 'bg-slate-800 dark:bg-slate-700', alignRight = false }) => (
  <div className={`absolute top-full mt-2 ${alignRight ? 'right-0' : 'left-1/2 -translate-x-1/2'} px-2.5 py-1.5 ${colorClass} text-white text-[10px] font-bold rounded-lg opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap z-[100] shadow-md`}>
    {label}
    <div className={`absolute -top-1 ${alignRight ? 'right-3' : 'left-1/2 -translate-x-1/2'} w-2 h-2 ${colorClass} rotate-45`} />
  </div>
);

const getGreeting = () => {
  const h = new Date().getHours();
  if (h >= 5  && h < 12) return 'Bonjour';
  if (h >= 12 && h < 18) return 'Bon après-midi';
  return 'Bonsoir';
};

// FIX — timezone : forcer le parse en heure locale via 'T00:00:00'
// Évite le décalage d'un jour en UTC+X (ex. abonnement "aujourd'hui" affiché -1j)
const daysUntil = (dateStr) => {
  if (!dateStr) return null;
  const target = new Date(dateStr + 'T00:00:00');
  const today  = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((target - today) / 86400000);
};

// Le state read/dismissed est maintenant remonté dans AppContext (sync Supabase).
// Les persistances localStorage y sont gérées. Plus de loadSet/saveSet ici.

// ─────────────────────────────────────────────────────────────────────────────
// GÉNÉRATION DES NOTIFICATIONS
// ─────────────────────────────────────────────────────────────────────────────
const buildNotifs = () => {
  const list    = [];
  const today   = new Date(); today.setHours(0,0,0,0);
  const todayISO = today.toISOString().split('T')[0];

  try {
    const maintenance = JSON.parse(localStorage.getItem('life_os_maintenance_v1') || '[]');
    const adminTasks  = JSON.parse(localStorage.getItem('life_os_admin_v1') || '[]');
    const allTasks = [
      ...maintenance.map(t => ({ id: `maint_${t.id}`, label: t.task  || 'Tâche', due: t.due      || null, path: '/logistics' })),
      ...adminTasks.map(t  => ({ id: `admin_${t.id}`, label: t.title || 'Tâche', due: t.deadline || null, path: '/logistics' })),
    ];
    allTasks.forEach(t => {
      const days = daysUntil(t.due);
      if (days !== null && days < 0) {
        list.push({ id: `overdue_${t.id}`, type: 'overdue', icon: ListTodo,     color: 'text-rose-500 dark:text-rose-400',   bg: 'bg-rose-50 dark:bg-rose-900/20',   border: 'border-rose-100 dark:border-rose-800/30',   title: t.label, detail: `En retard de ${Math.abs(days)}j`,            path: t.path });
      } else if (days !== null && days <= 3) {
        list.push({ id: `urgent_${t.id}`,  type: 'urgent',  icon: AlertTriangle, color: 'text-amber-500 dark:text-amber-400', bg: 'bg-amber-50 dark:bg-amber-900/20', border: 'border-amber-100 dark:border-amber-800/30', title: t.label, detail: days === 0 ? "Échéance aujourd'hui" : `Dans ${days}j`, path: t.path });
      }
    });
  } catch {}

  try {
    const apps = JSON.parse(localStorage.getItem('life_os_appstack_v2') || '[]');
    apps.forEach(app => {
      if (!app.subExpiry || !app.hasSub) return;
      // Auto-roll selon billingCycle : la date saisie par l'user est un
      // anchor, on calcule la prochaine échéance à venir pour l'affichage.
      const nextDate = nextRenewalDate(app.subExpiry, app.billingCycle || 'monthly');
      if (!nextDate) return;
      const days = Math.round((nextDate.getTime() - new Date().setHours(0, 0, 0, 0)) / 86400000);
      if (days >= 0 && days <= 30) {
        list.push({ id: `sub_${app.id || app.name}`, type: 'sub', icon: CreditCard, color: 'text-indigo-500 dark:text-indigo-400', bg: 'bg-indigo-50 dark:bg-indigo-900/20', border: 'border-indigo-100 dark:border-indigo-800/30', title: app.name, detail: days === 0 ? "Renouvellement aujourd'hui" : `Renouvellement dans ${days}j`, path: '/software' });
      }
    });
  } catch {}

  try {
    const contacts = JSON.parse(localStorage.getItem('life_os_contacts_v2') || localStorage.getItem('life_os_contacts_v1') || '[]');
    contacts
      .filter(c => {
        const last = c.interactions?.[c.interactions.length - 1]?.date || c.lastContact || 0;
        if (!last || !c.frequency) return false;
        const daysSince = Math.round((Date.now() - new Date(last).getTime()) / 86400000);
        return (daysSince / c.frequency) * 100 >= 70;
      })
      .slice(0, 3)
      .forEach(c => {
        const last      = c.interactions?.[c.interactions.length - 1]?.date || c.lastContact || 0;
        const daysSince = Math.round((Date.now() - new Date(last).getTime()) / 86400000);
        list.push({ id: `contact_${c.id}`, type: 'contact', icon: Users, color: 'text-pink-500 dark:text-pink-400', bg: 'bg-pink-50 dark:bg-pink-900/20', border: 'border-pink-100 dark:border-pink-800/30', title: c.name, detail: `Pas de contact depuis ${daysSince}j`, path: '/network' });
      });
  } catch {}

  try {
    const events = JSON.parse(localStorage.getItem('life_os_calendar_events_v1') || '[]');
    events
      .filter(ev => {
        if (ev._isTask) return false;
        if (ev.date === todayISO) return true;
        if (ev.recurrence === 'daily') return ev.date <= todayISO;
        if (ev.recurrence === 'weekly') {
          const evD = new Date(ev.date + 'T00:00:00');
          return evD <= today && evD.getDay() === today.getDay();
        }
        return false;
      })
      .slice(0, 3)
      .forEach(ev => {
        list.push({ id: `cal_${ev.id}`, type: 'calendar', icon: Calendar, color: 'text-emerald-500 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-900/20', border: 'border-emerald-100 dark:border-emerald-800/30', title: ev.title, detail: ev.time ? `Aujourd'hui à ${ev.time}` : "Aujourd'hui", path: '/calendar' });
      });
  } catch {}

  return list;
};

// ─────────────────────────────────────────────────────────────────────────────
// FIX — NotifItem extrait en dehors de NotifPanel
// Était défini DANS le corps de NotifPanel → recréé à chaque render → remontage de tous les items
// ─────────────────────────────────────────────────────────────────────────────
const TYPE_LABELS = { overdue: 'En retard', urgent: 'Urgent', sub: 'Abonnement', contact: 'Réseau', calendar: 'Calendrier' };

const NotifItem = ({ notif, isRead, onMarkRead, onClose }) => {
  const Icon = notif.icon;
  return (
    <Link
      to={notif.path}
      onClick={() => { onMarkRead(notif.id); onClose(); }}
      className={`flex items-start gap-3 px-4 py-3 transition-colors cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 ${isRead ? 'opacity-50' : ''}`}
    >
      <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${notif.bg} border ${notif.border}`}>
        <Icon size={14} className={notif.color} aria-hidden="true" />
      </div>
      <div className="flex-1 min-w-0">
        <p className={`text-xs font-bold truncate ${isRead ? 'text-slate-400 dark:text-slate-500' : 'text-slate-800 dark:text-slate-200'}`}>{notif.title}</p>
        <p className={`text-[10px] font-medium mt-0.5 ${isRead ? 'text-slate-300 dark:text-slate-600' : 'text-slate-500 dark:text-slate-400'}`}>{notif.detail}</p>
      </div>
      <span className={`text-[9px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded-md shrink-0 ${notif.bg} ${notif.color}`}>
        {TYPE_LABELS[notif.type] ?? notif.type}
      </span>
      {!isRead && <span className="w-2 h-2 rounded-full bg-indigo-500 shrink-0 mt-1.5" aria-hidden="true" />}
    </Link>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// PANNEAU NOTIFICATIONS
// ─────────────────────────────────────────────────────────────────────────────
const NotifPanel = ({ notifs, readIds, dismissedIds, onMarkRead, onMarkAllRead, onClearRead, onClose }) => {
  const visible = notifs.filter(n => !dismissedIds.has(n.id));
  const unread  = visible.filter(n => !readIds.has(n.id));
  const read    = visible.filter(n =>  readIds.has(n.id));
  const hasRead = read.length > 0;

  return (
    <div className="absolute top-full right-0 mt-3 w-[calc(100vw-2rem)] sm:w-96 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">

      <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/50">
        <div className="flex items-center gap-2">
          <h3 className="font-bold text-slate-900 dark:text-white text-sm">Notifications</h3>
          {unread.length > 0 && (
            <span className="text-[9px] font-black px-1.5 py-0.5 rounded-full bg-indigo-600 text-white">
              {unread.length}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {unread.length > 0 && (
            <button type="button" onClick={onMarkAllRead}
              className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 uppercase tracking-wider transition-colors cursor-pointer">
              Tout marquer lu
            </button>
          )}
          <button type="button" onClick={onClose} aria-label="Fermer les notifications"
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer">
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="max-h-80 overflow-y-auto divide-y divide-slate-50 dark:divide-slate-800/50" style={{ scrollbarWidth: 'thin' }}>
        {visible.length === 0 ? (
          <div className="p-8 flex flex-col items-center justify-center text-center">
            <div className="w-12 h-12 bg-slate-50 dark:bg-slate-800/50 rounded-full flex items-center justify-center mb-3">
              <CheckCircle2 size={24} className="text-emerald-500 dark:text-emerald-400" />
            </div>
            <p className="text-sm font-bold text-slate-700 dark:text-slate-200">Tout est à jour</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Votre espace de travail est propre.</p>
          </div>
        ) : (
          <>
            {unread.length > 0 && (
              <div>
                {unread.map(n => (
                  <NotifItem key={n.id} notif={n} isRead={false} onMarkRead={onMarkRead} onClose={onClose} />
                ))}
              </div>
            )}
            {hasRead && (
              <div>
                <div className="flex items-center justify-between px-4 py-2 bg-slate-50/50 dark:bg-slate-800/30">
                  <p className="text-[9px] font-black text-slate-400 dark:text-slate-600 uppercase tracking-widest">
                    Déjà lues
                  </p>
                  <button
                    type="button"
                    onClick={onClearRead}
                    aria-label="Supprimer les notifications lues"
                    className="flex items-center gap-1 text-[9px] font-black text-slate-400 dark:text-slate-500 hover:text-rose-500 dark:hover:text-rose-400 uppercase tracking-wider transition-colors cursor-pointer active:scale-95"
                  >
                    <Trash2 size={10} aria-hidden="true" />
                    Effacer
                  </button>
                </div>
                {read.map(n => (
                  <NotifItem key={n.id} notif={n} isRead={true} onMarkRead={onMarkRead} onClose={onClose} />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// HEADER
// ─────────────────────────────────────────────────────────────────────────────
const NOTIF_KEYS = new Set([
  'life_os_maintenance_v1', 'life_os_admin_v1',
  'life_os_appstack_v2',
  'life_os_contacts_v2', 'life_os_contacts_v1',
  'life_os_calendar_events_v1',
]);

const Header = ({ activeGoals = 0, systemScore = 0 }) => {
  const {
    userProfile,
    notifsRead, setNotifsRead,
    notifsDismissed, setNotifsDismissed,
  } = useAppContext();
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [notifs,      setNotifs]      = useState(buildNotifs);
  const notifRef  = useRef(null);
  const greeting  = getGreeting();

  // Conversion array (JSONB-friendly) → Set pour O(1) lookup à l'affichage.
  const readIds      = useMemo(() => new Set(notifsRead),      [notifsRead]);
  const dismissedIds = useMemo(() => new Set(notifsDismissed), [notifsDismissed]);

  // Identité affichée : priorité au name du profil, fallback sur le prefix email
  // (tout ce qui est avant le @) pour qu'un user qui vient juste de signup
  // voit son identité avant d'avoir saisi son nom complet.
  const emailPrefix = user?.email?.split('@')[0];
  const displayName = userProfile?.name || emailPrefix || 'Utilisateur';
  const firstName = displayName.split(' ')[0];
  const avatarLetter = (userProfile?.name || emailPrefix || 'U').charAt(0).toUpperCase();

  const handleSignOut = async () => {
    await signOut();
    navigate('/auth', { replace: true });
  };

  const unreadNb = notifs.filter(n => !readIds.has(n.id) && !dismissedIds.has(n.id)).length;

  useEffect(() => {
    const refresh = (e) => {
      if (!e || !e.key || NOTIF_KEYS.has(e.key)) setNotifs(buildNotifs());
    };
    window.addEventListener('storage',             refresh);
    window.addEventListener('life_os_data_update', refresh);
    return () => {
      window.removeEventListener('storage',             refresh);
      window.removeEventListener('life_os_data_update', refresh);
    };
  }, []);

  useEffect(() => {
    const h = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setIsNotifOpen(false);
    };
    if (isNotifOpen) {
      document.addEventListener('mousedown', h);
      document.addEventListener('touchstart', h);
    }
    return () => {
      document.removeEventListener('mousedown', h);
      document.removeEventListener('touchstart', h);
    };
  }, [isNotifOpen]);

  const markRead = useCallback((id) => {
    setNotifsRead(prev => prev.includes(id) ? prev : [...prev, id]);
  }, [setNotifsRead]);

  const markAllRead = useCallback(() => {
    const toAdd = notifs
      .filter(n => !dismissedIds.has(n.id))
      .map(n => n.id);
    setNotifsRead(prev => Array.from(new Set([...prev, ...toAdd])));
  }, [notifs, dismissedIds, setNotifsRead]);

  const clearRead = useCallback(() => {
    const readNotifIds = notifs
      .filter(n => readIds.has(n.id) && !dismissedIds.has(n.id))
      .map(n => n.id);
    if (readNotifIds.length === 0) return;
    const readSet = new Set(readNotifIds);
    // Les IDs lus passent en dismissed ; on les retire de read pour ne pas doubler.
    setNotifsDismissed(prev => Array.from(new Set([...prev, ...readNotifIds])));
    setNotifsRead(prev => prev.filter(id => !readSet.has(id)));
  }, [notifs, readIds, dismissedIds, setNotifsRead, setNotifsDismissed]);

  return (
    <header className="flex flex-col md:flex-row justify-between items-center mb-16 gap-4 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md p-3 md:p-4 rounded-2xl shadow-sm border border-slate-100/60 dark:border-slate-800/60 sticky top-4 z-40 transition-all hover:bg-white/95 dark:hover:bg-slate-900/95 duration-500" translate="no">

      {/* ── GAUCHE ── */}
      <div className="flex-1 flex items-center justify-start gap-4 w-full md:w-auto min-w-0">
        <Link to="/" className="group relative flex items-center gap-2 shrink-0">
          <div className="group-hover:opacity-70 transition-opacity duration-200">
            <Logo className="text-slate-900 dark:text-white transition-colors duration-500" />
          </div>
          <Tooltip label="Retour à l'accueil" colorClass="bg-slate-900 dark:bg-slate-700" />
        </Link>

        <div className="h-8 w-px bg-slate-200 dark:bg-slate-800 hidden md:block shrink-0 transition-colors duration-500" />

        <div className="hidden md:flex flex-col justify-center min-w-0 gap-1 pl-1">
          <div className="text-base font-black text-slate-900 dark:text-white tracking-tight leading-none truncate transition-colors duration-500">
            {greeting}, {firstName}
          </div>
          <Link to="/calendar"
            className="group group/cal relative hover:z-10 flex items-center gap-1.5 px-2 py-1 rounded-xl text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider truncate transition-all duration-300 hover:bg-indigo-50 dark:hover:bg-indigo-900/40 hover:shadow-lg hover:shadow-indigo-500/40 hover:text-indigo-700 dark:hover:text-indigo-400 active:scale-95">
            <Calendar size={12} strokeWidth={2.5} className="text-indigo-400 dark:text-indigo-500 shrink-0 group-hover/cal:scale-110 group-hover/cal:text-indigo-600 dark:group-hover/cal:text-indigo-300 transition-all duration-300 ease-out" aria-hidden="true" />
            <span className="truncate">
              {new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
            </span>
            <Tooltip label="Calendrier" colorClass="bg-indigo-600" />
          </Link>
        </div>
      </div>

      {/* ── CENTRE ── */}
      <div className="shrink-0 flex items-center bg-white dark:bg-slate-800/50 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-700/50 shadow-sm w-full md:w-auto justify-center transition-colors duration-500">
        <Link to="/discipline" state={{ tab: 'objectifs' }}
          className="group relative hover:z-10 flex items-center gap-2 px-3 py-1.5 rounded-xl transition-all duration-300 hover:bg-indigo-50 dark:hover:bg-indigo-900/40 hover:shadow-lg hover:shadow-indigo-500/40 active:scale-95 cursor-pointer">
          <div className="text-indigo-500 dark:text-indigo-400 group-hover:scale-110 group-hover:text-indigo-600 dark:group-hover:text-indigo-300 transition-all duration-300 ease-out">
            <Trophy size={16} strokeWidth={2.5} aria-hidden="true" />
          </div>
          <span className="text-xs font-bold text-slate-700 dark:text-slate-300 leading-none group-hover:text-indigo-700 dark:group-hover:text-indigo-400 transition-colors">
            {activeGoals} <span className="hidden sm:inline">Objectifs</span>
          </span>
          <Tooltip label="Vos Objectifs en cours" colorClass="bg-indigo-600" />
        </Link>

        <div className="w-px h-6 bg-slate-100 dark:bg-slate-700 mx-1 transition-colors duration-500" />

        <Link to="/discipline" state={{ tab: 'system' }}
          className="group relative hover:z-10 flex items-center gap-2.5 px-3 py-1.5 rounded-xl transition-all duration-300 hover:bg-amber-50 dark:hover:bg-amber-900/40 hover:shadow-lg hover:shadow-amber-500/40 active:scale-95 cursor-pointer">
          <div className="text-amber-500 dark:text-amber-400 group-hover:scale-110 group-hover:text-amber-600 dark:group-hover:text-amber-300 transition-all duration-300 ease-out">
            <Repeat size={16} strokeWidth={2.5} aria-hidden="true" />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 leading-none group-hover:text-amber-700 dark:group-hover:text-amber-400 transition-colors">
              {systemScore}% <span className="hidden sm:inline">Systèmes</span>
            </span>
            <div className="w-10 h-1.5 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden hidden md:block transition-colors duration-500">
              <div className="h-full bg-slate-900 dark:bg-slate-300 group-hover:bg-amber-500 transition-all duration-700 ease-out" style={{ width: `${systemScore}%` }} />
            </div>
          </div>
          <Tooltip label="État de vos Systèmes" colorClass="bg-amber-600" />
        </Link>
      </div>

      {/* ── DROITE ── */}
      <div className="flex-1 flex items-center gap-3 w-full md:w-auto justify-end">

        <div className="hidden md:flex items-center gap-1 mr-2 bg-white dark:bg-slate-800/50 px-1.5 py-1.5 rounded-2xl border border-slate-200 dark:border-slate-700/50 shadow-sm transition-colors duration-500">
          <Link to="/tools" className="group relative hover:z-10 flex items-center justify-center p-2 text-slate-400 dark:text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/40 hover:shadow-lg hover:shadow-indigo-500/40 rounded-xl transition-all duration-200 active:scale-95">
            <Bookmark size={18} className="transition-transform duration-300 ease-out group-hover:scale-110" aria-hidden="true" />
            <Tooltip label="Sites & Créateurs" colorClass="bg-indigo-600" />
          </Link>
          <Link to="/software" className="group relative hover:z-10 flex items-center justify-center p-2 text-slate-400 dark:text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/40 hover:shadow-lg hover:shadow-blue-500/40 rounded-xl transition-all duration-200 active:scale-95">
            <AppWindow size={18} className="transition-transform duration-300 ease-out group-hover:scale-110" aria-hidden="true" />
            <Tooltip label="Logiciels & Apps" colorClass="bg-indigo-600" />
          </Link>
          <Link to="/skills" className="group relative hover:z-10 flex items-center justify-center p-2 text-slate-400 dark:text-slate-500 hover:text-purple-600 dark:hover:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-900/40 hover:shadow-lg hover:shadow-purple-500/40 rounded-xl transition-all duration-200 active:scale-95">
            <Award size={18} className="transition-transform duration-300 ease-out group-hover:scale-110" aria-hidden="true" />
            <Tooltip label="Compétences" colorClass="bg-purple-600" />
          </Link>
          <Link to="/knowledge" className="group relative hover:z-10 flex items-center justify-center p-2 text-slate-400 dark:text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/40 hover:shadow-lg hover:shadow-blue-500/40 rounded-xl transition-all duration-200 active:scale-95">
            <BookOpen size={18} className="transition-transform duration-300 ease-out group-hover:scale-110" aria-hidden="true" />
            <Tooltip label="Connaissances" colorClass="bg-blue-600" />
          </Link>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('life_os_search_open'))}
            title="Recherche globale (⌘K)"
            aria-label="Recherche globale"
            className="group relative hover:z-10 p-2 text-slate-400 dark:text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/40 hover:shadow-lg hover:shadow-indigo-500/40 rounded-full transition-all duration-200 active:scale-95"
          >
            <Search size={18} className="transition-transform duration-300 ease-out group-hover:scale-110" aria-hidden="true" />
            <Tooltip label="Recherche globale ⌘K" colorClass="bg-indigo-600" alignRight={false} />
          </button>

          <Link to="/settings" className="group relative hover:z-10 p-2 text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:shadow-lg hover:shadow-slate-400/40 dark:hover:shadow-black/40 rounded-full transition-all duration-200 active:scale-95">
            <Settings size={20} className="transition-transform duration-300 ease-out group-hover:scale-110 group-hover:rotate-45" aria-hidden="true" />
            <Tooltip label="Paramètres" colorClass="bg-slate-800 dark:bg-slate-700" alignRight={true} />
          </Link>

          {/* Cloche */}
          <div ref={notifRef} className="relative">
            <button type="button"
              onClick={() => setIsNotifOpen(v => !v)}
              aria-label={`Notifications${unreadNb > 0 ? ` (${unreadNb} non lues)` : ''}`}
              aria-expanded={isNotifOpen}
              className={`group relative hover:z-10 p-2 rounded-full transition-all duration-200 active:scale-95 ${
                isNotifOpen
                  ? 'bg-indigo-50 dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-400 shadow-lg shadow-indigo-500/40'
                  : 'text-slate-400 dark:text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/40 hover:shadow-lg hover:shadow-indigo-500/40'
              }`}>
              <Bell size={20} className="transition-transform duration-300 ease-out group-hover:scale-110" aria-hidden="true" />
              {unreadNb > 0 && (
                <span className="absolute top-0.5 right-0.5 min-w-[16px] h-4 px-1 bg-rose-500 text-white text-[9px] font-black rounded-full flex items-center justify-center leading-none" aria-hidden="true">
                  {unreadNb > 9 ? '9+' : unreadNb}
                </span>
              )}
              {!isNotifOpen && <Tooltip label="Notifications" colorClass="bg-indigo-600" alignRight={true} />}
            </button>

            {isNotifOpen && (
              <NotifPanel
                notifs={notifs}
                readIds={readIds}
                dismissedIds={dismissedIds}
                onMarkRead={markRead}
                onMarkAllRead={markAllRead}
                onClearRead={clearRead}
                onClose={() => setIsNotifOpen(false)}
              />
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 pl-3 border-l border-slate-200 dark:border-slate-700 ml-1 transition-colors duration-500">
          <div className="text-right hidden sm:block">
            <div className="text-xs font-bold text-slate-900 dark:text-white leading-tight transition-colors duration-500">{displayName}</div>
            <div className="text-[10px] font-medium text-slate-400 dark:text-slate-500 transition-colors duration-500">
              {userProfile?.plan === 'pro' ? 'Pro Plan' : 'Gratuit'}
            </div>
          </div>
          <Link to="/settings" className="group relative hover:z-10 w-9 h-9 bg-slate-900 dark:bg-slate-700 rounded-full flex items-center justify-center text-white font-bold text-sm shadow-md ring-2 ring-white dark:ring-slate-800 hover:ring-indigo-300 dark:hover:ring-indigo-500 hover:shadow-xl hover:shadow-indigo-500/50 hover:scale-105 transition-all duration-200">
            {avatarLetter}
            <Tooltip label="Mon Profil" colorClass="bg-slate-900 dark:bg-slate-700" alignRight={true} />
          </Link>
          {/* Logout — visible uniquement si user authentifié Supabase */}
          {user && (
            <button
              type="button"
              onClick={handleSignOut}
              title="Se déconnecter"
              className="group relative p-2 text-slate-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-full transition-all duration-200 active:scale-95"
            >
              <LogOut size={18} />
              <Tooltip label="Déconnexion" colorClass="bg-rose-600 dark:bg-rose-700" alignRight={true} />
            </button>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
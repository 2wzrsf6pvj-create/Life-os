import React, { useState, useMemo, useRef } from 'react';
import {
  Key, CheckCircle2, Trash2, Eye, EyeOff, Copy, Check,
  Edit3, Calendar, AlertTriangle, AlertCircle, GripVertical, ExternalLink,
} from 'lucide-react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { decryptKey, getMonthlyCost, nextRenewalDate } from '../../hooks/useSoftwareEngine';
import { getIconComponent } from '../../config/softwareConfig';
import { sanitizeUrl, getHostname } from '../../lib/sanitizeUrl';

// ─────────────────────────────────────────────────────────────────────────────
// FAVICON avec fallbacks (Google → DuckDuckGo → icon Lucide → initiale)
// ─────────────────────────────────────────────────────────────────────────────
const FAVICON_SOURCES = [
  (domain) => `https://www.google.com/s2/favicons?domain=${domain}&sz=128`,
  (domain) => `https://icons.duckduckgo.com/ip3/${domain}.ico`,
];

// #4 — Parse YYYY-MM-DD en heure locale pour éviter le décalage UTC
const daysUntil = (dateStr) => {
  if (!dateStr) return null;
  const target = new Date(dateStr + 'T00:00:00');
  const today  = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((target - today) / 86400000);
};

const STATUS_STYLES = {
  'actif'    : 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/50',
  'archivé'  : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700',
  'à tester' : 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800/50',
};
const STATUS_DOTS = {
  'actif'    : 'bg-emerald-500',
  'archivé'  : 'bg-slate-400',
  'à tester' : 'bg-amber-400',
};

// ─────────────────────────────────────────────────────────────────────────────
// COMPOSANT
// ─────────────────────────────────────────────────────────────────────────────
const AppCard = ({
  app, activeSub, onDelete, onEdit,
  // #7 — dnd-kit : pas de draggable HTML5, le sortable se branche via useSortable
  sortable = true,
  // #18 — sélection bulk
  selectable = false, selected = false, onToggleSelect,
  // #7 — clavier fallback
  onMoveUp, onMoveDown,
}) => {
  const [showKey,      setShowKey]      = useState(false);
  const [copied,       setCopied]       = useState(false);
  const [faviconIdx,   setFaviconIdx]   = useState(0);
  const [faviconFailed, setFaviconFailed] = useState(false);

  const copyTimer = useRef(null);

  // #7 — @dnd-kit sortable hook
  const {
    attributes, listeners, setNodeRef, transform, transition, isDragging,
  } = useSortable({ id: app.id, disabled: !sortable });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : 'auto',
  };

  // #12 — URL sanitisée
  const logoHref = useMemo(() => sanitizeUrl(app.url), [app.url]);
  const domain   = useMemo(() => getHostname(app.url), [app.url]);

  // #20 — fallback chain : Google → DuckDuckGo → icône Lucide → initiale
  const faviconSrc = useMemo(() => {
    if (!domain || faviconFailed) return null;
    const src = FAVICON_SOURCES[faviconIdx];
    return src ? src(domain) : null;
  }, [domain, faviconIdx, faviconFailed]);

  const IconFallback = getIconComponent(app.icon);
  const initial = app.name ? app.name.charAt(0).toUpperCase() : '?';
  const status  = app.status || 'actif';
  const isArchived = status === 'archivé';

  const displayKey = useMemo(() => decryptKey(app.licenseKey), [app.licenseKey]);

  const handleCopy = async () => {
    if (!displayKey) return;
    try { await navigator.clipboard.writeText(displayKey); }
    catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = displayKey;
        ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
        document.body.appendChild(ta); ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      } catch { return; }
    }
    clearTimeout(copyTimer.current);
    setCopied(true);
    copyTimer.current = setTimeout(() => setCopied(false), 2000);
  };

  const handleFaviconError = () => {
    if (faviconIdx < FAVICON_SOURCES.length - 1) {
      setFaviconIdx(i => i + 1);
    } else {
      setFaviconFailed(true);
    }
  };

  // Expiration de licence (one-shot, pas de cycle) — peut être réellement expirée
  const licenseExpiry = app.licenseExpiry ? daysUntil(app.licenseExpiry) : null;

  // Abonnement : on auto-roll la date d'ancrage selon billingCycle pour afficher
  // la prochaine échéance (jamais "expiré" tant que l'user n'a pas résilié).
  // Si billingCycle manque ou cycle inconnu, on retombe sur la date brute.
  const nextSubDate = (app.hasSub !== false && app.subExpiry)
    ? nextRenewalDate(app.subExpiry, app.billingCycle || 'monthly')
    : null;
  const subDays = nextSubDate
    ? Math.round((nextSubDate.getTime() - new Date().setHours(0, 0, 0, 0)) / 86400000)
    : null;

  const isExpired  = (licenseExpiry !== null && licenseExpiry < 0);
  const isExpiring = !isExpired && (
    (licenseExpiry !== null && licenseExpiry >= 0 && licenseExpiry <= 30) ||
    (subDays       !== null && subDays       >= 0 && subDays       <= 30)
  );
  const hasWarning = isExpired || isExpiring;

  const monthlyCost = activeSub ? getMonthlyCost(activeSub.cost, activeSub.billingCycle) : 0;

  const Logo = () => {
    if (faviconSrc) {
      return (
        <img
          src={faviconSrc}
          alt=""
          className="w-9 h-9 object-contain rounded-xl"
          loading="lazy"
          onError={handleFaviconError}
        />
      );
    }
    if (app.icon && app.icon !== 'Box') {
      return (
        <span className="w-9 h-9 flex items-center justify-center bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-300 rounded-xl">
          <IconFallback size={18} />
        </span>
      );
    }
    return (
      <span className="w-9 h-9 flex items-center justify-center bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-300 font-black text-base rounded-xl">
        {initial}
      </span>
    );
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`
        group relative
        bg-white dark:bg-slate-900
        border rounded-2xl p-4
        transition-shadow duration-200
        animate-in fade-in slide-in-from-bottom-2 [animation-fill-mode:both]
        ${selected
          ? 'border-indigo-400 dark:border-indigo-600 ring-2 ring-indigo-200 dark:ring-indigo-900/40'
          : 'border-slate-200/60 dark:border-slate-800'
        }
        ${isDragging ? 'opacity-40 scale-95 shadow-xl' : ''}
        ${isArchived
          ? 'opacity-60 hover:opacity-90'
          : 'hover:shadow-lg hover:shadow-slate-900/5 dark:hover:shadow-none hover:border-indigo-200 dark:hover:border-indigo-800/50 hover:-translate-y-0.5'
        }
      `}
    >
      {/* ── GRIP — #19 : visible sur mobile (opacity-100 < md) ── */}
      {sortable && (
        <button
          type="button"
          aria-label={`Réordonner ${app.name} — maintenir pour glisser, flèches ↑↓ en alternative`}
          tabIndex={0}
          {...attributes}
          {...listeners}
          onKeyDown={(e) => {
            if (e.key === 'ArrowUp')   { e.preventDefault(); onMoveUp?.();   }
            if (e.key === 'ArrowDown') { e.preventDefault(); onMoveDown?.(); }
          }}
          className="
            absolute top-2.5 left-2.5
            opacity-100 md:opacity-0 md:group-hover:opacity-100 focus:opacity-100
            transition-opacity cursor-grab active:cursor-grabbing touch-none
            text-slate-300 dark:text-slate-600
            hover:text-slate-500 dark:hover:text-slate-400
            rounded focus:outline-none focus:ring-2 focus:ring-indigo-400
            p-0.5
          "
        >
          <GripVertical size={13} aria-hidden="true" />
        </button>
      )}

      {/* ── CHECKBOX SÉLECTION — #18 ── */}
      {selectable && (
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); onToggleSelect?.(app.id); }}
          aria-pressed={selected}
          aria-label={`${selected ? 'Désélectionner' : 'Sélectionner'} ${app.name}`}
          className={`
            absolute top-2 right-2 w-5 h-5 rounded-md flex items-center justify-center border-2 transition-all active:scale-95 cursor-pointer
            ${selected
              ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm'
              : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600 hover:border-indigo-400'
            }
          `}
        >
          {selected && <Check size={12} strokeWidth={3} aria-hidden="true" />}
        </button>
      )}

      {/* ── LIGNE PRINCIPALE ── */}
      <div className="flex items-center gap-3">
        {logoHref ? (
          <a
            href={logoHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Ouvrir ${app.name}`}
            onClick={e => e.stopPropagation()}
            onPointerDown={e => e.stopPropagation()}
            className="shrink-0 hover:opacity-80 transition-opacity"
          >
            <Logo />
          </a>
        ) : (
          <div className="shrink-0"><Logo /></div>
        )}

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <h3 className="font-black text-sm text-slate-800 dark:text-white truncate leading-tight">
              {app.name}
            </h3>
            {hasWarning && (
              isExpired
                ? <AlertCircle   size={11} className="text-red-500 shrink-0"   aria-label="Expiré" />
                : <AlertTriangle size={11} className="text-amber-500 shrink-0" aria-label="Expire bientôt" />
            )}
          </div>
          <p className="text-[11px] text-slate-400 dark:text-slate-500 font-medium truncate mt-0.5">
            {app.role || app.category}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className={`flex items-center gap-1 text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded-lg border ${STATUS_STYLES[status]}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${STATUS_DOTS[status]}`} aria-hidden="true" />
            {status}
          </span>

          <div
            className="
              flex items-center gap-0.5
              md:hidden md:group-hover:flex md:focus-within:flex
            "
            onPointerDown={e => e.stopPropagation()}
          >
            {logoHref && (
              <a href={logoHref} target="_blank" rel="noopener noreferrer"
                onClick={e => e.stopPropagation()}
                aria-label={`Visiter ${app.name}`}
                className="p-1.5 text-slate-400 dark:text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 rounded-lg transition-all cursor-pointer active:scale-90">
                <ExternalLink size={13} aria-hidden="true" />
              </a>
            )}
            <button type="button" onClick={() => onEdit(app)}
              aria-label={`Modifier ${app.name}`}
              className="p-1.5 text-slate-400 dark:text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 rounded-lg transition-all cursor-pointer active:scale-90">
              <Edit3 size={13} aria-hidden="true" />
            </button>
            <button type="button" onClick={() => onDelete(app.id, app.name)}
              aria-label={`Supprimer ${app.name}`}
              className="p-1.5 text-slate-400 dark:text-slate-500 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-all cursor-pointer active:scale-90">
              <Trash2 size={13} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* ── LIGNE SECONDAIRE ── */}
      <div className="flex items-center gap-2 mt-2.5 flex-wrap">
        <span className="text-[9px] font-black uppercase tracking-widest text-indigo-500 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/30 px-2 py-0.5 rounded-md">
          {app.category}
        </span>

        {activeSub ? (
          <span className="flex items-center gap-1 text-[10px] font-black text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-800/30 px-2 py-0.5 rounded-md">
            <CheckCircle2 size={10} strokeWidth={2.5} aria-hidden="true" />
            {monthlyCost.toFixed(2)} €/mois
            {activeSub.billingCycle === 'annual' && (
              <span className="text-[8px] opacity-70">(annuel)</span>
            )}
          </span>
        ) : (
          <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 px-2 py-0.5 rounded-md">
            Libre
          </span>
        )}

        {nextSubDate && activeSub && (
          <span
            className="ml-auto text-[9px] text-slate-400 dark:text-slate-500 font-bold flex items-center gap-1 shrink-0"
            title={`Prochain prélèvement (cycle ${app.billingCycle || 'monthly'})`}
          >
            <Calendar size={9} aria-hidden="true" />
            {nextSubDate.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: '2-digit' })}
          </span>
        )}
      </div>

      {/* ── TAGS — #5 ── */}
      {app.tags && app.tags.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-2">
          {app.tags.map(t => (
            <span key={t} className="text-[9px] font-bold text-slate-500 dark:text-slate-400 bg-slate-100/60 dark:bg-slate-800/60 px-1.5 py-0.5 rounded">
              #{t}
            </span>
          ))}
        </div>
      )}

      {/* ── CLÉ LICENCE ── */}
      {displayKey && (
        <div className="mt-2.5 flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800/50 px-2.5 py-1.5 rounded-xl border border-slate-100 dark:border-slate-700/50">
          <Key size={11} className="text-slate-400 dark:text-slate-500 shrink-0" aria-hidden="true" />
          <span className="flex-1 text-[10px] font-mono text-slate-500 dark:text-slate-400 truncate select-all">
            {showKey ? displayKey : '••••••••••••••••'}
          </span>
          <button type="button" onClick={() => setShowKey(v => !v)}
            aria-label={showKey ? 'Masquer la clé' : 'Afficher la clé'}
            className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer">
            {showKey ? <EyeOff size={11} aria-hidden="true" /> : <Eye size={11} aria-hidden="true" />}
          </button>
          <button type="button" onClick={handleCopy}
            aria-label={copied ? 'Clé copiée' : 'Copier la clé'}
            className={`p-1 rounded transition-all cursor-pointer ${copied ? 'text-emerald-500' : 'text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400'}`}>
            {copied ? <Check size={11} strokeWidth={3} aria-hidden="true" /> : <Copy size={11} aria-hidden="true" />}
          </button>
        </div>
      )}

      {/* ── NOTE ── */}
      {app.notes && (
        <p className="mt-2 text-[10px] text-slate-400 dark:text-slate-500 font-medium leading-relaxed line-clamp-2 pl-0.5">
          {app.notes}
        </p>
      )}
    </div>
  );
};

export default AppCard;

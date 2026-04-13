import React, { useState } from 'react';
import { Trash2, Star, ExternalLink, Edit3, Tag, Copy, Check, AlertTriangle, GripVertical } from 'lucide-react';

const normalizeUrl = (url) =>
  url ? (url.startsWith('http') ? url : `https://${url}`) : '';

// ── Détection YouTube ────────────────────────────────────────────────────────
const isYouTubeUrl = (url = '') =>
  url.includes('youtube.com') || url.includes('youtu.be');

const YouTubeBadge = () => (
  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[9px] font-bold uppercase tracking-wider bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800/40 shrink-0">
    <svg viewBox="0 0 24 24" className="w-2.5 h-2.5 fill-current" aria-hidden="true">
      <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2C0 8.1 0 12 0 12s0 3.9.5 5.8a3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1C24 15.9 24 12 24 12s0-3.9-.5-5.8zM9.75 15.5V8.5l6.5 3.5-6.5 3.5z"/>
    </svg>
    YouTube
  </span>
);

// ── FaviconOrEmoji extrait HORS de ToolCard ──────────────────────────────────
// FIX — défini à l'intérieur du corps de ToolCard, React le considérait comme
// un nouveau type de composant à chaque render → remount systématique de l'img
// → flash de favicon + requête réseau à chaque render du parent.
// Maintenant défini au niveau module : référence stable, pas de remount.
const FaviconOrEmoji = ({ isYT, imgError, setImgError, faviconUrl, icon }) => {
  if (isYT) return (
    <span className="w-8 h-8 flex items-center justify-center">
      <svg viewBox="0 0 24 24" className="w-7 h-7 fill-red-600" aria-hidden="true">
        <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2C0 8.1 0 12 0 12s0 3.9.5 5.8a3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1C24 15.9 24 12 24 12s0-3.9-.5-5.8zM9.75 15.5V8.5l6.5 3.5-6.5 3.5z"/>
      </svg>
    </span>
  );
  if (imgError || !faviconUrl)
    return <span className="text-2xl select-none">{icon || '🌐'}</span>;
  return (
    <img
      src={faviconUrl}
      alt=""
      onError={() => setImgError(true)}
      className="w-8 h-8 object-contain drop-shadow-sm"
    />
  );
};

const FAVICON_BASE = `
  relative w-12 h-12 rounded-xl shrink-0 overflow-visible
  bg-white ring-1 ring-slate-200 dark:ring-slate-600
  flex items-center justify-center shadow-sm
  group-hover:ring-indigo-200 dark:group-hover:ring-indigo-700
  transition-all
`;

const FAVICON_YT = `
  relative w-12 h-12 rounded-xl shrink-0 overflow-visible
  bg-white ring-1 ring-red-200 dark:ring-red-800/60
  flex items-center justify-center shadow-sm
  group-hover:ring-red-300 dark:group-hover:ring-red-700
  transition-all
`;

// ─────────────────────────────────────────────────────────────────────────────
const ToolCard = ({
  tool,
  viewMode,
  getCategoryEmoji,
  onDelete,
  onTogglePin,
  onEdit,
  onTagClick,
  pinDisabled,
  onVisit,
  draggable,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
  isDragging,
}) => {
  const [imgError, setImgError] = useState(false);
  const [copied,   setCopied]   = useState(false);

  const isYT = isYouTubeUrl(tool.url);

  let domain = '';
  try { domain = new URL(normalizeUrl(tool.url) || 'https://x.com').hostname; } catch {}
  const faviconUrl = domain && tool.url
    ? `https://www.google.com/s2/favicons?domain=${domain}&sz=128`
    : '';

  const handleVisit = () => {
    if (!tool.url) return;
    onVisit?.(tool);
    window.open(normalizeUrl(tool.url), '_blank', 'noopener,noreferrer');
  };

  const handleCopy = (e) => {
    e.preventDefault(); e.stopPropagation();
    if (!tool.url) return;
    navigator.clipboard.writeText(normalizeUrl(tool.url)).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }).catch(() => {});
  };

  const showDeadWarning = imgError && !!tool.url && !isYT;

  const btnBase    = 'p-2.5 rounded-xl transition-all active:scale-95 cursor-pointer';
  const btnNeutral = `${btnBase} bg-slate-50 dark:bg-slate-800 text-slate-400 dark:text-slate-500 border border-slate-100 dark:border-slate-700 shadow-sm`;
  const pinLabel   = pinDisabled
    ? "Limite d'épinglés atteinte"
    : tool.isPinned ? `Désépingler ${tool.name}` : `Épingler ${tool.name}`;
  const pinBtn = tool.isPinned
    ? `${btnBase} bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 hover:bg-amber-200 dark:hover:bg-amber-900/50`
    : `${btnNeutral} hover:text-amber-500 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-900/20`;

  const faviconContainerCn = isYT ? FAVICON_YT : FAVICON_BASE;

  const Tags = () => (
    <>
      {(tool.tags || []).map(tag => (
        <button key={tag} type="button"
          onClick={e => { e.stopPropagation(); onTagClick(tag); }}
          className="flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold uppercase tracking-wider
            bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400
            hover:bg-indigo-50 dark:hover:bg-indigo-900/30 hover:text-indigo-600 dark:hover:text-indigo-400
            border border-slate-200/60 dark:border-slate-700/60 transition-colors cursor-pointer">
          <Tag size={9} aria-hidden="true" /> {tag}
        </button>
      ))}
    </>
  );

  const CopyBtn = ({ size = 15 }) => (
    <button type="button" onClick={handleCopy}
      title={copied ? 'Copié !' : "Copier l'URL"}
      aria-label={copied ? 'URL copiée' : "Copier l'URL"}
      className={`${btnNeutral} ${copied
        ? 'text-emerald-500 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800/50'
        : 'hover:text-indigo-500 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/20'}`}>
      {copied ? <Check size={size} aria-hidden="true" /> : <Copy size={size} aria-hidden="true" />}
    </button>
  );

  const dragProps = draggable ? { draggable, onDragStart, onDragOver, onDrop, onDragEnd } : {};

  // FIX — href vide ('') au lieu de '#' pour les URLs manquantes
  // '#' causait un scroll-to-top involontaire au clic
  const safeHref = tool.url ? normalizeUrl(tool.url) : undefined;

  // ─── VUE LISTE ────────────────────────────────────────────────────────────
  if (viewMode === 'list') {
    return (
      <div {...dragProps}
        className={`group bg-white dark:bg-slate-900 border rounded-2xl p-4
          flex flex-col md:flex-row md:items-center gap-4 cursor-pointer
          transition-all duration-200 hover:shadow-md hover:-translate-y-0.5
          animate-in fade-in slide-in-from-bottom-1 duration-200 [animation-fill-mode:both]
          ${isDragging ? 'opacity-30 scale-95' : ''}
          ${tool.isPinned
            ? 'border-amber-200 dark:border-amber-800/60 bg-amber-50/20 dark:bg-amber-900/10'
            : isYT
              ? 'border-red-100 dark:border-red-900/30 hover:border-red-200 dark:hover:border-red-800/50'
              : 'border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700/60'
          }`}
        onClick={handleVisit}
      >
        {draggable && (
          <div className="hidden md:flex items-center text-slate-200 dark:text-slate-700 cursor-grab shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
            <GripVertical size={16} aria-hidden="true" />
          </div>
        )}

        <div className={faviconContainerCn}>
          <div className="w-full h-full rounded-xl flex items-center justify-center overflow-hidden">
            <FaviconOrEmoji
              isYT={isYT} imgError={imgError} setImgError={setImgError}
              faviconUrl={faviconUrl} icon={tool.icon}
            />
          </div>
          {showDeadWarning && (
            <span className="absolute -top-1 -right-1 w-4 h-4 bg-amber-400 rounded-full flex items-center justify-center"
              title="Site peut-être inaccessible">
              <AlertTriangle size={9} className="text-white" aria-hidden="true" />
            </span>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-bold text-slate-800 dark:text-slate-100 text-base truncate">{tool.name}</h3>
            {isYT && <YouTubeBadge />}
            <div className="flex gap-1 flex-wrap"><Tags /></div>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3 mt-1">
            <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/30 px-2 py-0.5 rounded-md inline-flex w-max uppercase tracking-wide">
              {tool.category}
            </span>
            {tool.desc && <span className="text-sm text-slate-500 dark:text-slate-400 truncate">{tool.desc}</span>}
          </div>
        </div>

        <div className="flex items-center gap-2 mt-2 md:mt-0 shrink-0" onClick={e => e.stopPropagation()}>
          <CopyBtn size={15} />
          <button type="button" onClick={e => { e.stopPropagation(); onEdit(tool); }}
            title="Modifier" aria-label={`Modifier ${tool.name}`}
            className={`${btnNeutral} hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/20`}>
            <Edit3 size={16} aria-hidden="true" />
          </button>
          <button type="button"
            onClick={e => { e.stopPropagation(); if (!pinDisabled) onTogglePin(tool.id); }}
            title={pinLabel} aria-label={pinLabel} disabled={pinDisabled}
            className={`${pinBtn} disabled:opacity-40 disabled:cursor-not-allowed`}>
            <Star size={16} className={tool.isPinned ? 'fill-amber-400' : ''} aria-hidden="true" />
          </button>
          <button type="button" onClick={e => { e.stopPropagation(); onDelete(tool.id); }}
            title="Supprimer" aria-label={`Supprimer ${tool.name}`}
            className={`${btnNeutral} hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/20`}>
            <Trash2 size={16} aria-hidden="true" />
          </button>
          {/* FIX — href undefined si pas d'URL (pas de '#' qui scroll en haut) */}
          <a href={safeHref} target="_blank" rel="noopener noreferrer"
            onClick={e => { e.stopPropagation(); onVisit?.(tool); }}
            aria-label={`Visiter ${tool.name}`}
            className="px-4 py-2.5 bg-slate-900 dark:bg-slate-700 text-white hover:bg-slate-800 dark:hover:bg-slate-600 rounded-xl text-xs font-bold transition-colors flex items-center gap-2 shadow-sm active:scale-95 cursor-pointer">
            <ExternalLink size={15} aria-hidden="true" /> Visiter
          </a>
        </div>
      </div>
    );
  }

  // ─── VUE GRILLE ───────────────────────────────────────────────────────────
  return (
    <div {...dragProps}
      className={`group relative bg-white dark:bg-slate-900 border rounded-3xl p-6
        flex flex-col h-full cursor-pointer
        transition-all duration-200 hover:shadow-xl hover:-translate-y-1
        animate-in fade-in slide-in-from-bottom-2 duration-200 [animation-fill-mode:both]
        ${isDragging ? 'opacity-30 scale-95' : ''}
        ${tool.isPinned
          ? 'border-amber-200 dark:border-amber-800/60 bg-amber-50/30 dark:bg-amber-900/10'
          : isYT
            ? 'border-red-100 dark:border-red-900/30 hover:border-red-200 dark:hover:border-red-800/50'
            : 'border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700/60'
        }`}
      onClick={handleVisit}
    >
      <div className="absolute top-3 left-3 opacity-0 group-hover:opacity-100 transition-opacity z-10">
        {draggable && (
          <div className="p-1 text-slate-300 dark:text-slate-600 cursor-grab">
            <GripVertical size={14} aria-hidden="true" />
          </div>
        )}
      </div>
      <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity z-10"
        onClick={e => e.stopPropagation()}>
        <button type="button" onClick={e => { e.stopPropagation(); onEdit(tool); }}
          title="Modifier" aria-label={`Modifier ${tool.name}`}
          className="p-2 bg-white dark:bg-slate-800 text-slate-400 dark:text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-lg shadow-sm border border-slate-100 dark:border-slate-700 transition-colors cursor-pointer active:scale-95">
          <Edit3 size={14} aria-hidden="true" />
        </button>
      </div>

      {/* En-tête */}
      <div className="flex items-start gap-4 mb-4">
        <div className={faviconContainerCn}>
          <div className="w-full h-full rounded-xl flex items-center justify-center overflow-hidden">
            <FaviconOrEmoji
              isYT={isYT} imgError={imgError} setImgError={setImgError}
              faviconUrl={faviconUrl} icon={tool.icon}
            />
          </div>
          {showDeadWarning && (
            <span className="absolute -top-1 -right-1 w-4 h-4 bg-amber-400 rounded-full flex items-center justify-center"
              title="Site peut-être inaccessible">
              <AlertTriangle size={9} className="text-white" aria-hidden="true" />
            </span>
          )}
        </div>
        <div className="min-w-0 pr-6 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-bold text-slate-800 dark:text-slate-100 text-base leading-tight truncate">
              {tool.name}
            </h3>
            {isYT && <YouTubeBadge />}
          </div>
          <p className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/30 px-2 py-0.5 rounded-md mt-1.5 inline-block uppercase tracking-wide">
            {tool.category}
          </p>
        </div>
      </div>

      {/* Corps */}
      <div className="mb-4 flex-1">
        {tool.desc
          ? <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">{tool.desc}</p>
          : <p className="text-sm text-slate-300 dark:text-slate-600 italic">Aucune description.</p>
        }
        {(tool.tags || []).length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-3"><Tags /></div>
        )}
      </div>

      {/* Footer */}
      <div className="flex items-center gap-2 mt-auto" onClick={e => e.stopPropagation()}>
        {/* FIX — href undefined si pas d'URL */}
        <a href={safeHref} target="_blank" rel="noopener noreferrer"
          onClick={e => { e.stopPropagation(); onVisit?.(tool); }}
          aria-label={`Visiter ${tool.name}`}
          className="flex-1 py-2.5 px-3 bg-slate-50 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-2 border border-slate-100 dark:border-slate-700 shadow-sm active:scale-95 cursor-pointer">
          <ExternalLink size={15} aria-hidden="true" /> Visiter
        </a>
        <CopyBtn size={16} />
        <button type="button"
          onClick={e => { e.stopPropagation(); if (!pinDisabled) onTogglePin(tool.id); }}
          title={pinLabel} aria-label={pinLabel} disabled={pinDisabled}
          className={`${pinBtn} disabled:opacity-40 disabled:cursor-not-allowed`}>
          <Star size={18} className={tool.isPinned ? 'fill-amber-400' : ''} aria-hidden="true" />
        </button>
        <button type="button" onClick={e => { e.stopPropagation(); onDelete(tool.id); }}
          title="Supprimer" aria-label={`Supprimer ${tool.name}`}
          className={`${btnNeutral} hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/20`}>
          <Trash2 size={18} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};

export default ToolCard;
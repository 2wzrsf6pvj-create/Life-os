import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import {
  PenTool, Plus, X, Trash2, Calendar, FileText, Check, Edit3,
  Search, SortDesc, SortAsc, Download, RotateCw, Filter,
  Pin, PinOff, BarChart2, Tag, Hash,
  ChevronDown, ChevronUp, BookOpen, ArrowLeft, ArrowRight,
  Maximize2, Minimize2, Link2, Zap, FlaskConical, Target, TreePine,
} from 'lucide-react';
import ConfirmModal from './ConfirmModal';

const MOODS = ['📝', '🔥', '💡', '😤', '😌', '🎯', '💪', '🌧️'];

const PERIODS = [
  { key: 7,    label: '7j'   },
  { key: 30,   label: '30j'  },
  { key: 90,   label: '3m'   },
  { key: null, label: 'Tout' },
];

const TYPES = [
  { key: 'all',          label: 'Toutes'  },
  { key: 'note',         label: 'Journal' },
  { key: 'daily_review', label: 'Bilans'  },
];

const DRAFT_KEY = 'journal_draft';

// ── Liens inter-modules ─────────────────────────────────────────────────────
const MODULE_LINKS = [
  { id: 'dojo',       label: 'Dojo',       Icon: Target,       color: 'purple', event: 'goto_dojo'       },
  { id: 'lab',        label: 'Lab',         Icon: FlaskConical, color: 'violet', event: 'goto_lab'        },
  { id: 'discipline', label: 'Discipline',  Icon: Zap,          color: 'amber',  event: 'goto_discipline' },
];

// ── Markdown léger pour le Journal ──────────────────────────────────────────
const _esc   = (s) => s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const _inline = (s) => _esc(s)
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  .replace(/(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)/g, '<em>$1</em>')
  .replace(/`(.+?)`/g, '<code>$1</code>')
  .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');

const parseJournalMarkdown = (text) => {
  if (!text) return { __html: '' };
  const lines = text.split('\n');
  let html = '';
  let inUl = false;
  let inOl = false;
  const closeList = () => {
    if (inUl) { html += '</ul>'; inUl = false; }
    if (inOl) { html += '</ol>'; inOl = false; }
  };
  for (const raw of lines) {
    const t = raw.trim();
    if (!t)                          { closeList(); html += '<div class="jm-br"></div>'; continue; }
    if (/^-{3,}$|^\*{3,}$|^_{3,}$/.test(t)) { closeList(); html += '<hr class="jm-hr">'; continue; }
    if (t.startsWith('### '))        { closeList(); html += `<h3 class="jm-h3">${_inline(t.slice(4))}</h3>`; continue; }
    if (t.startsWith('## '))         { closeList(); html += `<h2 class="jm-h2">${_inline(t.slice(3))}</h2>`; continue; }
    if (t.startsWith('# '))          { closeList(); html += `<h1 class="jm-h1">${_inline(t.slice(2))}</h1>`; continue; }
    if (t.startsWith('- ') || t.startsWith('* ')) {
      if (inOl) { html += '</ol>'; inOl = false; }
      if (!inUl) { html += '<ul class="jm-ul">'; inUl = true; }
      html += `<li>${_inline(t.slice(2))}</li>`; continue;
    }
    const num = t.match(/^(\d+)\.\s(.+)$/);
    if (num) {
      if (inUl) { html += '</ul>'; inUl = false; }
      if (!inOl) { html += '<ol class="jm-ol">'; inOl = true; }
      html += `<li>${_inline(num[2])}</li>`; continue;
    }
    closeList();
    html += `<p class="jm-p">${_inline(t)}</p>`;
  }
  closeList();
  return { __html: html };
};

// ── Utilitaires ──────────────────────────────────────────────────────────────
const countWords = (text) =>
  (text || '').trim().split(/\s+/).filter(Boolean).length;

const computeWritingStreak = (entries) => {
  const days = new Set(
    entries.map(e => {
      const d = new Date(e.id);
      return isNaN(d) ? null : d.toISOString().slice(0, 10);
    }).filter(Boolean)
  );
  let streak = 0;
  const d = new Date(); d.setHours(0, 0, 0, 0);
  for (let i = 0; i < 365; i++) {
    const key = d.toISOString().slice(0, 10);
    if (days.has(key)) streak++;
    else if (i > 0) break;
    d.setDate(d.getDate() - 1);
  }
  return streak;
};

// ── Export Markdown ──────────────────────────────────────────────────────────
const exportEntry = (entry) => {
  let md = `# ${entry.title || 'Note sans titre'}\n\n`;
  md += `**Date :** ${entry.date}\n`;
  if (entry.mood) md += `**Humeur :** ${entry.mood}\n`;
  if ((entry.tags || []).length) md += `**Tags :** ${entry.tags.map(t => `#${t}`).join(' ')}\n`;
  md += '\n---\n\n';
  md += entry.content || '';
  const slug = (entry.title || 'note').toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '').slice(0, 40);
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `journal-${slug}.md`; a.click();
  URL.revokeObjectURL(url);
};

const exportAll = (entries) => {
  const md = entries.map(e => {
    let s = `# ${e.title || 'Note sans titre'}\n`;
    s += `**Date :** ${e.date}  **Humeur :** ${e.mood || '📝'}`;
    if ((e.tags || []).length) s += `  **Tags :** ${e.tags.map(t => `#${t}`).join(' ')}`;
    s += `\n\n${e.content || ''}\n\n---\n\n`;
    return s;
  }).join('');
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `journal-export-${new Date().toISOString().slice(0, 10)}.md`; a.click();
  URL.revokeObjectURL(url);
};

// ── Utilitaire formatage timestamp brouillon ─────────────────────────────────
const formatDraftTime = (ts) => {
  if (!ts) return '';
  const diff = Date.now() - ts;
  if (diff < 60000) return 'il y a moins d\'une minute';
  if (diff < 3600000) return `il y a ${Math.floor(diff / 60000)} min`;
  const d = new Date(ts);
  if (d.toDateString() === new Date().toDateString())
    return `aujourd'hui à ${d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`;
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
};

// ── Groupement temporel intelligent ────────────────────────────────────────
const getGroupLabel = (entryId) => {
  const d = new Date(entryId);
  if (isNaN(d)) return 'Archives';
  const now      = new Date();
  const today    = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const entryDay = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diffDays = Math.round((today - entryDay) / 86400000);
  if (diffDays === 0) return "Aujourd'hui";
  if (diffDays === 1) return 'Hier';
  if (diffDays < 7)  return 'Cette semaine';
  // FIX L101 — "Ce mois-ci" testé AVANT "La semaine dernière"
  // Sinon une note du 1er écrite le 15 (14j) tomberait en "La semaine dernière"
  if (d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear())
    return 'Ce mois-ci';
  if (diffDays < 14) return 'La semaine dernière';
  const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  if (d.getMonth() === prev.getMonth() && d.getFullYear() === prev.getFullYear())
    return 'Le mois dernier';
  const raw = d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
  return raw.charAt(0).toUpperCase() + raw.slice(1);
};

const GROUP_DOT = {
  "Aujourd'hui":        'bg-emerald-400',
  'Hier':               'bg-orange-400',
  'Cette semaine':      'bg-purple-400',
  'La semaine dernière':'bg-blue-300',
  'Ce mois-ci':         'bg-blue-400',
  'Le mois dernier':    'bg-slate-400',
};

// ── Modale lecture plein-écran ──────────────────────────────────────────────
// Le parent (Journal) pré-calcule prev/next/position/total.
// ReadingModal ne fait plus de findIndex — plus de risque d'index -1.
const ReadingModal = ({ entry, prevEntry, nextEntry, position, total, onClose, onEdit, onPrev, onNext, onExtractToGarden }) => {

  // Refs stables pour le keyboard handler (evite stale closures dans l'effect [])
  const onPrevRef  = useRef(onPrev);
  const onNextRef  = useRef(onNext);
  const onCloseRef = useRef(onClose);
  const hasPrev    = useRef(!!prevEntry);
  const hasNext    = useRef(!!nextEntry);

  useEffect(() => {
    onPrevRef.current = onPrev;
    onNextRef.current = onNext;
    onCloseRef.current = onClose;
    hasPrev.current   = !!prevEntry;
    hasNext.current   = !!nextEntry;
  });

  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'Escape')                         onCloseRef.current?.();
      if (e.key === 'ArrowLeft'  && hasPrev.current)  onPrevRef.current?.();
      if (e.key === 'ArrowRight' && hasNext.current)  onNextRef.current?.();
    };
    document.addEventListener('keydown', handler);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handler);
      document.body.style.overflow = '';
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="bg-white dark:bg-slate-900 w-full max-w-2xl max-h-[90vh] rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col animate-in zoom-in-95 duration-200 transition-colors">

        {/* Header */}
        <div className="flex items-start gap-4 p-6 pb-4 border-b border-slate-100 dark:border-slate-800 transition-colors">
          <span className="text-3xl shrink-0 mt-0.5">{entry.mood || '📝'}</span>
          <div className="flex-1 min-w-0">
            <h2 className="font-black text-xl text-slate-900 dark:text-white leading-tight mb-1 transition-colors">{entry.title}</h2>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs text-slate-400 dark:text-slate-500 flex items-center gap-1 transition-colors">
                <Calendar size={11} /> {entry.date}
              </span>
              <span className="text-slate-200 dark:text-slate-700 text-xs">·</span>
              <span className="text-xs text-slate-400 dark:text-slate-500 transition-colors">{countWords(entry.content)} mots</span>
              {(entry.tags || []).map(tag => (
                <span key={tag} className="flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 transition-colors">
                  <Hash size={8} />{tag}
                </span>
              ))}
            </div>
          </div>
          <button type="button" onClick={onClose}
            className="cursor-pointer p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition-colors shrink-0">
            <X size={20} />
          </button>
        </div>

        {/* Contenu — sans-serif cohérent + markdown rendu */}
        <div className="flex-1 overflow-y-auto px-8 py-6">
          <div className="max-w-prose mx-auto text-slate-700 dark:text-slate-200 text-base leading-relaxed transition-colors"
            dangerouslySetInnerHTML={parseJournalMarkdown(entry.content || '')} />
        </div>

        {/* Footer navigation */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/30 rounded-b-3xl transition-colors">
          <div className="flex items-center gap-2">
            <button type="button" disabled={!prevEntry} onClick={onPrev}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                prevEntry
                  ? 'cursor-pointer border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800'
                  : 'cursor-not-allowed border-transparent text-slate-300 dark:text-slate-700'
              }`}>
              <ArrowLeft size={13} /> Précédente
            </button>
            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 px-2 tabular-nums">{position} / {total}</span>
            <button type="button" disabled={!nextEntry} onClick={onNext}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                nextEntry
                  ? 'cursor-pointer border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800'
                  : 'cursor-not-allowed border-transparent text-slate-300 dark:text-slate-700'
              }`}>
              Suivante <ArrowRight size={13} />
            </button>
          </div>
          <div className="flex items-center gap-2">
            {onExtractToGarden && (
              <button type="button" onClick={() => { onExtractToGarden(entry); onClose(); }}
                title="Créer une note dans le Jardin à partir de cette entrée"
                className="cursor-pointer flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-900/30 dark:hover:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/50 text-xs font-bold rounded-xl transition-colors active:scale-95">
                <TreePine size={12} /> Extraire
              </button>
            )}
            <button type="button" onClick={() => { onEdit(entry); onClose(); }}
              className="cursor-pointer flex items-center gap-1.5 px-4 py-1.5 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-xl transition-colors active:scale-95">
              <Edit3 size={12} /> Modifier
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// Hors du composant — pure fn, ne dépend d'aucun state
const heatmapColor = (n) => {
  if (!n) return 'bg-slate-100 dark:bg-slate-800';
  if (n === 1) return 'bg-purple-200 dark:bg-purple-900/60';
  if (n <= 2) return 'bg-purple-400 dark:bg-purple-600';
  return 'bg-purple-600 dark:bg-purple-400';
};

// ── Composant mini heatmap inline ──────────────────────────────────────────
const MiniHeatmap = ({ entries }) => {
  const data = useMemo(() => {
    const map = {};
    entries.forEach(e => {
      const d = new Date(e.id);
      if (!isNaN(d)) { const k = d.toISOString().slice(0, 10); map[k] = (map[k] || 0) + 1; }
    });
    const result = [];
    const now = new Date();
    for (let i = 90; i >= 0; i--) {
      const d = new Date(now); d.setDate(d.getDate() - i);
      const k = d.toISOString().slice(0, 10);
      result.push({ key: k, count: map[k] || 0 });
    }
    return result;
  }, [entries]);

  const weeks = useMemo(() => {
    const arr = [];
    for (let w = 0; w < 13; w++) arr.push(data.slice(w * 7, w * 7 + 7));
    return arr;
  }, [data]);

  return (
    <div className="flex gap-0.5 overflow-x-auto">
      {weeks.map((week, wi) => (
        <div key={wi} className="flex flex-col gap-0.5">
          {week.map((day, di) => (
            <div key={di} title={`${day.key} : ${day.count} note${day.count !== 1 ? 's' : ''}`}
              className={`w-3 h-3 rounded-sm ${heatmapColor(day.count)} transition-colors`} />
          ))}
        </div>
      ))}
    </div>
  );
};

// ── Templates — const hors composant pour éviter la recréation à chaque render ──
const TEMPLATES = [
  { id: 'bilan_hebdo', label: 'Bilan Hebdo', title: 'Bilan de la Semaine',
    content: "🏆 Ma plus grande victoire :\n\n🚧 Mon plus gros frein cette semaine :\n\n🎯 L'action N°1 pour exploser mes résultats lundi :\n", mood: '🔥' },
  { id: 'prepa_rdv', label: 'Prépa RDV Closing', title: 'Préparation RDV : [Nom]',
    content: "📍 Mon objectif idéal (ce que je veux) :\n\n🛑 Mon point de rupture (walk-away) :\n\n💡 L'objection probable et ma réponse :\n", mood: '🎯' },
  { id: 'brain_dump', label: 'Vider le Cerveau', title: 'Brain Dump',
    content: "- \n- \n- \n", mood: '😌' },
];

// ── NoteCard — composant top-level React.memo ─────────────────────────────
// FIX L546 : était défini via useCallback() DANS Journal.
// Toute modification de expandedCards/confirmDeleteId/filterTag produisait une
// nouvelle référence → React démontait et remontait TOUTES les cartes (flash visible).
// En top-level + React.memo : type stable, re-render uniquement si props changent.
const NoteCard = React.memo(({
  entry, isExpanded, confirmDeleteId, filterTag,
  onRead, onEdit, onConfirmDelete, onCancelDelete, onPin, onExport, onToggleExpand, onFilterTag,
}) => {
  const words     = countWords(entry.content);
  const isCompact = words > 0 && words < 25;
  const isLong    = words > 150;
  const isBilan   = entry.type === 'daily_review';

  return (
    <div className="relative group">
      {!entry.pinned && (
        <div className="absolute -left-[43px] md:-left-[51px] top-5 w-4 h-4 rounded-full bg-white dark:bg-slate-950 border-4 border-purple-300 dark:border-purple-600/50 group-hover:border-purple-500 dark:group-hover:border-purple-400 transition-colors shadow-sm" />
      )}
      <div onClick={() => onRead(entry.id)}
        className={`cursor-pointer bg-white dark:bg-slate-900 rounded-2xl border shadow-sm hover:shadow-md dark:hover:shadow-none transition-all hover:-translate-y-0.5 ${
          entry.pinned
            ? 'border-amber-200 dark:border-amber-800/50 bg-amber-50/10 dark:bg-amber-900/5'
            : isBilan
              ? 'border-l-[3px] border-l-blue-400 dark:border-l-blue-500 border-slate-200/60 dark:border-slate-800'
              : 'border-slate-200/60 dark:border-slate-800 dark:hover:border-slate-700'
        } ${isCompact ? 'p-4' : 'p-5'}`}
      >
        {/* Actions hover */}
        <div className="absolute top-3.5 right-3.5 flex items-center gap-0.5 z-10"
          onClick={(e) => e.stopPropagation()}>
          {confirmDeleteId === entry.id ? (
            <div className="flex items-center gap-1 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 rounded-xl p-1.5 shadow-md animate-in fade-in duration-150">
              <span className="text-[10px] font-bold text-red-600 dark:text-red-400 px-1">Supprimer ?</span>
              <button type="button" onClick={() => onConfirmDelete(entry.id)}
                className="cursor-pointer p-1 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"><Check size={11} /></button>
              <button type="button" onClick={onCancelDelete}
                className="cursor-pointer p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 transition-colors"><X size={11} /></button>
            </div>
          ) : (
            <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-all">
              <button type="button" onClick={() => onExport(entry)} title="Exporter"
                className="cursor-pointer p-1.5 text-slate-400 hover:text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 rounded-lg transition-all"><Download size={13} /></button>
              <button type="button" onClick={() => onPin(entry.id)} title={entry.pinned ? 'Désépingler' : 'Épingler'}
                className={`cursor-pointer p-1.5 rounded-lg transition-all ${entry.pinned ? 'text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/20' : 'text-slate-400 hover:text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/20'}`}>
                {entry.pinned ? <PinOff size={13} /> : <Pin size={13} />}
              </button>
              <button type="button" onClick={() => onEdit(entry)} title="Modifier"
                className="cursor-pointer p-1.5 text-slate-400 hover:text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 rounded-lg transition-all"><Edit3 size={13} /></button>
              <button type="button" onClick={() => onConfirmDelete(entry.id, 'ask')} title="Supprimer"
                className="cursor-pointer p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded-lg transition-all"><Trash2 size={13} /></button>
            </div>
          )}
        </div>

        {/* Header */}
        <div className={`flex items-start gap-3 ${isCompact ? 'mb-1' : 'mb-3'}`}>
          <span className={`${isCompact ? 'text-lg' : 'text-xl'} shrink-0 mt-0.5`}>{entry.mood || '📝'}</span>
          <div className="flex-1 min-w-0 pr-28">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className={`font-bold text-slate-900 dark:text-white leading-snug transition-colors ${isCompact ? 'text-sm' : 'text-base'}`}>
                {entry.title}
              </h3>
              {entry.pinned && <Pin size={11} className="text-amber-500 shrink-0" />}
              {isBilan && (
                <span className="text-[9px] font-black uppercase tracking-widest bg-blue-50 dark:bg-blue-900/20 text-blue-500 dark:text-blue-400 px-2 py-0.5 rounded-full border border-blue-100 dark:border-blue-800/50">
                  Bilan
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 flex items-center gap-1.5 mt-0.5 transition-colors">
              <Calendar size={10} /> {entry.date}
              {words > 0 && <><span className="opacity-40">·</span> {words} mots</>}
            </p>
          </div>
        </div>

        {/* Contenu */}
        {isCompact ? (
          <div className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed pl-9 transition-colors"
            dangerouslySetInnerHTML={parseJournalMarkdown(entry.content)} />
        ) : (
          <div className="pl-9">
            <div className="relative">
              <div className={`text-sm text-slate-600 dark:text-slate-300 transition-colors ${isLong && !isExpanded ? 'max-h-[5rem] overflow-hidden' : ''}`}
                dangerouslySetInnerHTML={parseJournalMarkdown(entry.content)} />
              {isLong && !isExpanded && (
                <div className="absolute bottom-0 left-0 right-0 h-10 bg-gradient-to-t from-white dark:from-slate-900 to-transparent rounded-b-xl pointer-events-none" />
              )}
            </div>
            <div className="flex items-center gap-3 mt-2">
              {isLong && (
                <button type="button" onClick={(e) => { e.stopPropagation(); onToggleExpand(entry.id); }}
                  className="cursor-pointer flex items-center gap-1 text-[11px] font-bold text-purple-500 hover:text-purple-700 dark:hover:text-purple-300 transition-colors">
                  {isExpanded
                    ? <><ChevronUp size={12} /> Réduire</>
                    : <><ChevronDown size={12} /> Voir la suite ({words} mots)</>}
                </button>
              )}
              <button type="button" onClick={(e) => { e.stopPropagation(); onRead(entry.id); }}
                className="cursor-pointer flex items-center gap-1 text-[11px] font-bold text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors ml-auto">
                <BookOpen size={11} /> Lire
              </button>
            </div>
          </div>
        )}

        {/* Tags */}
        {(entry.tags || []).length > 0 && (
          <div className="flex flex-wrap gap-1 mt-3 pl-9">
            {entry.tags.map(tag => (
              <button key={tag} type="button"
                onClick={(e) => { e.stopPropagation(); onFilterTag(tag); }}
                className={`cursor-pointer flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold border transition-all hover:scale-105 ${
                  filterTag === tag
                    ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400 border-purple-200 dark:border-purple-800/50'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-100 dark:border-slate-700 hover:border-purple-200 dark:hover:border-purple-800/50 hover:text-purple-600 dark:hover:text-purple-400'
                }`}
                title={filterTag === tag ? 'Retirer le filtre' : `Filtrer par #${tag}`}>
                <Hash size={8} />{tag}
              </button>
            ))}
          </div>
        )}

        {/* Liens inter-modules */}
        {(entry.linkedModules || []).length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2 pl-9">
            {(entry.linkedModules || []).map(modId => {
              const mod = MODULE_LINKS.find(m => m.id === modId);
              if (!mod) return null;
              return (
                <button key={modId} type="button"
                  onClick={(e) => { e.stopPropagation(); window.dispatchEvent(new CustomEvent('journal_goto_module', { detail: { module: modId } })); }}
                  title={`Aller au module ${mod.label}`}
                  className="cursor-pointer flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border border-purple-200 dark:border-purple-800/50 bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-400 hover:bg-purple-100 dark:hover:bg-purple-900/40 transition-all hover:scale-105">
                  <mod.Icon size={8} />{mod.label}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
});
NoteCard.displayName = 'NoteCard';

const Journal = ({ journalEntries, setJournalEntries, onExtractToGarden }) => {

  // États éditeur
  const [isWriting,       setIsWriting]       = useState(false);
  const [currentEntry,    setCurrentEntry]    = useState({ id: null, title: '', content: '', mood: '📝', tags: [] });
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [pendingTemplate, setPendingTemplate] = useState(null);

  // Tags dans le formulaire
  const [tagInput,          setTagInput]          = useState('');
  const [selectedTags,      setSelectedTags]      = useState([]);
  const [showTagSuggestions,setShowTagSuggestions] = useState(false);

  // Filtres
  const [searchQuery,  setSearchQuery]  = useState('');
  const [sortOrder,    setSortOrder]    = useState('desc');
  const [filterMood,   setFilterMood]   = useState(null);
  const [filterPeriod, setFilterPeriod] = useState(null);
  const [filterType,   setFilterType]   = useState('all');
  const [filterTag,    setFilterTag]    = useState(null);

  // UI
  const [showStats,     setShowStats]     = useState(false);
  const [expandedCards, setExpandedCards] = useState(() => new Set());
  const [readingIdx,    setReadingIdx]    = useState(null);
  const [focusMode,     setFocusMode]     = useState(false);
  const [linkedModules, setLinkedModules] = useState([]);

  // Autosave
  const autosaveTimer = useRef(null);
  const [showDraftPrompt, setShowDraftPrompt] = useState(false);
  const [draftTimestamp,  setDraftTimestamp]  = useState(null);
  useEffect(() => () => clearTimeout(autosaveTimer.current), []);

  const textareaRef = useRef(null);
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [currentEntry.content, isWriting]);

  // Autosave debounce
  useEffect(() => {
    if (!isWriting || currentEntry.id) return;
    clearTimeout(autosaveTimer.current);
    autosaveTimer.current = setTimeout(() => {
      if (currentEntry.title.trim() || currentEntry.content.trim()) {
        try {
          localStorage.setItem(DRAFT_KEY, JSON.stringify({
            entry: currentEntry, tags: selectedTags, timestamp: Date.now(),
          }));
        } catch {}
      }
    }, 1000);
  }, [currentEntry.title, currentEntry.content, selectedTags, isWriting]);

  const clearDraft = useCallback(() => {
    try { localStorage.removeItem(DRAFT_KEY); } catch {}
  }, []);

  // ── Tags formulaire ──
  const allExistingTags = useMemo(() =>
    [...new Set(journalEntries.flatMap(e => e.tags || []))].sort(),
  [journalEntries]);

  const tagSuggestions = useMemo(() =>
    allExistingTags.filter(t =>
      !selectedTags.includes(t) &&
      t.toLowerCase().includes(tagInput.toLowerCase())
    ),
  [allExistingTags, selectedTags, tagInput]);

  const addTag = useCallback((tag) => {
    const clean = tag.trim().toLowerCase().replace(/\s+/g, '-');
    if (clean) setSelectedTags(prev => prev.includes(clean) ? prev : [...prev, clean]);
    setTagInput('');
    setShowTagSuggestions(false);
  }, []);

  const removeTag = useCallback((tag) => {
    setSelectedTags(prev => prev.filter(t => t !== tag));
  }, []);

  const handleTagKeyDown = useCallback((e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (e.currentTarget.value.trim()) addTag(e.currentTarget.value);
    } else if (e.key === 'Backspace' && !e.currentTarget.value) {
      setSelectedTags(prev => prev.length > 0 ? prev.slice(0, -1) : prev);
    }
  }, [addTag]);

  // ── Templates ──
  const applyTemplate = (tpl) => {
    if (currentEntry.title || currentEntry.content) setPendingTemplate(tpl);
    else setCurrentEntry({ id: currentEntry.id, title: tpl.title, content: tpl.content, mood: tpl.mood, tags: currentEntry.tags });
  };
  const confirmApplyTemplate = () => {
    if (!pendingTemplate) return;
    setCurrentEntry({ id: currentEntry.id, title: pendingTemplate.title, content: pendingTemplate.content, mood: pendingTemplate.mood, tags: currentEntry.tags });
    setPendingTemplate(null);
  };

  // ── Navigation ──
  const openNew = () => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const { entry, tags, timestamp } = JSON.parse(raw);
        if (entry?.title?.trim() || entry?.content?.trim()) {
          setCurrentEntry(entry); setSelectedTags(tags || []);
          setShowDraftPrompt(true); setDraftTimestamp(timestamp);
          setIsWriting(true); return;
        }
      }
    } catch {}
    setCurrentEntry({ id: null, title: '', content: '', mood: '📝', tags: [] });
    setSelectedTags([]); setIsWriting(true);
  };

  // FIX L372/L418/L425 — useCallback pour que NoteCard.useCallback soit stable
  const openEdit = useCallback((entry) => {
    setCurrentEntry(entry);
    setSelectedTags(entry.tags || []);
    setLinkedModules(entry.linkedModules || []);
    setShowDraftPrompt(false); setIsWriting(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const closeWriting = useCallback(() => {
    setIsWriting(false); setShowDraftPrompt(false); setFocusMode(false);
    setCurrentEntry({ id: null, title: '', content: '', mood: '📝', tags: [] });
    setSelectedTags([]); setLinkedModules([]);
  }, []);

  const doSave = useCallback(() => {
    if (!currentEntry.title && !currentEntry.content) return;
    if (currentEntry.id) {
      setJournalEntries(prev => prev.map(e =>
        e.id === currentEntry.id ? { ...currentEntry, tags: selectedTags, linkedModules } : e
      ));
    } else {
      const newEntry = {
        id: Date.now(),
        date: new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
        title:         currentEntry.title || 'Note sans titre',
        content:       currentEntry.content,
        mood:          currentEntry.mood || '📝',
        tags:          selectedTags,
        linkedModules,
        pinned:        false,
      };
      setJournalEntries(prev => [newEntry, ...prev]);
    }
    clearDraft(); closeWriting();
  }, [currentEntry, selectedTags, linkedModules, setJournalEntries, clearDraft, closeWriting]);

  const saveEntry = (e) => { e.preventDefault(); doSave(); };

  // Ctrl+S / Cmd+S — sauvegarde clavier
  useEffect(() => {
    if (!isWriting) return;
    const handler = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); doSave(); }
      if (e.key === 'Escape' && focusMode) { e.preventDefault(); setFocusMode(false); }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isWriting, focusMode, doSave]);

  // ── Épingle ──
  const togglePin = useCallback((id) => {
    setJournalEntries(prev => prev.map(e =>
      e.id === id ? { ...e, pinned: !e.pinned } : e
    ));
  }, [setJournalEntries]);

  // ── Suppression — deux étapes via confirmDeleteId ──
  // onConfirmDelete(id)        → demande confirmation (setConfirmDeleteId)
  // onConfirmDelete(id,'ask')  → alias identique (NoteCard bouton poubelle)
  // Puis NoteCard rappelle onConfirmDelete(id) sans 'ask' → supprime vraiment
  const handleConfirmDelete = useCallback((id, mode) => {
    if (mode === 'ask') {
      setConfirmDeleteId(id);          // premier clic → affiche "Supprimer ?"
    } else {
      setJournalEntries(prev => prev.filter(e => e.id !== id));
      setConfirmDeleteId(null);        // deuxième clic → supprime
    }
  }, [setJournalEntries]);

  const handleCancelDelete = useCallback(() => setConfirmDeleteId(null), []);

  // ── Stats ──
  const writingStreak = useMemo(() => computeWritingStreak(journalEntries), [journalEntries]);

  const totalWords = useMemo(() =>
    journalEntries.reduce((sum, e) => sum + countWords(e.content), 0),
  [journalEntries]);

  const dominantMood = useMemo(() => {
    const cutoff = Date.now() - 30 * 86400000;
    const recent = journalEntries.filter(e => e.id >= cutoff && e.mood);
    if (!recent.length) return null;
    const counts = recent.reduce((acc, e) => ({ ...acc, [e.mood]: (acc[e.mood] || 0) + 1 }), {});
    return Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
  }, [journalEntries]);

  // ── Filtrage ──
  const moodCounts = useMemo(() =>
    MOODS.reduce((acc, m) => { acc[m] = journalEntries.filter(e => e.mood === m).length; return acc; }, {}),
  [journalEntries]);

  const allTagsWithCount = useMemo(() => {
    const map = {};
    journalEntries.forEach(e => (e.tags || []).forEach(t => { map[t] = (map[t] || 0) + 1; }));
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [journalEntries]);

  const filteredEntries = useMemo(() => {
    const q      = searchQuery.trim().toLowerCase();
    const cutoff = filterPeriod ? Date.now() - filterPeriod * 86400000 : null;
    return journalEntries.filter(e => {
      const matchSearch = !q ||
        (e.title   || '').toLowerCase().includes(q) ||
        (e.content || '').toLowerCase().includes(q) ||
        (e.date    || '').toLowerCase().includes(q) ||
        (e.tags    || []).some(t => t.toLowerCase().includes(q));
      const matchMood   = !filterMood   || e.mood === filterMood;
      const matchPeriod = !cutoff       || e.id >= cutoff;
      const matchType   = filterType === 'all' ? true
        : filterType === 'note' ? (!e.type || e.type === 'note')
        : e.type === filterType;
      const matchTag    = !filterTag    || (e.tags || []).includes(filterTag);
      return matchSearch && matchMood && matchPeriod && matchType && matchTag;
    });
  }, [journalEntries, searchQuery, filterMood, filterPeriod, filterType, filterTag]);

  // Épinglées séparées
  const pinnedFiltered   = useMemo(() => filteredEntries.filter(e => e.pinned),   [filteredEntries]);
  const unpinnedFiltered = useMemo(() => filteredEntries.filter(e => !e.pinned),  [filteredEntries]);

  const sortFn = useCallback((a, b) =>
    sortOrder === 'desc' ? b.id - a.id : a.id - b.id,
  [sortOrder]);

  const unpinnedSorted = useMemo(() => [...unpinnedFiltered].sort(sortFn), [unpinnedFiltered, sortFn]);

  const toggleExpand = useCallback((id) => {
    setExpandedCards(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }, []);

  const closeReading = useCallback(() => setReadingIdx(null), []);

  // Toutes les entrées filtrées et triées — pour la navigation dans ReadingModal
  const allSortedEntries = useMemo(() => {
    const pinned   = filteredEntries.filter(e =>  e.pinned).sort(sortFn);
    const unpinned = filteredEntries.filter(e => !e.pinned).sort(sortFn);
    return [...pinned, ...unpinned];
  }, [filteredEntries, sortFn]);

  // Ref pour accéder à allSortedEntries depuis les callbacks stables
  const allSortedRef = useRef(allSortedEntries);
  useEffect(() => { allSortedRef.current = allSortedEntries; });

  // Valeurs dérivées — directement depuis l'index, sans findIndex
  const readingEntry = readingIdx !== null ? (allSortedEntries[readingIdx] ?? null) : null;
  const readingPrev  = readingIdx !== null && readingIdx > 0
    ? allSortedEntries[readingIdx - 1] : null;
  const readingNext  = readingIdx !== null && readingIdx < allSortedEntries.length - 1
    ? allSortedEntries[readingIdx + 1] : null;

  // Callbacks navigation stables ([] deps) — lisent allSortedRef au moment du click
  const handleReadEntry = useCallback((entryId) => {
    const idx = allSortedRef.current.findIndex(e => e.id === entryId);
    if (idx !== -1) setReadingIdx(idx);
  }, []);

  const onReadingPrev = useCallback(() => {
    setReadingIdx(i => (i !== null && i > 0) ? i - 1 : i);
  }, []);

  const onReadingNext = useCallback(() => {
    setReadingIdx(i => (i !== null && i < allSortedRef.current.length - 1) ? i + 1 : i);
  }, []);

  const groupedEntries = useMemo(() =>
    unpinnedSorted.reduce((acc, entry) => {
      const k = getGroupLabel(entry.id);
      if (!acc[k]) acc[k] = [];
      acc[k].push(entry);
      return acc;
    }, {}),
  [unpinnedSorted]);

  // Groupes visibles seulement si ≥2 groupes distincts (avec peu de notes = inutile)
  const shouldShowGroups = useMemo(() => Object.keys(groupedEntries).length > 1, [groupedEntries]);

  // Chips filtres actifs
  const activeFilters = useMemo(() => [
    filterMood   ? { key: 'mood',   label: filterMood,  clear: () => setFilterMood(null)  } : null,
    filterPeriod ? { key: 'period', label: PERIODS.find(p => p.key === filterPeriod)?.label, clear: () => setFilterPeriod(null) } : null,
    filterType !== 'all' ? { key: 'type', label: TYPES.find(t => t.key === filterType)?.label, clear: () => setFilterType('all') } : null,
    filterTag    ? { key: 'tag',    label: `#${filterTag}`, clear: () => setFilterTag(null) } : null,
    searchQuery  ? { key: 'search', label: `"${searchQuery.length > 18 ? searchQuery.slice(0,18)+'…' : searchQuery}"`, clear: () => setSearchQuery('') } : null,
  ].filter(Boolean), [filterMood, filterPeriod, filterType, filterTag, searchQuery]);

  const resetFilters = () => {
    setFilterMood(null); setFilterPeriod(null);
    setFilterType('all'); setFilterTag(null); setSearchQuery('');
  };

  // Compteur de mots en temps réel
  // ── Callbacks stables passés en props à NoteCard (React.memo) ──────────────
  const handleFilterTag  = useCallback((tag) => {
    setFilterTag(prev => prev === tag ? null : tag);
  }, []);

  const liveWordCount = useMemo(() => countWords(currentEntry.content), [currentEntry.content]);

  return (
    <div className="animate-in fade-in duration-500">
      {/* Styles pour le rendu Markdown journal */}
      <style>{`
        .jm-h1{font-size:1.2em;font-weight:800;margin:.75em 0 .25em;line-height:1.3}
        .jm-h2{font-size:1.05em;font-weight:800;margin:.75em 0 .25em;line-height:1.3}
        .jm-h3{font-size:.95em;font-weight:700;margin:.6em 0 .2em;line-height:1.3;opacity:.9}
        .jm-p{margin:.25em 0;line-height:1.7}
        .jm-ul,.jm-ol{margin:.3em 0 .3em 1.2em;line-height:1.7}
        .jm-ul{list-style:disc}.jm-ol{list-style:decimal}
        .jm-hr{border:none;border-top:1px solid rgba(100,100,120,.2);margin:.6em 0}
        .jm-br{height:.6em}
        .jm-h1 strong,.jm-h2 strong,.jm-h3 strong,strong{font-weight:700}
        em{font-style:italic}
        code{font-size:.85em;background:rgba(100,100,150,.12);padding:.1em .3em;border-radius:.25em;font-family:monospace}
        a{color:#a855f7;text-decoration:underline}
      `}</style>

      {/* Modale lecture */}
      {readingEntry && (
        <ReadingModal
          entry={readingEntry}
          prevEntry={readingPrev}
          nextEntry={readingNext}
          position={(readingIdx ?? 0) + 1}
          total={allSortedEntries.length}
          onClose={closeReading}
          onEdit={openEdit}
          onPrev={onReadingPrev}
          onNext={onReadingNext}
          onExtractToGarden={onExtractToGarden}
        />
      )}

      {/* MODE FOCUS — plein-écran sans distractions */}
      {isWriting && focusMode && (
        <div className="fixed inset-0 z-40 bg-slate-950 flex flex-col animate-in fade-in duration-300">
          {/* Barre minimale */}
          <div className="flex items-center justify-between px-8 py-4 border-b border-slate-800">
            <div className="flex items-center gap-4">
              <span className="text-xs text-slate-500 font-bold tabular-nums">{liveWordCount} mot{liveWordCount !== 1 ? 's' : ''}</span>
              <span className="text-xs text-slate-700">·</span>
              <span className="text-xs text-slate-600 truncate max-w-xs">{currentEntry.title || 'Sans titre'}</span>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={doSave}
                className="cursor-pointer flex items-center gap-1.5 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-xl transition-colors active:scale-95">
                <Check size={13} /> Sauvegarder
              </button>
              <button type="button" onClick={() => setFocusMode(false)} title="Quitter le mode focus (Échap)"
                className="cursor-pointer p-2 text-slate-500 hover:text-slate-300 hover:bg-slate-800 rounded-xl transition-colors">
                <Minimize2 size={16} />
              </button>
            </div>
          </div>
          {/* Zone d'écriture centrée */}
          <div className="flex-1 overflow-y-auto">
            <div className="max-w-2xl mx-auto w-full px-8 py-10">
              <input type="text"
                placeholder="Titre..."
                value={currentEntry.title}
                onChange={e => setCurrentEntry({ ...currentEntry, title: e.target.value })}
                className="w-full bg-transparent text-2xl font-bold text-white outline-none mb-6 placeholder:text-slate-700 border-none"
              />
              <textarea
                placeholder="Commencez à écrire…"
                value={currentEntry.content}
                onChange={e => setCurrentEntry({ ...currentEntry, content: e.target.value })}
                onInput={e => { e.target.style.height = 'auto'; e.target.style.height = e.target.scrollHeight + 'px'; }}
                className="w-full bg-transparent text-lg text-slate-300 outline-none resize-none min-h-[60vh] leading-8 placeholder:text-slate-700 border-none"
              />
            </div>
          </div>
        </div>
      )}

      {pendingTemplate && (
        <ConfirmModal
          message="Appliquer ce template va écraser votre texte actuel. Continuer ?"
          onConfirm={confirmApplyTemplate}
          onCancel={() => setPendingTemplate(null)}
        />
      )}

      {/* HEADER */}
      <div className="mb-6 flex flex-col md:flex-row md:justify-between md:items-end gap-4">
        <div>
          <h2 className="text-3xl font-black text-slate-900 dark:text-white flex items-center gap-2 tracking-tight transition-colors">
            <PenTool className="text-purple-600 dark:text-purple-400" size={28} strokeWidth={2.5} /> Le Journal
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 font-medium transition-colors">
            {activeFilters.length > 0
              ? `${filteredEntries.length} / ${journalEntries.length} note${journalEntries.length !== 1 ? 's' : ''}`
              : `${journalEntries.length} note${journalEntries.length !== 1 ? 's' : ''} — L'écriture est l'outil de la clarté.`}
          </p>
        </div>
        {!isWriting && (
          <div className="flex items-center gap-2">
            {journalEntries.length > 0 && (
              <button type="button" onClick={() => setShowStats(s => !s)} title="Statistiques d'écriture"
                className={`cursor-pointer p-2.5 rounded-xl border transition-all shadow-sm active:scale-95 ${
                  showStats
                    ? 'bg-purple-50 dark:bg-purple-900/20 border-purple-200 dark:border-purple-800/50 text-purple-600 dark:text-purple-400'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:border-purple-200 dark:hover:border-purple-800/50 hover:text-purple-600 dark:hover:text-purple-400'
                }`}>
                <BarChart2 size={16} />
              </button>
            )}
            {journalEntries.length > 0 && (
              <button type="button" onClick={() => exportAll(journalEntries)} title="Exporter toutes les notes"
                className="cursor-pointer p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:border-indigo-200 dark:hover:border-indigo-800/50 transition-all shadow-sm active:scale-95">
                <Download size={16} />
              </button>
            )}
            <button type="button" onClick={openNew}
              className="cursor-pointer bg-slate-900 dark:bg-purple-600 text-white px-5 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 hover:bg-purple-600 dark:hover:bg-purple-500 transition-colors shadow-sm active:scale-95">
              <Plus size={18} strokeWidth={2.5} /> Nouvelle Note
            </button>
          </div>
        )}
      </div>

      {/* PANNEAU STATS */}
      {showStats && !isWriting && (
        <div className="mb-6 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm animate-in slide-in-from-top-2 duration-200 transition-colors">
          <div className="flex items-center gap-2 mb-4">
            <BarChart2 size={14} className="text-purple-500" />
            <h3 className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest">Statistiques d'écriture</h3>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
            {[
              { label: 'Streak',          val: `${writingStreak}j`,  color: 'text-orange-500 dark:text-orange-400', bg: 'bg-orange-50 dark:bg-orange-900/20' },
              { label: 'Total mots',      val: totalWords.toLocaleString('fr-FR'), color: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-50 dark:bg-blue-900/20' },
              { label: 'Notes',           val: journalEntries.length, color: 'text-purple-600 dark:text-purple-400', bg: 'bg-purple-50 dark:bg-purple-900/20' },
              { label: 'Mood dominant 30j', val: dominantMood || '—', color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-900/20' },
            ].map(k => (
              <div key={k.label} className={`${k.bg} rounded-2xl p-3 border border-slate-100 dark:border-slate-800 transition-colors`}>
                <div className={`text-2xl font-black ${k.color} transition-colors`}>{k.val}</div>
                <div className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mt-0.5">{k.label}</div>
              </div>
            ))}
          </div>
          <div>
            <p className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2 flex items-center gap-1">
              <Calendar size={9} /> Activité — 3 mois
            </p>
            <MiniHeatmap entries={journalEntries} />
          </div>
        </div>
      )}

      {/* ZONE DE RÉDACTION */}
      {isWriting && (
        <div className="mb-8 bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-lg dark:shadow-none border border-purple-100 dark:border-purple-900/30 animate-in slide-in-from-top-4 duration-300 transition-colors">
          <div className="flex justify-between items-center mb-5">
            <h3 className="font-bold text-slate-800 dark:text-slate-200 transition-colors">
              {currentEntry.id ? 'Modifier la Note' : 'Nouvelle Entrée'}
            </h3>
            <div className="flex items-center gap-2">
              {/* Bouton mode focus */}
              <button type="button" onClick={() => setFocusMode(true)} title="Mode focus plein-écran"
                className="cursor-pointer p-2 text-slate-400 dark:text-slate-500 hover:text-purple-600 dark:hover:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-900/20 rounded-xl transition-colors">
                <Maximize2 size={16} />
              </button>
              <button type="button" onClick={closeWriting}
                className="cursor-pointer p-2 text-slate-400 dark:text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition-colors">
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Bannière autosave */}
          {showDraftPrompt && !currentEntry.id && (
            <div className="mb-5 flex items-center justify-between gap-4 bg-purple-50 dark:bg-purple-900/20 border border-purple-100 dark:border-purple-800/50 rounded-2xl px-4 py-3 animate-in slide-in-from-top-2 duration-200 transition-colors">
              <div className="flex items-center gap-2 min-w-0">
                <RotateCw size={14} className="text-purple-500 dark:text-purple-400 shrink-0" />
                <p className="text-sm font-bold text-slate-700 dark:text-slate-300 truncate">
                  Brouillon trouvé — {formatDraftTime(draftTimestamp)}
                </p>
              </div>
              <div className="flex gap-2 shrink-0">
                <button type="button" onClick={() => { clearDraft(); setShowDraftPrompt(false); setCurrentEntry({ id: null, title: '', content: '', mood: '📝', tags: [] }); setSelectedTags([]); }}
                  className="cursor-pointer px-3 py-1.5 text-xs font-bold text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors">
                  Ignorer
                </button>
                <button type="button" onClick={() => setShowDraftPrompt(false)}
                  className="cursor-pointer px-3 py-1.5 text-xs font-black text-white bg-purple-600 hover:bg-purple-700 rounded-lg active:scale-95 transition-all">
                  Reprendre
                </button>
              </div>
            </div>
          )}

          {/* Templates */}
          <div className="flex gap-2 mb-5 overflow-x-auto pb-1">
            <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 flex items-center shrink-0 mr-2 transition-colors">Templates :</span>
            {TEMPLATES.map(tpl => (
              <button key={tpl.id} type="button" onClick={() => applyTemplate(tpl)}
                className="cursor-pointer shrink-0 px-3 py-1.5 bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-400 hover:bg-purple-100 dark:hover:bg-purple-900/40 rounded-lg text-xs font-bold transition-colors border border-purple-100/50 dark:border-purple-800/30">
                {tpl.label}
              </button>
            ))}
          </div>

          <form onSubmit={saveEntry} className="space-y-4">
            <input type="text" placeholder="Titre de la note..."
              className="w-full p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl text-lg font-bold text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:bg-white dark:focus:bg-slate-900 focus:border-purple-400 dark:focus:border-purple-500 outline-none transition-colors"
              value={currentEntry.title} onChange={e => setCurrentEntry({ ...currentEntry, title: e.target.value })} />

            <div className="relative">
              <textarea ref={textareaRef} placeholder="Videz votre esprit ici..."
                className="w-full p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl text-sm text-slate-700 dark:text-slate-300 placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:bg-white dark:focus:bg-slate-900 focus:border-purple-400 dark:focus:border-purple-500 outline-none transition-colors min-h-[200px] resize-none overflow-hidden leading-relaxed"
                value={currentEntry.content} onChange={e => setCurrentEntry({ ...currentEntry, content: e.target.value })} />
              {/* Compteur de mots en temps réel */}
              <div className="absolute bottom-3 right-3 flex items-center gap-2 pointer-events-none">
                {liveWordCount > 0 && (
                  <span className="text-[10px] font-bold text-slate-300 dark:text-slate-600 bg-white/80 dark:bg-slate-900/80 px-1.5 py-0.5 rounded-md">
                    {liveWordCount} mot{liveWordCount !== 1 ? 's' : ''}
                  </span>
                )}
              </div>
            </div>

            {/* Tags */}
            <div className="relative">
              <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5 flex items-center gap-1 transition-colors">
                <Tag size={10} /> Tags
              </label>
              <div className="min-h-[44px] p-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl flex flex-wrap gap-1.5 focus-within:bg-white dark:focus-within:bg-slate-900 focus-within:border-purple-400 dark:focus-within:border-purple-500 transition-colors cursor-text"
                onClick={() => document.getElementById('journal-tag-input').focus()}>
                {selectedTags.map(tag => (
                  <span key={tag} className="flex items-center gap-1 bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400 px-2 py-0.5 rounded-full text-xs font-bold border border-purple-200 dark:border-purple-800/50">
                    #{tag}
                    <X size={10} className="cursor-pointer hover:text-purple-900 dark:hover:text-purple-200"
                      onClick={(e) => { e.stopPropagation(); removeTag(tag); }} />
                  </span>
                ))}
                <input id="journal-tag-input" type="text" placeholder={selectedTags.length === 0 ? "Ajouter un tag..." : ""}
                  className="flex-1 bg-transparent border-none outline-none text-xs text-slate-700 dark:text-slate-300 placeholder:text-slate-400 dark:placeholder:text-slate-600 min-w-[100px]"
                  value={tagInput}
                  onChange={e => { setTagInput(e.target.value); setShowTagSuggestions(true); }}
                  onFocus={() => setShowTagSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowTagSuggestions(false), 200)}
                  onKeyDown={handleTagKeyDown} />
              </div>
              {showTagSuggestions && (tagSuggestions.length > 0 || tagInput.trim()) && (
                <div className="absolute top-[calc(100%+4px)] left-0 right-0 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl z-50 max-h-40 overflow-y-auto animate-in fade-in slide-in-from-top-1">
                  {tagSuggestions.map(tag => (
                    <div key={tag} onClick={() => addTag(tag)}
                      className="cursor-pointer px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs text-slate-700 dark:text-slate-300 font-medium transition-colors border-b border-slate-100 dark:border-slate-700/50 last:border-0">
                      #{tag}
                    </div>
                  ))}
                  {tagInput.trim() && !allExistingTags.some(t => t === tagInput.trim().toLowerCase()) && (
                    <div onClick={() => addTag(tagInput)}
                      className="cursor-pointer px-4 py-2.5 hover:bg-purple-50 dark:hover:bg-purple-900/20 text-xs text-purple-600 dark:text-purple-400 font-bold transition-colors flex items-center gap-2">
                      <Plus size={12} /> Créer "#{tagInput.trim().toLowerCase()}"
                    </div>
                  )}
                </div>
              )}
              <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1.5">Taper un tag puis Entrée pour l'ajouter.</p>
            </div>

            {/* Humeur */}
            <div>
              <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2 transition-colors">Humeur</p>
              <div className="flex gap-2 flex-wrap">
                {MOODS.map(m => (
                  <button key={m} type="button" onClick={() => setCurrentEntry({ ...currentEntry, mood: m })}
                    className={`cursor-pointer w-10 h-10 text-xl rounded-xl border-2 transition-all hover:scale-110 active:scale-95 ${
                      currentEntry.mood === m
                        ? 'border-purple-400 dark:border-purple-500 bg-purple-50 dark:bg-purple-900/30 shadow-sm scale-110'
                        : 'border-transparent bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}>
                    {m}
                  </button>
                ))}
              </div>
            </div>

            {/* Liens inter-modules */}
            <div>
              <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1 transition-colors">
                <Link2 size={10} /> Lier à un module
              </p>
              <div className="flex gap-2 flex-wrap">
                {MODULE_LINKS.map(mod => {
                  const active = linkedModules.includes(mod.id);
                  return (
                    <button key={mod.id} type="button"
                      onClick={() => setLinkedModules(prev =>
                        prev.includes(mod.id) ? prev.filter(x => x !== mod.id) : [...prev, mod.id]
                      )}
                      className={`cursor-pointer flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border-2 transition-all hover:scale-105 active:scale-95 ${
                        active
                          ? 'border-purple-400 dark:border-purple-500 bg-purple-50 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400 shadow-sm'
                          : 'border-transparent bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'
                      }`}>
                      <mod.Icon size={12} /> {mod.label}
                      {active && <Check size={10} />}
                    </button>
                  );
                })}
              </div>
              <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1.5">Indique à quel module cette note est liée.</p>
            </div>

            <div className="flex justify-between items-center pt-2">
              {/* Hint Ctrl+S */}
              <span className="text-[10px] text-slate-300 dark:text-slate-600 font-medium hidden sm:block">
                {typeof navigator !== 'undefined' && /Mac|iPhone|iPad/i.test(navigator.userAgent) ? '⌘' : 'Ctrl'}+S pour sauvegarder
              </span>
              <button type="submit"
                className="cursor-pointer bg-purple-600 dark:bg-purple-500 text-white px-8 py-3 rounded-xl font-bold text-sm hover:bg-purple-700 dark:hover:bg-purple-600 transition-colors shadow-md dark:shadow-none active:scale-95 flex items-center gap-2">
                <Check size={18} strokeWidth={2.5} /> Sauvegarder
              </button>
            </div>
          </form>
        </div>
      )}

      {/* BARRE DE CONTRÔLE */}
      {journalEntries.length > 0 && !isWriting && (
        <div className="flex flex-col gap-3 mb-6">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative group flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 transition-colors group-focus-within:text-purple-500 dark:group-focus-within:text-purple-400 pointer-events-none" size={18} />
              <input type="text" placeholder="Rechercher (titre, contenu, tag, date)..."
                className="w-full pl-11 pr-9 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-sm outline-none focus:ring-2 focus:ring-purple-100 dark:focus:ring-purple-900/30 focus:border-purple-300 dark:focus:border-purple-500/50 transition-all font-medium text-slate-700 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500 shadow-sm"
                value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
              {searchQuery && (
                <button type="button" onClick={() => setSearchQuery('')}
                  className="cursor-pointer absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors">
                  <X size={14} />
                </button>
              )}
            </div>
            <button type="button" onClick={() => setSortOrder(prev => prev === 'desc' ? 'asc' : 'desc')}
              className="cursor-pointer flex items-center gap-2 px-5 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shadow-sm whitespace-nowrap">
              {sortOrder === 'desc' ? <SortDesc size={16} /> : <SortAsc size={16} />}
              {sortOrder === 'desc' ? 'Plus récents' : 'Plus anciens'}
            </button>
          </div>

          {/* Période + Type */}
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-1 shadow-sm">
              {PERIODS.map(({ key, label }) => (
                <button key={String(key)} type="button" onClick={() => setFilterPeriod(key)}
                  className={`cursor-pointer px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    filterPeriod === key
                      ? 'bg-slate-800 dark:bg-slate-700 text-white shadow-sm'
                      : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}>{label}</button>
              ))}
            </div>
            <div className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-0.5 shrink-0" aria-hidden="true" />
            <div className="flex items-center gap-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-1 shadow-sm">
              {TYPES.map(({ key, label }) => (
                <button key={key} type="button" onClick={() => setFilterType(key)}
                  className={`cursor-pointer px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    filterType === key
                      ? 'bg-purple-600 text-white shadow-sm'
                      : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}>{label}</button>
              ))}
            </div>
          </div>

          {/* Moods avec compteur */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest shrink-0">Humeur :</span>
            {MOODS.map(m => {
              const count = moodCounts[m] || 0;
              const isActive = filterMood === m;
              return (
                <button key={m} type="button" onClick={() => setFilterMood(isActive ? null : m)}
                  disabled={count === 0}
                  title={count === 0 ? `Aucune note ${m}` : `${count} note${count > 1 ? 's' : ''} ${m}`}
                  className={`cursor-pointer flex items-center gap-1 px-2 py-1 rounded-xl text-sm border transition-all ${
                    count === 0 ? 'opacity-25 cursor-default border-transparent' :
                    isActive ? 'bg-purple-50 dark:bg-purple-900/30 border-purple-300 dark:border-purple-700 scale-105 shadow-sm' :
                    'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-purple-200 dark:hover:border-purple-800 hover:scale-105'
                  }`}>
                  <span>{m}</span>
                  {count > 0 && (
                    <span className={`text-[9px] font-black leading-none ${isActive ? 'text-purple-600 dark:text-purple-400' : 'text-slate-400 dark:text-slate-500'}`}>
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Tags cloud */}
          {allTagsWithCount.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest shrink-0">Tags :</span>
              {allTagsWithCount.map(([tag, count]) => (
                <button key={tag} type="button" onClick={() => setFilterTag(filterTag === tag ? null : tag)}
                  className={`cursor-pointer flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border transition-all hover:scale-105 ${
                    filterTag === tag
                      ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400 border-purple-200 dark:border-purple-800/50'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:border-purple-200 dark:hover:border-purple-800/50 hover:text-purple-600 dark:hover:text-purple-400'
                  }`}
                  title={`${count} note${count > 1 ? 's' : ''} #${tag}`}>
                  <Hash size={8} />{tag}
                  <span className="opacity-60 ml-0.5">{count}</span>
                </button>
              ))}
            </div>
          )}

          {/* Chips filtres actifs */}
          {activeFilters.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap pt-1 border-t border-slate-100 dark:border-slate-800 transition-colors">
              <span className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-1">
                <Filter size={9} /> Actifs :
              </span>
              {activeFilters.map(f => (
                <button key={f.key} type="button" onClick={f.clear}
                  className="cursor-pointer flex items-center gap-1.5 px-2.5 py-1 bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800/50 text-purple-700 dark:text-purple-400 rounded-full text-[10px] font-bold hover:bg-purple-100 dark:hover:bg-purple-900/40 transition-all active:scale-95">
                  {f.label} <X size={10} strokeWidth={2.5} />
                </button>
              ))}
              <button type="button" onClick={resetFilters}
                className="cursor-pointer ml-auto text-[10px] font-bold text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 transition-colors">
                Tout effacer
              </button>
            </div>
          )}
        </div>
      )}

      {/* TIMELINE */}
      <div>
        {filteredEntries.length === 0 ? (
          <div className="text-center py-12 bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-slate-200 dark:border-slate-800 transition-colors">
            <FileText size={48} className="mx-auto text-slate-200 dark:text-slate-700 mb-4 transition-colors" strokeWidth={1} />
            <p className="text-slate-500 dark:text-slate-400 font-medium transition-colors">
              {activeFilters.length > 0 ? 'Aucune note ne correspond à ces critères.' : 'Votre journal est vierge.'}
            </p>
          </div>
        ) : (
          <div className="space-y-10 pl-2">

            {/* Section épinglées */}
            {pinnedFiltered.length > 0 && (
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <Pin size={12} className="text-amber-500" />
                  <h3 className="text-xs font-black text-amber-500 uppercase tracking-widest">Épinglées</h3>
                  <div className="h-px flex-1 bg-amber-100 dark:bg-amber-900/30" />
                </div>
                <div className="space-y-4">
                  {pinnedFiltered.map(entry => (
                    <NoteCard key={entry.id} entry={entry}
                      isExpanded={expandedCards.has(entry.id)}
                      confirmDeleteId={confirmDeleteId}
                      filterTag={filterTag}
                      onRead={handleReadEntry}
                      onEdit={openEdit}
                      onConfirmDelete={handleConfirmDelete}
                      onCancelDelete={handleCancelDelete}
                      onPin={togglePin}
                      onExport={exportEntry}
                      onToggleExpand={toggleExpand}
                      onFilterTag={handleFilterTag}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Timeline — en-têtes de groupe seulement si ≥2 groupes */}
            {Object.entries(groupedEntries).map(([label, entries]) => {
              const dotColor = GROUP_DOT[label] || 'bg-slate-300 dark:bg-slate-600';
              return (
              <div key={label} className="relative">
                {shouldShowGroups && (
                  <div className="sticky top-0 z-10 bg-[#F8FAFC]/95 dark:bg-slate-950/95 backdrop-blur-md py-3 mb-4 -mx-4 px-4 sm:mx-0 sm:px-0 transition-colors">
                    <div className="flex items-center gap-2.5">
                      <div className={`w-2 h-2 rounded-full shrink-0 ${dotColor}`} />
                      <h3 className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest transition-colors">
                        {label}
                      </h3>
                      <span className="text-[10px] font-bold text-slate-300 dark:text-slate-700">
                        {entries.length} note{entries.length > 1 ? 's' : ''}
                      </span>
                      <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800/50 transition-colors" />
                    </div>
                  </div>
                )}
                <div className="relative border-l-2 border-slate-100 dark:border-slate-800/50 ml-3 pl-6 md:pl-8 space-y-3 transition-colors">
                  {entries.map(entry => (
                    <NoteCard key={entry.id} entry={entry}
                      isExpanded={expandedCards.has(entry.id)}
                      confirmDeleteId={confirmDeleteId}
                      filterTag={filterTag}
                      onRead={handleReadEntry}
                      onEdit={openEdit}
                      onConfirmDelete={handleConfirmDelete}
                      onCancelDelete={handleCancelDelete}
                      onPin={togglePin}
                      onExport={exportEntry}
                      onToggleExpand={toggleExpand}
                      onFilterTag={handleFilterTag}
                    />
                  ))}
                </div>
              </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default Journal;
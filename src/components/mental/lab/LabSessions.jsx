import React, { useState, useMemo } from 'react';
import {
  BookOpen, Trash2, ChevronDown, BrainCircuit, RotateCcw,
  Plus, Target, MapPin, CornerDownRight, Calendar, X,
  Search, Download, SortDesc, SortAsc, ShieldAlert,
} from 'lucide-react';
import { THEMES, FRAMEWORKS } from './labData';
import { useLocalStorage } from '../../../hooks/useLocalStorage';

const STATUSES = [
  { key: null,      label: 'Sans statut', dot: 'bg-slate-300 dark:bg-slate-600',     badge: 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700' },
  { key: 'ongoing', label: 'En cours',    dot: 'bg-amber-400 dark:bg-amber-500',     badge: 'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800/50' },
  { key: 'done',    label: 'Conclu',      dot: 'bg-emerald-400 dark:bg-emerald-500', badge: 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/50' },
  { key: 'review',  label: 'À revisiter', dot: 'bg-indigo-400 dark:bg-indigo-500',   badge: 'bg-indigo-50 dark:bg-indigo-900/20 text-indigo-700 dark:text-indigo-400 border-indigo-200 dark:border-indigo-800/50' },
];

const getStatus = (key) => STATUSES.find(s => s.key === key) || STATUSES[0];

const REVIEW_PRESETS = [
  { label: '+1 sem.', days: 7  },
  { label: '+1 mois', days: 30 },
  { label: '+3 mois', days: 90 },
];

// ── Export Markdown ──────────────────────────────────────────────────────────
const exportSession = (session) => {
  const status = getStatus(session.status);
  let md = `# ${session.frameworkTitle}\n\n`;
  md += `**Date :** ${session.date}\n`;
  if (session.status) md += `**Statut :** ${status.label}\n`;
  if (session.reviewDate) {
    const d = new Date(session.reviewDate).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
    md += `**À réviser le :** ${d}\n`;
  }
  md += '\n---\n\n';
  if (session.intention) md += `## Contexte\n\n${session.intention}\n\n`;
  session.steps?.forEach(step => {
    md += `## ${step.label}\n\n${step.answer}\n\n`;
  });
  if (session.commitment) md += `## Engagement\n\n${step.commitment}\n\n`;

  const slug = `${session.frameworkId}-${session.date.replace(/\s/g, '-')}`;
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = `reflexion-${slug}.md`;
  a.click();
  URL.revokeObjectURL(url);
};

const LabSessions = ({ savedSessions = [], setSavedSessions, onGoToModels, onResimuler, onExtractBelief }) => {
  const [customFrameworks] = useLocalStorage('lab_custom_frameworks', []);
  const [expandedIds,   setExpandedIds]   = useState(() => new Set());
  const [confirmDelete, setConfirmDelete] = useState(null);

  // ── Recherche + filtres + tri ──────────────────────────────────────────────
  const [searchQuery,    setSearchQuery]    = useState('');
  const [filterStatus,   setFilterStatus]   = useState(null); // null | 'ongoing' | 'done' | 'review'
  const [sortMode,       setSortMode]       = useState('newest'); // 'newest' | 'oldest'

  const toggleExpand = (id) => {
    setExpandedIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const updateSession = (id, updates) =>
    setSavedSessions(prev => prev.map(s => s.id === id ? { ...s, ...updates } : s));

  const cycleStatus = (session) => {
    const idx  = STATUSES.findIndex(s => s.key === (session.status || null));
    const next = STATUSES[(idx + 1) % STATUSES.length].key;
    updateSession(session.id, { status: next });
  };

  const setReviewDate = (id, days) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    updateSession(id, { reviewDate: d.toISOString() });
  };

  const clearReviewDate = (id) => updateSession(id, { reviewDate: null });

  // FIX — closure stale corrigé (prev =>)
  const deleteSession = (id) => {
    setSavedSessions(prev => prev.filter(s => s.id !== id));
    setConfirmDelete(null);
  };

  const findFramework = (frameworkId) =>
    FRAMEWORKS.find(f => f.id === frameworkId) ||
    customFrameworks.find(f => f.id === frameworkId) ||
    null;

  const formatDate = (iso) => {
    if (!iso) return '';
    try { return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }); }
    catch { return ''; }
  };

  const isOverdue = (iso) => iso && new Date(iso) < new Date();

  // ── Sessions filtrées + triées ─────────────────────────────────────────────
  const filteredSessions = useMemo(() => {
    let result = [...savedSessions];

    // Filtre statut
    if (filterStatus !== null) {
      result = result.filter(s => (s.status || null) === filterStatus);
    }

    // Recherche plein-texte sur titre, date et réponses
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      result = result.filter(s =>
        s.frameworkTitle?.toLowerCase().includes(q) ||
        s.date?.toLowerCase().includes(q) ||
        s.intention?.toLowerCase().includes(q) ||
        s.commitment?.toLowerCase().includes(q) ||
        s.steps?.some(step =>
          step.answer?.toLowerCase().includes(q) ||
          step.label?.toLowerCase().includes(q)
        )
      );
    }

    // Tri
    if (sortMode === 'oldest') result.sort((a, b) => a.id - b.id);
    else result.sort((a, b) => b.id - a.id); // newest par défaut

    return result;
  }, [savedSessions, filterStatus, searchQuery, sortMode]);

  // Regroupement par framework sur les sessions filtrées
  const grouped = useMemo(() => {
    const map = new Map();
    filteredSessions.forEach(session => {
      if (!map.has(session.frameworkId)) {
        map.set(session.frameworkId, {
          frameworkId:    session.frameworkId,
          frameworkTitle: session.frameworkTitle,
          sessions:       [],
        });
      }
      map.get(session.frameworkId).sessions.push(session);
    });
    return [...map.values()];
  }, [filteredSessions]);

  const isFiltered = searchQuery.trim() || filterStatus !== null;

  if (savedSessions.length === 0) {
    return (
      <section className="animate-in slide-in-from-right-4 duration-300">
        <div className="text-center py-16 bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-slate-200 dark:border-slate-800 transition-colors">
          <div className="w-14 h-14 bg-indigo-50 dark:bg-indigo-900/20 rounded-full flex items-center justify-center mx-auto mb-4 transition-colors">
            <BookOpen size={26} className="text-indigo-400 dark:text-indigo-500" strokeWidth={1.5} />
          </div>
          <p className="text-sm font-bold text-slate-500 dark:text-slate-400 transition-colors">Aucune réflexion sauvegardée.</p>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 mb-5 transition-colors">Lance une simulation et clique "Conclure" pour archiver ta réflexion.</p>
          {onGoToModels && (
            <button type="button" onClick={onGoToModels}
              className="cursor-pointer inline-flex items-center gap-2 px-5 py-2.5 bg-slate-900 dark:bg-indigo-600 hover:bg-indigo-600 dark:hover:bg-indigo-500 text-white text-xs font-black uppercase tracking-widest rounded-xl shadow-md active:scale-95 transition-all">
              <BrainCircuit size={15} strokeWidth={2.5} /> Parcourir les modèles
            </button>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="animate-in slide-in-from-right-4 duration-300 space-y-6">

      {/* Header */}
      <div className="flex items-center justify-between">
        <p className="text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest transition-colors">
          {isFiltered
            ? `${filteredSessions.length} / ${savedSessions.length} réflexion${savedSessions.length > 1 ? 's' : ''}`
            : `${savedSessions.length} réflexion${savedSessions.length > 1 ? 's' : ''} · ${grouped.length} modèle${grouped.length > 1 ? 's' : ''}`}
        </p>
        {onGoToModels && (
          <button type="button" onClick={onGoToModels}
            className="cursor-pointer flex items-center gap-2 px-4 py-2 bg-slate-900 dark:bg-slate-800 hover:bg-indigo-600 dark:hover:bg-indigo-600 text-white text-xs font-black uppercase tracking-widest rounded-xl shadow-sm active:scale-95 transition-all">
            <Plus size={14} strokeWidth={3} /> Nouvelle simulation
          </button>
        )}
      </div>

      {/* Barre de recherche + filtres + tri */}
      <div className="space-y-3">
        {/* Recherche */}
        <div className="relative">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 pointer-events-none" />
          <input
            type="text"
            placeholder="Rechercher dans les réflexions..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-9 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-700 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-indigo-400 dark:focus:border-indigo-500 transition-colors"
          />
          {searchQuery && (
            <button type="button" onClick={() => setSearchQuery('')}
              className="cursor-pointer absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors">
              <X size={14} />
            </button>
          )}
        </div>

        {/* Filtres statut + tri */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">Statut :</span>

          <button type="button" onClick={() => setFilterStatus(null)}
            className={`cursor-pointer px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-all ${
              filterStatus === null
                ? 'bg-slate-900 dark:bg-slate-700 text-white border-slate-900 dark:border-slate-600'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:border-slate-400'
            }`}>Tous</button>

          {STATUSES.filter(s => s.key !== null).map(s => (
            <button key={s.key} type="button" onClick={() => setFilterStatus(filterStatus === s.key ? null : s.key)}
              className={`cursor-pointer px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-all ${
                filterStatus === s.key
                  ? `${s.badge} scale-105`
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:border-slate-300'
              }`}>
              {s.label}
            </button>
          ))}

          {/* Séparateur */}
          <div className="flex-1" />

          {/* Tri */}
          <button type="button" onClick={() => setSortMode(m => m === 'newest' ? 'oldest' : 'newest')}
            className="cursor-pointer flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold border bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:border-indigo-300 dark:hover:border-indigo-700 hover:text-indigo-600 dark:hover:text-indigo-400 transition-all">
            {sortMode === 'newest' ? <SortDesc size={12} /> : <SortAsc size={12} />}
            {sortMode === 'newest' ? 'Plus récent' : 'Plus ancien'}
          </button>
        </div>
      </div>

      {/* Résultat vide après filtre */}
      {filteredSessions.length === 0 && (
        <div className="text-center py-10 text-sm text-slate-400 dark:text-slate-500 bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 transition-colors">
          Aucune réflexion ne correspond à ces critères.
        </div>
      )}

      {/* Groupes */}
      {grouped.map(group => {
        const fw       = findFramework(group.frameworkId);
        const theme    = fw ? (THEMES[fw.themeKey] || THEMES[Object.keys(THEMES)[0]]) : null;
        const isOrphan = fw === null;

        return (
          <div key={group.frameworkId}>
            <div className="flex items-center gap-3 mb-3">
              <div className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${theme?.bg || 'bg-slate-100 dark:bg-slate-800'} ${theme?.text || 'text-slate-500'}`}>
                {fw?.Icon ? <fw.Icon size={14} strokeWidth={2.5} /> : <BrainCircuit size={14} />}
              </div>
              <div className="flex items-center gap-2 flex-1 min-w-0">
                <h3 className={`text-sm font-black uppercase tracking-widest transition-colors ${isOrphan ? 'text-slate-400 dark:text-slate-500' : (theme?.text || 'text-slate-700 dark:text-slate-200')}`}>
                  {group.frameworkTitle}
                </h3>
                {isOrphan && <span className="text-[9px] font-black px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 rounded-full">modèle supprimé</span>}
                <span className="text-[9px] font-black text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full transition-colors">
                  {group.sessions.length} session{group.sessions.length > 1 ? 's' : ''}
                </span>
              </div>
            </div>

            <div className="relative ml-3.5 pl-6 border-l-2 border-slate-100 dark:border-slate-800 space-y-3 transition-colors">
              {group.sessions.map((session, idx) => {
                const isExpanded    = expandedIds.has(session.id);
                const isLatest      = idx === 0 && sortMode === 'newest';
                const isDeleting    = confirmDelete === session.id;
                const isResim       = !!session.parentId;
                const parentSession = isResim ? savedSessions.find(s => s.id === session.parentId) : null;
                const status        = getStatus(session.status);
                const reviewOverdue = isOverdue(session.reviewDate);

                return (
                  <div key={session.id} className="relative">
                    <div className={`absolute -left-[31px] top-4 w-4 h-4 rounded-full border-2 transition-colors ${
                      isLatest
                        ? `${theme?.bg || 'bg-slate-100 dark:bg-slate-800'} ${isOrphan ? 'border-slate-300 dark:border-slate-600' : 'border-current'} ${theme?.text || ''}`
                        : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-700'
                    }`} />

                    <div id={`session-${session.id}`} className={`rounded-2xl border overflow-hidden shadow-sm transition-all ${isLatest ? 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900' : 'border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50'}`}>

                      <div className="flex items-center gap-2 px-4 py-3">
                        <button type="button" onClick={() => toggleExpand(session.id)}
                          className="cursor-pointer flex-1 flex items-center gap-3 text-left min-w-0">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs font-black text-slate-700 dark:text-slate-200 transition-colors">{session.date}</span>
                              <button type="button"
                                onClick={e => { e.stopPropagation(); cycleStatus(session); }}
                                title="Cliquer pour changer le statut"
                                aria-label={`Statut : ${status.label}. Cliquer pour changer.`}
                                className={`cursor-pointer text-[9px] font-black px-2 py-0.5 rounded-full border transition-all hover:scale-105 active:scale-95 ${status.badge}`}>
                                {session.status ? status.label : '· · ·'}
                              </button>
                              {session.reviewDate && (
                                <span className={`text-[9px] font-bold flex items-center gap-0.5 ${reviewOverdue ? 'text-red-500 dark:text-red-400' : 'text-slate-400 dark:text-slate-500'}`}>
                                  <Calendar size={8} />
                                  {reviewOverdue ? 'À réviser !' : `Rev. ${formatDate(session.reviewDate)}`}
                                </span>
                              )}
                              {isResim && (
                                <span className="text-[9px] font-bold text-indigo-500 dark:text-indigo-400 flex items-center gap-0.5">
                                  <RotateCcw size={8} strokeWidth={2.5} />
                                  Re-sim.{parentSession ? ` du ${parentSession.date}` : ''}
                                </span>
                              )}
                            </div>
                            {!isExpanded && (
                              <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5 transition-colors">
                                {session.steps?.length || 0} étape{(session.steps?.length || 0) > 1 ? 's' : ''}
                                {session.intention && ' · Contexte'}
                                {session.commitment && ' · Engagement'}
                                {' — cliquer pour lire'}
                              </p>
                            )}
                          </div>
                          <ChevronDown size={14} className={`text-slate-400 dark:text-slate-500 shrink-0 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} />
                        </button>

                        {/* Bouton Extraire une croyance */}
                        {onExtractBelief && (
                          <button type="button" onClick={() => onExtractBelief(session)}
                            title="Extraire une croyance limitante depuis cette réflexion"
                            className="cursor-pointer flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-black uppercase tracking-widest rounded-lg border border-purple-200 dark:border-purple-800/50 bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400 hover:bg-purple-100 dark:hover:bg-purple-900/40 transition-all shrink-0 active:scale-95">
                            <ShieldAlert size={11} strokeWidth={2.5} /> Croyance
                          </button>
                        )}

                        {/* Bouton Re-simuler */}
                        {onResimuler && !isOrphan && (
                          <button type="button" onClick={() => onResimuler(session)}
                            className={`cursor-pointer flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-black uppercase tracking-widest rounded-lg border transition-all shrink-0 active:scale-95 ${
                              theme ? `${theme.bg || 'bg-slate-50'} ${theme.text || 'text-slate-600'} ${theme.border || 'border-slate-200'} hover:opacity-80`
                              : 'bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:opacity-80'
                            }`}>
                            <RotateCcw size={11} strokeWidth={2.5} /> Re-simuler
                          </button>
                        )}

                        {/* Bouton export Markdown */}
                        <button type="button" onClick={() => exportSession(session)}
                          title="Exporter en Markdown"
                          className="cursor-pointer p-1.5 text-slate-300 dark:text-slate-600 hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 rounded-lg transition-all shrink-0">
                          <Download size={13} />
                        </button>

                        {/* Suppression */}
                        {isDeleting ? (
                          <div className="flex items-center gap-1 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 rounded-xl p-1 animate-in fade-in shrink-0">
                            <span className="text-[9px] font-bold text-red-600 dark:text-red-400 px-1">Supprimer ?</span>
                            <button type="button" onClick={() => deleteSession(session.id)}
                              className="cursor-pointer text-[9px] font-bold bg-red-500 hover:bg-red-600 text-white px-1.5 py-0.5 rounded-lg transition-colors">Oui</button>
                            <button type="button" onClick={() => setConfirmDelete(null)}
                              className="cursor-pointer text-[9px] font-bold text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 px-1 transition-colors">Non</button>
                          </div>
                        ) : (
                          <button type="button" onClick={() => setConfirmDelete(session.id)}
                            className="cursor-pointer p-1.5 text-slate-300 dark:text-slate-600 hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-all shrink-0">
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>

                      {/* Contenu déplié */}
                      <div className={`grid transition-all duration-300 ease-in-out ${isExpanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
                        <div className="overflow-hidden">
                          <div className="px-4 pb-4 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-4 transition-colors">

                            {session.intention && (
                              <div className="flex items-start gap-2">
                                <MapPin size={12} className="text-slate-400 dark:text-slate-500 mt-0.5 shrink-0" />
                                <div>
                                  <p className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-0.5">Contexte</p>
                                  <p className="text-xs text-slate-500 dark:text-slate-400 italic">{session.intention}</p>
                                </div>
                              </div>
                            )}

                            <div className="space-y-3">
                              {session.steps?.map((step, i) => (
                                <div key={i}>
                                  <p className={`text-[9px] font-black uppercase tracking-widest mb-1 transition-colors ${theme?.text || 'text-slate-500 dark:text-slate-400'}`}>{step.label}</p>
                                  <p className="text-sm text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/50 px-3 py-2.5 rounded-xl border border-slate-100 dark:border-slate-700/50 leading-relaxed transition-colors">{step.answer}</p>
                                </div>
                              ))}
                            </div>

                            {session.commitment && (
                              <div className="flex items-start gap-2 p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-xl transition-colors">
                                <Target size={12} className="text-slate-500 dark:text-slate-400 mt-0.5 shrink-0" />
                                <div>
                                  <p className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-0.5">Engagement</p>
                                  <p className="text-xs font-bold text-slate-700 dark:text-slate-200 transition-colors">{session.commitment}</p>
                                </div>
                              </div>
                            )}

                            {isResim && parentSession && (
                              <div className="flex items-center gap-2 text-[10px] text-slate-400 dark:text-slate-500 transition-colors">
                                <CornerDownRight size={11} /> Re-simulation de la réflexion du {parentSession.date}
                              </div>
                            )}

                            {/* Planification révision */}
                            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 transition-colors">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-1">
                                  <Calendar size={9} /> Réviser dans :
                                </span>
                                {session.reviewDate ? (
                                  <div className="flex items-center gap-2">
                                    <span className={`text-[10px] font-bold ${reviewOverdue ? 'text-red-500 dark:text-red-400' : 'text-indigo-600 dark:text-indigo-400'}`}>
                                      {formatDate(session.reviewDate)}{reviewOverdue ? ' — En retard !' : ''}
                                    </span>
                                    <button type="button" onClick={() => clearReviewDate(session.id)}
                                      className="cursor-pointer text-slate-300 dark:text-slate-600 hover:text-slate-500 dark:hover:text-slate-400 transition-colors">
                                      <X size={11} />
                                    </button>
                                  </div>
                                ) : (
                                  <div className="flex gap-1">
                                    {REVIEW_PRESETS.map(({ label, days }) => (
                                      <button key={label} type="button" onClick={() => setReviewDate(session.id, days)}
                                        className="cursor-pointer text-[9px] font-bold px-2 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 hover:text-indigo-600 dark:hover:text-indigo-400 text-slate-500 dark:text-slate-400 rounded-lg transition-all">
                                        {label}
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>

                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </section>
  );
};

export default LabSessions;
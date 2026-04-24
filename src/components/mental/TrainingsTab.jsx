import { ICONS } from '../../utils/icons';
import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import Dropdown from '../shared/LearningDropdown';
import { genLearningId as genId } from '../../lib/learningShared';
import { reconcileLinkedDomain, resolveItemTag } from '../../lib/learningTaxonomy';
import {
  PRODUCTION_TYPES,
  getProductionMeta,
  appendUnderstanding,
  addProduction,
  removeProduction,
  isUnderstandingStale,
  daysSinceAssessment,
  generateDojoCardsFromKeyPoints,
  isKeyPointDojoized,
} from '../../lib/chapterLearning';
import {
  FORMATION_TYPES,
  CEFR_LEVELS,
  getFormationTypeMeta,
  normalizeType,
  typeUsesChapters,
  deriveProgress,
  getPrimaryBadge,
  createDefaultFormation,
} from '../../lib/formationTypes';
import {
  RESOURCE_TYPES,
  getResourceTypeMeta,
  detectResourceType,
  getResourceFallbackLabel,
  addResource,
  removeResource,
  addFileResource,
  isFileResource,
} from '../../lib/formationResources';
import {
  storeFile,
  deleteFile,
  openStoredFile,
  formatFileSize,
  MAX_FILE_SIZE,
} from '../../lib/fileStorage';

const {
  Plus, X, GraduationCap, Zap, Check, CheckCircle2, Trash2, AlertCircle,
  ExternalLink, BookOpen, ChevronDown, Edit3, Filter, Download,
  Play, Monitor, Globe, School, Briefcase, Video, Trophy,
  Clock, MessageSquare, ArrowRight, PenLine, Target,
  ChevronRight, AlertTriangle, Archive, RotateCcw,
} = ICONS;


// ── Plateformes ───────────────────────────────────────────────────────────────
const PLATFORMS = [
  { id: 'YouTube',           Icon: Play,      color: 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 border-red-100 dark:border-red-800/30'             },
  { id: 'Udemy',             Icon: Video,     color: 'bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400 border-purple-100 dark:border-purple-800/30' },
  { id: 'Coursera',          Icon: School,    color: 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 border-blue-100 dark:border-blue-800/30'           },
  { id: 'OpenClassrooms',    Icon: Monitor,   color: 'bg-teal-50 dark:bg-teal-900/20 text-teal-600 dark:text-teal-400 border-teal-100 dark:border-teal-800/30'           },
  { id: 'LinkedIn Learning', Icon: Briefcase, color: 'bg-sky-50 dark:bg-sky-900/20 text-sky-600 dark:text-sky-400 border-sky-100 dark:border-sky-800/30'                 },
  { id: 'Autre',             Icon: Globe,     color: 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'           },
];
const getPlatform = (id) => PLATFORMS.find(p => p.id === id) ?? PLATFORMS[PLATFORMS.length - 1];

const detectPlatform = (url) => {
  if (!url) return null;
  const l = url.toLowerCase();
  if (l.includes('youtube.com') || l.includes('youtu.be')) return 'YouTube';
  if (l.includes('udemy.com'))                              return 'Udemy';
  if (l.includes('coursera.org'))                           return 'Coursera';
  if (l.includes('openclassrooms.com'))                     return 'OpenClassrooms';
  if (l.includes('linkedin.com/learning'))                  return 'LinkedIn Learning';
  return null;
};

// Récupère uniquement les champs type-spécifiques (pour saveTraining)
const pickTypeSpecificFields = (formation) => {
  const type = normalizeType(formation);
  if (type === 'course')        return {};
  if (type === 'project')       return { repositoryUrl: formation.repositoryUrl || '' };
  if (type === 'video')         return { durationMin: formation.durationMin ?? null };
  if (type === 'certification') return { examDate: formation.examDate ?? null, targetScore: formation.targetScore ?? null };
  if (type === 'language')      return { currentLevel: formation.currentLevel || 'A1', targetLevel: formation.targetLevel || 'B2' };
  if (type === 'skill')         return { practicesTarget: formation.practicesTarget ?? 10 };
  return {};
};

const timeAgo = (ts) => {
  if (!ts) return null;
  const d = Math.floor((Date.now() - ts) / 86400000);
  if (d === 0) return "Aujourd'hui";
  if (d === 1) return 'Hier';
  if (d < 7)   return `Il y a ${d}j`;
  if (d < 30)  return `Il y a ${Math.floor(d / 7)}sem`;
  return `Il y a ${Math.floor(d / 30)}mois`;
};

// ── Modale de notes complète par chapitre ────────────────────────────────────
const EMPTY_NOTES = { keyPoints: [], questions: '', code: '', understanding: 0, understandingHistory: [], productions: [], dojoizedKeyPoints: [] };

const ChapterNoteModal = ({ chapter, courseTitle, onSave, onClose }) => {
  const [notes, setNotes] = useState(() => {
    const n = chapter.notes || {};
    return {
      keyPoints:            Array.isArray(n.keyPoints) ? n.keyPoints : [],
      questions:            n.questions     || '',
      code:                 n.code          || '',
      understanding:        n.understanding ?? 0,
      understandingHistory: Array.isArray(n.understandingHistory) ? n.understandingHistory : [],
      productions:          Array.isArray(n.productions) ? n.productions : [],
      // Préserve undefined pour déclencher le grandfathering au 1er save
      dojoizedKeyPoints:    n.dojoizedKeyPoints,
    };
  });
  const [newPoint, setNewPoint] = useState('');
  const [newProduction, setNewProduction] = useState({ type: 'summary', content: '' });
  const inputRef = useRef(null);
  const staleDays = daysSinceAssessment(chapter.notes);
  const showStaleBanner = isUnderstandingStale(chapter.notes);

  useEffect(() => { inputRef.current?.focus(); }, []);

  const addPoint = (e) => {
    e.preventDefault();
    if (!newPoint.trim()) return;
    setNotes(n => ({ ...n, keyPoints: [...n.keyPoints, newPoint.trim()] }));
    setNewPoint('');
  };
  const removePoint = (i) => setNotes(n => ({ ...n, keyPoints: n.keyPoints.filter((_, idx) => idx !== i) }));

  const hasContent = notes.keyPoints.length > 0 || notes.questions.trim() || notes.code.trim() || notes.understanding > 0 || notes.productions.length > 0;

  const addNewProduction = () => {
    if (!newProduction.content.trim()) return;
    setNotes(n => addProduction(n, newProduction));
    setNewProduction({ type: newProduction.type, content: '' });
  };

  const deleteProduction = (id) => setNotes(n => removeProduction(n, id));

  const handleSave = () => {
    onSave(appendUnderstanding(notes, notes.understanding));
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-200 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="bg-white dark:bg-slate-900 rounded-4xl shadow-2xl w-full max-w-2xl max-h-[92vh] border border-slate-200 dark:border-slate-800 animate-in zoom-in-95 duration-300 flex flex-col overflow-hidden">

        {/* Header */}
        <div className="sticky top-0 z-10 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 px-6 py-4 rounded-t-4xl flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <p className="text-[9px] font-black text-purple-500 dark:text-purple-400 uppercase tracking-widest mb-0.5">{courseTitle}</p>
            <h3 className="text-lg font-black text-slate-900 dark:text-white leading-tight">{chapter.title}</h3>
            <div className="flex items-center gap-2 mt-1">
              {chapter.done && (
                <span className="text-[9px] font-black text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 px-2 py-0.5 rounded-full border border-emerald-100 dark:border-emerald-800/30 flex items-center gap-1">
                  <CheckCircle2 size={9} /> Chapitre terminé
                </span>
              )}
              {hasContent && (
                <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500">Notes enregistrées</span>
              )}
            </div>
          </div>
          <button type="button" onClick={onClose}
            className="p-2 text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer shrink-0">
            <X size={18} strokeWidth={2.5} />
          </button>
        </div>

        <div className="p-6 space-y-6 flex-1 overflow-y-auto">

          {/* Banner de réévaluation si compréhension obsolète */}
          {showStaleBanner && (
            <div className="flex items-start gap-3 p-3 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/50">
              <AlertCircle size={16} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-black text-amber-700 dark:text-amber-300">Réévalue ta compréhension</p>
                <p className="text-[11px] text-amber-600 dark:text-amber-400/80 mt-0.5 leading-relaxed">
                  Tu t'étais évalué à <strong>{notes.understanding}%</strong> il y a <strong>{staleDays} jour{staleDays > 1 ? 's' : ''}</strong>. Où tu en es vraiment maintenant ?
                </p>
              </div>
            </div>
          )}

          {/* Niveau de compréhension */}
          <div className="space-y-3">
            <label className="flex items-center gap-2 text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shrink-0 inline-block" /> Niveau de compréhension
              {staleDays != null && !showStaleBanner && (
                <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 normal-case tracking-normal">
                  (éval. il y a {staleDays}j)
                </span>
              )}
              <span className={`ml-auto text-lg font-black ${
                notes.understanding === 0 ? 'text-slate-400 dark:text-slate-500' :
                notes.understanding >= 80 ? 'text-emerald-500' :
                notes.understanding >= 50 ? 'text-amber-500' : 'text-rose-500'
              }`}>{notes.understanding === 0 ? '—' : `${notes.understanding}%`}</span>
            </label>
            <div className="relative">
              <input type="range" min="0" max="100" step="5"
                className="w-full h-2 rounded-full cursor-pointer accent-purple-600 bg-slate-200 dark:bg-slate-700"
                value={notes.understanding}
                onChange={e => setNotes(n => ({ ...n, understanding: parseInt(e.target.value) }))} />
              <div className="flex justify-between text-[8px] text-slate-400 dark:text-slate-500 font-bold mt-1 px-0.5">
                <span>😵 Flou</span><span>🤔 En cours</span><span>✅ Maîtrisé</span>
              </div>
            </div>
          </div>

          {/* Points clés — chaque nouveau point → carte Dojo automatique */}
          <div className="space-y-3">
            <label className="flex items-center gap-2 text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest">
              <span className="w-2.5 h-2.5 rounded-full bg-yellow-400 shrink-0 inline-block" /> Points clés / Ce que j'ai retenu
              <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 normal-case tracking-normal">(chaque nouveau point → carte Dojo auto)</span>
            </label>
            <div className="space-y-2">
              {notes.keyPoints.map((pt, i) => {
                const dojoized = isKeyPointDojoized(notes, pt);
                return (
                  <div key={`kp-${i}`} className="flex items-start gap-2 group/pt">
                    <span className="w-1.5 h-1.5 rounded-full bg-purple-400 dark:bg-purple-500 mt-2 shrink-0" />
                    <p className="flex-1 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{pt}</p>
                    {dojoized && (
                      <span title="Carte Dojo créée"
                        className="shrink-0 mt-0.5 inline-flex items-center gap-0.5 text-[9px] font-black text-rose-500 dark:text-rose-400 bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800/40 rounded-md px-1.5 py-0.5">
                        <Target size={9} strokeWidth={3} /> Dojo
                      </span>
                    )}
                    <button type="button" onClick={() => removePoint(i)}
                      className="p-1 text-slate-200 dark:text-slate-700 hover:text-rose-500 dark:hover:text-rose-400 opacity-0 group-hover/pt:opacity-100 transition-all cursor-pointer rounded-lg shrink-0">
                      <X size={12} strokeWidth={2.5} />
                    </button>
                  </div>
                );
              })}
              {notes.keyPoints.length === 0 && (
                <p className="text-xs text-slate-300 dark:text-slate-600 italic">Aucun point clé encore — ajoute ce qui t'a marqué.</p>
              )}
            </div>
            <form onSubmit={addPoint} className="flex gap-2">
              <input ref={inputRef} type="text"
                placeholder="Ajouter un point clé…"
                className="flex-1 p-2.5 bg-slate-50 dark:bg-slate-800/50 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-700 dark:text-slate-300 focus:bg-white dark:focus:bg-slate-900 focus:border-purple-400 focus:border-solid outline-none transition-all placeholder:text-slate-400 dark:placeholder:text-slate-600"
                value={newPoint} onChange={e => setNewPoint(e.target.value)} />
              <button type="submit" disabled={!newPoint.trim()}
                className="px-3 py-2.5 bg-purple-600 text-white rounded-xl hover:bg-purple-700 transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer flex items-center gap-1 text-xs font-bold shrink-0">
                <Plus size={14} /> Ajouter
              </button>
            </form>
          </div>

          {/* Questions / blocages */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-400 shrink-0 inline-block" /> Questions & Points de blocage
            </label>
            <textarea
              className="w-full p-3.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-700 dark:text-slate-300 focus:bg-white dark:focus:bg-slate-900 focus:border-purple-400 outline-none resize-none min-h-24 transition-colors placeholder:text-slate-400 dark:placeholder:text-slate-600"
              placeholder="Qu'est-ce que tu n'as pas compris ? Quelles questions tu te poses ?"
              value={notes.questions}
              onChange={e => setNotes(n => ({ ...n, questions: e.target.value }))} />
          </div>

          {/* Extrait de code / exemple */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shrink-0 inline-block" /> Code / Exemple à retenir
            </label>
            <textarea
              className="w-full p-3.5 bg-slate-950 dark:bg-black border border-slate-800 dark:border-slate-700 rounded-xl text-sm text-emerald-400 dark:text-emerald-300 focus:border-purple-500 outline-none resize-none min-h-28 transition-colors placeholder:text-slate-600 font-mono"
              placeholder="// Colle ici un snippet, une formule, ou un exemple clé…"
              value={notes.code}
              onChange={e => setNotes(n => ({ ...n, code: e.target.value }))} />
          </div>

          {/* Productions — traces d'apprentissage actif */}
          <div className="space-y-3">
            <label className="flex items-center gap-2 text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-400 shrink-0 inline-block" /> Productions
              <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 normal-case tracking-normal">(ce que tu as fait, pas juste lu)</span>
              {notes.productions.length > 0 && (
                <span className="ml-auto text-[9px] font-black text-rose-500 dark:text-rose-400 bg-rose-50 dark:bg-rose-900/20 px-2 py-0.5 rounded-full border border-rose-200 dark:border-rose-800/40">
                  {notes.productions.length}
                </span>
              )}
            </label>

            {/* Liste des productions existantes */}
            {notes.productions.length > 0 && (
              <div className="space-y-2">
                {notes.productions.map(p => {
                  const meta = getProductionMeta(p.type);
                  // eslint-disable-next-line react-hooks/purity -- display-only age, OK to recompute
                  const ageMs = Date.now() - p.at;
                  const ageDays = Math.floor(ageMs / 86400000);
                  const ageLabel = ageDays === 0 ? "Aujourd'hui" : ageDays === 1 ? 'Hier' : `Il y a ${ageDays}j`;
                  return (
                    <div key={p.id} className="group/prod p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl">
                      <div className="flex items-center gap-2 mb-1.5">
                        <span className="text-sm">{meta.emoji}</span>
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">{meta.label}</span>
                        <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 ml-auto">{ageLabel}</span>
                        <button type="button" onClick={() => deleteProduction(p.id)}
                          className="opacity-0 group-hover/prod:opacity-100 p-1 text-slate-300 dark:text-slate-600 hover:text-rose-500 transition-all cursor-pointer">
                          <X size={11} strokeWidth={2.5} />
                        </button>
                      </div>
                      <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">{p.content}</p>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Ajouter une production */}
            <div className="space-y-2 p-3 bg-rose-50/30 dark:bg-rose-900/10 border border-dashed border-rose-200/60 dark:border-rose-800/30 rounded-xl">
              <div className="flex flex-wrap gap-1.5">
                {PRODUCTION_TYPES.map(t => (
                  <button key={t.id} type="button"
                    onClick={() => setNewProduction(p => ({ ...p, type: t.id }))}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-all cursor-pointer ${
                      newProduction.type === t.id
                        ? 'bg-rose-500 text-white border-rose-500 shadow-sm'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500 hover:border-rose-300'
                    }`}>
                    <span>{t.emoji}</span> {t.label}
                  </button>
                ))}
              </div>
              <textarea
                className="w-full p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-700 dark:text-slate-300 focus:border-rose-400 outline-none resize-none min-h-20 transition-colors placeholder:text-slate-400 dark:placeholder:text-slate-600"
                placeholder={
                  newProduction.type === 'summary'    ? 'Écris ton résumé avec tes propres mots…' :
                  newProduction.type === 'exercise'   ? 'Décris l\'exercice que tu as fait et ce que tu en as appris…' :
                  newProduction.type === 'project'    ? 'Projet appliquant ce chapitre (lien, description)…' :
                                                        'Explique ce concept comme si tu l\'enseignais à quelqu\'un…'
                }
                value={newProduction.content}
                onChange={e => setNewProduction(p => ({ ...p, content: e.target.value }))}
                onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); addNewProduction(); } }}
              />
              <div className="flex items-center justify-between">
                <span className="text-[9px] text-slate-400 dark:text-slate-500">⌘+↵ pour ajouter</span>
                <button type="button" onClick={addNewProduction} disabled={!newProduction.content.trim()}
                  className="flex items-center gap-1 px-3 py-1.5 bg-rose-500 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-rose-600 transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer">
                  <Plus size={11} strokeWidth={2.5} /> Ajouter
                </button>
              </div>
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 px-6 py-4 rounded-b-4xl flex items-center justify-between gap-4">
          <button type="button" onClick={() => { setNotes(EMPTY_NOTES); setNewPoint(''); }}
            className="text-xs font-bold text-slate-300 dark:text-slate-600 hover:text-rose-500 dark:hover:text-rose-400 transition-colors cursor-pointer">
            Effacer tout
          </button>
          <div className="flex gap-3">
            <button type="button" onClick={onClose}
              className="px-4 py-2 text-sm font-bold text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer">
              Annuler
            </button>
            <button type="button" onClick={handleSave}
              className="px-6 py-2 bg-purple-600 text-white rounded-xl text-sm font-bold hover:bg-purple-700 transition-colors shadow-md cursor-pointer flex items-center gap-2">
              <Check size={16} strokeWidth={2.5} /> Enregistrer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ── Composant ajout/gestion de chapitres inline ───────────────────────────────
const ChapterManager = ({ chapters, onAdd, onRename, onDelete }) => {
  const [newTitle,   setNewTitle]   = useState('');
  const [renamingId, setRenamingId] = useState(null);
  const [renameDraft,setRenameDraft]= useState('');
  const inputRef = useRef(null);

  const handleAdd = (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    onAdd(newTitle.trim());
    setNewTitle('');
    inputRef.current?.focus();
  };

  const confirmRename = (id) => {
    if (renameDraft.trim()) onRename(id, renameDraft.trim());
    setRenamingId(null);
  };

  return (
    <div className="px-5 pb-4 space-y-1.5" onClick={e => e.stopPropagation()}>
      {/* Chapitres existants */}
      {chapters.map((c, idx) => (
        <div key={c.id} className="group/ch">
          <div className={`flex items-center gap-2 p-2.5 rounded-xl border transition-colors ${
            c.done
              ? 'bg-purple-50/60 dark:bg-purple-900/20 border-purple-100 dark:border-purple-800/30'
              : 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800'
          }`}>
            <span className="text-[9px] font-black w-4 h-4 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center shrink-0">{idx + 1}</span>

            {renamingId === c.id ? (
              <input autoFocus type="text"
                className="flex-1 bg-transparent text-xs font-bold text-slate-700 dark:text-slate-200 outline-none border-b border-purple-400 pb-0.5"
                value={renameDraft}
                onChange={e => setRenameDraft(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') confirmRename(c.id); if (e.key === 'Escape') setRenamingId(null); }}
                onBlur={() => confirmRename(c.id)}
              />
            ) : (
              <span className={`flex-1 text-xs font-bold ${c.done ? 'text-purple-700 dark:text-purple-300 line-through opacity-60' : 'text-slate-700 dark:text-slate-200'}`}>
                {c.title}
              </span>
            )}

            {c.done && <CheckCircle2 size={14} className="text-purple-500 dark:text-purple-400 shrink-0" />}

            <div className="flex items-center gap-0.5 opacity-0 group-hover/ch:opacity-100 transition-opacity">
              {renamingId !== c.id && (
                <button type="button"
                  onClick={() => { setRenamingId(c.id); setRenameDraft(c.title); }}
                  className="p-1 text-slate-300 dark:text-slate-600 hover:text-indigo-500 dark:hover:text-indigo-400 rounded-lg transition-colors cursor-pointer">
                  <Edit3 size={11} />
                </button>
              )}
              <button type="button" onClick={() => onDelete(c.id)}
                className="p-1 text-slate-300 dark:text-slate-600 hover:text-rose-500 dark:hover:text-rose-400 rounded-lg transition-colors cursor-pointer">
                <X size={11} strokeWidth={2.5} />
              </button>
            </div>
          </div>
        </div>
      ))}

      {/* Ajout d'un nouveau chapitre */}
      <form onSubmit={handleAdd} className="flex items-center gap-2 pt-1">
        <input ref={inputRef} type="text"
          placeholder="+ Nouveau chapitre…"
          className="flex-1 p-2.5 bg-slate-50 dark:bg-slate-800/50 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-700 dark:text-slate-300 focus:bg-white dark:focus:bg-slate-900 focus:border-purple-400 focus:border-solid outline-none transition-all placeholder:text-slate-400 dark:placeholder:text-slate-600"
          value={newTitle} onChange={e => setNewTitle(e.target.value)} />
        <button type="submit" disabled={!newTitle.trim()}
          className="p-2.5 bg-purple-600 text-white rounded-xl hover:bg-purple-700 transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer shrink-0">
          <Plus size={14} strokeWidth={2.5} />
        </button>
      </form>
    </div>
  );
};

// ── Sections type-spécifiques ─────────────────────────────────────────────────

const VideoSection = ({ course, onToggleConsumed, onTakeaways }) => {
  const [takeawaysDraft, setTakeawaysDraft] = useState(course.takeaways || '');
  const consumed = !!course.consumed;
  const consumedDate = course.consumedAt ? new Date(course.consumedAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : null;

  return (
    <div className="p-5 pt-2 space-y-4">
      <button type="button" onClick={onToggleConsumed}
        className={`w-full flex items-center justify-center gap-2 py-3 rounded-2xl font-black text-sm uppercase tracking-widest transition-all cursor-pointer border ${
          consumed
            ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800/50 text-emerald-700 dark:text-emerald-400'
            : 'bg-slate-900 dark:bg-purple-600 border-transparent text-white hover:bg-purple-600 dark:hover:bg-purple-500'
        }`}>
        {consumed ? <><CheckCircle2 size={16} /> Vu {consumedDate && <span className="text-[10px] font-bold normal-case tracking-normal opacity-70">· {consumedDate}</span>}</>
                  : <><Play size={14} strokeWidth={2.5} /> Marquer comme vu</>}
      </button>

      <div className="space-y-2">
        <label className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
          <MessageSquare size={11} /> Ce que j'en retiens
        </label>
        <textarea
          className="w-full p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-700 dark:text-slate-300 focus:bg-white dark:focus:bg-slate-900 focus:border-purple-400 outline-none resize-none min-h-20 transition-colors placeholder:text-slate-400 dark:placeholder:text-slate-600"
          placeholder="Les 3 idées clés, actions à tester, citations marquantes…"
          value={takeawaysDraft}
          onChange={e => setTakeawaysDraft(e.target.value)}
          onBlur={() => { if (takeawaysDraft !== (course.takeaways || '')) onTakeaways(takeawaysDraft); }}
        />
      </div>
    </div>
  );
};

const CertificationSection = ({ course, onSetExamDate, onSetTargetScore, onAddDomain, onRemoveDomain, onSetMastery }) => {
  const [newDomain, setNewDomain] = useState('');
  const examIso = course.examDate ? new Date(course.examDate).toISOString().slice(0, 10) : '';
  // eslint-disable-next-line react-hooks/purity -- display-only countdown, OK to recompute
  const daysLeft = course.examDate ? Math.ceil((course.examDate - Date.now()) / 86400000) : null;
  const domains = course.domains || [];
  const avgMastery = domains.length ? Math.round(domains.reduce((a, d) => a + (d.mastery ?? 0), 0) / domains.length) : 0;

  return (
    <div className="p-5 pt-2 space-y-4">
      {/* Exam countdown */}
      {course.examDate && (
        <div className={`p-3 rounded-xl border flex items-center gap-3 ${
          daysLeft > 14 ? 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700'
          : daysLeft > 3 ? 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800/50'
          : daysLeft >= 0 ? 'bg-rose-50 dark:bg-rose-900/20 border-rose-200 dark:border-rose-800/50'
          : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700'
        }`}>
          <div className="text-center shrink-0">
            <div className={`text-2xl font-black ${daysLeft < 0 ? 'text-slate-400' : daysLeft <= 3 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-700 dark:text-slate-300'}`}>
              {daysLeft < 0 ? '—' : daysLeft === 0 ? 'J' : `J-${daysLeft}`}
            </div>
            <div className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">avant exam</div>
          </div>
          <div className="flex-1 text-[10px] font-bold text-slate-500 dark:text-slate-400">
            <p>Examen : {new Date(course.examDate).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
            {course.targetScore && <p>Score cible : {course.targetScore}</p>}
            <p className="mt-0.5">Maîtrise moyenne : <strong>{avgMastery}%</strong></p>
          </div>
        </div>
      )}

      {/* Edit exam/target */}
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest block mb-1">Date d'examen</label>
          <input type="date"
            className="w-full p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-700 dark:text-slate-300 focus:border-purple-400 outline-none"
            value={examIso}
            onChange={e => onSetExamDate(e.target.value ? new Date(e.target.value).getTime() : null)} />
        </div>
        <div>
          <label className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest block mb-1">Score cible</label>
          <input type="number" placeholder="—"
            className="w-full p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-700 dark:text-slate-300 focus:border-purple-400 outline-none"
            value={course.targetScore ?? ''}
            onChange={e => onSetTargetScore(e.target.value ? parseInt(e.target.value) : null)} />
        </div>
      </div>

      {/* Domaines */}
      <div className="space-y-2">
        <label className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest block">Domaines couverts</label>
        {domains.map(d => (
          <div key={d.id} className="group/dom p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl">
            <div className="flex items-center gap-2 mb-2">
              <span className="flex-1 text-sm font-bold text-slate-700 dark:text-slate-200 min-w-0 truncate">{d.title}</span>
              <span className={`text-xs font-black ${(d.mastery ?? 0) >= 80 ? 'text-emerald-500' : (d.mastery ?? 0) >= 50 ? 'text-amber-500' : 'text-rose-500'}`}>
                {d.mastery ?? 0}%
              </span>
              <button type="button" onClick={() => onRemoveDomain(d.id)}
                className="opacity-0 group-hover/dom:opacity-100 p-1 text-slate-300 dark:text-slate-600 hover:text-rose-500 transition-all cursor-pointer">
                <X size={11} strokeWidth={2.5} />
              </button>
            </div>
            <input type="range" min="0" max="100" step="5"
              className="w-full h-1.5 rounded-full cursor-pointer accent-purple-600 bg-slate-200 dark:bg-slate-700"
              value={d.mastery ?? 0}
              onChange={e => onSetMastery(d.id, parseInt(e.target.value))} />
          </div>
        ))}
        <form onSubmit={e => { e.preventDefault(); if (newDomain.trim()) { onAddDomain(newDomain.trim()); setNewDomain(''); } }}
          className="flex gap-2">
          <input type="text" placeholder="+ Nouveau domaine…"
            className="flex-1 p-2.5 bg-slate-50 dark:bg-slate-800/50 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-700 dark:text-slate-300 focus:bg-white dark:focus:bg-slate-900 focus:border-purple-400 focus:border-solid outline-none transition-all placeholder:text-slate-400 dark:placeholder:text-slate-600"
            value={newDomain} onChange={e => setNewDomain(e.target.value)} />
          <button type="submit" disabled={!newDomain.trim()}
            className="p-2.5 bg-purple-600 text-white rounded-xl hover:bg-purple-700 transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer shrink-0">
            <Plus size={14} strokeWidth={2.5} />
          </button>
        </form>
      </div>
    </div>
  );
};

const LanguageSection = ({ course, onSetLevel, onAddSession, onRemoveSession, onVocabNotes }) => {
  const [sessionDraft, setSessionDraft] = useState({ durationMin: 15, focus: '' });
  const [vocabDraft, setVocabDraft] = useState(course.vocabNotes || '');
  const sessions = course.sessionLog || [];
  const totalMin = sessions.reduce((a, s) => a + (s.durationMin ?? 0), 0);

  return (
    <div className="p-5 pt-2 space-y-4">
      {/* CEFR current → target */}
      <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest">Niveau actuel</span>
          <div className="flex gap-1">
            {CEFR_LEVELS.map(lvl => (
              <button key={lvl} type="button"
                onClick={() => onSetLevel('currentLevel', lvl)}
                className={`px-2 py-1 rounded-md text-[10px] font-black transition-all cursor-pointer border ${
                  course.currentLevel === lvl
                    ? 'bg-purple-600 text-white border-purple-600'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500 hover:border-purple-300'
                }`}>{lvl}</button>
            ))}
          </div>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest">Cible</span>
          <div className="flex gap-1">
            {CEFR_LEVELS.map(lvl => (
              <button key={lvl} type="button"
                onClick={() => onSetLevel('targetLevel', lvl)}
                className={`px-2 py-1 rounded-md text-[10px] font-black transition-all cursor-pointer border ${
                  course.targetLevel === lvl
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500 hover:border-emerald-300'
                }`}>{lvl}</button>
            ))}
          </div>
        </div>
      </div>

      {/* Sessions */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest">
            Sessions ({sessions.length})
          </label>
          {totalMin > 0 && (
            <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500">
              {Math.floor(totalMin / 60)}h{(totalMin % 60).toString().padStart(2, '0')} cumulées
            </span>
          )}
        </div>
        {sessions.slice().reverse().slice(0, 5).map(s => {
          // eslint-disable-next-line react-hooks/purity -- display-only age, OK to recompute
          const ageDays = Math.floor((Date.now() - s.at) / 86400000);
          const ageLabel = ageDays === 0 ? "Aujourd'hui" : ageDays === 1 ? 'Hier' : `Il y a ${ageDays}j`;
          return (
            <div key={s.id} className="group/sess flex items-center gap-2 p-2.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl">
              <span className="text-[10px] font-black text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-900/30 px-2 py-0.5 rounded-md border border-purple-200 dark:border-purple-800/40 shrink-0">{s.durationMin}min</span>
              <span className="flex-1 text-xs text-slate-700 dark:text-slate-300 truncate">{s.focus || <em className="text-slate-400">(pas de focus)</em>}</span>
              <span className="text-[9px] font-bold text-slate-400 shrink-0">{ageLabel}</span>
              <button type="button" onClick={() => onRemoveSession(s.id)}
                className="opacity-0 group-hover/sess:opacity-100 p-1 text-slate-300 dark:text-slate-600 hover:text-rose-500 transition-all cursor-pointer">
                <X size={11} strokeWidth={2.5} />
              </button>
            </div>
          );
        })}
        <form onSubmit={e => {
          e.preventDefault();
          onAddSession({ durationMin: sessionDraft.durationMin, focus: sessionDraft.focus.trim() });
          setSessionDraft({ durationMin: 15, focus: '' });
        }} className="flex gap-2 pt-1">
          <input type="number" min="1" placeholder="min"
            className="w-16 p-2.5 bg-slate-50 dark:bg-slate-800/50 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-700 dark:text-slate-300 focus:bg-white dark:focus:bg-slate-900 focus:border-purple-400 focus:border-solid outline-none"
            value={sessionDraft.durationMin}
            onChange={e => setSessionDraft(s => ({ ...s, durationMin: parseInt(e.target.value) || 1 }))} />
          <input type="text" placeholder="+ Sujet de la session (vocab, grammar, conv…)"
            className="flex-1 p-2.5 bg-slate-50 dark:bg-slate-800/50 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-700 dark:text-slate-300 focus:bg-white dark:focus:bg-slate-900 focus:border-purple-400 focus:border-solid outline-none"
            value={sessionDraft.focus}
            onChange={e => setSessionDraft(s => ({ ...s, focus: e.target.value }))} />
          <button type="submit"
            className="p-2.5 bg-purple-600 text-white rounded-xl hover:bg-purple-700 transition-colors cursor-pointer shrink-0">
            <Plus size={14} strokeWidth={2.5} />
          </button>
        </form>
      </div>

      {/* Vocab notes */}
      <div className="space-y-2">
        <label className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest block">Vocabulaire / Notes</label>
        <textarea
          className="w-full p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-700 dark:text-slate-300 focus:bg-white dark:focus:bg-slate-900 focus:border-purple-400 outline-none resize-none min-h-20 transition-colors placeholder:text-slate-400 dark:placeholder:text-slate-600"
          placeholder="Mots à retenir, tournures, règles…"
          value={vocabDraft}
          onChange={e => setVocabDraft(e.target.value)}
          onBlur={() => { if (vocabDraft !== (course.vocabNotes || '')) onVocabNotes(vocabDraft); }}
        />
      </div>
    </div>
  );
};

// Lecture compat : les anciennes pratiques utilisaient situation/lesson.
// Les nouvelles utilisent context/insight. Le composant lit les deux formes.
const getPracticeContext = (p) => p?.context ?? p?.situation ?? '';
const getPracticeInsight = (p) => p?.insight  ?? p?.lesson    ?? '';

const SkillSection = ({ course, onAddPractice, onRemovePractice, onSetTarget }) => {
  const [draft, setDraft] = useState({ context: '', action: '', insight: '', durationMin: null, quality: null });
  const practices = course.practices || [];
  const target = course.practicesTarget ?? 10;
  const totalMin = practices.reduce((a, p) => a + (p.durationMin ?? 0), 0);

  return (
    <div className="p-5 pt-2 space-y-4">
      {/* Compteur vs objectif */}
      <div className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700">
        <div className="flex-1">
          <p className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest">Pratiques</p>
          <p className="text-xl font-black text-slate-900 dark:text-white">{practices.length} <span className="text-xs text-slate-400 font-bold">/ {target}</span></p>
          {totalMin > 0 && (
            <p className="text-[9px] font-bold text-slate-400 dark:text-slate-500 mt-0.5">
              {Math.floor(totalMin / 60)}h{(totalMin % 60).toString().padStart(2, '0')} de pratique cumulées
            </p>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Objectif</label>
          <input type="number" min="1"
            className="w-14 p-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-300 focus:border-purple-400 outline-none text-center"
            value={target}
            onChange={e => onSetTarget(Math.max(1, parseInt(e.target.value) || 1))} />
        </div>
      </div>

      {/* Liste des pratiques */}
      {practices.slice().reverse().map(p => {
        // eslint-disable-next-line react-hooks/purity -- display-only age, OK to recompute
        const ageDays = Math.floor((Date.now() - p.at) / 86400000);
        const ageLabel = ageDays === 0 ? "Aujourd'hui" : ageDays === 1 ? 'Hier' : `Il y a ${ageDays}j`;
        const context = getPracticeContext(p);
        const insight = getPracticeInsight(p);
        return (
          <div key={p.id} className="group/prac p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500">{ageLabel}</span>
              {p.durationMin != null && (
                <span className="text-[9px] font-black text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-900/30 px-1.5 py-0.5 rounded-md border border-purple-200 dark:border-purple-800/40">
                  {p.durationMin}min
                </span>
              )}
              {p.quality != null && (
                <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-md border ${
                  p.quality >= 80 ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/30 border-emerald-200 dark:border-emerald-800/40'
                  : p.quality >= 50 ? 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/30 border-amber-200 dark:border-amber-800/40'
                  : 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-900/30 border-rose-200 dark:border-rose-800/40'
                }`}>
                  {p.quality}%
                </span>
              )}
              <button type="button" onClick={() => onRemovePractice(p.id)}
                className="opacity-0 group-hover/prac:opacity-100 ml-auto p-1 text-slate-300 dark:text-slate-600 hover:text-rose-500 transition-all cursor-pointer">
                <X size={11} strokeWidth={2.5} />
              </button>
            </div>
            {context && <p className="text-xs"><strong className="text-slate-500 dark:text-slate-400">Contexte :</strong> <span className="text-slate-700 dark:text-slate-300">{context}</span></p>}
            {p.action && <p className="text-xs"><strong className="text-slate-500 dark:text-slate-400">Action :</strong> <span className="text-slate-700 dark:text-slate-300">{p.action}</span></p>}
            {insight && <p className="text-xs"><strong className="text-purple-600 dark:text-purple-400">Insight :</strong> <span className="text-slate-700 dark:text-slate-300 italic">{insight}</span></p>}
          </div>
        );
      })}

      {/* Ajouter pratique */}
      <form onSubmit={e => {
        e.preventDefault();
        if (!draft.context.trim() && !draft.action.trim() && !draft.insight.trim()) return;
        onAddPractice({
          context: draft.context.trim(),
          action: draft.action.trim(),
          insight: draft.insight.trim(),
          durationMin: draft.durationMin,
          quality: draft.quality,
        });
        setDraft({ context: '', action: '', insight: '', durationMin: null, quality: null });
      }} className="p-3 bg-purple-50/30 dark:bg-purple-900/10 border border-dashed border-purple-200/60 dark:border-purple-800/30 rounded-xl space-y-2">
        <label className="text-[10px] font-black text-purple-600 dark:text-purple-400 uppercase tracking-widest block">+ Nouvelle pratique</label>
        <input type="text" placeholder="Contexte (ex: Gammes Do maj. 30min / Entretien N+1 / Esquisses portrait)"
          className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-700 dark:text-slate-300 focus:border-purple-400 outline-none"
          value={draft.context} onChange={e => setDraft(d => ({ ...d, context: e.target.value }))} />
        <input type="text" placeholder="Action (ex: Legato main droite / Demandé +10% / Cadrage du menton)"
          className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-700 dark:text-slate-300 focus:border-purple-400 outline-none"
          value={draft.action} onChange={e => setDraft(d => ({ ...d, action: e.target.value }))} />
        <textarea placeholder="Insight — ce que tu notes / apprends / ressens"
          className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-700 dark:text-slate-300 focus:border-purple-400 outline-none resize-none min-h-14"
          value={draft.insight} onChange={e => setDraft(d => ({ ...d, insight: e.target.value }))} />

        {/* Durée + Qualité (optionnels) */}
        <div className="flex items-center gap-2 pt-1">
          <div className="flex items-center gap-1.5">
            <label className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">Durée</label>
            <input type="number" min="1" placeholder="min"
              className="w-14 p-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-700 dark:text-slate-300 focus:border-purple-400 outline-none text-center"
              value={draft.durationMin ?? ''}
              onChange={e => setDraft(d => ({ ...d, durationMin: e.target.value ? parseInt(e.target.value) : null }))} />
          </div>
          <div className="flex-1 flex items-center gap-2">
            <label className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest shrink-0">Qualité</label>
            <input type="range" min="0" max="100" step="5"
              className="flex-1 h-1.5 rounded-full cursor-pointer accent-purple-600 bg-slate-200 dark:bg-slate-700"
              value={draft.quality ?? 0}
              onChange={e => setDraft(d => ({ ...d, quality: parseInt(e.target.value) }))} />
            <span className={`text-[10px] font-black w-8 text-right ${
              draft.quality == null ? 'text-slate-300 dark:text-slate-600' :
              draft.quality >= 80 ? 'text-emerald-500' :
              draft.quality >= 50 ? 'text-amber-500' : 'text-rose-500'
            }`}>
              {draft.quality == null ? '—' : `${draft.quality}%`}
            </span>
          </div>
        </div>

        <div className="flex justify-end">
          <button type="submit"
            className="flex items-center gap-1.5 px-3 py-1.5 bg-purple-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-purple-700 transition-colors cursor-pointer">
            <Plus size={11} strokeWidth={2.5} /> Enregistrer
          </button>
        </div>
      </form>
    </div>
  );
};

// ── Composant principal ───────────────────────────────────────────────────────
// ── Composant Dropdown réutilisable ──────────────────────────────────────────

const TrainingsTab = ({ setFlashcards = () => {} }) => {
  const [trainings, setTrainings] = useLocalStorage('mental_trainings', []);

  // Domaines Knowledge : suggestions de tags pour uniformiser la taxonomie
  // entre les formations, les livres et Knowledge (foreign key linkedDomainId).
  const [knowledgeDomains] = useLocalStorage('life_os_knowledge_v1', []);

  const [isFormOpen,      setIsFormOpen]     = useState(false);
  const [editingId,       setEditingId]      = useState(null);
  const [newTraining,     setNewTraining]    = useState(() => ({
    ...createDefaultFormation('course'),
    platform: 'YouTube',
  }));
  const [newResource,     setNewResource]    = useState({ type: 'video', label: '', url: '', file: null });
  const fileInputRef                          = useRef(null);
  const [expandedIds,     setExpandedIds]    = useState(new Set());
  const [confirmDeleteId, setConfirmDeleteId]= useState(null);
  const [filterStatus,    setFilterStatus]   = useState('Tout');
  const [editingNoteId,   setEditingNoteId]  = useState(null);
  const [notesDraft,      setNotesDraft]     = useState('');
  const [chapterNoteModal,setChapterNoteModal]= useState(null); // { courseId, chapter, courseTitle }

  const toastTimerRef = useRef(null);
  const [toast, setToast] = useState(null);
  const showToast = useCallback((message, type = 'success') => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, type });
    toastTimerRef.current = setTimeout(() => setToast(null), 2500);
  }, []);

  // Migrations (blocks → chapters + nettoyage du fallback 'Autodidacte')
  useEffect(() => {
    setTrainings(prev => prev.map(t => {
      let next = t;

      // blocks → chapters
      if (!(Array.isArray(t.chapters) && t.chapters.length > 0) && Array.isArray(t.blocks) && t.blocks.length > 0) {
        const chapters = t.blocks.map(title => ({
          id: genId(), title, done: (t.completedBlocks || []).includes(title), note: '',
        }));
        const progress = chapters.length
          ? Math.round((chapters.filter(c => c.done).length / chapters.length) * 100) : 0;
        const { blocks: _b, completedBlocks: _cb, ...rest } = t;
        next = { ...rest, chapters, progress };
      }

      // Nettoie le fallback 'Autodidacte' auto-injecté par l'ancien saveTraining
      if (next.instructor === 'Autodidacte') {
        next = { ...next, instructor: '' };
      }

      // Migration : si l'ancien url existe mais aucune ressource, crée la 1ère ressource depuis url
      if (next.url && (!Array.isArray(next.resources) || next.resources.length === 0)) {
        next = addResource(next, { url: next.url, label: '' }, 0);
      }

      return next;
    }));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const handler = e => {
      if (e.key === 'Escape') { setIsFormOpen(false); setEditingNoteId(null); }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const openAddForm = () => {
    setEditingId(null);
    setNewTraining({ ...createDefaultFormation('course'), platform: 'YouTube' });
    setNewResource({ type: 'video', label: '', url: '', file: null });
    setIsFormOpen(true);
  };

  // Ajoute une ressource au draft (URL OU fichier). La 1ère auto-détecte la plateforme.
  const addResourceToForm = async () => {
    const hasUrl  = !!newResource.url.trim();
    const hasFile = !!newResource.file;
    if (!hasUrl && !hasFile) return;

    let fileRef = null;
    if (hasFile) {
      try {
        fileRef = await storeFile(newResource.file);
      } catch (e) {
        showToast(e.message || 'Upload échoué', 'error');
        return;
      }
    }

    setNewTraining(prev => {
      const next = fileRef
        ? addFileResource(prev, { type: newResource.type, label: newResource.label, fileRef })
        : addResource(prev, newResource);
      // Si c'est la 1ère ressource URL et que la plateforme est encore sur le défaut,
      // auto-détecte depuis l'URL
      if ((prev.resources || []).length === 0 && hasUrl) {
        const detected = detectPlatform(newResource.url);
        if (detected) next.platform = detected;
      }
      return next;
    });
    setNewResource({ type: newResource.type, label: '', url: '', file: null });
    if (fileInputRef.current) fileInputRef.current.value = '';
  };
  const removeResourceFromForm = async (id) => {
    const resource = (newTraining.resources || []).find(r => r.id === id);
    if (resource?.fileRef?.id) {
      await deleteFile(resource.fileRef.id);
    }
    setNewTraining(prev => removeResource(prev, id));
  };

  const handleFilePick = (file) => {
    if (!file) return;
    if (file.size > MAX_FILE_SIZE) {
      showToast(`Fichier trop volumineux (max ${formatFileSize(MAX_FILE_SIZE)})`, 'error');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    setNewResource(r => ({ ...r, file, url: '' })); // file prime sur url
  };
  const clearDraftFile = () => {
    setNewResource(r => ({ ...r, file: null }));
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const openEditForm = (t) => {
    const type = normalizeType(t);
    setEditingId(t.id);
    setNewTraining({
      ...createDefaultFormation(type),
      ...t,
      type,
      title:      t.title || '',
      instructor: t.instructor || '',
      url:        t.url || '',
      platform:   t.platform || 'Autre',
      notes:      t.notes || '',
      tag:        t.tag || '',
      linkedDomainId: t.linkedDomainId ?? null,
    });
    setIsFormOpen(true);
  };

  const changeFormationType = (newType) => {
    setNewTraining(prev => {
      const defaults = createDefaultFormation(newType);
      // Preserve common fields the user already typed, swap type-specific defaults
      return {
        ...defaults,
        title:      prev.title,
        instructor: prev.instructor,
        url:        prev.url,
        platform:   prev.platform,
        notes:      prev.notes,
        tag:        prev.tag,
        linkedDomainId: prev.linkedDomainId,
        resources:  prev.resources || [],
      };
    });
  };

  const toggleExpanded = (id) => {
    setExpandedIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  // ── Handlers chapitres ────────────────────────────────────────────────────
  const toggleChapter = (trainingId, chapterId) => {
    setTrainings(prev => prev.map(t => {
      if (t.id !== trainingId) return t;
      const updated = t.chapters.map(c =>
        c.id !== chapterId ? c : {
          ...c,
          done:        !c.done,
          completedAt: !c.done ? Date.now() : null,
        }
      );
      const progress = Math.round((updated.filter(c => c.done).length / updated.length) * 100);
      return { ...t, chapters: updated, progress, lastActivity: Date.now() };
    }));
  };

  const addChapter = (trainingId, title) => {
    setTrainings(prev => prev.map(t => {
      if (t.id !== trainingId) return t;
      const chapters = [...(t.chapters || []), { id: genId(), title, done: false, note: '' }];
      const progress = Math.round((chapters.filter(c => c.done).length / chapters.length) * 100);
      return { ...t, chapters, progress };
    }));
  };

  const renameChapter = (trainingId, chapterId, title) => {
    setTrainings(prev => prev.map(t =>
      t.id !== trainingId ? t : {
        ...t,
        chapters: t.chapters.map(c => c.id !== chapterId ? c : { ...c, title }),
      }
    ));
  };

  const deleteChapter = (trainingId, chapterId) => {
    setTrainings(prev => prev.map(t => {
      if (t.id !== trainingId) return t;
      const chapters = t.chapters.filter(c => c.id !== chapterId);
      const progress = chapters.length
        ? Math.round((chapters.filter(c => c.done).length / chapters.length) * 100) : 0;
      return { ...t, chapters, progress };
    }));
  };

  const saveChapterNote = (trainingId, chapterId, notes) => {
    // Auto-génération de flashcards Dojo pour chaque nouveau keyPoint
    const training = trainings.find(t => t.id === trainingId);
    const chapter  = training?.chapters?.find(c => c.id === chapterId);
    const { updatedNotes, newCards } = generateDojoCardsFromKeyPoints(
      notes,
      { courseTitle: training?.title || '', chapterTitle: chapter?.title || '' },
      genId,
    );

    setTrainings(prev => prev.map(t =>
      t.id !== trainingId ? t : {
        ...t,
        chapters: t.chapters.map(c => c.id !== chapterId ? c : { ...c, notes: updatedNotes }),
      }
    ));

    if (newCards.length > 0 && typeof setFlashcards === 'function') {
      setFlashcards(prev => [...newCards, ...prev]);
      showToast(`${newCards.length} point${newCards.length > 1 ? 's' : ''} clé → Dojo ✨`);
    }
  };

  const saveFormationNote = (trainingId) => {
    setTrainings(prev => prev.map(t =>
      t.id !== trainingId ? t : { ...t, notes: notesDraft.trim() }
    ));
    setEditingNoteId(null);
    showToast('Note enregistrée');
  };

  // ── Handlers type-spécifiques ─────────────────────────────────────────────
  const patchTraining = (id, patch) => {
    setTrainings(prev => prev.map(t => t.id !== id ? t : {
      ...t,
      ...(typeof patch === 'function' ? patch(t) : patch),
      lastActivity: Date.now(),
    }));
  };

  // Video
  const toggleConsumed = (id) => patchTraining(id, t => ({
    consumed: !t.consumed,
    consumedAt: !t.consumed ? Date.now() : null,
  }));
  const setTakeaways = (id, text) => patchTraining(id, { takeaways: text });

  // Certification
  const setExamDate    = (id, dateMs) => patchTraining(id, { examDate: dateMs });
  const setTargetScore = (id, score)  => patchTraining(id, { targetScore: score });
  const addDomain = (id, title) => patchTraining(id, t => ({
    domains: [...(t.domains || []), { id: genId(), title: title.trim(), mastery: 0 }],
  }));
  const removeDomain = (id, domainId) => patchTraining(id, t => ({
    domains: (t.domains || []).filter(d => d.id !== domainId),
  }));
  const setDomainMastery = (id, domainId, mastery) => patchTraining(id, t => ({
    domains: (t.domains || []).map(d => d.id === domainId ? { ...d, mastery } : d),
  }));

  // Language
  const setLanguageLevel = (id, field, value) => patchTraining(id, { [field]: value });
  const addSession = (id, session) => patchTraining(id, t => ({
    sessionLog: [...(t.sessionLog || []), { id: genId(), at: Date.now(), ...session }],
  }));
  const removeSession = (id, sessionId) => patchTraining(id, t => ({
    sessionLog: (t.sessionLog || []).filter(s => s.id !== sessionId),
  }));
  const setVocabNotes = (id, text) => patchTraining(id, { vocabNotes: text });

  // Soft-skill
  const addPractice = (id, practice) => patchTraining(id, t => ({
    practices: [...(t.practices || []), { id: genId(), at: Date.now(), ...practice }],
  }));
  const removePractice = (id, practiceId) => patchTraining(id, t => ({
    practices: (t.practices || []).filter(p => p.id !== practiceId),
  }));
  const setPracticesTarget = (id, n) => patchTraining(id, { practicesTarget: n });

  const saveTraining = (e) => {
    e.preventDefault();
    if (!newTraining.title.trim()) return;

    const typeSpecific = pickTypeSpecificFields(newTraining);

    // URL principale = 1ère ressource (ou vide si aucune)
    const resources    = newTraining.resources || [];
    const primaryUrl   = resources[0]?.url || '';

    if (editingId) {
      setTrainings(prev => prev.map(t =>
        t.id !== editingId ? t : {
          ...t,
          title:      newTraining.title.trim(),
          instructor: newTraining.instructor.trim(),
          url:        primaryUrl,
          platform:   newTraining.platform,
          notes:      newTraining.notes.trim(),
          tag:        newTraining.tag,
          linkedDomainId: newTraining.linkedDomainId,
          resources,
          ...typeSpecific,
        }
      ));
      showToast('Formation mise à jour');
    } else {
      setTrainings(prev => [{
        ...createDefaultFormation(newTraining.type),
        id:           genId(),
        title:        newTraining.title.trim(),
        instructor:   newTraining.instructor.trim(),
        url:          primaryUrl,
        platform:     newTraining.platform,
        notes:        newTraining.notes.trim(),
        tag:          newTraining.tag,
        linkedDomainId: newTraining.linkedDomainId,
        resources,
        lastActivity: null,
        createdAt:    Date.now(),
        ...typeSpecific,
      }, ...prev]);
      const meta = getFormationTypeMeta(newTraining.type);
      showToast(`${meta.emoji} ${meta.label} créée !`);
    }
    setIsFormOpen(false);
    setEditingId(null);
  };


  // AXE 6 — Export markdown
  const exportFormation = (course) => {
    const lines = [];
    lines.push(`# ${course.title}`);
    if (course.instructor) lines.push(`**Instructeur** : ${course.instructor}  `);
    lines.push(`**Plateforme** : ${course.platform || 'Autre'}  `);
    if (course.url) lines.push(`**Lien** : ${course.url}  `);
    lines.push(`**Type** : ${getFormationTypeMeta(normalizeType(course)).label}  `);
    lines.push(`**Progression** : ${deriveProgress(course)}%  `);
    lines.push('');
    if (course.notes) {
      lines.push('## 📝 Notes générales');
      lines.push(course.notes);
      lines.push('');
    }
    if (Array.isArray(course.resources) && course.resources.length > 0) {
      lines.push('## 🔗 Ressources');
      course.resources.forEach(r => {
        if (isFileResource(r)) {
          const label = r.label || r.fileRef.fileName;
          lines.push(`- 📎 **${label}** *(fichier local, ${formatFileSize(r.fileRef.size)})*`);
        } else {
          const meta = getResourceTypeMeta(r.type);
          const label = r.label || getResourceFallbackLabel(r.url) || r.url;
          lines.push(`- ${meta.emoji} [${label}](${r.url})`);
        }
      });
      lines.push('');
    }
    if (course.chapters?.length) {
      lines.push('## 📚 Chapitres');
      course.chapters.forEach((c, i) => {
        lines.push(`### ${i + 1}. ${c.done ? '~~' : ''}${c.title}${c.done ? '~~ ✅' : ''}`);
        if (c.notes?.keyPoints?.length) {
          lines.push('**Points clés :**');
          c.notes.keyPoints.forEach(p => lines.push(`- ${p}`));
        }
        if (c.notes?.questions?.trim()) {
          lines.push(`**Questions :** ${c.notes.questions}`);
        }
        if (c.notes?.code?.trim()) {
          lines.push('**Code :**');
          lines.push('```');
          lines.push(c.notes.code);
          lines.push('```');
        }
        if (c.notes?.understanding > 0) {
          const histLen = Array.isArray(c.notes.understandingHistory) ? c.notes.understandingHistory.length : 0;
          lines.push(`**Compréhension :** ${c.notes.understanding}%${histLen > 1 ? ` (${histLen} évals)` : ''}`);
        }
        if (Array.isArray(c.notes?.productions) && c.notes.productions.length > 0) {
          lines.push('**Productions :**');
          c.notes.productions.forEach(p => {
            const meta = getProductionMeta(p.type);
            lines.push(`- ${meta.emoji} *${meta.label}* — ${p.content}`);
          });
        }
        lines.push('');
      });
    }
    const content = lines.join('\n');
    const blob = new Blob([content], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement('a'), {
      href: url,
      download: `${course.title.replace(/[^a-z0-9]/gi, '-').toLowerCase()}.md`,
    });
    a.click();
    URL.revokeObjectURL(url);
    showToast('Formation exportée en Markdown');
  };

  const deleteTraining = async (id) => {
    // Cascade : purge les fichiers IndexedDB associés aux ressources de cette formation
    const t = trainings.find(x => x.id === id);
    const resources = t?.resources || [];
    for (const r of resources) {
      if (r.fileRef?.id) {
        // Best-effort : purge IDB, erreur non bloquante si fichier déjà parti
        try { await deleteFile(r.fileRef.id); } catch (e) { console.warn('cascade delete:', e); }
      }
    }
    setTrainings(prev => prev.filter(t => t.id !== id));
    setConfirmDeleteId(null);
    showToast('Formation supprimée.', 'error');
  };

  const toggleAbandoned = (id) => {
    setTrainings(prev => prev.map(t => t.id === id ? { ...t, abandoned: !t.abandoned } : t));
    const t = trainings.find(x => x.id === id);
    showToast(t?.abandoned ? 'Formation réactivée.' : 'Formation marquée abandonnée.');
  };

  const stats = useMemo(() => {
    // Progress dérivé du type pour couvrir tous les cas (chapitres, video consumed,
    // domaines de certif, niveaux CEFR, pratiques skill).
    const active = trainings.filter(t => !t.abandoned);
    const withProgress = active.map(t => ({ t, p: deriveProgress(t) }));
    const total      = active.length;
    const done       = withProgress.filter(({ p }) => p === 100).length;
    const inProgress = withProgress.filter(({ p }) => p > 0 && p < 100).length;
    const started    = withProgress.filter(({ p }) => p > 0);
    const avgProgress = started.length > 0
      ? Math.round(started.reduce((acc, { p }) => acc + p, 0) / started.length) : null;
    return { total, done, inProgress, avgProgress };
  }, [trainings]);

  const filterCounts = useMemo(() => {
    const active = trainings.filter(t => !t.abandoned);
    const withP = active.map(t => ({ t, p: deriveProgress(t) }));
    return {
      'Tout':          active.length,
      'Non commencé': withP.filter(({ p }) => p === 0).length,
      'En cours':     withP.filter(({ p }) => p > 0 && p < 100).length,
      'Terminé':      withP.filter(({ p }) => p === 100).length,
      'Abandonnée':   trainings.filter(t => t.abandoned).length,
    };
  }, [trainings]);

  const filtered = useMemo(() => {
    if (filterStatus === 'Abandonnée')    return trainings.filter(t => t.abandoned);
    const active = trainings.filter(t => !t.abandoned);
    if (filterStatus === 'Tout')          return active;
    if (filterStatus === 'En cours')      return active.filter(t => { const p = deriveProgress(t); return p > 0 && p < 100; });
    if (filterStatus === 'Terminé')       return active.filter(t => deriveProgress(t) === 100);
    if (filterStatus === 'Non commencé') return active.filter(t => deriveProgress(t) === 0);
    return active;
  }, [trainings, filterStatus]);

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-300">

      {/* TOAST */}
      {toast && (
        <div className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-110 flex items-center gap-3 px-5 py-3 rounded-2xl border shadow-xl text-xs font-black uppercase tracking-widest animate-in slide-in-from-bottom-4 duration-300 ${
          toast.type === 'error'
            ? 'bg-red-50 border-red-200 text-red-700 dark:bg-red-900/30 dark:border-red-800 dark:text-red-400'
            : 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-900/30 dark:border-emerald-800 dark:text-emerald-400'
        }`}>
          {toast.type === 'error'
            ? <AlertCircle size={14} className="shrink-0" />
            : <Check size={14} className="shrink-0" />}
          <p>{toast.message}</p>
        </div>
      )}

      {/* HEADER + STATS */}
      <div className="flex flex-wrap items-center gap-3 mb-6">
        {trainings.length > 0 && (
          <div className="flex gap-3 flex-1 flex-wrap">
            {[
              { label: 'Total',     value: stats.total,            color: 'text-slate-600 dark:text-slate-300',     bg: 'bg-slate-50 dark:bg-slate-800/50'    },
              { label: 'En cours',  value: stats.inProgress,       color: 'text-amber-600 dark:text-amber-400',     bg: 'bg-amber-50 dark:bg-amber-900/20'     },
              { label: 'Terminées', value: stats.done,             color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-900/20' },
              { label: 'Moy.',      value: stats.avgProgress == null ? '—' : `${stats.avgProgress}%`, color: 'text-purple-600 dark:text-purple-400',  bg: 'bg-purple-50 dark:bg-purple-900/20'   },
            ].map(s => (
              <div key={s.label} className={`flex flex-col items-center px-3 py-2 rounded-xl ${s.bg}`}>
                <span className={`text-lg font-black ${s.color}`}>{s.value}</span>
                <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wide">{s.label}</span>
              </div>
            ))}
          </div>
        )}
        <button type="button" onClick={openAddForm}
          className="bg-slate-900 dark:bg-purple-600 text-white px-5 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 hover:bg-purple-600 dark:hover:bg-purple-500 transition-colors shadow-sm active:scale-95 cursor-pointer">
          <Plus size={18} strokeWidth={2.5} /> Nouvelle Formation
        </button>
      </div>

      {/* FILTRE */}
      {trainings.length > 0 && (
        <div className="flex items-center gap-2 mb-6">
          <Dropdown
            value={filterStatus}
            onChange={setFilterStatus}
            icon={Filter}
            prefix="Statut"
            options={[
              { value: 'Tout',          label: 'Toutes',        count: filterCounts['Tout']          },
              { value: 'Non commencé', label: 'Non commencées', count: filterCounts['Non commencé'] },
              { value: 'En cours',      label: 'En cours',      count: filterCounts['En cours']      },
              { value: 'Terminé',       label: 'Terminées',     count: filterCounts['Terminé']       },
              { value: 'Abandonnée',    label: 'Abandonnées',   count: filterCounts['Abandonnée']    },
            ]}
          />
        </div>
      )}

      {/* FORMULAIRE — sans chapitres (gérés inline) */}
      {isFormOpen && (
        <form onSubmit={saveTraining}
          className="mb-8 bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl shadow-lg border border-purple-100 dark:border-slate-800 relative animate-in slide-in-from-top-4 duration-300">
          <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-purple-400 to-indigo-500 rounded-t-3xl" />
          <div className="flex justify-between items-start mb-6 pt-2">
            <div>
              <h3 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                <GraduationCap size={20} className="text-purple-500 dark:text-purple-400" />
                {editingId ? 'Modifier la formation' : 'Nouvelle formation'}
              </h3>
              {!editingId && (
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                  {getFormationTypeMeta(newTraining.type).description}
                </p>
              )}
            </div>
            <button type="button" onClick={() => setIsFormOpen(false)}
              className="p-2 text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer">
              <X size={18} strokeWidth={2.5} />
            </button>
          </div>

          {/* Sélecteur de type — bloqué en édition pour éviter la perte de données */}
          {!editingId && (
            <div className="mb-5">
              <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase ml-1 block mb-2">Type de formation</label>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {FORMATION_TYPES.map(t => (
                  <button key={t.id} type="button"
                    onClick={() => changeFormationType(t.id)}
                    className={`flex items-start gap-2 p-3 rounded-xl text-left border transition-all cursor-pointer ${
                      newTraining.type === t.id
                        ? 'bg-purple-600 dark:bg-purple-500 border-purple-600 text-white shadow-sm'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-purple-300 dark:hover:border-purple-500'
                    }`}>
                    <span className="text-lg shrink-0">{t.emoji}</span>
                    <div className="min-w-0">
                      <p className="text-xs font-black leading-tight">{t.label}</p>
                      <p className={`text-[9px] font-medium mt-0.5 leading-tight line-clamp-2 ${newTraining.type === t.id ? 'text-purple-100' : 'text-slate-400 dark:text-slate-500'}`}>
                        {t.description}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase ml-1">Titre *</label>
              <input required type="text" placeholder="Ex: JavaScript de A à Z"
                className="w-full p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-bold text-slate-800 dark:text-white focus:bg-white dark:focus:bg-slate-900 focus:border-purple-400 outline-none transition-colors placeholder:text-slate-400 dark:placeholder:text-slate-600"
                value={newTraining.title} onChange={e => setNewTraining({ ...newTraining, title: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase ml-1">Créateur / Instructeur</label>
              <input type="text" placeholder="Ex: Fireship, Kevin Powell…"
                className="w-full p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-white focus:bg-white dark:focus:bg-slate-900 focus:border-purple-400 outline-none transition-colors placeholder:text-slate-400 dark:placeholder:text-slate-600"
                value={newTraining.instructor} onChange={e => setNewTraining({ ...newTraining, instructor: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase ml-1">Plateforme</label>
              <div className="flex flex-wrap gap-1.5">
                {PLATFORMS.map(p => {
                  const PlatIcon = p.Icon;
                  return (
                    <button key={p.id} type="button"
                      onClick={() => setNewTraining({ ...newTraining, platform: p.id })}
                      className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[10px] font-bold border transition-all cursor-pointer ${
                        newTraining.platform === p.id
                          ? p.color + ' shadow-sm scale-105'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-400 hover:border-purple-300'
                      }`}>
                      <PlatIcon size={11} /> {p.id}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase ml-1">Tag / Catégorie</label>
              <input type="text" placeholder="Ex: CSS, Marketing, Finance…"
                className="w-full p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-mono text-purple-600 dark:text-purple-400 focus:bg-white dark:focus:bg-slate-900 focus:border-purple-400 outline-none transition-colors placeholder:text-slate-400 dark:placeholder:text-slate-600"
                value={newTraining.tag} onChange={e => setNewTraining({ ...newTraining, tag: e.target.value, linkedDomainId: null })} />
              {knowledgeDomains?.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <span className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest self-center">Depuis Knowledge :</span>
                  {knowledgeDomains.map(d => (
                    <button key={d.id} type="button"
                      onClick={() => setNewTraining({
                        ...newTraining,
                        ...reconcileLinkedDomain(newTraining, d, { toggle: true }),
                      })}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold border transition-all cursor-pointer ${
                        newTraining.linkedDomainId === d.id
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white dark:bg-slate-900 border-blue-200 dark:border-blue-800/50 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20'
                      }`}>
                      {d.title}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="md:col-span-2 space-y-1.5">
              <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase ml-1">Objectif / Notes initiales</label>
              <textarea placeholder="Pourquoi cette formation ? Ce que tu veux apprendre…"
                className="w-full p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-700 dark:text-slate-300 focus:bg-white dark:focus:bg-slate-900 focus:border-purple-400 outline-none resize-none min-h-17.5 transition-colors placeholder:text-slate-400 dark:placeholder:text-slate-600"
                value={newTraining.notes} onChange={e => setNewTraining({ ...newTraining, notes: e.target.value })} />
            </div>

            {/* Champs type-spécifiques */}
            {newTraining.type === 'video' && (
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase ml-1">Durée (min)</label>
                <input type="number" min="1" placeholder="Ex: 25"
                  className="w-full p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-white focus:bg-white dark:focus:bg-slate-900 focus:border-purple-400 outline-none transition-colors"
                  value={newTraining.durationMin ?? ''}
                  onChange={e => setNewTraining({ ...newTraining, durationMin: e.target.value ? parseInt(e.target.value) : null })} />
              </div>
            )}

            {newTraining.type === 'project' && (
              <div className="md:col-span-2 space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase ml-1">Repository (optionnel)</label>
                <input type="url" placeholder="https://github.com/…"
                  className="w-full p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-700 dark:text-slate-300 focus:bg-white dark:focus:bg-slate-900 focus:border-purple-400 outline-none transition-colors placeholder:text-slate-400 dark:placeholder:text-slate-600"
                  value={newTraining.repositoryUrl || ''}
                  onChange={e => setNewTraining({ ...newTraining, repositoryUrl: e.target.value })} />
              </div>
            )}

            {newTraining.type === 'language' && (
              <>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase ml-1">Niveau actuel (CEFR)</label>
                  <div className="flex gap-1">
                    {CEFR_LEVELS.map(lvl => (
                      <button key={lvl} type="button"
                        onClick={() => setNewTraining({ ...newTraining, currentLevel: lvl })}
                        className={`flex-1 py-2 rounded-lg text-xs font-black transition-all cursor-pointer border ${
                          newTraining.currentLevel === lvl
                            ? 'bg-purple-600 text-white border-purple-600'
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500 hover:border-purple-300'
                        }`}>{lvl}</button>
                    ))}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase ml-1">Niveau cible (CEFR)</label>
                  <div className="flex gap-1">
                    {CEFR_LEVELS.map(lvl => (
                      <button key={lvl} type="button"
                        onClick={() => setNewTraining({ ...newTraining, targetLevel: lvl })}
                        className={`flex-1 py-2 rounded-lg text-xs font-black transition-all cursor-pointer border ${
                          newTraining.targetLevel === lvl
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500 hover:border-emerald-300'
                        }`}>{lvl}</button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {newTraining.type === 'certification' && (
              <>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase ml-1">Date d'examen</label>
                  <input type="date"
                    className="w-full p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-white focus:bg-white dark:focus:bg-slate-900 focus:border-purple-400 outline-none transition-colors"
                    value={newTraining.examDate ? new Date(newTraining.examDate).toISOString().slice(0, 10) : ''}
                    onChange={e => setNewTraining({ ...newTraining, examDate: e.target.value ? new Date(e.target.value).getTime() : null })} />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase ml-1">Score cible</label>
                  <input type="number" placeholder="Ex: 720"
                    className="w-full p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-white focus:bg-white dark:focus:bg-slate-900 focus:border-purple-400 outline-none transition-colors"
                    value={newTraining.targetScore ?? ''}
                    onChange={e => setNewTraining({ ...newTraining, targetScore: e.target.value ? parseInt(e.target.value) : null })} />
                </div>
              </>
            )}

            {newTraining.type === 'skill' && (
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase ml-1">Objectif pratiques</label>
                <input type="number" min="1" placeholder="Ex: 10"
                  className="w-full p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-white focus:bg-white dark:focus:bg-slate-900 focus:border-purple-400 outline-none transition-colors"
                  value={newTraining.practicesTarget ?? 10}
                  onChange={e => setNewTraining({ ...newTraining, practicesTarget: Math.max(1, parseInt(e.target.value) || 1) })} />
              </div>
            )}
          </div>

          {/* ═══ SECTION LIENS & RESSOURCES ═══════════════════════════════ */}
          <div className="mb-4 space-y-2">
            <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase ml-1 flex items-center gap-2">
              🔗 Liens & Ressources
              <span className="text-[9px] font-medium text-slate-400 dark:text-slate-500 normal-case tracking-normal">
                (ajoute autant de liens que tu veux — la 1ère ressource = lien principal)
              </span>
              {(newTraining.resources || []).length > 0 && (
                <span className="ml-auto text-[9px] font-black text-purple-500 dark:text-purple-400 bg-purple-50 dark:bg-purple-900/20 px-2 py-0.5 rounded-full border border-purple-200 dark:border-purple-800/40 normal-case tracking-normal">
                  {newTraining.resources.length}
                </span>
              )}
            </label>

            {/* Liste des ressources déjà ajoutées */}
            {(newTraining.resources || []).length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {newTraining.resources.map((r, idx) => {
                  const meta = getResourceTypeMeta(r.type);
                  const isPrimary = idx === 0;
                  const isFile = isFileResource(r);
                  const displayLabel = r.label || (isFile ? r.fileRef.fileName : getResourceFallbackLabel(r.url));
                  return (
                    <span key={r.id}
                      className={`group/res inline-flex items-center gap-1.5 text-[11px] font-bold px-2 py-1 rounded-lg max-w-full border ${
                        isPrimary
                          ? 'bg-purple-50 dark:bg-purple-900/20 border-purple-200 dark:border-purple-800/40 text-purple-700 dark:text-purple-300'
                          : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}>
                      <span>{isFile ? '📎' : meta.emoji}</span>
                      <span className="truncate max-w-40">{displayLabel}</span>
                      {isFile && (
                        <span className="text-[9px] font-medium text-slate-400 dark:text-slate-500">
                          {formatFileSize(r.fileRef.size)}
                        </span>
                      )}
                      {isPrimary && (
                        <span className="text-[8px] font-black uppercase tracking-widest text-purple-500 dark:text-purple-400">★ Principal</span>
                      )}
                      <button type="button" onClick={() => removeResourceFromForm(r.id)}
                        className="text-slate-300 dark:text-slate-600 hover:text-rose-500 dark:hover:text-rose-400 transition-colors cursor-pointer">
                        <X size={11} strokeWidth={2.5} />
                      </button>
                    </span>
                  );
                })}
              </div>
            )}

            {/* Formulaire d'ajout */}
            <div className="p-3 bg-slate-50/50 dark:bg-slate-800/30 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl space-y-2">
              {/* Type chips */}
              <div className="flex flex-wrap gap-1">
                {RESOURCE_TYPES.map(t => (
                  <button key={t.id} type="button"
                    onClick={() => setNewResource(r => ({ ...r, type: t.id }))}
                    className={`flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-bold border transition-all cursor-pointer ${
                      newResource.type === t.id
                        ? 'bg-purple-600 text-white border-purple-600 shadow-sm'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500 hover:border-purple-300'
                    }`}>
                    <span>{t.emoji}</span> {t.label}
                  </button>
                ))}
              </div>

              {/* Label + (URL OU fichier sélectionné) + picker + Ajouter */}
              <div className="flex gap-2 items-stretch">
                <input type="text" placeholder="Libellé (optionnel)"
                  className="w-32 sm:w-40 p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-700 dark:text-slate-300 focus:border-purple-400 outline-none transition-colors placeholder:text-slate-400 dark:placeholder:text-slate-600"
                  value={newResource.label}
                  onChange={e => setNewResource(r => ({ ...r, label: e.target.value }))} />

                {newResource.file ? (
                  <div className="flex-1 flex items-center gap-2 p-2 bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800/40 rounded-lg text-xs">
                    <span>📎</span>
                    <span className="flex-1 truncate font-bold text-purple-700 dark:text-purple-300">{newResource.file.name}</span>
                    <span className="text-[10px] font-medium text-purple-500 dark:text-purple-400 shrink-0">{formatFileSize(newResource.file.size)}</span>
                    <button type="button" onClick={clearDraftFile}
                      className="p-0.5 text-purple-400 hover:text-rose-500 transition-colors cursor-pointer shrink-0">
                      <X size={11} strokeWidth={2.5} />
                    </button>
                  </div>
                ) : (
                  <input type="url" placeholder="https://…"
                    className="flex-1 p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-700 dark:text-slate-300 focus:border-purple-400 outline-none transition-colors placeholder:text-slate-400 dark:placeholder:text-slate-600 font-mono"
                    value={newResource.url}
                    onChange={e => {
                      const url = e.target.value;
                      setNewResource(r => {
                        const detected = detectResourceType(url);
                        return {
                          ...r,
                          url,
                          type: r.type === 'other' && detected !== 'other' ? detected : r.type,
                        };
                      });
                    }}
                    onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addResourceToForm(); } }} />
                )}

                {/* Input fichier caché + bouton trigger (disabled si URL tapée) */}
                <input ref={fileInputRef} type="file" className="hidden"
                  onChange={e => handleFilePick(e.target.files?.[0])} />
                <button type="button" onClick={() => fileInputRef.current?.click()}
                  disabled={!!newResource.url.trim()}
                  title={newResource.url.trim() ? 'Efface l\'URL pour uploader un fichier' : 'Uploader un fichier local'}
                  className="px-2.5 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold text-slate-500 dark:text-slate-400 hover:border-purple-300 hover:text-purple-600 dark:hover:text-purple-400 transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer shrink-0">
                  📎
                </button>

                <button type="button" onClick={addResourceToForm}
                  disabled={!newResource.url.trim() && !newResource.file}
                  className="px-3 py-2 bg-purple-600 text-white rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-purple-700 transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer flex items-center gap-1 shrink-0">
                  <Plus size={12} strokeWidth={2.5} /> Ajouter
                </button>
              </div>

              <p className="text-[9px] font-medium text-slate-400 dark:text-slate-500">
                URL ou fichier local (max {formatFileSize(MAX_FILE_SIZE)}). Fichiers stockés dans ton navigateur, pas envoyés en ligne.
              </p>
            </div>
          </div>

          <div className="flex justify-end pt-4 border-t border-slate-100 dark:border-slate-800">
            <button type="submit" disabled={!newTraining.title.trim()}
              className="bg-purple-600 dark:bg-purple-500 text-white px-8 py-3 rounded-xl font-bold text-sm hover:bg-purple-700 dark:hover:bg-purple-600 shadow-md active:scale-95 flex items-center gap-2 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer">
              <Check size={18} strokeWidth={2.5} /> {editingId ? 'Mettre à jour' : 'Lancer le suivi'}
            </button>
          </div>
        </form>
      )}

      {/* LISTE */}
      <div className="space-y-4">
        {trainings.length === 0 && !isFormOpen ? (
          <div className="text-center py-20 bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-slate-200 dark:border-slate-800">
            <GraduationCap size={48} className="mx-auto text-slate-200 dark:text-slate-700 mb-4" strokeWidth={1} />
            <p className="text-slate-500 dark:text-slate-400 font-medium mb-4">Aucune formation en cours.</p>
            <button type="button" onClick={openAddForm}
              className="bg-slate-900 dark:bg-purple-600 text-white px-5 py-2.5 rounded-xl text-sm font-bold inline-flex items-center gap-2 hover:bg-purple-600 dark:hover:bg-purple-500 transition-colors shadow-sm cursor-pointer">
              <Plus size={16} strokeWidth={2.5} /> Ajouter une formation
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12 bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-slate-200 dark:border-slate-800">
            <p className="text-slate-400 font-medium">Aucune formation pour ce filtre.</p>
            <button type="button" onClick={() => setFilterStatus('Tout')}
              className="mt-2 text-xs text-purple-500 hover:underline cursor-pointer">Voir toutes</button>
          </div>
        ) : filtered.map(course => {
          const plat          = getPlatform(course.platform);
          const PlatIcon      = plat.Icon;
          const formationType = normalizeType(course);
          const typeMeta      = getFormationTypeMeta(formationType);
          const isExpanded    = expandedIds.has(course.id);
          const chaptersCount = course.chapters?.length ?? 0;
          const doneCount     = course.chapters?.filter(c => c.done).length ?? 0;
          const progress      = deriveProgress(course);
          const primaryBadge  = getPrimaryBadge(course);
          const isCompleted   = progress === 100;
          const isStarted     = progress > 0 || chaptersCount > 0 || course.consumed;
          const nextChapter   = course.chapters?.find(c => !c.done);
          const isEditingNote = editingNoteId === course.id;

          return (
            <div key={course.id}
              className={`bg-white dark:bg-slate-900 rounded-3xl border overflow-hidden shadow-sm transition-all group relative ${
                course.abandoned
                  ? 'border-slate-200 dark:border-slate-800 opacity-60 grayscale'
                  : isCompleted
                    ? 'border-emerald-200 dark:border-emerald-800/50 shadow-emerald-500/5'
                    : isStarted
                      ? 'border-purple-100 dark:border-purple-900/40'
                      : 'border-slate-200/80 dark:border-slate-800'
              }`}>

              {/* Badge abandonnée */}
              {course.abandoned && (
                <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 bg-slate-500 text-white px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest shadow-lg">
                  <Archive size={10} /> Abandonnée
                </div>
              )}

              {/* Barre de progression */}
              <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800">
                <div className={`h-full transition-all duration-1000 ease-out ${isCompleted ? 'bg-gradient-to-r from-emerald-400 to-teal-500' : 'bg-gradient-to-r from-purple-400 to-indigo-500'}`}
                  style={{ width: `${progress}%` }} />
              </div>

              {/* Badge terminé */}
              {isCompleted && (
                <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 bg-emerald-500 text-white px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest shadow-lg animate-in fade-in duration-500">
                  <Trophy size={10} /> Terminé
                </div>
              )}

              {/* Boutons edit/delete */}
              {confirmDeleteId === course.id ? (
                <div className="absolute top-4 right-4 z-10 flex items-center gap-1 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 rounded-xl p-1.5 shadow-md animate-in fade-in duration-150">
                  <span className="text-[10px] font-bold text-red-600 dark:text-red-400 px-1">Supprimer ?</span>
                  <button type="button" onClick={() => deleteTraining(course.id)}
                    className="p-1 bg-red-500 dark:bg-red-600 text-white rounded-lg hover:bg-red-600 transition-colors cursor-pointer"><Check size={12} /></button>
                  <button type="button" onClick={() => setConfirmDeleteId(null)}
                    className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 transition-colors cursor-pointer"><X size={12} strokeWidth={2.5} /></button>
                </div>
              ) : (
                <div className="absolute top-5 right-5 z-10 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                  <button type="button" onClick={() => exportFormation(course)}
                    title="Exporter en Markdown"
                    className="p-1.5 text-slate-400 dark:text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 rounded-lg transition-colors cursor-pointer">
                    <Download size={14} />
                  </button>
                  <button type="button" onClick={() => toggleAbandoned(course.id)}
                    title={course.abandoned ? 'Réactiver la formation' : 'Marquer comme abandonnée'}
                    className="p-1.5 text-slate-400 dark:text-slate-500 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-900/30 rounded-lg transition-colors cursor-pointer">
                    {course.abandoned ? <RotateCcw size={14} /> : <Archive size={14} />}
                  </button>
                  <button type="button" onClick={() => openEditForm(course)}
                    className="p-1.5 text-slate-400 dark:text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 rounded-lg transition-colors cursor-pointer">
                    <Edit3 size={14} />
                  </button>
                  <button type="button" onClick={() => setConfirmDeleteId(course.id)}
                    className="p-1.5 text-slate-400 dark:text-slate-500 hover:text-rose-500 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded-lg transition-colors cursor-pointer">
                    <Trash2 size={14} strokeWidth={2.5} />
                  </button>
                </div>
              )}

              {/* Header */}
              <div className="p-5 pt-6">
                <div className="flex items-start gap-4">
                  <div className={`p-3 rounded-2xl shadow-sm border shrink-0 ${plat.color}`}>
                    <PlatIcon size={22} strokeWidth={1.5} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                      <span className="text-[9px] font-black px-2 py-0.5 rounded-full border flex items-center gap-1 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700">
                        {typeMeta.emoji} {typeMeta.label}
                      </span>
                      <span className={`text-[9px] font-black px-2 py-0.5 rounded-full border flex items-center gap-1 ${plat.color}`}>
                        <PlatIcon size={9} /> {course.platform || 'Autre'}
                      </span>
                      {(() => {
                        const resolvedTag = resolveItemTag(course, knowledgeDomains);
                        const isLinked = course.linkedDomainId != null && knowledgeDomains.some(d => d.id === course.linkedDomainId);
                        if (!resolvedTag) return null;
                        return isLinked ? (
                          <RouterLink to={`/knowledge#domain-${course.linkedDomainId}`}
                            onClick={e => e.stopPropagation()}
                            className="text-[9px] font-bold px-2 py-0.5 rounded-full border bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 border-blue-100 dark:border-blue-800/30 hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-colors flex items-center gap-1">
                            <BookOpen size={9} /> {resolvedTag}
                          </RouterLink>
                        ) : (
                          <span className="text-[9px] font-bold px-2 py-0.5 rounded-full border bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400 border-purple-100 dark:border-purple-800/30 font-mono">
                            #{resolvedTag}
                          </span>
                        );
                      })()}
                      {course.lastActivity && (
                        <span className="flex items-center gap-1 text-[9px] font-bold text-slate-400 dark:text-slate-500">
                          <Clock size={9} /> {timeAgo(course.lastActivity)}
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-black text-slate-900 dark:text-white leading-tight mb-0.5 pr-16">{course.title}</h3>
                    {course.instructor && (
                      <p className="text-[10px] uppercase tracking-widest font-bold text-slate-400 dark:text-slate-500">{course.instructor}</p>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    <span className={`text-2xl font-black ${isCompleted ? 'text-emerald-500' : 'text-purple-600 dark:text-purple-400'}`}>{progress}%</span>
                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{primaryBadge}</p>
                  </div>
                </div>

                {/* Ressources additionnelles — badges cliquables (URL ou fichier local) */}
                {Array.isArray(course.resources) && course.resources.length > 0 && (
                  <div className="mt-3 flex items-center gap-1.5 flex-wrap">
                    {course.resources.map(r => {
                      const meta = getResourceTypeMeta(r.type);
                      const isFile = isFileResource(r);
                      const displayLabel = r.label || (isFile ? r.fileRef.fileName : getResourceFallbackLabel(r.url));
                      const commonClass = 'inline-flex items-center gap-1 text-[10px] font-bold text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 hover:border-slate-300 px-2 py-1 rounded-md transition-colors max-w-full cursor-pointer';
                      if (isFile) {
                        return (
                          <button key={r.id} type="button"
                            onClick={e => { e.stopPropagation(); openStoredFile(r.fileRef.id); }}
                            title={`${r.fileRef.fileName} · ${formatFileSize(r.fileRef.size)}`}
                            className={commonClass}>
                            <span>📎</span>
                            <span className="truncate max-w-32">{displayLabel}</span>
                            <span className="text-[9px] text-slate-400 dark:text-slate-500 font-medium">{formatFileSize(r.fileRef.size)}</span>
                          </button>
                        );
                      }
                      return (
                        <a key={r.id} href={r.url} target="_blank" rel="noopener noreferrer"
                          onClick={e => e.stopPropagation()}
                          title={r.url}
                          className={commonClass}>
                          <span>{meta.emoji}</span>
                          <span className="truncate max-w-32">{displayLabel}</span>
                        </a>
                      );
                    })}
                  </div>
                )}

                {/* Prochain chapitre/jalon — uniquement pour types à chapitres */}
                {typeUsesChapters(formationType) && isStarted && !isCompleted && nextChapter && doneCount > 0 && (
                  <div className="mt-3 flex items-center gap-3 p-3 bg-purple-50/50 dark:bg-purple-900/10 rounded-xl border border-purple-100 dark:border-purple-800/30">
                    <div className="flex-1 min-w-0">
                      <p className="text-[9px] font-black text-purple-500 dark:text-purple-400 uppercase tracking-widest mb-0.5">Prochain</p>
                      <p className="text-xs font-bold text-slate-700 dark:text-slate-200 truncate">{nextChapter.title}</p>
                    </div>
                    {course.url && (
                      <a href={course.url} target="_blank" rel="noopener noreferrer"
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-colors shadow-sm shrink-0 cursor-pointer">
                        Continuer <ArrowRight size={11} />
                      </a>
                    )}
                  </div>
                )}

                {/* Bouton Commencer si pas démarré */}
                {!isStarted && course.url && (
                  <div className="mt-3">
                    <a href={course.url} target="_blank" rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 dark:bg-slate-800 hover:bg-purple-600 dark:hover:bg-purple-500 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-colors shadow-sm cursor-pointer">
                      Commencer <ArrowRight size={11} />
                    </a>
                  </div>
                )}

                {/* Note globale formation éditable inline */}
                <div className="mt-3">
                  {isEditingNote ? (
                    <div className="space-y-2">
                      <textarea autoFocus
                        className="w-full p-3 bg-slate-50 dark:bg-slate-800/50 border border-purple-300 dark:border-purple-600 rounded-xl text-xs text-slate-700 dark:text-slate-300 focus:bg-white dark:focus:bg-slate-900 outline-none resize-none min-h-17.5 transition-colors"
                        value={notesDraft} onChange={e => setNotesDraft(e.target.value)}
                        placeholder="Objectifs, apprentissages globaux…" />
                      <div className="flex gap-2 justify-end">
                        <button type="button" onClick={() => setEditingNoteId(null)}
                          className="px-3 py-1.5 text-[10px] font-bold text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors cursor-pointer">Annuler</button>
                        <button type="button" onClick={() => saveFormationNote(course.id)}
                          className="px-4 py-1.5 bg-purple-600 text-white rounded-xl text-[10px] font-bold hover:bg-purple-700 transition-colors cursor-pointer flex items-center gap-1">
                          <Check size={11} /> Enregistrer
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button type="button"
                      onClick={() => { setEditingNoteId(course.id); setNotesDraft(course.notes || ''); }}
                      className="w-full text-left cursor-pointer group/fnote">
                      {course.notes ? (
                        <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800 hover:border-purple-200 dark:hover:border-purple-800/50 transition-colors">
                          <div className="flex items-center gap-1.5 mb-1">
                            <Target size={10} className="text-slate-400" />
                            <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500">Objectif</span>
                            <Edit3 size={9} className="text-slate-200 dark:text-slate-700 group-hover/fnote:text-purple-400 transition-colors ml-auto" />
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-2 italic">{course.notes}</p>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 px-1 py-1 text-[9px] font-bold text-slate-300 dark:text-slate-600 hover:text-purple-400 dark:hover:text-purple-500 transition-colors">
                          <Target size={11} /> Ajouter un objectif…
                        </div>
                      )}
                    </button>
                  )}
                </div>
              </div>

              {/* Section structurelle adaptée au type */}
              <div className="border-t border-slate-100 dark:border-slate-800">
                {/* Accordéon header — label dépend du type */}
                <button type="button"
                  onClick={() => toggleExpanded(course.id)}
                  className="w-full flex items-center justify-between px-5 py-3 hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors cursor-pointer">
                  <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400 dark:text-slate-500 flex items-center gap-2">
                    <BookOpen size={12} />
                    {formationType === 'course'        ? 'Chapitres'
                    : formationType === 'project'       ? 'Jalons'
                    : formationType === 'video'         ? 'Suivi & Notes'
                    : formationType === 'certification' ? 'Préparation'
                    : formationType === 'language'      ? 'Sessions & Progression'
                    : formationType === 'skill'         ? 'Pratiques'
                    : 'Suivi'}
                    {typeUsesChapters(formationType) && chaptersCount === 0 && (
                      <span className="text-purple-400 dark:text-purple-500 normal-case tracking-normal font-bold">— Ajouter</span>
                    )}
                  </span>
                  <ChevronDown size={14} className={`text-slate-400 transition-transform duration-200 shrink-0 ${isExpanded ? 'rotate-180' : ''}`} />
                </button>

                {/* Contenu déplié */}
                {isExpanded && (
                  <div className="animate-in fade-in slide-in-from-top-2 duration-200">
                    {/* === Chapitres / Jalons (course + project) === */}
                    {typeUsesChapters(formationType) && chaptersCount > 0 && (
                      <div className="px-5 pt-2 pb-1 space-y-2">
                        {course.chapters.map((chapter, idx) => {
                          const isNext = chapter.id === nextChapter?.id;
                          return (
                            <div key={chapter.id} className="space-y-0.5">
                              {/* Chapitre — clic = modale notes, checkbox = cocher/décocher */}
                              <div className={`flex items-center gap-2 rounded-2xl border transition-all duration-200 group/chrow ${
                                chapter.done
                                  ? 'bg-purple-50/80 dark:bg-purple-900/30 border-purple-200 dark:border-purple-800/50'
                                  : isNext
                                    ? 'bg-amber-50/50 dark:bg-amber-900/10 border-amber-200 dark:border-amber-800/40'
                                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-purple-200 dark:hover:border-purple-800/50'
                              }`}>

                                {/* Checkbox cocher/décocher */}
                                <button type="button"
                                  onClick={e => { e.stopPropagation(); toggleChapter(course.id, chapter.id); }}
                                  className="pl-3.5 py-3.5 shrink-0 cursor-pointer"
                                  aria-label={chapter.done ? 'Décocher' : 'Cocher'}>
                                  {chapter.done
                                    ? <CheckCircle2 size={18} className="text-purple-600 dark:text-purple-400 fill-purple-100 dark:fill-purple-900/50" />
                                    : <div className="w-5 h-5 border-2 border-slate-200 dark:border-slate-600 rounded-full hover:border-purple-400 dark:hover:border-purple-500 transition-colors" />}
                                </button>

                                {/* Zone cliquable → modale notes */}
                                <button type="button"
                                  onClick={() => setChapterNoteModal({ courseId: course.id, chapter, courseTitle: course.title })}
                                  className="flex-1 flex items-center gap-2.5 py-3.5 pr-3.5 text-left cursor-pointer min-w-0">

                                  {/* Numéro */}
                                  <span className={`text-[10px] font-black w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                                    chapter.done ? 'bg-purple-200 dark:bg-purple-800/50 text-purple-700 dark:text-purple-300'
                                      : isNext ? 'bg-amber-200 dark:bg-amber-800/40 text-amber-700 dark:text-amber-300'
                                      : 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500'
                                  }`}>{idx + 1}</span>

                                  <div className="flex-1 min-w-0">
                                    <span className={`text-sm font-bold block truncate ${
                                      chapter.done ? 'text-purple-700 dark:text-purple-300 line-through opacity-60' : 'text-slate-700 dark:text-slate-200'
                                    }`}>{chapter.title}</span>

                                    {/* Aperçu notes sous le titre */}
                                    {(() => {
                                      const n = chapter.notes || {};
                                      const prodCount = Array.isArray(n.productions) ? n.productions.length : 0;
                                      const stale = isUnderstandingStale(n);
                                      const hasNotes = (n.keyPoints?.length > 0) || n.questions?.trim() || n.code?.trim() || (n.understanding > 0) || prodCount > 0;
                                      return hasNotes ? (
                                        <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                                          {n.keyPoints?.length > 0 && (
                                            <span className="text-[9px] font-bold text-purple-400 dark:text-purple-500">{n.keyPoints.length} point{n.keyPoints.length > 1 ? 's' : ''}</span>
                                          )}
                                          {n.understanding > 0 && (
                                            <span className={`text-[9px] font-bold flex items-center gap-0.5 ${n.understanding >= 80 ? 'text-emerald-500' : n.understanding >= 50 ? 'text-amber-500' : 'text-rose-500'}`}>
                                              {n.understanding}%
                                              {stale && <RotateCcw size={8} strokeWidth={3} className="text-amber-500" />}
                                            </span>
                                          )}
                                          {prodCount > 0 && (
                                            <span className="text-[9px] font-bold text-rose-500 dark:text-rose-400 flex items-center gap-0.5">
                                              🛠 {prodCount}
                                            </span>
                                          )}
                                          {n.questions?.trim() && (
                                            <span className="text-[9px] font-bold text-blue-400 flex items-center gap-0.5">
                                              <AlertCircle size={8} /> Questions
                                            </span>
                                          )}
                                          {stale && (n.understanding === 0 ? null : (
                                            <span className="text-[9px] font-black text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 px-1.5 py-0.5 rounded border border-amber-200 dark:border-amber-800/40 uppercase tracking-widest">
                                              À réviser
                                            </span>
                                          ))}
                                        </div>
                                      ) : (
                                        <span className="text-[9px] text-slate-300 dark:text-slate-600 group-hover/chrow:text-purple-300 dark:group-hover/chrow:text-purple-600 transition-colors">
                                          Cliquer pour ajouter des notes…
                                        </span>
                                      );
                                    })()}
                                  </div>

                                  {isNext && !chapter.done && (
                                    <span className="text-[8px] font-black px-1.5 py-0.5 bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 rounded-full border border-amber-200 dark:border-amber-800/40 shrink-0 uppercase tracking-widest">
                                      {doneCount === 0 ? 'Commencer' : 'Suivant'}
                                    </span>
                                  )}

                                  <ChevronRight size={13} className="text-slate-200 dark:text-slate-700 group-hover/chrow:text-purple-400 dark:group-hover/chrow:text-purple-500 transition-colors shrink-0" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Gestionnaire ajout/renommage/suppression — course + project uniquement */}
                    {typeUsesChapters(formationType) && (
                      <>
                        <div className="mx-5 mb-2 mt-3 flex items-center gap-2">
                          <div className="flex-1 h-px bg-slate-100 dark:bg-slate-800" />
                          <span className="text-[8px] font-black uppercase tracking-widest text-slate-300 dark:text-slate-600 shrink-0">Gérer</span>
                          <div className="flex-1 h-px bg-slate-100 dark:bg-slate-800" />
                        </div>
                        <ChapterManager
                          chapters={course.chapters || []}
                          onAdd={title => addChapter(course.id, title)}
                          onRename={(chId, title) => renameChapter(course.id, chId, title)}
                          onDelete={chId => deleteChapter(course.id, chId)}
                        />
                      </>
                    )}

                    {/* === Sections type-spécifiques === */}
                    {formationType === 'video' && (
                      <VideoSection course={course}
                        onToggleConsumed={() => toggleConsumed(course.id)}
                        onTakeaways={text => setTakeaways(course.id, text)} />
                    )}
                    {formationType === 'certification' && (
                      <CertificationSection course={course}
                        onSetExamDate={ms => setExamDate(course.id, ms)}
                        onSetTargetScore={n => setTargetScore(course.id, n)}
                        onAddDomain={title => addDomain(course.id, title)}
                        onRemoveDomain={did => removeDomain(course.id, did)}
                        onSetMastery={(did, m) => setDomainMastery(course.id, did, m)} />
                    )}
                    {formationType === 'language' && (
                      <LanguageSection course={course}
                        onSetLevel={(field, val) => setLanguageLevel(course.id, field, val)}
                        onAddSession={s => addSession(course.id, s)}
                        onRemoveSession={sid => removeSession(course.id, sid)}
                        onVocabNotes={text => setVocabNotes(course.id, text)} />
                    )}
                    {formationType === 'skill' && (
                      <SkillSection course={course}
                        onAddPractice={p => addPractice(course.id, p)}
                        onRemovePractice={pid => removePractice(course.id, pid)}
                        onSetTarget={n => setPracticesTarget(course.id, n)} />
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {/* MODALE NOTES CHAPITRE */}
      {chapterNoteModal && (
        <ChapterNoteModal
          chapter={chapterNoteModal.chapter}
          courseTitle={chapterNoteModal.courseTitle}
          onSave={(notes) => saveChapterNote(chapterNoteModal.courseId, chapterNoteModal.chapter.id, notes)}
          onClose={() => setChapterNoteModal(null)}
        />
      )}
    </div>
  );
};

export default TrainingsTab;
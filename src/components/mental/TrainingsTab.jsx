import { ICONS } from '../../utils/icons';
import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useLocalStorage } from '../../hooks/useSkillsEngine';

const {
  Plus, X, GraduationCap, Zap, Check, CheckCircle2, Trash2, AlertCircle,
  ExternalLink, BookOpen, Link, ChevronDown, Edit3, Filter, Download,
  Play, Monitor, Globe, School, Briefcase, Video, Trophy,
  Clock, MessageSquare, ArrowRight, PenLine,
  ChevronRight, AlertTriangle,
} = ICONS;

const genId = () => Date.now() * 1000000 + Math.floor(Math.random() * 999999);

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
const EMPTY_NOTES = { keyPoints: [], questions: '', code: '', understanding: 0 };

const ChapterNoteModal = ({ chapter, courseTitle, onSave, onClose, onAddToDojo }) => {
  const [notes, setNotes] = useState(() => {
    const n = chapter.notes || {};
    return {
      keyPoints:     Array.isArray(n.keyPoints) ? n.keyPoints : [],
      questions:     n.questions     || '',
      code:          n.code          || '',
      understanding: n.understanding ?? 0,
    };
  });
  const [newPoint, setNewPoint] = useState('');
  const inputRef = useRef(null);

  useEffect(() => { inputRef.current?.focus(); }, []);

  const addPoint = (e) => {
    e.preventDefault();
    if (!newPoint.trim()) return;
    setNotes(n => ({ ...n, keyPoints: [...n.keyPoints, newPoint.trim()] }));
    setNewPoint('');
  };
  const removePoint = (i) => setNotes(n => ({ ...n, keyPoints: n.keyPoints.filter((_, idx) => idx !== i) }));

  const hasContent = notes.keyPoints.length > 0 || notes.questions.trim() || notes.code.trim() || notes.understanding > 0;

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

          {/* Niveau de compréhension */}
          <div className="space-y-3">
            <label className="flex items-center gap-2 text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shrink-0 inline-block" /> Niveau de compréhension
              <span className={`ml-auto text-lg font-black ${
                notes.understanding === 0 ? 'text-slate-400 dark:text-slate-500' :
                notes.understanding >= 80 ? 'text-emerald-500' :
                notes.understanding >= 50 ? 'text-amber-500' : 'text-rose-500'
              }`}>{notes.understanding === 0 ? '—' : `${notes.understanding}%`}</span>
            </label>
            <div className="relative">
              <input type="range" min="0" max="100" step="5"
                className="w-full h-2 rounded-full cursor-pointer accent-purple-600"
                value={notes.understanding}
                onChange={e => setNotes(n => ({ ...n, understanding: parseInt(e.target.value) }))} />
              <div className="flex justify-between text-[8px] text-slate-400 dark:text-slate-500 font-bold mt-1 px-0.5">
                <span>😵 Flou</span><span>🤔 En cours</span><span>✅ Maîtrisé</span>
              </div>
            </div>
          </div>

          {/* Points clés */}
          <div className="space-y-3">
            <label className="flex items-center gap-2 text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest">
              <span className="w-2.5 h-2.5 rounded-full bg-yellow-400 shrink-0 inline-block" /> Points clés / Ce que j'ai retenu
            </label>
            <div className="space-y-2">
              {notes.keyPoints.map((pt, i) => (
                <div key={`kp-${i}`} className="flex items-start gap-2 group/pt">
                  <span className="w-1.5 h-1.5 rounded-full bg-purple-400 dark:bg-purple-500 mt-2 shrink-0" />
                  <p className="flex-1 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{pt}</p>
                  <button type="button" onClick={() => removePoint(i)}
                    className="p-1 text-slate-200 dark:text-slate-700 hover:text-rose-500 dark:hover:text-rose-400 opacity-0 group-hover/pt:opacity-100 transition-all cursor-pointer rounded-lg shrink-0">
                    <X size={12} strokeWidth={2.5} />
                  </button>
                </div>
              ))}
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
            <button type="button" onClick={() => { onSave(notes); onClose(); }}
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

// ── Composant principal ───────────────────────────────────────────────────────
// ── Composant Dropdown réutilisable ──────────────────────────────────────────
const Dropdown = ({ value, onChange, options, icon: IconComp, prefix = '' }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handler = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const current = options.find(o => o.value === value) ?? options[0];

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer select-none ${
          open
            ? 'bg-purple-600 text-white border-purple-600 shadow-sm'
            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-purple-300 dark:hover:border-purple-500'
        }`}
      >
        {IconComp && <IconComp size={12} className={open ? 'text-white' : 'text-slate-400 dark:text-slate-500'} />}
        {prefix && <span className={`font-bold ${open ? 'text-purple-200' : 'text-slate-400 dark:text-slate-500'}`}>{prefix}</span>}
        <span className="max-w-28 truncate">{current.label}</span>
        {current.count !== undefined && (
          <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-full ${open ? 'bg-white/20 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'}`}>
            {current.count}
          </span>
        )}
        <ChevronDown size={13} className={`transition-transform duration-200 shrink-0 ${open ? 'rotate-180 text-white' : 'text-slate-400 dark:text-slate-500'}`} />
      </button>

      {open && (
        <div className="absolute top-full mt-1.5 left-0 z-50 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150 min-w-44">
          {options.map(opt => (
            <button
              key={opt.value}
              type="button"
              onClick={() => { onChange(opt.value); setOpen(false); }}
              className={`w-full flex items-center gap-2.5 px-4 py-2.5 text-xs font-bold text-left transition-colors cursor-pointer ${
                opt.value === value
                  ? 'bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {opt.icon && <span className="w-4 h-4 flex items-center justify-center shrink-0">{opt.icon}</span>}
              <span className="flex-1">{opt.label}</span>
              {opt.count !== undefined && (
                <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-full shrink-0 ${
                  opt.value === value
                    ? 'bg-purple-100 dark:bg-purple-800/40 text-purple-600 dark:text-purple-300'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500'
                }`}>{opt.count}</span>
              )}
              {opt.value === value && (
                <span className="w-1.5 h-1.5 rounded-full bg-purple-500 shrink-0" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

const TrainingsTab = ({ flashcards = [], setFlashcards = () => {} }) => {
  const [trainings, setTrainings] = useLocalStorage('mental_trainings', []);

  const [isFormOpen,      setIsFormOpen]     = useState(false);
  const [editingId,       setEditingId]      = useState(null);
  const [newTraining,     setNewTraining]    = useState({ title: '', instructor: '', url: '', platform: 'YouTube', notes: '', tag: '' });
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

  // Migration ancienne structure blocks → chapters
  useEffect(() => {
    setTrainings(prev => prev.map(t => {
      if (Array.isArray(t.chapters) && t.chapters.length > 0) return t; // déjà migré avec contenu
      if (!Array.isArray(t.blocks) || t.blocks.length === 0)  return t; // pas d'ancienne structure
      const chapters = t.blocks.map(title => ({
        id: genId(), title, done: (t.completedBlocks || []).includes(title), note: '',
      }));
      const progress = chapters.length
        ? Math.round((chapters.filter(c => c.done).length / chapters.length) * 100) : 0;
      const { blocks, completedBlocks, ...rest } = t;
      return { ...rest, chapters, progress };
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

  const handleUrlChange = (url) => {
    const detected = detectPlatform(url);
    setNewTraining(prev => ({ ...prev, url, platform: detected ?? prev.platform }));
  };

  const openAddForm = () => {
    setEditingId(null);
    setNewTraining({ title: '', instructor: '', url: '', platform: 'YouTube', notes: '', tag: '' });
    setIsFormOpen(true);
  };

  const openEditForm = (t) => {
    setEditingId(t.id);
    setNewTraining({
      title:      t.title,
      instructor: t.instructor,
      url:        t.url || '',
      platform:   t.platform || 'Autre',
      notes:      t.notes || '',
    });
    setIsFormOpen(true);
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
    setTrainings(prev => prev.map(t =>
      t.id !== trainingId ? t : {
        ...t,
        chapters: t.chapters.map(c => c.id !== chapterId ? c : { ...c, notes }),
      }
    ));
  };

  const saveFormationNote = (trainingId) => {
    setTrainings(prev => prev.map(t =>
      t.id !== trainingId ? t : { ...t, notes: notesDraft.trim() }
    ));
    setEditingNoteId(null);
    showToast('Note enregistrée');
  };

  const saveTraining = (e) => {
    e.preventDefault();
    if (!newTraining.title.trim()) return;

    if (editingId) {
      setTrainings(prev => prev.map(t =>
        t.id !== editingId ? t : {
          ...t,
          title:      newTraining.title.trim(),
          instructor: newTraining.instructor.trim() || 'Autodidacte',
          url:        newTraining.url.trim(),
          platform:   newTraining.platform,
          notes:      newTraining.notes.trim(),
        }
      ));
      showToast('Formation mise à jour');
    } else {
      setTrainings(prev => [{
        id:           genId(),
        title:        newTraining.title.trim(),
        instructor:   newTraining.instructor.trim() || 'Autodidacte',
        url:          newTraining.url.trim(),
        platform:     newTraining.platform,
        notes:        newTraining.notes.trim(),
        chapters:     [],
        progress:     0,
        lastActivity: null,
        createdAt:    Date.now(),
      }, ...prev]);
      showToast('Formation créée ! Ajoute tes chapitres directement dans la carte.');
    }
    setIsFormOpen(false);
    setEditingId(null);
  };


  // AXE 6 — Export markdown
  const exportFormation = (course) => {
    const lines = [];
    lines.push(`# ${course.title}`);
    lines.push(`**Instructeur** : ${course.instructor}  `);
    lines.push(`**Plateforme** : ${course.platform || 'Autre'}  `);
    if (course.url) lines.push(`**Lien** : ${course.url}  `);
    lines.push(`**Progression** : ${course.progress ?? 0}%  `);
    lines.push('');
    if (course.notes) {
      lines.push('## 📝 Notes générales');
      lines.push(course.notes);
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
          lines.push(`**Compréhension :** ${c.notes.understanding}%`);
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

  const deleteTraining = (id) => {
    setTrainings(prev => prev.filter(t => t.id !== id));
    setConfirmDeleteId(null);
    showToast('Formation supprimée.', 'error');
  };

  const stats = useMemo(() => {
    const total      = trainings.length;
    const done       = trainings.filter(t => (t.progress ?? 0) === 100).length;
    const inProgress = trainings.filter(t => (t.progress ?? 0) > 0 && (t.progress ?? 0) < 100).length;
    const started    = trainings.filter(t => (t.progress ?? 0) > 0);
    const avgProgress = started.length > 0
      ? Math.round(started.reduce((acc, t) => acc + (t.progress ?? 0), 0) / started.length) : 0;
    return { total, done, inProgress, avgProgress };
  }, [trainings]);

  const filterCounts = useMemo(() => ({
    'Tout':          trainings.length,
    'Non commencé': trainings.filter(t => (t.progress ?? 0) === 0).length,
    'En cours':     trainings.filter(t => (t.progress ?? 0) > 0 && (t.progress ?? 0) < 100).length,
    'Terminé':      trainings.filter(t => (t.progress ?? 0) === 100).length,
  }), [trainings]);

  const filtered = useMemo(() => {
    if (filterStatus === 'Tout')          return trainings;
    if (filterStatus === 'En cours')      return trainings.filter(t => (t.progress ?? 0) > 0 && (t.progress ?? 0) < 100);
    if (filterStatus === 'Terminé')       return trainings.filter(t => (t.progress ?? 0) === 100);
    if (filterStatus === 'Non commencé') return trainings.filter(t => (t.progress ?? 0) === 0);
    return trainings;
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
              { label: 'Moy.',      value: `${stats.avgProgress}%`, color: 'text-purple-600 dark:text-purple-400',  bg: 'bg-purple-50 dark:bg-purple-900/20'   },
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
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Les chapitres s'ajoutent directement dans la carte après création.</p>
              )}
            </div>
            <button type="button" onClick={() => setIsFormOpen(false)}
              className="p-2 text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer">
              <X size={18} strokeWidth={2.5} />
            </button>
          </div>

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
              <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase ml-1 flex items-center gap-1">
                <Link size={10} /> Lien
                {detectPlatform(newTraining.url) && (
                  <span className="text-[9px] font-black text-emerald-500 dark:text-emerald-400 ml-1">✓ Détecté</span>
                )}
              </label>
              <input type="url" placeholder="https://youtube.com/…"
                className="w-full p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-700 dark:text-slate-300 focus:bg-white dark:focus:bg-slate-900 focus:border-purple-400 outline-none transition-colors placeholder:text-slate-400 dark:placeholder:text-slate-600"
                value={newTraining.url} onChange={e => handleUrlChange(e.target.value)} />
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
                value={newTraining.tag} onChange={e => setNewTraining({ ...newTraining, tag: e.target.value })} />
            </div>
            <div className="md:col-span-2 space-y-1.5">
              <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase ml-1">Objectif / Notes initiales</label>
              <textarea placeholder="Pourquoi cette formation ? Ce que tu veux apprendre…"
                className="w-full p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-700 dark:text-slate-300 focus:bg-white dark:focus:bg-slate-900 focus:border-purple-400 outline-none resize-none min-h-17.5 transition-colors placeholder:text-slate-400 dark:placeholder:text-slate-600"
                value={newTraining.notes} onChange={e => setNewTraining({ ...newTraining, notes: e.target.value })} />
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
          const isExpanded    = expandedIds.has(course.id);
          const chaptersCount = course.chapters?.length ?? 0;
          const doneCount     = course.chapters?.filter(c => c.done).length ?? 0;
          const progress      = course.progress ?? 0;
          const isCompleted   = progress === 100;
          const isStarted     = progress > 0 || chaptersCount > 0;
          const nextChapter   = course.chapters?.find(c => !c.done);
          const isEditingNote = editingNoteId === course.id;

          return (
            <div key={course.id}
              className={`bg-white dark:bg-slate-900 rounded-3xl border overflow-hidden shadow-sm transition-all group relative ${
                isCompleted
                  ? 'border-emerald-200 dark:border-emerald-800/50 shadow-emerald-500/5'
                  : isStarted
                    ? 'border-purple-100 dark:border-purple-900/40'
                    : 'border-slate-200/80 dark:border-slate-800'
              }`}>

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
                      <span className={`text-[9px] font-black px-2 py-0.5 rounded-full border flex items-center gap-1 ${plat.color}`}>
                        <PlatIcon size={9} /> {course.platform || 'Autre'}
                      </span>
                      {course.tag && (
                        <span className="text-[9px] font-bold px-2 py-0.5 rounded-full border bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400 border-purple-100 dark:border-purple-800/30 font-mono">
                          #{course.tag}
                        </span>
                      )}
                      {course.lastActivity && (
                        <span className="flex items-center gap-1 text-[9px] font-bold text-slate-400 dark:text-slate-500">
                          <Clock size={9} /> {timeAgo(course.lastActivity)}
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-black text-slate-900 dark:text-white leading-tight mb-0.5 pr-16">{course.title}</h3>
                    <p className="text-[10px] uppercase tracking-widest font-bold text-slate-400 dark:text-slate-500">{course.instructor}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className={`text-2xl font-black ${isCompleted ? 'text-emerald-500' : 'text-purple-600 dark:text-purple-400'}`}>{progress}%</span>
                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{doneCount}/{chaptersCount}</p>
                  </div>
                </div>

                {/* Prochain chapitre + bouton Continuer */}
                {isStarted && !isCompleted && nextChapter && doneCount > 0 && (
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
                            <MessageSquare size={10} className="text-slate-400" />
                            <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500">Notes</span>
                            <Edit3 size={9} className="text-slate-200 dark:text-slate-700 group-hover/fnote:text-purple-400 transition-colors ml-auto" />
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-2 italic">{course.notes}</p>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 px-1 py-1 text-[9px] font-bold text-slate-300 dark:text-slate-600 hover:text-purple-400 dark:hover:text-purple-500 transition-colors">
                          <MessageSquare size={11} /> Ajouter une note globale…
                        </div>
                      )}
                    </button>
                  )}
                </div>
              </div>

              {/* Chapitres + gestionnaire inline */}
              <div className="border-t border-slate-100 dark:border-slate-800">
                {/* Accordéon header */}
                <button type="button"
                  onClick={() => toggleExpanded(course.id)}
                  className="w-full flex items-center justify-between px-5 py-3 hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors cursor-pointer">
                  <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400 dark:text-slate-500 flex items-center gap-2">
                    <BookOpen size={12} />
                    {chaptersCount > 0 ? `${doneCount}/${chaptersCount} chapitres` : 'Chapitres'}
                    {chaptersCount === 0 && (
                      <span className="text-purple-400 dark:text-purple-500 normal-case tracking-normal font-bold">— Ajouter</span>
                    )}
                  </span>
                  <ChevronDown size={14} className={`text-slate-400 transition-transform duration-200 shrink-0 ${isExpanded ? 'rotate-180' : ''}`} />
                </button>

                {/* Contenu déplié */}
                {isExpanded && (
                  <div className="animate-in fade-in slide-in-from-top-2 duration-200">
                    {/* Liste des chapitres avec coches et notes par chapitre */}
                    {chaptersCount > 0 && (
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
                                      const hasNotes = (n.keyPoints?.length > 0) || n.questions?.trim() || n.code?.trim() || (n.understanding > 0);
                                      return hasNotes ? (
                                        <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                                          {n.keyPoints?.length > 0 && (
                                            <span className="text-[9px] font-bold text-purple-400 dark:text-purple-500">{n.keyPoints.length} point{n.keyPoints.length > 1 ? 's' : ''}</span>
                                          )}
                                          {n.understanding > 0 && (
                                            <span className={`text-[9px] font-bold ${n.understanding >= 80 ? 'text-emerald-500' : n.understanding >= 50 ? 'text-amber-500' : 'text-rose-500'}`}>
                                              {n.understanding}%
                                            </span>
                                          )}
                                          {n.questions?.trim() && (
                                            <span className="text-[9px] font-bold text-blue-400 flex items-center gap-0.5">
                                              <AlertCircle size={8} /> Questions
                                            </span>
                                          )}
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
                                      Suivant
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

                    {/* Gestionnaire ajout/renommage/suppression chapitres */}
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
          onAddToDojo={setFlashcards ? (point) => {
            setFlashcards(prev => [{ id: genId(), tags: [chapterNoteModal.courseTitle], category: chapterNoteModal.courseTitle, front: `Point clé — ${chapterNoteModal.chapter.title}`, back: point, nextReview: Date.now(), level: 1, repetitions: 0, easeFactor: 2.5, interval: 1, suspended: false, source: { type: 'chapter', title: chapterNoteModal.courseTitle, subtitle: chapterNoteModal.chapter.title } }, ...prev]);
            setChapterNoteModal(null);
          } : null}
        />
      )}
    </div>
  );
};

export default TrainingsTab;
import { ICONS } from '../../utils/icons';
import React, { useMemo, useState, useCallback, useEffect } from 'react';

const {
  Target, Zap, BookOpen, PenTool, FlaskConical, BrainCircuit,
  Sparkles, TreePine, CheckCircle2, ChevronDown, Edit3,
  CloudRain, Coffee, Waves, Archive, Plus, X, Sprout,
  Play, Pause, RotateCcw, GripVertical,
} = ICONS;

// ── Layout par défaut ─────────────────────────────────────────────────────────
const DEFAULT_LAYOUT = {
  left:  ['weekly', 'inbox'],
  right: ['lab', 'journal', 'timer'],
};

const LOAD_LAYOUT = () => {
  try {
    const saved = localStorage.getItem('dashboard_layout');
    if (saved) {
      const parsed = JSON.parse(saved);
      const all = [...DEFAULT_LAYOUT.left, ...DEFAULT_LAYOUT.right];
      const savedAll = [...(parsed.left || []), ...(parsed.right || [])];
      const missing = all.filter(id => !savedAll.includes(id));
      if (missing.length > 0) {
        return { left: parsed.left || [], right: [...(parsed.right || []), ...missing] };
      }
      return parsed;
    }
  } catch {}
  return DEFAULT_LAYOUT;
};

const BLOCK_META = {
  weekly:  { label: 'Semaine en cours', desc: 'Objectifs et stats hebdo' },
  inbox:   { label: 'Boîte à Pensées',  desc: 'Brain dump + clôture journée' },
  lab:     { label: 'Reprogrammation',  desc: 'Croyances limitantes' },
  journal: { label: 'Dernière entrée',  desc: 'Aperçu du journal' },
  timer:   { label: 'Pomodoro',         desc: 'Timer focus étendu' },
};

const ALL_BLOCK_IDS = ['weekly', 'inbox', 'lab', 'journal', 'timer'];

// FIX : LOAD_VISIBLE supprimée — dashboardVisible vient toujours de la prop (Mental.jsx → useLocalStorage)
// Source unique de vérité — plus de double lecture de localStorage

// ── Bloc rétractable + draggable ──────────────────────────────────────────────
const DraggableBlock = ({
  id, title, icon: Icon, iconColor, defaultOpen = true,
  children, action,
  onDragStart, onDragOver, onDragEnd, onDrop,
  isDragOver, isDragging,
}) => {
  const [open, setOpen] = useState(() => {
    try { const s = localStorage.getItem(`dashboard_block_${id}`); return s !== null ? JSON.parse(s) : defaultOpen; }
    catch { return defaultOpen; }
  });

  const toggle = useCallback(() => {
    setOpen(v => { const next = !v; try { localStorage.setItem(`dashboard_block_${id}`, JSON.stringify(next)); } catch {} return next; });
  }, [id]);

  return (
    <div
      draggable
      onDragStart={e => onDragStart(e, id)}
      onDragOver={e => onDragOver(e, id)}
      onDragEnd={onDragEnd}
      onDrop={e => onDrop(e, id)}
      className={`bg-white dark:bg-slate-900 border rounded-4xl shadow-sm overflow-hidden transition-all duration-200 cursor-grab active:cursor-grabbing ${
        isDragging
          ? 'opacity-40 scale-[0.98]'
          : isDragOver
            ? 'border-purple-400 dark:border-purple-500 border-dashed shadow-md shadow-purple-500/10 scale-[1.01]'
            : 'border-slate-200/60 dark:border-slate-800'
      }`}
    >
      <div className="flex items-center justify-between px-5 py-4">
        <div className="flex items-center gap-3 flex-1">
          <div
            className="cursor-grab active:cursor-grabbing p-1 -ml-1 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shrink-0"
            title="Glisser pour réorganiser"
          >
            <GripVertical size={13} className="text-slate-200 dark:text-slate-700 hover:text-slate-400 dark:hover:text-slate-500 transition-colors" />
          </div>
          <div className={`p-2.5 rounded-xl ${iconColor}`}><Icon size={15} strokeWidth={2.5} /></div>
          <span className="text-xs font-black uppercase tracking-widest text-slate-700 dark:text-slate-200">{title}</span>
        </div>
        <div className="flex items-center gap-2" onClick={e => e.stopPropagation()} onDragStart={e => e.stopPropagation()}>
          {action}
          <button type="button" onClick={toggle} className="p-1.5 text-slate-300 dark:text-slate-600 rounded-xl cursor-pointer hover:text-slate-500 dark:hover:text-slate-400 transition-colors">
            <ChevronDown size={14} className={`transition-transform duration-300 ${open ? '' : '-rotate-90'}`} />
          </button>
        </div>
      </div>
      <div className={`grid transition-all duration-300 ease-in-out ${open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
        <div className="overflow-hidden"><div className="px-5 pb-5 cursor-auto" onDragStart={e => e.stopPropagation()}>{children}</div></div>
      </div>
    </div>
  );
};

// ── Zone de dépôt vide ────────────────────────────────────────────────────────
const DropZone = ({ col, onDragOver, onDrop, isOver }) => (
  <div
    onDragOver={e => onDragOver(e, `${col}__empty`)}
    onDrop={e => onDrop(e, `${col}__empty`)}
    className={`min-h-16 rounded-4xl border-2 border-dashed flex items-center justify-center transition-all duration-200 ${
      isOver
        ? 'border-purple-400 dark:border-purple-500 bg-purple-50/50 dark:bg-purple-900/10'
        : 'border-slate-200 dark:border-slate-800 opacity-40'
    }`}
  >
    <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500">
      Déposer ici
    </span>
  </div>
);

// ── Dashboard ─────────────────────────────────────────────────────────────────
const MentalDashboard = ({
  flashcards = [], gardenNotes = [], journalEntries = [],
  beliefs = [], library = [], trainings = [],
  mood = null, setMood = () => {},
  activeSound = null, toggleSound = () => {},
  inboxItems = [], brainDumpInput = '', setBrainDumpInput = () => {},
  addInboxItem = () => {}, deleteInboxItem = () => {},
  plantToGarden = () => {}, archiveDay = () => {},
  isTimerRunning = false, setIsTimerRunning = () => {},
  timeLeft = 25 * 60, setTimeLeft = () => {},
  formatTime = (s) => `${Math.floor(s/60)}:${s%60<10?'0':''}${s%60}`,
  formatDeepWork = () => '0 min',
  deepWorkSeconds = 0,
  weeklyGoal = { chapters: 3, books: 1, flashcards: 10 },
  setWeeklyGoal,
  dashboardVisible,
  setActiveView,
}) => {
  const [layout,      setLayout]      = useState(LOAD_LAYOUT);
  // FIX : fallback inline — pas de LOAD_VISIBLE() ni de lecture localStorage directe
  const visible = dashboardVisible ?? Object.fromEntries(ALL_BLOCK_IDS.map(id => [id, true]));
  const [dragging,    setDragging]    = useState(null);
  const [dragOverId,  setDragOverId]  = useState(null);
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalDraft,   setGoalDraft]   = useState(weeklyGoal);
  useEffect(() => { setGoalDraft(weeklyGoal); }, [weeklyGoal]);

  // Persister le layout
  useEffect(() => {
    try { localStorage.setItem('dashboard_layout', JSON.stringify(layout)); } catch {}
  }, [layout]);

  // S'assurer que les blocs visibles sont bien dans le layout
  useEffect(() => {
    setLayout(prev => {
      const inLayout = [...prev.left, ...prev.right];
      const visibleIds = ALL_BLOCK_IDS.filter(id => visible[id] !== false);
      const missing = visibleIds.filter(id => !inLayout.includes(id));
      if (missing.length === 0) return prev;
      return { ...prev, right: [...prev.right, ...missing] };
    });
  }, [visible]);

  // ── Drag & Drop handlers ──────────────────────────────────────────────────
  const handleDragStart = useCallback((e, id) => {
    e.dataTransfer.effectAllowed = 'move';
    setDragging(id);
  }, []);

  const handleDragOver = useCallback((e, targetId) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverId(targetId);
  }, []);

  const handleDragEnd = useCallback(() => {
    setDragging(null);
    setDragOverId(null);
  }, []);

  const handleDrop = useCallback((e, targetId) => {
    e.preventDefault();
    if (!dragging || dragging === targetId) { setDragging(null); setDragOverId(null); return; }

    setLayout(prev => {
      const next = { left: [...prev.left], right: [...prev.right] };

      next.left  = next.left.filter(id => id !== dragging);
      next.right = next.right.filter(id => id !== dragging);

      if (targetId.endsWith('__empty')) {
        const col = targetId.replace('__empty', '');
        next[col].push(dragging);
      } else {
        const leftIdx  = next.left.indexOf(targetId);
        const rightIdx = next.right.indexOf(targetId);
        if (leftIdx !== -1) {
          next.left.splice(leftIdx, 0, dragging);
        } else if (rightIdx !== -1) {
          next.right.splice(rightIdx, 0, dragging);
        } else {
          next.right.push(dragging);
        }
      }
      return next;
    });

    setDragging(null);
    setDragOverId(null);
  }, [dragging]);

  // ── Data ──────────────────────────────────────────────────────────────────
  const cardsToReview = useMemo(
    () => (Array.isArray(flashcards) ? flashcards : []).filter(c => c.nextReview <= Date.now()).length,
    [flashcards]
  );
  const activeBelief = Array.isArray(beliefs)       ? beliefs[0]        : null;
  const lastJournal  = Array.isArray(journalEntries) ? journalEntries[0] : null;
  const gardenCount  = Array.isArray(gardenNotes)    ? gardenNotes.length : 0;
  const libraryCount = Array.isArray(library)        ? library.length    : 0;

  const recentGarden = useMemo(() =>
    (Array.isArray(gardenNotes) ? gardenNotes : []).filter(n => n.status !== 'archive').slice(0, 1),
    [gardenNotes]
  );

  const nextChapterInfo = useMemo(() => {
    for (const t of (Array.isArray(trainings) ? trainings : []).filter(t => (t.progress ?? 0) > 0 && (t.progress ?? 0) < 100)) {
      const ch = (t.chapters || []).find(c => !c.done);
      if (ch) return { trainingTitle: t.title, chapterTitle: ch.title, url: t.url };
    }
    return null;
  }, [trainings]);

  const weekStart = useMemo(() => {
    const d = new Date(); d.setHours(0,0,0,0);
    d.setDate(d.getDate() - d.getDay() + (d.getDay() === 0 ? -6 : 1));
    return d.getTime();
  }, []);

  const statsWeek = useMemo(() => ({
    booksRead: (Array.isArray(library) ? library : []).filter(b => b.status === 'Lu').length,
    chapters:  (Array.isArray(trainings) ? trainings : []).flatMap(t => t.chapters || []).filter(c => c.done && c.completedAt && c.completedAt >= weekStart).length,
    mastered:  (Array.isArray(flashcards) ? flashcards : []).filter(c => (c.level || 0) >= 4 && !c.suspended).length,
    flashcardsWeek: (Array.isArray(flashcards) ? flashcards : []).filter(c => c.lastReviewed && c.lastReviewed >= weekStart).length,
    notes:     (Array.isArray(journalEntries) ? journalEntries : []).filter(e => e.id >= weekStart).length,
  }), [library, trainings, flashcards, journalEntries, weekStart]);

  const goalItems = useMemo(() => [
    { key: 'chapters',   label: 'Chapitres',           done: statsWeek.chapters,      color: 'bg-purple-500' },
    { key: 'books',      label: 'Livres lus (total)',   done: statsWeek.booksRead,     color: 'bg-blue-500'   },
    { key: 'flashcards', label: 'Flashcards révisées',  done: statsWeek.flashcardsWeek,color: 'bg-rose-500'   },
  ], [statsWeek]);

  const cleanMarkdown = (text) => {
    if (typeof text !== 'string') return '';
    return text.replace(/#{1,6}\s*/g,'').replace(/\*\*([^*]+)\*\*/g,'$1')
      .replace(/\*([^*]+)\*/g,'$1').replace(/`[^`]*`/g,'')
      .replace(/^[-•]\s+/gm,'').replace(/--/g,'–').replace(/\n{3,}/g,'\n\n').trim();
  };
  const saveGoal = () => { if (setWeeklyGoal) setWeeklyGoal(goalDraft); setEditingGoal(false); };

  // ── Contenu de chaque bloc ────────────────────────────────────────────────
  const BLOCK_DEFS = {
    weekly: {
      title: 'Semaine en cours', icon: Sparkles,
      iconColor: 'bg-purple-50 dark:bg-purple-900/20 text-purple-500 dark:text-purple-400',
      action: setWeeklyGoal && (
        <button type="button" onClick={e => { e.stopPropagation(); setGoalDraft(weeklyGoal); setEditingGoal(v => !v); }}
          className="p-1.5 text-slate-300 dark:text-slate-600 hover:text-purple-500 rounded-xl cursor-pointer">
          <Edit3 size={12} />
        </button>
      ),
      content: editingGoal ? (
        <div className="space-y-3">
          {goalItems.map(item => (
            <div key={item.key} className="flex items-center gap-3">
              <span className="text-xs font-bold text-slate-500 w-24 shrink-0">{item.label}</span>
              <input type="number" min="1" max="99"
                className="w-16 p-1.5 text-center text-sm font-black bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-purple-400"
                value={goalDraft[item.key]}
                onChange={e => setGoalDraft(p => ({ ...p, [item.key]: Math.max(1, parseInt(e.target.value) || 1) }))} />
            </div>
          ))}
          <div className="flex gap-2 pt-1">
            <button type="button" onClick={() => setEditingGoal(false)} className="text-xs font-bold text-slate-400 hover:text-slate-600 cursor-pointer px-3 py-1.5">Annuler</button>
            <button type="button" onClick={saveGoal} className="text-xs font-bold bg-purple-600 text-white px-3 py-1.5 rounded-xl hover:bg-purple-700 cursor-pointer flex items-center gap-1">
              <CheckCircle2 size={11} /> Sauvegarder
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-2.5">
          {goalItems.map(item => {
            const pct = weeklyGoal[item.key] > 0 ? Math.min(100, Math.round((item.done / weeklyGoal[item.key]) * 100)) : 0;
            const done = item.done >= weeklyGoal[item.key];
            return (
              <div key={item.key}>
                <div className="flex justify-between mb-1">
                  <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">{item.label}</span>
                  <span className={`text-[10px] font-black ${done ? 'text-emerald-500' : 'text-slate-400 dark:text-slate-500'}`}>{item.done}/{weeklyGoal[item.key]}{done ? ' ✓' : ''}</span>
                </div>
                <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div className={`h-full ${item.color} rounded-full transition-all duration-700`} style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            {[
              { label: 'Notes journal', value: statsWeek.notes,   color: 'text-amber-500', nav: 'journal' },
              { label: 'Cartes maît.', value: statsWeek.mastered, color: 'text-rose-500',  nav: 'dojo'    },
            ].map(s => (
              <button key={s.label} type="button" onClick={() => setActiveView(s.nav)}
                className="flex items-center gap-2 p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer text-left transition-colors">
                <span className={`text-xl font-black ${s.color}`}>{s.value}</span>
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wide">{s.label}</span>
              </button>
            ))}
          </div>
        </div>
      ),
    },

    inbox: {
      title: 'Boîte à Pensées', icon: Archive,
      iconColor: 'bg-purple-50 dark:bg-purple-900/20 text-purple-500 dark:text-purple-400',
      action: <span className="text-[9px] font-black bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 px-2 py-0.5 rounded-md">{inboxItems.length}</span>,
      content: (
        <>
          <form onSubmit={addInboxItem} className="flex gap-2 mb-3">
            <input type="text" placeholder="Décharger le cerveau..."
              className="flex-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 focus:outline-none focus:border-purple-400 transition-all"
              value={brainDumpInput} onChange={e => setBrainDumpInput(e.target.value)} />
            <button type="submit" className="p-2 text-slate-400 hover:text-purple-600 hover:bg-purple-50 dark:hover:bg-purple-900/20 rounded-xl cursor-pointer transition-colors">
              <Plus size={15} strokeWidth={3} />
            </button>
          </form>
          {inboxItems.length > 0 && (
            <div className="max-h-36 overflow-y-auto space-y-1.5 mb-3">
              {inboxItems.map(item => (
                <div key={item.id} className="flex items-center gap-2 group bg-slate-50 dark:bg-slate-800/50 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800 hover:border-purple-200 dark:hover:border-purple-800/40 transition-all">
                  <button type="button" onClick={() => deleteInboxItem(item.id)}
                    className="w-3.5 h-3.5 border-2 border-slate-300 dark:border-slate-600 rounded-full group-hover:bg-rose-500 group-hover:border-rose-500 transition-colors shrink-0 flex items-center justify-center cursor-pointer">
                    <X size={8} className="text-white opacity-0 group-hover:opacity-100" strokeWidth={4} />
                  </button>
                  <span className="text-xs font-bold text-slate-600 dark:text-slate-300 flex-1 leading-snug">{item.text}</span>
                  <button type="button" onClick={() => plantToGarden(item)} title="Jardin"
                    className="p-1 text-slate-300 dark:text-slate-600 hover:text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/20 rounded-lg opacity-0 group-hover:opacity-100 transition-all cursor-pointer">
                    <Sprout size={12} strokeWidth={2.5} />
                  </button>
                </div>
              ))}
            </div>
          )}
          <button type="button" onClick={archiveDay}
            className="w-full py-2.5 bg-slate-900 dark:bg-slate-800 text-white rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-slate-800 dark:hover:bg-slate-700 transition-all active:scale-95 cursor-pointer">
            <CheckCircle2 size={12} strokeWidth={2.5} /> Clôturer la journée
          </button>
        </>
      ),
    },

    lab: {
      title: 'Reprogrammation', icon: FlaskConical,
      iconColor: 'bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400',
      action: (
        <button type="button" onClick={e => { e.stopPropagation(); setActiveView('lab'); }}
          className="text-[9px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 hover:text-purple-600 dark:hover:text-purple-400 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 rounded-xl cursor-pointer transition-colors">
          Lab →
        </button>
      ),
      content: activeBelief ? (
        <div className="space-y-3">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Ancien schéma</p>
            <p className="text-sm text-slate-500 dark:text-slate-400 line-through opacity-70">{activeBelief.limiting}</p>
          </div>
          <div className="flex justify-center">
            <div className="bg-white dark:bg-slate-900 p-1 rounded-full shadow-sm border border-slate-100 dark:border-slate-800">
              <BrainCircuit size={13} className="text-purple-500 dark:text-purple-400" />
            </div>
          </div>
          <div className="p-3 rounded-xl bg-purple-50 dark:bg-purple-900/10 border border-purple-200 dark:border-purple-800/50">
            <p className="text-[9px] font-black text-purple-400 uppercase tracking-widest mb-1">Nouveau paradigme</p>
            <p className="text-sm font-black text-purple-900 dark:text-purple-300 leading-snug">{activeBelief.empowering}</p>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-3 py-3">
          <BrainCircuit size={20} className="text-purple-300 dark:text-purple-700 shrink-0" />
          <div>
            <p className="text-xs font-bold text-slate-400 dark:text-slate-500">Aucune croyance en cours</p>
            <button type="button" onClick={() => setActiveView('lab')} className="text-xs font-bold text-purple-500 hover:text-purple-700 cursor-pointer">Ajouter →</button>
          </div>
        </div>
      ),
    },

    journal: {
      title: 'Dernière entrée', icon: PenTool,
      iconColor: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400',
      action: (
        <button type="button" onClick={e => { e.stopPropagation(); setActiveView('journal'); }}
          className="text-[9px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 rounded-xl cursor-pointer transition-colors">
          Ouvrir →
        </button>
      ),
      content: lastJournal ? (
        <button type="button" onClick={() => setActiveView('journal')}
          className="w-full text-left p-3 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer group transition-colors">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">{lastJournal.date}</span>
            <span className="text-lg group-hover:scale-110 transition-transform">{lastJournal.mood}</span>
          </div>
          <p className="text-sm font-black text-slate-800 dark:text-slate-200 mb-1">{lastJournal.title}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-3 leading-relaxed">{cleanMarkdown(lastJournal.content)}</p>
        </button>
      ) : (
        <div className="flex items-center gap-2 py-3 text-slate-400 dark:text-slate-500">
          <PenTool size={15} strokeWidth={1.5} />
          <span className="text-xs font-bold">Journal vide — écris ta première entrée</span>
        </div>
      ),
    },

    timer: {
      title: 'Pomodoro', icon: Zap,
      iconColor: 'bg-amber-50 dark:bg-amber-900/20 text-amber-500 dark:text-amber-400',
      defaultOpen: false,
      content: (
        <div className="bg-slate-900 dark:bg-slate-950 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className={`font-mono text-3xl font-black ${isTimerRunning ? 'text-amber-400' : 'text-white'}`}>{formatTime(timeLeft)}</span>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => { setIsTimerRunning(false); setTimeLeft(25 * 60); }}
                className="p-2 text-slate-500 hover:text-slate-300 cursor-pointer transition-colors"><RotateCcw size={14} strokeWidth={2.5} /></button>
              <button type="button" onClick={() => setIsTimerRunning(v => !v)}
                className={`w-11 h-11 rounded-xl flex items-center justify-center shadow-lg active:scale-95 cursor-pointer transition-colors ${isTimerRunning ? 'bg-amber-500 text-slate-900 hover:bg-amber-400' : 'bg-purple-600 text-white hover:bg-purple-500'}`}>
                {isTimerRunning ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" className="ml-0.5" />}
              </button>
            </div>
          </div>
          {deepWorkSeconds > 0 && (
            <p className="text-[10px] text-slate-500 font-bold">Aujourd'hui : <span className="text-white">{formatDeepWork(deepWorkSeconds)}</span></p>
          )}
        </div>
      ),
    },
  };

  // ── Rendu d'une colonne ───────────────────────────────────────────────────
  const renderCol = (col) => {
    const ids = layout[col].filter(id => visible[id] !== false);
    return (
      <div className="flex flex-col gap-4">
        {ids.map(id => {
          const def = BLOCK_DEFS[id];
          if (!def) return null;
          return (
            <DraggableBlock
              key={id} id={id}
              title={def.title} icon={def.icon}
              iconColor={def.iconColor}
              defaultOpen={def.defaultOpen ?? true}
              action={def.action}
              onDragStart={handleDragStart}
              onDragOver={handleDragOver}
              onDragEnd={handleDragEnd}
              onDrop={handleDrop}
              isDragging={dragging === id}
              isDragOver={dragOverId === id}
            >
              {def.content}
            </DraggableBlock>
          );
        })}
        {dragging && !ids.includes(dragging) && (
          <DropZone
            col={col}
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            isOver={dragOverId === `${col}__empty`}
          />
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-4 pb-16">

      {/* ══ LIGNE 1 : KPI + HUMEUR/AUDIO ══ */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 grid grid-cols-2 md:grid-cols-4 gap-3">

          {/* DOJO */}
          <button type="button" onClick={() => setActiveView('dojo')}
            className={`flex items-center gap-3 p-4 rounded-2xl border transition-all cursor-pointer active:scale-95 hover:-translate-y-0.5 text-left ${
              cardsToReview > 0
                ? 'bg-rose-50 dark:bg-rose-900/20 border-rose-200 dark:border-rose-800/50 hover:shadow-md hover:shadow-rose-500/10'
                : 'bg-white dark:bg-slate-900 border-slate-200/60 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
            }`}>
            <div className={`p-2 rounded-xl shrink-0 ${cardsToReview > 0 ? 'bg-rose-500 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-300'}`}>
              <Target size={15} strokeWidth={2.5} />
            </div>
            <div className="min-w-0">
              <p className="text-[8px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500">Dojo</p>
              <p className={`text-sm font-black truncate ${cardsToReview > 0 ? 'text-rose-700 dark:text-rose-400' : 'text-slate-700 dark:text-slate-200'}`}>
                {cardsToReview > 0 ? `${cardsToReview} cartes` : '✓ À jour'}
              </p>
            </div>
          </button>

          {/* JARDIN */}
          <button type="button" onClick={() => setActiveView('garden')}
            className="flex items-center gap-3 p-4 bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 rounded-2xl hover:border-emerald-200 dark:hover:border-emerald-800/50 hover:-translate-y-0.5 transition-all cursor-pointer active:scale-95 text-left">
            <div className="p-2 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-500 dark:text-emerald-400 rounded-xl shrink-0">
              <TreePine size={15} strokeWidth={2.5} />
            </div>
            <div className="min-w-0">
              <p className="text-[8px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500">Jardin</p>
              <p className="text-sm font-black text-slate-700 dark:text-slate-200">{gardenCount} notes</p>
              {recentGarden[0] && <p className="text-[9px] text-slate-400 truncate">{recentGarden[0].title}</p>}
            </div>
          </button>

          {/* MATRICE */}
          <button type="button" onClick={() => setActiveView('library')}
            className="flex items-center gap-3 p-4 bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 rounded-2xl hover:border-blue-200 dark:hover:border-blue-800/50 hover:-translate-y-0.5 transition-all cursor-pointer active:scale-95 text-left">
            <div className="p-2 bg-blue-50 dark:bg-blue-900/20 text-blue-500 dark:text-blue-400 rounded-xl shrink-0">
              <BookOpen size={15} strokeWidth={2.5} />
            </div>
            <div>
              <p className="text-[8px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500">Matrice</p>
              <p className="text-sm font-black text-slate-700 dark:text-slate-200">{libraryCount > 0 ? `${libraryCount} livres` : 'Vide'}</p>
            </div>
          </button>

          {/* FOCUS */}
          <button type="button" onClick={() => setIsTimerRunning(v => !v)}
            className={`flex items-center gap-3 p-4 rounded-2xl border transition-all cursor-pointer active:scale-95 hover:-translate-y-0.5 text-left ${
              isTimerRunning
                ? 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800/40'
                : 'bg-white dark:bg-slate-900 border-slate-200/60 dark:border-slate-800 hover:border-amber-200 dark:hover:border-amber-800/40'
            }`}>
            <div className={`p-2 rounded-xl shrink-0 ${isTimerRunning ? 'bg-amber-400/20 text-amber-500' : 'bg-amber-50 dark:bg-amber-900/20 text-amber-500 dark:text-amber-400'}`}>
              {isTimerRunning ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" className="ml-0.5" />}
            </div>
            <div>
              <p className="text-[8px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500">Focus</p>
              <p className={`text-sm font-black font-mono ${isTimerRunning ? 'text-amber-600 dark:text-amber-400' : 'text-slate-700 dark:text-slate-200'}`}>{formatTime(timeLeft)}</p>
              {deepWorkSeconds > 0 && <p className="text-[9px] text-slate-400">{formatDeepWork(deepWorkSeconds)}</p>}
            </div>
          </button>
        </div>

        {/* Humeur + Audio */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 rounded-2xl p-4 flex flex-col gap-4">
          <div>
            <p className="text-[8px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-2">Énergie</p>
            <div className="flex justify-between bg-slate-50 dark:bg-slate-950 p-1.5 rounded-xl border border-slate-100 dark:border-slate-800">
              {['😁','😐','😫','😴'].map(emoji => (
                <button key={emoji} type="button" onClick={() => setMood(emoji)}
                  className={`text-lg transition-all p-1.5 rounded-lg cursor-pointer ${mood === emoji ? 'scale-110 bg-white dark:bg-slate-800 shadow-sm' : 'opacity-40 grayscale hover:grayscale-0 hover:opacity-100'}`}>
                  {emoji}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="text-[8px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-2">Focus Audio</p>
            <div className="flex justify-between gap-2 bg-slate-50 dark:bg-slate-950 p-1.5 rounded-xl border border-slate-100 dark:border-slate-800">
              {[['rain', CloudRain, 'bg-blue-50 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-800'],
                ['cafe', Coffee,   'bg-amber-50 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400 border border-amber-100 dark:border-amber-800'],
                ['waves', Waves,   'bg-teal-50 dark:bg-teal-900/40 text-teal-600 dark:text-teal-400 border border-teal-100 dark:border-teal-800'],
              ].map(([key, Icon, activeClass]) => (
                <button key={key} type="button" onClick={() => toggleSound(key)}
                  className={`flex-1 flex justify-center p-2 rounded-lg transition-all cursor-pointer ${activeSound === key ? activeClass : 'text-slate-400 hover:bg-white dark:hover:bg-slate-800'}`}>
                  <Icon size={15} strokeWidth={2.5} />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ══ PROCHAIN CHAPITRE (fixe) ══ */}
      {nextChapterInfo && (
        <div className="flex items-center gap-4 p-4 bg-purple-50 dark:bg-purple-900/10 border border-purple-100 dark:border-purple-800/30 rounded-2xl">
          <div className="flex-1 min-w-0">
            <p className="text-[8px] font-black uppercase tracking-widest text-purple-500 dark:text-purple-400 mb-0.5">Prochain</p>
            <p className="text-sm font-black text-slate-700 dark:text-slate-200 truncate">{nextChapterInfo.chapterTitle}</p>
            <p className="text-[9px] text-slate-400 truncate">{nextChapterInfo.trainingTitle}</p>
          </div>
          {nextChapterInfo.url ? (
            <a href={nextChapterInfo.url} target="_blank" rel="noopener noreferrer"
              className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-colors shrink-0 cursor-pointer">
              Continuer
            </a>
          ) : (
            <button type="button" onClick={() => setActiveView('library')}
              className="px-4 py-2 bg-slate-900 dark:bg-slate-800 hover:bg-purple-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-colors shrink-0 cursor-pointer">
              Voir
            </button>
          )}
        </div>
      )}

      {/* ══ GRILLE DRAGGABLE ══ */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {renderCol('left')}
        {renderCol('right')}
      </div>

      {JSON.stringify(layout) === JSON.stringify(DEFAULT_LAYOUT) && !dragging && (
        <p className="text-center text-[9px] text-slate-200 dark:text-slate-700 font-bold uppercase tracking-widest">
          <GripVertical size={10} className="inline mr-1" /> Glisser les blocs pour réorganiser
        </p>
      )}
    </div>
  );
};

export default MentalDashboard;
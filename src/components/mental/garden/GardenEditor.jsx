import React, { useRef, useState, useEffect, useMemo, useCallback } from 'react';
import {
  ArrowLeft, Save, Trash2, X, Check,
  Tag, Link2, ExternalLink, Network,
  Sprout, Cloud, CheckCircle2,
} from 'lucide-react';
// FIX : renderLinkedContentDark locale supprimée — renderLinkedContent unifié utilisé avec darkMode=true
import { STATUS_CONFIG, getStatusConf, getStatusIcon, renderLinkedContent } from './gardenUtils';

// ─── HOOK : autosave debounce ────────────────────────────────────────────────
const DRAFT_KEY = 'garden_draft';

const useAutosave = (currentNote, delay = 1000) => {
  const [saveState, setSaveState] = useState('idle');
  const timerRef = useRef(null);

  useEffect(() => {
    if (!currentNote.title && !currentNote.content) return;
    setSaveState('saving');
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify({ ...currentNote, savedAt: Date.now() }));
        setSaveState('saved');
        setTimeout(() => setSaveState('idle'), 2500);
      } catch { setSaveState('idle'); }
    }, delay);
    return () => clearTimeout(timerRef.current);
  }, [currentNote.title, currentNote.content, currentNote.tags, currentNote.status]);

  const clearDraft = useCallback(() => localStorage.removeItem(DRAFT_KEY), []);
  return { saveState, clearDraft };
};

// ─── HOOK : position dynamique dropdown [[...]] ──────────────────────────────
const useDropdownPosition = (textareaRef, mentionState) => {
  const [pos, setPos] = useState({ top: 0, left: 0 });

  useEffect(() => {
    if (!mentionState.isOpen || !textareaRef.current) return;
    const ta    = textareaRef.current;
    const rect  = ta.getBoundingClientRect();
    const style = window.getComputedStyle(ta);
    const lh    = parseInt(style.lineHeight) || 22;

    const mirror = document.createElement('div');
    mirror.style.cssText = [
      'position:absolute', 'visibility:hidden', 'white-space:pre-wrap',
      'word-wrap:break-word', 'overflow:hidden',
      `width:${rect.width}px`, `font:${style.font}`,
      `padding:${style.padding}`, `border:${style.border}`,
      `line-height:${style.lineHeight}`,
    ].join(';');
    mirror.textContent = ta.value.slice(0, mentionState.startIndex);
    const caret = document.createElement('span');
    caret.textContent = '|';
    mirror.appendChild(caret);
    document.body.appendChild(mirror);
    const caretRect  = caret.getBoundingClientRect();
    document.body.removeChild(mirror);

    const parent     = ta.parentElement;
    const parentRect = parent.getBoundingClientRect();
    setPos({
      top:  Math.min(caretRect.top - parentRect.top + lh - ta.scrollTop, parent.offsetHeight - 290),
      left: Math.max(0, Math.min(caretRect.left - parentRect.left, parent.offsetWidth - 328)),
    });
  }, [mentionState.isOpen, mentionState.startIndex]);

  return pos;
};

// ─── COMPOSANT ───────────────────────────────────────────────────────────────
const GardenEditor = ({
  currentNote,    setCurrentNote,
  saveNote,       deleteNote,
  gardenNotes,
  mentionState,   setMentionState,
  textareaRef,
  insertLink,     handleContentChange,
  onNavigateTitle,
  confirmDelete,  setConfirmDelete,
}) => {
  const confirmBtnRef = useRef(null);
  const { saveState, clearDraft } = useAutosave(currentNote);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        if (currentNote.title.trim()) { clearDraft(); saveNote(); }
        return;
      }
      if (e.key === 'Escape') {
        if (mentionState.isOpen) setMentionState({ isOpen: false, search: '', startIndex: -1 });
        else if (confirmDelete)  setConfirmDelete(false);
        else                     { clearDraft(); saveNote(); }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [currentNote.title, mentionState.isOpen, confirmDelete]);

  useEffect(() => {
    if (confirmDelete && confirmBtnRef.current) confirmBtnRef.current.focus();
  }, [confirmDelete]);

  // FIX : utilise renderLinkedContent unifié avec darkMode=true — renderLinkedContentDark supprimée
  const linkedPreviewDark = useMemo(
    () => renderLinkedContent(currentNote.content, gardenNotes, onNavigateTitle, true),
    [currentNote.content, gardenNotes]
  );

  const backlinks = useMemo(
    () => gardenNotes.filter(n =>
      n.id !== currentNote.id &&
      (n.content || '').includes(`[[${currentNote.title}]]`)
    ),
    [gardenNotes, currentNote.id, currentNote.title]
  );

  const suggestions = useMemo(() =>
    mentionState.isOpen
      ? gardenNotes
          .filter(n => n.id !== currentNote.id &&
            n.title.toLowerCase().includes(mentionState.search.toLowerCase()))
          .slice(0, 6)
      : [],
    [mentionState.isOpen, mentionState.search, gardenNotes, currentNote.id]
  );

  const dropdownPos   = useDropdownPosition(textareaRef, mentionState);
  const tags          = (currentNote.tags || '').split(',').map(t => t.trim()).filter(Boolean);
  const isExisting    = gardenNotes.some(n => n.id === currentNote.id);
  const noSuggestions = mentionState.isOpen && mentionState.search.length > 0 && suggestions.length === 0;

  const handleSaveAndBack = () => { clearDraft(); saveNote(); };

  return (
    // FIX : dark mode ajouté sur le conteneur principal (manquait entièrement)
    <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] border border-slate-200/60 dark:border-slate-800 shadow-xl shadow-purple-900/5 overflow-hidden animate-in zoom-in-95 duration-300">

      {/* TOOLBAR */}
      {/* FIX : dark mode ajouté */}
      <div className="flex items-center justify-between p-4 md:p-6 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30">
        <button
          type="button"
          onClick={handleSaveAndBack}
          title="Retour (Échap)"
          className="flex items-center justify-center w-12 h-12 bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-700 hover:-translate-x-1 transition-all duration-300"
        >
          <ArrowLeft size={20} strokeWidth={2.5} />
        </button>

        <div className="flex items-center gap-3">
          <div className={`hidden sm:flex items-center gap-1.5 text-[10px] font-bold transition-all duration-500 ${
            saveState === 'saved'  ? 'text-emerald-500 opacity-100' :
            saveState === 'saving' ? 'text-slate-400 dark:text-slate-500 opacity-100' : 'opacity-0 pointer-events-none'
          }`}>
            {saveState === 'saved'
              ? <><CheckCircle2 size={12} /> Brouillon sauvegardé</>
              : <><Cloud size={12} className="animate-pulse" /> Sauvegarde...</>
            }
          </div>

          <div className="hidden md:flex bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm rounded-2xl p-1.5 gap-1">
            {Object.entries(STATUS_CONFIG).map(([key, { Icon, label }]) => {
              const isActive = currentNote.status === key;
              return (
                <button key={key} type="button" title={label}
                  onClick={() => setCurrentNote(prev => ({ ...prev, status: key }))}
                  className={`flex items-center justify-center w-10 h-10 rounded-xl transition-all duration-300 ${
                    isActive ? 'bg-slate-900 dark:bg-slate-600 text-white shadow-md scale-105' : 'text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-700 dark:hover:text-slate-200'
                  }`}
                >
                  <Icon size={18} strokeWidth={2.5} />
                </button>
              );
            })}
          </div>

          {isExisting && (
            confirmDelete ? (
              <div className="flex items-center gap-2 bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800/50 rounded-2xl p-1.5 animate-in fade-in zoom-in-95 duration-200">
                <span className="text-[10px] font-black uppercase tracking-widest text-rose-600 dark:text-rose-400 px-2">Déterrer ?</span>
                <button
                  ref={confirmBtnRef}
                  type="button"
                  onClick={() => { clearDraft(); deleteNote(currentNote.id); }}
                  className="w-9 h-9 flex items-center justify-center bg-rose-500 text-white rounded-xl shadow-sm hover:bg-rose-600 active:scale-95 transition-all focus:outline-none focus:ring-2 focus:ring-rose-400 focus:ring-offset-1"
                >
                  <Check size={16} strokeWidth={3} />
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="w-9 h-9 flex items-center justify-center bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-xl border border-rose-100 dark:border-rose-800/50 hover:bg-slate-50 dark:hover:bg-slate-700 active:scale-95 transition-all"
                >
                  <X size={16} strokeWidth={3} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="w-12 h-12 flex items-center justify-center bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm text-slate-400 dark:text-slate-500 hover:text-rose-500 dark:hover:text-rose-400 hover:border-rose-200 dark:hover:border-rose-800/50 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-2xl transition-all duration-300"
              >
                <Trash2 size={18} strokeWidth={2.5} />
              </button>
            )
          )}

          <button
            type="button"
            onClick={handleSaveAndBack}
            disabled={!currentNote.title.trim()}
            title="Sauvegarder (Ctrl+S)"
            className="flex items-center gap-2 px-6 h-12 bg-slate-900 dark:bg-slate-700 text-white text-xs uppercase tracking-widest font-black rounded-2xl hover:bg-purple-600 dark:hover:bg-purple-600 transition-colors shadow-md active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Save size={16} strokeWidth={2.5} />
            <span className="hidden sm:inline">Sauvegarder</span>
            <kbd className="hidden lg:inline text-[9px] opacity-40 ml-1 font-mono border border-white/20 px-1 rounded">⌘S</kbd>
          </button>
        </div>
      </div>

      {/* CORPS */}
      {/* FIX : dark mode ajouté */}
      <div className="p-6 md:p-10 space-y-8 bg-white dark:bg-slate-900">

        {/* Titre */}
        {/* FIX : dark mode ajouté */}
        <input
          type="text"
          placeholder="Titre de la note..."
          className="w-full text-3xl md:text-4xl font-black text-slate-900 dark:text-white bg-transparent outline-none border-b-2 border-slate-100 dark:border-slate-800 focus:border-purple-300 dark:focus:border-purple-500 pb-4 transition-colors placeholder:text-slate-200 dark:placeholder:text-slate-700"
          value={currentNote.title || ''}
          onChange={e => setCurrentNote(prev => ({ ...prev, title: e.target.value }))}
        />

        {/* Sélecteur statut MOBILE */}
        <div className="flex items-center gap-3 md:hidden flex-wrap">
          <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">Statut :</span>
          <div className="flex bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-1.5 gap-1">
            {Object.entries(STATUS_CONFIG).map(([key, { Icon, label }]) => {
              const isActive = currentNote.status === key;
              return (
                <button key={key} type="button" title={label}
                  onClick={() => setCurrentNote(prev => ({ ...prev, status: key }))}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all duration-300 ${
                    isActive ? 'bg-slate-900 dark:bg-slate-600 text-white shadow-md' : 'text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-700 dark:hover:text-slate-200'
                  }`}
                >
                  <Icon size={14} strokeWidth={2.5} /> {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Tags */}
        {/* FIX : dark mode ajouté */}
        <div className="flex items-center gap-3 flex-wrap bg-slate-50 dark:bg-slate-800/50 p-3 rounded-2xl border border-slate-100 dark:border-slate-700">
          <div className="w-8 h-8 rounded-xl bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 shadow-sm flex items-center justify-center shrink-0">
            <Tag size={14} className="text-slate-400 dark:text-slate-400" strokeWidth={2.5} />
          </div>
          <input
            type="text"
            placeholder="Tags (séparés par des virgules)..."
            className="flex-1 min-w-[180px] text-xs font-black uppercase tracking-widest text-purple-600 dark:text-purple-400 bg-transparent outline-none placeholder:text-slate-400 dark:placeholder:text-slate-500 placeholder:normal-case placeholder:tracking-normal placeholder:font-medium"
            value={currentNote.tags || ''}
            onChange={e => setCurrentNote(prev => ({ ...prev, tags: e.target.value }))}
          />
          <div className="flex flex-wrap gap-2">
            {tags.map(tag => (
              <span key={tag} className="text-[10px] font-black uppercase tracking-widest text-purple-700 dark:text-purple-400 bg-purple-100/50 dark:bg-purple-900/30 border border-purple-200 dark:border-purple-800/50 px-3 py-1.5 rounded-lg shadow-sm">
                #{tag}
              </span>
            ))}
          </div>
        </div>

        {/* Textarea + dropdown */}
        <div className="relative group">
          <textarea
            ref={textareaRef}
            placeholder={"Semez vos pensées ici...\n\nAstuce : Tapez [[ pour lier cette note à une autre note existante."}
            className="w-full min-h-[400px] p-6 bg-slate-50/50 dark:bg-slate-800/30 border-2 border-transparent group-hover:border-slate-100 dark:group-hover:border-slate-700 rounded-[2rem] text-base text-slate-700 dark:text-slate-200 leading-loose focus:bg-white dark:focus:bg-slate-800 focus:border-purple-300 dark:focus:border-purple-600 focus:shadow-lg focus:shadow-purple-900/5 outline-none transition-all duration-300 resize-y font-medium"
            value={currentNote.content || ''}
            onChange={handleContentChange}
          />

          {mentionState.isOpen && (suggestions.length > 0 || noSuggestions) && (
            <div
              className="absolute z-30 bg-white dark:bg-slate-800 border border-purple-200 dark:border-purple-800/50 rounded-[1.5rem] shadow-2xl shadow-purple-900/10 overflow-hidden w-80 animate-in zoom-in-95 fade-in duration-150"
              style={{ top: dropdownPos.top, left: dropdownPos.left }}
            >
              <div className="px-4 py-3 bg-purple-50 dark:bg-purple-900/20 border-b border-purple-100 dark:border-purple-800/50 flex items-center gap-2">
                <Link2 size={14} className="text-purple-500 dark:text-purple-400" strokeWidth={2.5} />
                <p className="text-[10px] font-black text-purple-600 dark:text-purple-400 uppercase tracking-widest">Connecter à...</p>
              </div>
              <div className="p-2 flex flex-col gap-1">
                {suggestions.map(note => (
                  <button key={note.id} type="button"
                    onMouseDown={(e) => { e.preventDefault(); insertLink(note.title); }}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors text-left group/btn"
                  >
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border transition-transform group-hover/btn:scale-110 ${getStatusConf(note.status).style}`}>
                      {getStatusIcon(note.status)}
                    </div>
                    <span className="text-xs font-black text-slate-700 dark:text-slate-200 truncate">{note.title}</span>
                  </button>
                ))}
                {noSuggestions && (
                  <button type="button"
                    onMouseDown={(e) => { e.preventDefault(); insertLink(mentionState.search); }}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-purple-50 dark:hover:bg-purple-900/20 transition-colors text-left border border-dashed border-purple-200 dark:border-purple-800/50 mt-1 group/create"
                  >
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-purple-50 dark:bg-purple-900/30 border border-purple-200 dark:border-purple-800/50 text-purple-400 group-hover/create:scale-110 transition-transform">
                      <Sprout size={14} />
                    </div>
                    <div>
                      <p className="text-xs font-black text-purple-700 dark:text-purple-400">Créer «{mentionState.search}»</p>
                      <p className="text-[10px] text-slate-400 dark:text-slate-500 font-medium">Lien vers une note inexistante</p>
                    </div>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Preview dark */}
        {currentNote.content && (
          <div className="bg-slate-900 dark:bg-slate-950 rounded-[2rem] p-6 md:p-8 shadow-xl border border-slate-800">
            <p className="text-[10px] font-black text-purple-400 uppercase tracking-widest mb-4 flex items-center gap-2">
              <Network size={14} /> Aperçu des connexions
            </p>
            <div className="text-sm font-medium text-slate-300 leading-loose whitespace-pre-wrap">
              {linkedPreviewDark}
            </div>
          </div>
        )}

        {/* Backlinks */}
        {backlinks.length > 0 && (
          <div className="pt-4">
            <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-4 flex items-center gap-2">
              <ExternalLink size={14} className="text-slate-300 dark:text-slate-600" strokeWidth={2.5} />
              Référencé dans {backlinks.length} note{backlinks.length > 1 ? 's' : ''}
            </p>
            <div className="flex flex-wrap gap-3">
              {backlinks.map(bl => (
                <button key={bl.id} type="button"
                  onClick={() => { clearDraft(); saveNote(); setTimeout(() => onNavigateTitle(bl.title), 50); }}
                  className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm px-4 py-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 hover:-translate-y-0.5 hover:shadow-md transition-all duration-300"
                >
                  <div className={`w-2 h-2 rounded-full shrink-0 ${getStatusConf(bl.status).dot}`} />
                  {bl.title}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default GardenEditor;
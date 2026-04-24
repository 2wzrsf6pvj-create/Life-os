import React, { useState } from 'react';
import {
  BookOpen, Video, FileText, GraduationCap, Dumbbell,
  Link as LinkIcon, X, ChevronDown, ExternalLink, Plus,
  BrainCircuit, Check,
} from 'lucide-react';
import { createFlashcardFromKnowledge } from '../../lib/dojoBridge';

// Palette par type de ressource (stable, pas dépendante du module appelant)
const RESOURCE_TYPES = {
  book:     { label: 'Livre',      Icon: BookOpen,      bg: 'bg-amber-100  dark:bg-amber-900/30',  text: 'text-amber-700  dark:text-amber-400',  border: 'border-amber-200  dark:border-amber-800/50'  },
  video:    { label: 'Vidéo',      Icon: Video,         bg: 'bg-red-100    dark:bg-red-900/30',    text: 'text-red-700    dark:text-red-400',    border: 'border-red-200    dark:border-red-800/50'    },
  article:  { label: 'Article',    Icon: FileText,      bg: 'bg-purple-100 dark:bg-purple-900/30', text: 'text-purple-700 dark:text-purple-400', border: 'border-purple-200 dark:border-purple-800/50' },
  course:   { label: 'Formation',  Icon: GraduationCap, bg: 'bg-indigo-100 dark:bg-indigo-900/30', text: 'text-indigo-700 dark:text-indigo-400', border: 'border-indigo-200 dark:border-indigo-800/50' },
  practice: { label: 'Pratique',   Icon: Dumbbell,      bg: 'bg-emerald-100 dark:bg-emerald-900/30', text: 'text-emerald-700 dark:text-emerald-400', border: 'border-emerald-200 dark:border-emerald-800/50' },
};
const TYPE_KEYS = Object.keys(RESOURCE_TYPES);

// Accent dépendant du module appelant (affecte le chip/button/focus du form)
const ACCENTS = {
  purple: {
    hoverText: 'hover:text-purple-500 dark:hover:text-purple-400',
    formBorder: 'focus:border-purple-400',
    bg: 'bg-purple-600', hover: 'hover:bg-purple-700',
    fcBg: 'bg-purple-50 border-purple-200 dark:bg-purple-900/30 dark:border-purple-800',
    fcInputBorder: 'border-purple-200 dark:border-purple-700 focus:border-purple-400',
    fcIconBtn: 'text-purple-500 hover:bg-purple-100 dark:hover:bg-purple-900/50',
  },
  blue: {
    hoverText: 'hover:text-blue-500 dark:hover:text-blue-400',
    formBorder: 'focus:border-blue-400',
    bg: 'bg-blue-600', hover: 'hover:bg-blue-700',
    fcBg: 'bg-blue-50 border-blue-200 dark:bg-blue-900/30 dark:border-blue-800',
    fcInputBorder: 'border-blue-200 dark:border-blue-700 focus:border-blue-400',
    fcIconBtn: 'text-blue-500 hover:bg-blue-100 dark:hover:bg-blue-900/50',
  },
  indigo: {
    hoverText: 'hover:text-indigo-500 dark:hover:text-indigo-400',
    formBorder: 'focus:border-indigo-400',
    bg: 'bg-indigo-600', hover: 'hover:bg-indigo-700',
    fcBg: 'bg-indigo-50 border-indigo-200 dark:bg-indigo-900/30 dark:border-indigo-800',
    fcInputBorder: 'border-indigo-200 dark:border-indigo-700 focus:border-indigo-400',
    fcIconBtn: 'text-indigo-500 hover:bg-indigo-100 dark:hover:bg-indigo-900/50',
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// Sous-formulaire : création de flashcard depuis une ressource (pont Dojo)
// ─────────────────────────────────────────────────────────────────────────────
const FlashcardForm = ({ resourceTitle, acc, fcQuestion, setFcQuestion, fcAnswer, setFcAnswer, onCreate, onCancel, success, compact = false }) => {
  if (success) {
    return (
      <div className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5 bg-emerald-100/50 dark:bg-emerald-900/20 px-2 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-800/50">
        <Check size={12} strokeWidth={3} /> Flashcard envoyée au Dojo !
      </div>
    );
  }
  return (
    <div className={`space-y-1.5 ${compact ? 'pt-0.5' : ''}`}>
      <input
        type="text" autoFocus placeholder="Question (ex: Que signifie XYZ ?)"
        value={fcQuestion} onChange={e => setFcQuestion(e.target.value)}
        onClick={e => e.stopPropagation()}
        className={`w-full text-[10px] px-2 py-1.5 rounded-md border bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:outline-none ${acc.fcInputBorder}`}
      />
      <input
        type="text" placeholder="Réponse"
        value={fcAnswer} onChange={e => setFcAnswer(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter') onCreate(resourceTitle); }}
        onClick={e => e.stopPropagation()}
        className={`w-full text-[10px] px-2 py-1.5 rounded-md border bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:outline-none ${acc.fcInputBorder}`}
      />
      <div className="flex gap-2 pt-0.5">
        <button type="button" onClick={(e) => { e.stopPropagation(); onCreate(resourceTitle); }}
          disabled={!fcQuestion.trim() || !fcAnswer.trim()}
          className={`text-[9px] font-bold ${acc.bg} ${acc.hover} text-white px-2 py-1.5 rounded disabled:opacity-40 transition-colors flex-1`}>
          Envoyer au Dojo
        </button>
        <button type="button" onClick={(e) => { e.stopPropagation(); onCancel(); }}
          className="text-[9px] font-bold text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-1.5 rounded transition-colors">
          Annuler
        </button>
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Formulaire d'ajout de ressource (compact)
// ─────────────────────────────────────────────────────────────────────────────
const AddResourceForm = ({ draftType, setDraftType, draftTitle, setDraftTitle, draftUrl, setDraftUrl, onSubmit, onCancel, acc }) => (
  <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-2 space-y-1.5 animate-in fade-in slide-in-from-top-1 duration-150">
    <div className="flex flex-wrap gap-1">
      {TYPE_KEYS.map(key => {
        const t = RESOURCE_TYPES[key];
        const { Icon } = t;
        return (
          <button
            key={key} type="button"
            onClick={(e) => { e.stopPropagation(); setDraftType(key); }}
            className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wide border transition-all ${
              draftType === key
                ? `${t.bg} ${t.text} ${t.border}`
                : 'bg-slate-50 dark:bg-slate-700/50 text-slate-400 border-slate-200 dark:border-slate-600 hover:border-slate-300'
            }`}
          >
            <Icon size={8} /> {t.label}
          </button>
        );
      })}
    </div>
    <input
      type="text" autoFocus value={draftTitle}
      onChange={e => setDraftTitle(e.target.value)}
      onClick={e => e.stopPropagation()}
      onKeyDown={e => {
        e.stopPropagation();
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); onSubmit(); }
        if (e.key === 'Escape') onCancel();
      }}
      placeholder="Titre…"
      className={`w-full px-2 py-1 text-[10px] bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded outline-none ${acc.formBorder} text-slate-800 dark:text-white placeholder:text-slate-400`}
    />
    <input
      type="url" value={draftUrl}
      onChange={e => setDraftUrl(e.target.value)}
      onClick={e => e.stopPropagation()}
      onKeyDown={e => e.stopPropagation()}
      placeholder="Lien (optionnel)"
      className={`w-full px-2 py-1 text-[10px] bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded outline-none ${acc.formBorder} text-slate-800 dark:text-white placeholder:text-slate-400`}
    />
    <div className="flex gap-1">
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); onSubmit(); }}
        disabled={!draftTitle.trim()}
        className={`flex-1 py-1 text-white rounded text-[9px] font-black uppercase tracking-wide transition-colors disabled:opacity-40 ${acc.bg} ${acc.hover}`}
      >
        Ajouter
      </button>
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); onCancel(); }}
        className="px-2 py-1 bg-slate-100 dark:bg-slate-700 text-slate-500 rounded text-[9px] font-black uppercase tracking-wide hover:bg-slate-200"
      >
        Annuler
      </button>
    </div>
  </div>
);

// ─────────────────────────────────────────────────────────────────────────────
const ResourcesList = ({ resources = [], onAdd, onRemove, mode = 'edit', maxResources, accent = 'purple', flashcardContext }) => {
  const [open,      setOpen]      = useState(false);
  const [adding,    setAdding]    = useState(false);
  const [draftType, setDraftType] = useState('book');
  const [draftTitle, setDraftTitle] = useState('');
  const [draftUrl,  setDraftUrl]  = useState('');

  // État du pont Dojo
  const [activeCardGen, setActiveCardGen] = useState(null);
  const [fcQuestion, setFcQuestion] = useState('');
  const [fcAnswer, setFcAnswer] = useState('');
  const [fcSuccess, setFcSuccess] = useState(false);

  const acc = ACCENTS[accent] ?? ACCENTS.purple;

  const handleAdd = () => {
    if (!draftTitle.trim()) return;
    onAdd({ type: draftType, title: draftTitle.trim(), url: draftUrl.trim() });
    setDraftTitle(''); setDraftUrl(''); setAdding(false);
  };

  const cancelAdd = () => { setAdding(false); setDraftTitle(''); setDraftUrl(''); };

  const handleCreateFlashcard = (resourceTitle) => {
    if (!fcQuestion.trim() || !fcAnswer.trim()) return;
    try {
      const existing = JSON.parse(window.localStorage.getItem('mental_flashcards')) || [];
      const newCard = createFlashcardFromKnowledge({
        front: fcQuestion,
        back: fcAnswer,
        domainId: flashcardContext?.domainId,
        chapterId: flashcardContext?.chapterId,
        domainTitle: flashcardContext?.domainTitle ?? resourceTitle,
        chapterLabel: flashcardContext?.chapterLabel ?? resourceTitle,
      });
      window.localStorage.setItem('mental_flashcards', JSON.stringify([newCard, ...existing]));
      setFcSuccess(true);
      setTimeout(() => {
        setFcSuccess(false); setActiveCardGen(null);
        setFcQuestion(''); setFcAnswer('');
      }, 1800);
    } catch (e) {
      console.error('Création flashcard échouée', e);
    }
  };

  const cancelFlashcard = () => {
    setActiveCardGen(null); setFcQuestion(''); setFcAnswer('');
  };

  // ── MODE COMPACT ─────────────────────────────────────────────────────────
  if (mode === 'compact') {
    const atLimitCompact = resources.length >= (maxResources ?? 8);
    const hasResources = resources.length > 0;

    // Empty state : pas de dropdown intermédiaire, clic direct → form
    if (!hasResources) {
      if (adding) {
        return (
          <div className="mt-1.5 ml-7">
            <AddResourceForm
              draftType={draftType} setDraftType={setDraftType}
              draftTitle={draftTitle} setDraftTitle={setDraftTitle}
              draftUrl={draftUrl} setDraftUrl={setDraftUrl}
              onSubmit={handleAdd} onCancel={cancelAdd}
              acc={acc}
            />
          </div>
        );
      }
      return (
        <div className="mt-1.5 ml-7">
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); setAdding(true); }}
            className={`flex items-center gap-1.5 text-[10px] text-slate-400 dark:text-slate-500 ${acc.hoverText} transition-colors`}
          >
            <Plus size={9} strokeWidth={2.5} />
            <span>Ajouter une ressource</span>
          </button>
        </div>
      );
    }

    // Avec ressources : dropdown classique
    return (
      <div className="mt-1.5 ml-7">
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); setOpen(v => !v); }}
          className={`flex items-center gap-1.5 text-[10px] text-slate-400 dark:text-slate-500 ${acc.hoverText} transition-colors`}
        >
          <BookOpen size={9} />
          <span>{resources.length} ressource{resources.length > 1 ? 's' : ''}</span>
          <ChevronDown size={9} strokeWidth={3} className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
        </button>

        {open && (
          <div className="mt-1.5 space-y-1 animate-in fade-in slide-in-from-top-1 duration-150">
            {resources.map(r => {
              const t = RESOURCE_TYPES[r.type] ?? RESOURCE_TYPES.practice;
              const { Icon } = t;
              const isGenerating = activeCardGen === r.id;

              return (
                <div key={r.id} className={`flex flex-col gap-1.5 px-2 py-1.5 rounded-lg border transition-colors ${
                  isGenerating ? acc.fcBg : `${t.bg} ${t.border}`
                }`}>
                  {/* Ligne principale */}
                  <div className="group/res-compact flex items-start gap-1.5">
                    <Icon size={10} className={`${t.text} shrink-0 mt-0.5`} />
                    <span className={`text-[10px] font-medium leading-tight ${t.text} flex-1`}>
                      {r.title}
                      {r.url && (
                        <a href={r.url} target="_blank" rel="noopener noreferrer"
                          onClick={e => e.stopPropagation()}
                          className="ml-1 inline-flex items-center opacity-60 hover:opacity-100 transition-opacity">
                          <LinkIcon size={8} />
                        </a>
                      )}
                    </span>

                    {/* Actions au hover — flashcard + supprimer */}
                    <div className="opacity-0 group-hover/res-compact:opacity-100 transition-opacity flex items-center gap-0.5 shrink-0">
                      {!isGenerating && (
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setActiveCardGen(r.id); }}
                          title="Créer une flashcard dans le Dojo"
                          className={`p-0.5 rounded transition-all ${acc.fcIconBtn}`}
                        >
                          <BrainCircuit size={11} />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); onRemove(r.id); }}
                        title="Supprimer"
                        className="p-0.5 rounded text-slate-400 hover:text-red-500 transition-all"
                      >
                        <X size={10} />
                      </button>
                    </div>
                  </div>

                  {/* Formulaire Flashcard (pont Dojo) */}
                  {isGenerating && (
                    <div className="pl-4 animate-in slide-in-from-top-2 duration-150">
                      <FlashcardForm
                        resourceTitle={r.title}
                        acc={acc}
                        fcQuestion={fcQuestion} setFcQuestion={setFcQuestion}
                        fcAnswer={fcAnswer} setFcAnswer={setFcAnswer}
                        onCreate={handleCreateFlashcard}
                        onCancel={cancelFlashcard}
                        success={fcSuccess}
                        compact
                      />
                    </div>
                  )}
                </div>
              );
            })}

            {/* Form d'ajout — inline sous la liste */}
            {adding ? (
              <AddResourceForm
                draftType={draftType} setDraftType={setDraftType}
                draftTitle={draftTitle} setDraftTitle={setDraftTitle}
                draftUrl={draftUrl} setDraftUrl={setDraftUrl}
                onSubmit={handleAdd} onCancel={cancelAdd}
                acc={acc}
              />
            ) : (
              !atLimitCompact && (
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); setAdding(true); }}
                  className={`flex items-center gap-1 text-[10px] text-slate-400 ${acc.hoverText} italic transition-colors pt-0.5`}
                >
                  <Plus size={9} strokeWidth={2.5} /> Ajouter une ressource
                </button>
              )
            )}
          </div>
        )}
      </div>
    );
  }

  // ── MODE EDIT (utilisé par GoalsCard de Discipline) ───────────────────────
  const atLimit = resources.length >= (maxResources ?? 8);

  return (
    <div className="mt-2.5 space-y-1.5">
      {resources.map(r => {
        const t = RESOURCE_TYPES[r.type] ?? RESOURCE_TYPES.practice;
        const { Icon } = t;
        const isGenerating = activeCardGen === r.id;

        return (
          <div key={r.id} className={`flex flex-col gap-2 px-2.5 py-2 rounded-xl border transition-colors group/res ${
              isGenerating ? acc.fcBg : `${t.bg} ${t.border}`
            }`}>
            <div className="flex items-start gap-2">
              <Icon size={11} className={`${t.text} shrink-0 mt-0.5`} />
              <div className="flex-1 min-w-0">
                <span className={`text-[11px] font-medium leading-snug ${t.text}`}>{r.title}</span>
                {r.url && (
                  <a href={r.url} target="_blank" rel="noopener noreferrer"
                    onClick={e => e.stopPropagation()}
                    className={`ml-1.5 flex items-center gap-0.5 inline-flex text-[10px] underline opacity-60 hover:opacity-100 transition-opacity ${t.text}`}>
                    Ouvrir <ExternalLink size={10} />
                  </a>
                )}
                <span className={`ml-1.5 text-[9px] uppercase tracking-wide opacity-50 ${t.text}`}>
                  {t.label}
                </span>
              </div>

              <div className="opacity-0 group-hover/res:opacity-100 transition-opacity flex items-center gap-1 shrink-0">
                {!isGenerating && (
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); setActiveCardGen(r.id); }}
                    title="Créer une Flashcard dans le Dojo"
                    className={`p-1 rounded transition-all ${acc.fcIconBtn}`}
                  >
                    <BrainCircuit size={13} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); onRemove(r.id); }}
                  title="Supprimer cette ressource"
                  className="p-1 rounded text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 transition-all"
                >
                  <X size={13} />
                </button>
              </div>
            </div>

            {isGenerating && (
              <div className="pl-5 pr-2 pb-1 animate-in slide-in-from-top-2 duration-200">
                <FlashcardForm
                  resourceTitle={r.title}
                  acc={acc}
                  fcQuestion={fcQuestion} setFcQuestion={setFcQuestion}
                  fcAnswer={fcAnswer} setFcAnswer={setFcAnswer}
                  onCreate={handleCreateFlashcard}
                  onCancel={cancelFlashcard}
                  success={fcSuccess}
                />
              </div>
            )}
          </div>
        );
      })}

      {adding ? (
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-3 space-y-2 animate-in fade-in slide-in-from-top-1 duration-150">
          <div className="flex flex-wrap gap-1">
            {TYPE_KEYS.map(key => {
              const t = RESOURCE_TYPES[key];
              const { Icon } = t;
              return (
                <button key={key} type="button" onClick={() => setDraftType(key)}
                  className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-black uppercase tracking-wide border transition-all ${
                    draftType === key
                      ? `${t.bg} ${t.text} ${t.border}`
                      : 'bg-slate-50 dark:bg-slate-700/50 text-slate-400 border-slate-200 dark:border-slate-600 hover:border-slate-300'
                  }`}>
                  <Icon size={9} /> {t.label}
                </button>
              );
            })}
          </div>
          <input
            type="text" autoFocus value={draftTitle} onChange={e => setDraftTitle(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleAdd(); }
              if (e.key === 'Escape') cancelAdd();
            }}
            placeholder="Titre ou description…"
            className={`w-full px-2.5 py-1.5 text-[11px] bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg outline-none ${acc.formBorder} text-slate-800 dark:text-white placeholder:text-slate-400 transition-colors`}
          />
          <input
            type="url" value={draftUrl} onChange={e => setDraftUrl(e.target.value)}
            placeholder="Lien (optionnel)"
            className={`w-full px-2.5 py-1.5 text-[11px] bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg outline-none ${acc.formBorder} text-slate-800 dark:text-white placeholder:text-slate-400 transition-colors`}
          />
          <div className="flex gap-2">
            <button type="button" onClick={handleAdd} disabled={!draftTitle.trim()}
              className={`flex-1 py-1.5 text-white rounded-lg text-[10px] font-black uppercase tracking-wide transition-colors disabled:opacity-40 ${acc.bg} ${acc.hover}`}>
              Ajouter
            </button>
            <button type="button" onClick={cancelAdd}
              className="px-3 py-1.5 bg-slate-100 dark:bg-slate-700 text-slate-500 rounded-lg text-[10px] font-black uppercase tracking-wide hover:bg-slate-200 transition-colors">
              Annuler
            </button>
          </div>
        </div>
      ) : (
        !atLimit && (
          <button type="button" onClick={(e) => { e.stopPropagation(); setAdding(true); }}
            className={`flex items-center gap-1 text-[10px] text-slate-400 italic transition-colors ${acc.hoverText}`}>
            <Plus size={10} strokeWidth={2.5} /> Ajouter une ressource
          </button>
        )
      )}
    </div>
  );
};

export default ResourcesList;

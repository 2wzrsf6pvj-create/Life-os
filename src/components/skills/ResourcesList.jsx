import React, { useState } from 'react';
import { BookOpen, Video, FileText, GraduationCap, Dumbbell, Link as LinkIcon, X, ChevronDown, ExternalLink, Plus, BrainCircuit, Check } from 'lucide-react';

// Configuration locale des types de ressources
const RESOURCE_TYPES = {
  book:     { label: 'Livre',      Icon: BookOpen,      bg: 'bg-amber-100  dark:bg-amber-900/30',  text: 'text-amber-700  dark:text-amber-400',  border: 'border-amber-200  dark:border-amber-800/50'  },
  video:    { label: 'Vidéo',      Icon: Video,         bg: 'bg-red-100    dark:bg-red-900/30',    text: 'text-red-700    dark:text-red-400',    border: 'border-red-200    dark:border-red-800/50'    },
  article:  { label: 'Article',    Icon: FileText,      bg: 'bg-purple-100 dark:bg-purple-900/30', text: 'text-purple-700 dark:text-purple-400', border: 'border-purple-200 dark:border-purple-800/50' },
  course:   { label: 'Formation',  Icon: GraduationCap, bg: 'bg-indigo-100 dark:bg-indigo-900/30', text: 'text-indigo-700 dark:text-indigo-400', border: 'border-indigo-200 dark:border-indigo-800/50' },
  practice: { label: 'Pratique',   Icon: Dumbbell,      bg: 'bg-emerald-100 dark:bg-emerald-900/30', text: 'text-emerald-700 dark:text-emerald-400', border: 'border-emerald-200 dark:border-emerald-800/50' },
};
const TYPE_KEYS = Object.keys(RESOURCE_TYPES);

const ResourcesList = ({ resources = [], onAdd, onRemove, mode = 'edit', maxResources }) => {
  const [open,      setOpen]      = useState(false);
  const [adding,    setAdding]    = useState(false);
  const [draftType, setDraftType] = useState('book');
  const [draftTitle, setDraftTitle] = useState('');
  const [draftUrl,  setDraftUrl]  = useState('');

  // --- ÉTATS DU PONT VERS LE DOJO ---
  const [activeCardGen, setActiveCardGen] = useState(null); // ID de la ressource en cours de conversion
  const [fcQuestion, setFcQuestion] = useState('');
  const [fcAnswer, setFcAnswer] = useState('');
  const [fcSuccess, setFcSuccess] = useState(false);

  const handleAdd = () => {
    if (!draftTitle.trim()) return;
    onAdd({ type: draftType, title: draftTitle.trim(), url: draftUrl.trim() });
    setDraftTitle(''); setDraftUrl(''); setAdding(false);
  };

  // --- FONCTION : CRÉER LA FLASHCARD ---
  const handleCreateFlashcard = (resourceTitle) => {
    if (!fcQuestion.trim() || !fcAnswer.trim()) return;

    try {
      // Récupérer les flashcards existantes (ou tableau vide)
      const existing = JSON.parse(window.localStorage.getItem('mental_flashcards')) || [];
      
      const newCard = {
        id: Date.now(),
        question: fcQuestion.trim(),
        answer: fcAnswer.trim(),
        source: resourceTitle, // On lie la source (nom du livre/vidéo)
        nextReview: Date.now(), // À réviser tout de suite/demain
        interval: 1, // Base pour la Spaced Repetition
        easeFactor: 2.5
      };

      // Sauvegarder
      window.localStorage.setItem('mental_flashcards', JSON.stringify([newCard, ...existing]));
      
      // Feedback visuel
      setFcSuccess(true);
      setTimeout(() => {
        setFcSuccess(false);
        setActiveCardGen(null);
        setFcQuestion('');
        setFcAnswer('');
      }, 2000);

    } catch (e) {
      console.error("Erreur lors de la création de la Flashcard", e);
    }
  };

  if (mode === 'compact') {
    if (resources.length === 0) return null;
    return (
      <div className="mt-1.5 ml-7">
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); setOpen(v => !v); }}
          className="flex items-center gap-1.5 text-[10px] text-slate-400 dark:text-slate-500 hover:text-purple-500 dark:hover:text-purple-400 transition-colors"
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
              return (
                <div key={r.id} className={`flex items-start gap-1.5 px-2 py-1.5 rounded-lg border ${t.bg} ${t.border}`}>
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
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  const atLimit = resources.length >= (maxResources ?? 8);

  return (
    <div className="mt-2.5 space-y-1.5">
      {/* Liste des ressources existantes */}
      {resources.map(r => {
        const t = RESOURCE_TYPES[r.type] ?? RESOURCE_TYPES.practice;
        const { Icon } = t;
        const isGenerating = activeCardGen === r.id;

        return (
          <div key={r.id} className={`flex flex-col gap-2 px-2.5 py-2 rounded-xl border transition-colors group/res ${
              isGenerating ? 'bg-purple-50 border-purple-200 dark:bg-purple-900/30 dark:border-purple-800' : `${t.bg} ${t.border}`
            }`}>
            
            {/* Ligne principale de la ressource */}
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

              {/* Actions au survol */}
              <div className="opacity-0 group-hover/res:opacity-100 transition-opacity flex items-center gap-1 shrink-0">
                {!isGenerating && (
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); setActiveCardGen(r.id); }}
                    title="Créer une Flashcard dans le Dojo"
                    className="p-1 rounded text-purple-500 hover:bg-purple-200 dark:hover:bg-purple-900/50 transition-all"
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

            {/* Formulaire de création de Flashcard (Pont vers Dojo) */}
            {isGenerating && (
              <div className="pl-5 pr-2 pb-1 animate-in slide-in-from-top-2 duration-200">
                {fcSuccess ? (
                  <div className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5 bg-emerald-100/50 dark:bg-emerald-900/20 px-2 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-800/50">
                    <Check size={12} strokeWidth={3} /> Flashcard envoyée au Dojo !
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <input
                      type="text" autoFocus placeholder="Question (ex: Que signifie SPA ?)"
                      value={fcQuestion} onChange={e => setFcQuestion(e.target.value)}
                      className="w-full text-[10px] px-2 py-1.5 rounded-md border border-purple-200 dark:border-purple-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-purple-400"
                    />
                    <input
                      type="text" placeholder="Réponse (ex: Single Page Application)"
                      value={fcAnswer} onChange={e => setFcAnswer(e.target.value)}
                      onKeyDown={e => { if (e.key === 'Enter') handleCreateFlashcard(r.title); }}
                      className="w-full text-[10px] px-2 py-1.5 rounded-md border border-purple-200 dark:border-purple-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-purple-400"
                    />
                    <div className="flex gap-2 pt-0.5">
                      <button type="button" onClick={() => handleCreateFlashcard(r.title)}
                        disabled={!fcQuestion.trim() || !fcAnswer.trim()}
                        className="text-[9px] font-bold bg-purple-600 hover:bg-purple-700 text-white px-2 py-1.5 rounded disabled:opacity-40 transition-colors flex-1">
                        Envoyer au Dojo
                      </button>
                      <button type="button" onClick={() => { setActiveCardGen(null); setFcQuestion(''); setFcAnswer(''); }}
                        className="text-[9px] font-bold text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-1.5 rounded transition-colors">
                        Annuler
                      </button>
                    </div>
                  </div>
                )}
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
                <button
                  key={key}
                  type="button"
                  onClick={() => setDraftType(key)}
                  className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-black uppercase tracking-wide border transition-all ${
                    draftType === key
                      ? `${t.bg} ${t.text} ${t.border}`
                      : 'bg-slate-50 dark:bg-slate-700/50 text-slate-400 border-slate-200 dark:border-slate-600 hover:border-slate-300'
                  }`}
                >
                  <Icon size={9} /> {t.label}
                </button>
              );
            })}
          </div>
          <input
            type="text" autoFocus value={draftTitle} onChange={e => setDraftTitle(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleAdd(); }
              if (e.key === 'Escape') { setAdding(false); setDraftTitle(''); setDraftUrl(''); }
            }}
            placeholder="Titre ou description…"
            className="w-full px-2.5 py-1.5 text-[11px] bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg outline-none focus:border-purple-400 dark:focus:border-purple-500 text-slate-800 dark:text-white placeholder:text-slate-400 transition-colors"
          />
          <input
            type="url" value={draftUrl} onChange={e => setDraftUrl(e.target.value)}
            placeholder="Lien (optionnel)"
            className="w-full px-2.5 py-1.5 text-[11px] bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg outline-none focus:border-purple-400 dark:focus:border-purple-500 text-slate-800 dark:text-white placeholder:text-slate-400 transition-colors"
          />
          <div className="flex gap-2">
            <button type="button" onClick={handleAdd} disabled={!draftTitle.trim()}
              className="flex-1 py-1.5 bg-purple-600 text-white rounded-lg text-[10px] font-black uppercase tracking-wide hover:bg-purple-700 disabled:opacity-40 transition-colors">
              Ajouter
            </button>
            <button type="button" onClick={() => { setAdding(false); setDraftTitle(''); setDraftUrl(''); }}
              className="px-3 py-1.5 bg-slate-100 dark:bg-slate-700 text-slate-500 rounded-lg text-[10px] font-black uppercase tracking-wide hover:bg-slate-200 transition-colors">
              Annuler
            </button>
          </div>
        </div>
      ) : (
        !atLimit && (
          <button type="button" onClick={(e) => { e.stopPropagation(); setAdding(true); }}
            className="flex items-center gap-1 text-[10px] text-slate-400 hover:text-purple-500 italic transition-colors">
            <Plus size={10} strokeWidth={2.5} /> Ajouter une ressource
          </button>
        )
      )}
    </div>
  );
};

export default ResourcesList;
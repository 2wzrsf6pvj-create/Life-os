import React, { useState, useEffect, useMemo } from 'react';
import { Check, Trash2, BrainCircuit, FileText, Zap, Flame, Target } from 'lucide-react';
import LinkedHabitsModal from '../shared/LinkedHabitsModal';
import CreateInDisciplineModal from '../shared/CreateInDisciplineModal';
import ResourcesList from '../shared/ResourcesList';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { CHAPTER_STATUS } from '../../lib/knowledgeEngine';
import { createFlashcardFromKnowledge } from '../../lib/dojoBridge';

// Pastille tri-state (ré-utilise le pattern des facettes)
const ChapterStatusIcon = ({ status }) => {
  if (status === CHAPTER_STATUS.MASTERED) {
    return (
      <div className="w-5 h-5 rounded-full bg-blue-500 border-2 border-blue-500 text-white shadow-[0_0_10px_rgba(59,130,246,0.4)] flex items-center justify-center">
        <Check size={12} strokeWidth={3} className="animate-in zoom-in duration-200" />
      </div>
    );
  }
  if (status === CHAPTER_STATUS.IN_PROGRESS) {
    return (
      <div className="w-5 h-5 rounded-full border-2 border-amber-400 bg-amber-50 dark:bg-amber-900/30 flex items-center justify-center">
        <div className="w-2 h-2 rounded-full bg-amber-400 animate-in zoom-in duration-200" />
      </div>
    );
  }
  return (
    <div className="w-5 h-5 rounded-full border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 group-hover/ch:border-blue-400" />
  );
};

const STATUS_LABEL = {
  [CHAPTER_STATUS.UNTOUCHED]: null,
  [CHAPTER_STATUS.IN_PROGRESS]: 'En cours',
  [CHAPTER_STATUS.MASTERED]: 'Maîtrisé',
};

// Formulaire inline de création de flashcard (pont vers Dojo)
const FlashcardForm = ({ domainId, chapterId, chapterLabel, domainTitle, onCreate, onCancel }) => {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [done, setDone] = useState(false);

  const handleCreate = () => {
    if (!question.trim() || !answer.trim()) return;
    try {
      const existing = JSON.parse(window.localStorage.getItem('mental_flashcards')) || [];
      const newCard = createFlashcardFromKnowledge({
        front: question,
        back: answer,
        domainId,
        chapterId,
        domainTitle,
        chapterLabel,
      });
      window.localStorage.setItem('mental_flashcards', JSON.stringify([newCard, ...existing]));
      setDone(true);
      onCreate?.();
      setTimeout(() => {
        onCancel();
      }, 1800);
    } catch (e) {
      console.error('Création flashcard échouée', e);
    }
  };

  if (done) {
    return (
      <div className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5 bg-emerald-100/50 dark:bg-emerald-900/20 px-2 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-800/50 mt-2">
        <Check size={12} strokeWidth={3} /> Flashcard envoyée au Dojo !
      </div>
    );
  }

  return (
    <div className="mt-2 pl-5 pr-2 pb-1 space-y-1.5 animate-in fade-in slide-in-from-top-1 duration-150">
      <input
        type="text" autoFocus placeholder="Question (ex: Que fait le borrow checker ?)"
        value={question} onChange={(e) => setQuestion(e.target.value)}
        onClick={(e) => e.stopPropagation()}
        className="w-full text-[10px] px-2 py-1.5 rounded-md border border-blue-200 dark:border-blue-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-400"
      />
      <input
        type="text" placeholder="Réponse"
        value={answer} onChange={(e) => setAnswer(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') handleCreate(); }}
        onClick={(e) => e.stopPropagation()}
        className="w-full text-[10px] px-2 py-1.5 rounded-md border border-blue-200 dark:border-blue-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-400"
      />
      <div className="flex gap-2 pt-0.5">
        <button
          type="button" onClick={(e) => { e.stopPropagation(); handleCreate(); }}
          disabled={!question.trim() || !answer.trim()}
          className="text-[9px] font-bold bg-blue-600 hover:bg-blue-700 text-white px-2 py-1.5 rounded disabled:opacity-40 transition-colors flex-1"
        >
          Envoyer au Dojo
        </button>
        <button
          type="button" onClick={(e) => { e.stopPropagation(); onCancel(); }}
          className="text-[9px] font-bold text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-1.5 rounded transition-colors"
        >
          Annuler
        </button>
      </div>
    </div>
  );
};

// Zone notes — auto-save avec debounce léger, résistante au démontage
const NotesArea = ({ chapterId, initialValue, onSave, onClose }) => {
  const [value, setValue] = useState(initialValue ?? '');

  // Debounce l'écriture localStorage : évite de spammer à chaque keystroke
  useEffect(() => {
    if (value === initialValue) return;
    const t = setTimeout(() => onSave(value), 400);
    return () => clearTimeout(t);
  }, [value, initialValue, onSave]);

  // Sauvegarde à la fermeture pour capturer les dernières millisecondes
  useEffect(() => () => { if (value !== initialValue) onSave(value); }, []);

  return (
    <div className="mt-2 pl-5 pr-2 pb-1 animate-in fade-in slide-in-from-top-1 duration-150">
      <textarea
        autoFocus
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onClick={(e) => e.stopPropagation()}
        placeholder="Notes, questions ouvertes, réflexions…"
        rows={4}
        className="w-full text-xs px-2.5 py-2 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-400 resize-y font-mono"
      />
      <div className="flex justify-between items-center mt-1">
        <span className="text-[9px] text-slate-400 dark:text-slate-500">
          {value.length} caractère{value.length > 1 ? 's' : ''} · auto-sauvegarde
        </span>
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); onClose(); }}
          className="text-[9px] font-bold text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 px-2 py-1 rounded transition-colors"
        >
          Fermer
        </button>
      </div>
    </div>
  );
};

const ChapterRow = ({
  chapter, domainId, domainTitle,
  onCycle, onRemove, onFlashcardCreated, onNotesSave, onLinkedHabitsSave,
  onAddResource, onRemoveResource, maxResources,
}) => {
  const [showFcForm, setShowFcForm]   = useState(false);
  const [showNotes, setShowNotes]     = useState(false);
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const status = chapter.status ?? CHAPTER_STATUS.UNTOUCHED;
  const isMastered = status === CHAPTER_STATUS.MASTERED;
  const isInProgress = status === CHAPTER_STATUS.IN_PROGRESS;
  const statusLabel = STATUS_LABEL[status];
  const hasNotes = !!(chapter.notes && chapter.notes.trim());

  // Lecture directe des habitudes pour afficher streak et tooltip
  const [habits] = useLocalStorage('life_os_habits_v5', []);
  const { linkedCount, bestStreak, linkedLabels } = useMemo(() => {
    const linked = chapter.linkedHabitIds ?? [];
    if (linked.length === 0) return { linkedCount: 0, bestStreak: 0, linkedLabels: '' };
    const byId = new Map();
    habits.forEach((h) => { byId.set(String(h.id), h); byId.set(h.id, h); });
    const streak = linked.reduce(
      (m, id) => Math.max(m, byId.get(String(id))?.streak ?? byId.get(id)?.streak ?? 0),
      0,
    );
    const labels = linked
      .map((id) => byId.get(String(id))?.label ?? byId.get(id)?.label)
      .filter(Boolean)
      .join(' · ');
    return { linkedCount: linked.length, bestStreak: streak, linkedLabels: labels };
  }, [chapter.linkedHabitIds, habits]);

  return (
    <div className="group/ch">
      <div className={`flex items-start justify-between p-3 rounded-xl border transition-all select-none ${
        isMastered
          ? 'bg-slate-50 dark:bg-slate-800/30 border-transparent opacity-60'
          : isInProgress
            ? 'bg-amber-50/40 dark:bg-amber-900/10 border-amber-200/60 dark:border-amber-800/40'
            : 'bg-white dark:bg-slate-800 border-slate-100 dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-500 hover:shadow-sm'
      }`}>
        <button
          type="button"
          onClick={onCycle}
          aria-label={`Changer le statut de ${chapter.label}`}
          title="Cycle : non abordé → en cours → maîtrisé"
          className="flex items-start gap-3 text-left flex-1 min-w-0"
        >
          <div className="mt-0 shrink-0">
            <ChapterStatusIcon status={status} />
          </div>
          <span className={`text-xs font-medium leading-relaxed mt-0.5 ${
            isMastered ? 'text-slate-500 line-through' : 'text-slate-700 dark:text-slate-300'
          }`}>
            {chapter.label}
          </span>
        </button>

        <div className="flex items-center gap-1 shrink-0 ml-2 mt-0.5">
          {statusLabel && (
            <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wide ${
              isMastered
                ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-300'
                : 'bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-300'
            }`}>
              {statusLabel}
            </span>
          )}
          {(chapter.flashcardCount ?? 0) > 0 && (
            <span
              className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-purple-100 dark:bg-purple-900/40 text-purple-600 dark:text-purple-300 flex items-center gap-0.5"
              title={`${chapter.flashcardCount} flashcard${chapter.flashcardCount > 1 ? 's' : ''} créée${chapter.flashcardCount > 1 ? 's' : ''}`}
            >
              <BrainCircuit size={9} strokeWidth={2.5} />
              {chapter.flashcardCount}
            </span>
          )}
          {hasNotes && !showNotes && (
            <span
              className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-300"
              title="Contient des notes"
            >
              <FileText size={9} strokeWidth={2.5} />
            </span>
          )}
          {linkedCount > 0 && (
            <span
              className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-orange-100 dark:bg-orange-900/40 text-orange-600 dark:text-orange-400 flex items-center gap-0.5"
              title={linkedLabels}
            >
              {bestStreak > 0
                ? <><Flame size={9} strokeWidth={2.5} /> {bestStreak}j</>
                : <><Zap size={9} strokeWidth={2.5} /> {linkedCount}</>}
            </span>
          )}
          <div className={`${hasNotes || linkedCount > 0 ? 'opacity-100' : 'opacity-0'} group-hover/ch:opacity-100 transition-opacity flex items-center`}>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); setShowNotes((v) => !v); }}
              title={hasNotes ? 'Voir / éditer les notes' : 'Ajouter des notes'}
              className={`p-1 rounded transition-all ${
                showNotes
                  ? 'text-blue-500 bg-blue-100 dark:bg-blue-900/40'
                  : hasNotes
                    ? 'text-blue-500 hover:bg-blue-100 dark:hover:bg-blue-900/40'
                    : 'text-slate-400 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20'
              }`}
            >
              <FileText size={13} />
            </button>
            {!showFcForm && (
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); setShowFcForm(true); }}
                title="Créer une flashcard dans le Dojo"
                className="p-1 rounded text-purple-500 hover:bg-purple-100 dark:hover:bg-purple-900/40 transition-all"
              >
                <BrainCircuit size={13} />
              </button>
            )}
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); setShowCreateModal(true); }}
              title="Créer une habitude ou un objectif dans Discipline"
              className="p-1 rounded text-slate-400 hover:text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-all"
            >
              <Target size={13} />
            </button>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); setShowLinkModal(true); }}
              title={
                linkedCount > 0
                  ? `Habitudes liées : ${linkedLabels}`
                  : 'Lier à une habitude de Discipline'
              }
              className={`p-1 rounded transition-all ${
                linkedCount > 0
                  ? 'text-orange-500 hover:bg-orange-100 dark:hover:bg-orange-900/40'
                  : 'text-slate-400 hover:text-orange-500 hover:bg-orange-50 dark:hover:bg-orange-900/20'
              }`}
            >
              <Zap size={13} />
            </button>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onRemove(); }}
              title="Supprimer ce chapitre"
              className="p-1 rounded text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 transition-all"
            >
              <Trash2 size={13} />
            </button>
          </div>
        </div>
      </div>

      {/* Ressources d'apprentissage — masqué sur chapitres maîtrisés */}
      {!isMastered && onAddResource && onRemoveResource && (
        <div className="px-3 pb-1">
          <ResourcesList
            mode="compact"
            accent="blue"
            resources={chapter.resources ?? []}
            onAdd={(res) => onAddResource(res)}
            onRemove={(resId) => onRemoveResource(resId)}
            maxResources={maxResources}
            flashcardContext={{
              domainId,
              chapterId: chapter.id,
              domainTitle,
              chapterLabel: chapter.label,
            }}
          />
        </div>
      )}

      {showFcForm && (
        <FlashcardForm
          domainId={domainId}
          chapterId={chapter.id}
          chapterLabel={chapter.label}
          domainTitle={domainTitle}
          onCreate={onFlashcardCreated}
          onCancel={() => setShowFcForm(false)}
        />
      )}

      {showNotes && (
        <NotesArea
          chapterId={chapter.id}
          initialValue={chapter.notes ?? ''}
          onSave={onNotesSave}
          onClose={() => setShowNotes(false)}
        />
      )}

      <LinkedHabitsModal
        isOpen={showLinkModal}
        onClose={() => setShowLinkModal(false)}
        selectedHabitIds={chapter.linkedHabitIds ?? []}
        itemLabel={chapter.label}
        accent="blue"
        onSave={onLinkedHabitsSave}
      />

      <CreateInDisciplineModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        itemLabel={chapter.label}
        accent="blue"
        onHabitCreated={(habitId) => {
          // Auto-link : nouvelle habit liée à ce chapitre
          const existing = chapter.linkedHabitIds ?? [];
          onLinkedHabitsSave([...existing, String(habitId)]);
        }}
      />
    </div>
  );
};

export default ChapterRow;

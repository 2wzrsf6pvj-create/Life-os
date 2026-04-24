import React, { useState, useMemo } from 'react';
import { BookOpen, Trash2, Plus, Library, GraduationCap } from 'lucide-react';
import ChapterRow from './ChapterRow';
import LinkedBooksModal from './LinkedBooksModal';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { computeDomainProgress, CHAPTER_STATUS } from '../../lib/knowledgeEngine';
import { itemsLinkedToDomain } from '../../lib/learningTaxonomy';

const DomainCard = ({
  domain, getIcon, onDelete,
  onCycleChapter, onAddChapter, onRemoveChapter, onFlashcardCreated,
  onNotesSave, onLinkedBooksSave, onChapterLinkedHabitsSave,
  onAddChapterResource, onRemoveChapterResource,
  maxChapters, maxChapterResources,
}) => {
  const [isAdding, setIsAdding] = useState(false);
  const [newLabel, setNewLabel] = useState('');
  const [showBooksModal, setShowBooksModal] = useState(false);

  // Lecture directe de la library pour résoudre les titres des livres liés
  const [library] = useLocalStorage('mental_library', []);
  const [trainings] = useLocalStorage('mental_trainings', []);
  const linkedBooks = useMemo(() => {
    const ids = new Set(domain.linkedBookIds ?? []);
    return library.filter((b) => ids.has(b.id));
  }, [library, domain.linkedBookIds]);

  // Items avec linkedDomainId === domain.id (foreign key taxonomique,
  // distinct de linkedBookIds qui est une curation manuelle)
  const taxonomyLinked = useMemo(
    () => itemsLinkedToDomain(domain.id, library, trainings),
    [domain.id, library, trainings],
  );

  const progress = useMemo(() => computeDomainProgress(domain), [domain]);
  const chapterCount = domain.chapters?.length ?? 0;
  const atLimit = maxChapters && chapterCount >= maxChapters;
  const inProgressCount = progress.inProgress;

  const handleAdd = () => {
    if (!newLabel.trim()) return;
    onAddChapter(domain.id, newLabel.trim());
    setNewLabel(''); setIsAdding(false);
  };

  return (
    <div id={`domain-${domain.id}`} className="bg-white dark:bg-slate-900 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-800 overflow-hidden flex flex-col min-h-[400px] max-h-[600px] hover:shadow-lg dark:hover:border-slate-700 transition-all duration-300 animate-in fade-in slide-in-from-bottom-4 target:ring-2 target:ring-blue-400 target:ring-offset-2">

      {/* HEADER */}
      <div className={`p-6 ${domain.color} text-white relative overflow-hidden shrink-0`}>
        <div className="absolute top-0 right-0 p-4 opacity-10 transform translate-x-2 -translate-y-2 rotate-12 pointer-events-none">
          <BookOpen size={100} />
        </div>
        <div className="flex justify-between items-start relative z-10">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2 bg-white/20 backdrop-blur-sm rounded-xl shadow-inner border border-white/10 shrink-0">
              {getIcon(domain.icon)}
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-lg leading-tight truncate">{domain.title}</h3>
              {domain.description && (
                <p className="text-[10px] text-white/70 truncate mt-0.5">{domain.description}</p>
              )}
              <div className="flex items-center gap-2 mt-1 flex-wrap">
                <span className="text-[10px] font-bold bg-black/30 px-2 py-0.5 rounded text-white/90 uppercase tracking-wide">
                  {progress.mastered}/{progress.total} maîtrisé{progress.mastered > 1 ? 's' : ''}
                </span>
                {inProgressCount > 0 && (
                  <span className="text-[10px] text-amber-200">
                    · {inProgressCount} en cours
                  </span>
                )}
                {progress.state === 'mastered' && progress.total > 0 && (
                  <span className="text-[10px] font-bold bg-emerald-400/30 text-emerald-100 px-2 py-0.5 rounded uppercase tracking-wide">
                    Complet
                  </span>
                )}
              </div>
            </div>
          </div>
          <button
            type="button" onClick={() => onDelete(domain.id)}
            aria-label={`Supprimer ${domain.title}`}
            className="text-white/40 hover:text-red-300 transition-colors p-1 hover:bg-white/10 rounded shrink-0"
          >
            <Trash2 size={16} />
          </button>
        </div>

        {/* Progress bar */}
        <div className="mt-6 relative z-10">
          <div className="flex justify-between text-[10px] font-bold mb-1.5 opacity-90 uppercase tracking-widest">
            <span>Progression</span>
            <span>{progress.percentage}%</span>
          </div>
          <div className="h-2 w-full bg-white/20 rounded-full overflow-hidden backdrop-blur-sm">
            <div
              className="h-full bg-white shadow-[0_0_12px_rgba(255,255,255,0.8)] transition-all duration-500 ease-out"
              style={{ width: `${progress.percentage}%` }}
            />
          </div>
        </div>
      </div>

      {/* CORPS */}
      <div className="flex-1 bg-slate-50/50 dark:bg-slate-900/50 flex flex-col overflow-hidden transition-colors">

        <div className="p-4 overflow-y-auto space-y-2 flex-1 custom-scrollbar">
          {domain.chapters?.length > 0 ? (
            domain.chapters.map((chapter) => (
              <ChapterRow
                key={chapter.id}
                chapter={chapter}
                domainId={domain.id}
                domainTitle={domain.title}
                onCycle={() => onCycleChapter(domain.id, chapter.id)}
                onRemove={() => onRemoveChapter(domain.id, chapter.id)}
                onFlashcardCreated={() => onFlashcardCreated(domain.id, chapter.id)}
                onNotesSave={(notes) => onNotesSave(domain.id, chapter.id, notes)}
                onLinkedHabitsSave={(ids) => onChapterLinkedHabitsSave(domain.id, chapter.id, ids)}
                onAddResource={(res) => onAddChapterResource(domain.id, chapter.id, res)}
                onRemoveResource={(resId) => onRemoveChapterResource(domain.id, chapter.id, resId)}
                maxResources={maxChapterResources}
              />
            ))
          ) : (
            <div className="text-center py-6">
              <p className="text-xs text-slate-400 italic">
                Aucun chapitre. Commence par découper le domaine en thèmes.
              </p>
            </div>
          )}
        </div>

        {/* TAXONOMIE — items avec linkedDomainId === domain.id */}
        {(taxonomyLinked.books.length > 0 || taxonomyLinked.trainings.length > 0) && (
          <div className="px-4 py-2 border-t border-slate-100 dark:border-slate-800/50 bg-blue-50/40 dark:bg-blue-900/10 shrink-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[9px] font-black text-blue-600 dark:text-blue-400 uppercase tracking-widest shrink-0">Taxonomie</span>
              {taxonomyLinked.books.length > 0 && (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-700 dark:text-blue-300">
                  <BookOpen size={10} /> {taxonomyLinked.books.length} livre{taxonomyLinked.books.length > 1 ? 's' : ''}
                </span>
              )}
              {taxonomyLinked.trainings.length > 0 && (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-700 dark:text-blue-300">
                  <GraduationCap size={10} /> {taxonomyLinked.trainings.length} formation{taxonomyLinked.trainings.length > 1 ? 's' : ''}
                </span>
              )}
              <span className="text-[10px] text-slate-400 dark:text-slate-500 truncate flex-1 min-w-0">
                {[...taxonomyLinked.books, ...taxonomyLinked.trainings].map(i => i.title).join(' · ')}
              </span>
            </div>
          </div>
        )}

        {/* LIVRES LIÉS — bandeau compact entre chapitres et ajout */}
        <div className="px-4 py-2 border-t border-slate-100 dark:border-slate-800/50 bg-white dark:bg-slate-900/60 shrink-0">
          <button
            type="button"
            onClick={() => setShowBooksModal(true)}
            className="w-full flex items-center gap-2 text-left group"
            title="Lier des livres de ta bibliothèque à ce domaine"
          >
            <div className="p-1 rounded bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 shrink-0 group-hover:bg-blue-100 dark:group-hover:bg-blue-900/50 transition-colors">
              <Library size={12} />
            </div>
            {linkedBooks.length === 0 ? (
              <span className="text-[10px] text-slate-400 dark:text-slate-500 italic group-hover:text-blue-500 dark:group-hover:text-blue-400 transition-colors">
                Aucun livre lié — cliquer pour en ajouter
              </span>
            ) : (
              <div className="flex items-center gap-1 flex-1 min-w-0 overflow-hidden">
                <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300 shrink-0">
                  {linkedBooks.length} livre{linkedBooks.length > 1 ? 's' : ''}
                </span>
                <span className="text-[10px] text-slate-400 dark:text-slate-500 truncate">
                  · {linkedBooks.map((b) => b.title).join(', ')}
                </span>
              </div>
            )}
          </button>
        </div>

        {/* AJOUT */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 transition-colors shrink-0">
          {isAdding ? (
            <div className="animate-in slide-in-from-bottom-2">
              <input
                type="text" placeholder="Ajouter un chapitre..." autoFocus value={newLabel}
                className="w-full p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white rounded-lg text-sm mb-2 focus:outline-none focus:border-blue-400 placeholder:text-slate-400 transition-colors"
                onChange={(e) => setNewLabel(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') { e.preventDefault(); handleAdd(); }
                  if (e.key === 'Escape') { setIsAdding(false); setNewLabel(''); }
                }}
              />
              <div className="flex gap-2">
                <button
                  type="button" onClick={handleAdd}
                  className="flex-1 bg-blue-600 text-white rounded-lg text-xs font-bold py-2 hover:bg-blue-700 transition-colors"
                >
                  Valider
                </button>
                <button
                  type="button"
                  onClick={() => { setIsAdding(false); setNewLabel(''); }}
                  className="px-3 bg-slate-100 dark:bg-slate-800 text-slate-500 rounded-lg text-xs font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                >
                  Annuler
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button" onClick={() => setIsAdding(true)} disabled={atLimit}
              title={atLimit ? `Limite atteinte (${maxChapters} chapitres max)` : undefined}
              className="w-full py-2 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-xl text-slate-400 dark:text-slate-500 text-xs font-bold hover:border-blue-400 dark:hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-all flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Plus size={14} />
              {atLimit ? `Limite atteinte (${maxChapters})` : 'Ajouter un chapitre'}
            </button>
          )}
        </div>
      </div>

      <LinkedBooksModal
        isOpen={showBooksModal}
        onClose={() => setShowBooksModal(false)}
        domain={domain}
        onSave={(ids) => onLinkedBooksSave(domain.id, ids)}
      />
    </div>
  );
};

export default DomainCard;

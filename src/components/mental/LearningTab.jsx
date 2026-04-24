import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen, GraduationCap, Search, Filter, Plus, ChevronDown,
  ExternalLink, Archive, Trophy, Target,
} from 'lucide-react';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import Dropdown from '../shared/LearningDropdown';
import { resolveItemTag, resolveItemState } from '../../lib/learningTaxonomy';
import BooksTab from './BooksTab';
import TrainingsTab from './TrainingsTab';

// ─────────────────────────────────────────────────────────────────────────────
// Vue unifiée de L'Atelier : présente Livres + Formations en une seule grille.
// Les éditions détaillées (formulaires Google Books, gestion chapitres, notes)
// restent dans leurs sous-vues dédiées pour éviter une régression UX.
// ─────────────────────────────────────────────────────────────────────────────

const TypeBadge = ({ type }) => (
  type === 'book' ? (
    <span className="inline-flex items-center gap-1 text-[9px] font-black px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800/50 uppercase tracking-widest">
      <BookOpen size={9} /> Livre
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 text-[9px] font-black px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800/50 uppercase tracking-widest">
      <GraduationCap size={9} /> Formation
    </span>
  )
);

const bookStatusStyle = (status) => {
  if (status === 'Lu')       return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800/50';
  if (status === 'En cours') return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800/50';
  return 'bg-slate-50 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700';
};

// Ligne compacte d'un item (livre ou formation) dans la grille unifiée.
// Les actions complexes (édition, notes, chapitres) basculent vers la sous-vue dédiée.
const UnifiedCard = ({ item, knowledgeDomains, onOpen }) => {
  const tagDisplay = resolveItemTag(item, knowledgeDomains);
  const isLinked = item.linkedDomainId != null && knowledgeDomains.some(d => d.id === item.linkedDomainId);

  const progressPct = item.type === 'training' ? (item.progress ?? 0) : null;
  const isAbandoned = item.type === 'training' && item.abandoned;
  const isCompleted = item.type === 'training' ? progressPct === 100 : item.status === 'Lu';

  return (
    <button type="button" onClick={() => onOpen(item.type)}
      className={`group relative bg-white dark:bg-slate-900 rounded-2xl border overflow-hidden text-left transition-all hover:shadow-md hover:-translate-y-0.5 cursor-pointer ${
        isAbandoned
          ? 'border-slate-200 dark:border-slate-800 opacity-60 grayscale'
          : isCompleted
            ? 'border-emerald-200 dark:border-emerald-800/50'
            : 'border-slate-200/80 dark:border-slate-800'
      }`}>
      {item.type === 'training' && (
        <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800">
          <div className={`h-full transition-all ${isCompleted ? 'bg-gradient-to-r from-emerald-400 to-teal-500' : 'bg-gradient-to-r from-purple-400 to-indigo-500'}`}
            style={{ width: `${progressPct}%` }} />
        </div>
      )}
      <div className="p-4 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <TypeBadge type={item.type} />
          {item.type === 'book' && (
            <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full border ${bookStatusStyle(item.status)}`}>
              {item.status}
            </span>
          )}
          {item.type === 'training' && isCompleted && (
            <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full bg-emerald-500 text-white">
              <Trophy size={9} /> Terminé
            </span>
          )}
          {item.type === 'training' && isAbandoned && (
            <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full bg-slate-500 text-white">
              <Archive size={9} /> Abandonnée
            </span>
          )}
        </div>
        <h3 className="font-black text-slate-900 dark:text-white text-sm leading-tight line-clamp-2 group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
          {item.title}
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium truncate">
          {item.type === 'book' ? item.author : item.instructor}
        </p>
        <div className="flex items-center gap-2 flex-wrap pt-1">
          {tagDisplay && (
            isLinked ? (
              <Link to={`/knowledge#domain-${item.linkedDomainId}`}
                onClick={e => e.stopPropagation()}
                className="inline-flex items-center gap-1 text-[9px] font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800/50 hover:bg-blue-100 dark:hover:bg-blue-900/40 rounded px-1.5 py-0.5 transition-colors">
                <BookOpen size={9} /> {tagDisplay}
              </Link>
            ) : (
              <span className="text-[9px] font-bold text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800 px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700">
                #{tagDisplay}
              </span>
            )
          )}
          {item.type === 'training' && progressPct != null && !isAbandoned && (
            <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500">
              {progressPct}%
            </span>
          )}
          {item.url && (
            <a href={item.url} target="_blank" rel="noreferrer"
              onClick={e => e.stopPropagation()}
              className="inline-flex items-center gap-1 text-[9px] font-bold text-slate-400 dark:text-slate-500 hover:text-purple-600 dark:hover:text-purple-400 transition-colors">
              <ExternalLink size={9} /> Ouvrir
            </a>
          )}
        </div>
      </div>
    </button>
  );
};

const LearningTab = ({ library, setLibrary, setFlashcards, flashcards, trainings, setTrainings }) => {
  const [view, setView] = useLocalStorage('life_os_learning_view', 'all'); // 'all' | 'books' | 'trainings'
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('Tout');

  const [knowledgeDomains] = useLocalStorage('life_os_knowledge_v1', []);

  const allItems = useMemo(() => {
    const b = library.map(x => ({ ...x, type: 'book' }));
    const t = trainings.map(x => ({ ...x, type: 'training' }));
    return [...b, ...t];
  }, [library, trainings]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allItems.filter(item => {
      if (statusFilter === 'Livres' && item.type !== 'book') return false;
      if (statusFilter === 'Formations' && item.type !== 'training') return false;
      if (statusFilter === 'En cours')   return resolveItemState(item) === 'in-progress';
      if (statusFilter === 'Terminés')   return resolveItemState(item) === 'completed';
      if (statusFilter === 'À faire')    return resolveItemState(item) === 'todo';
      if (!q) return true;
      const resolvedTag = resolveItemTag(item, knowledgeDomains).toLowerCase();
      const who = (item.type === 'book' ? item.author : item.instructor) || '';
      return (
        item.title?.toLowerCase().includes(q) ||
        who.toLowerCase().includes(q) ||
        resolvedTag.includes(q)
      );
    });
  }, [allItems, search, statusFilter, knowledgeDomains]);

  const counts = useMemo(() => ({
    total:      allItems.length,
    books:      allItems.filter(i => i.type === 'book').length,
    trainings:  allItems.filter(i => i.type === 'training').length,
    inProgress: allItems.filter(i => resolveItemState(i) === 'in-progress').length,
  }), [allItems]);

  if (view === 'books') {
    return (
      <div>
        <div className="mb-4">
          <button type="button" onClick={() => setView('all')}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 transition-colors cursor-pointer">
            ← Vue unifiée
          </button>
        </div>
        <BooksTab library={library} setLibrary={setLibrary} setFlashcards={setFlashcards} flashcards={flashcards} />
      </div>
    );
  }

  if (view === 'trainings') {
    return (
      <div>
        <div className="mb-4">
          <button type="button" onClick={() => setView('all')}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 transition-colors cursor-pointer">
            ← Vue unifiée
          </button>
        </div>
        <TrainingsTab flashcards={flashcards} setFlashcards={setFlashcards} trainings={trainings} setTrainings={setTrainings} />
      </div>
    );
  }

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-300">
      {/* Stats header */}
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <div className="flex gap-3 flex-wrap flex-1">
          {[
            { label: 'Total',     value: counts.total,      icon: BookOpen,       bg: 'bg-slate-50 dark:bg-slate-800/50', fg: 'text-slate-600 dark:text-slate-300' },
            { label: 'Livres',    value: counts.books,      icon: BookOpen,       bg: 'bg-amber-50 dark:bg-amber-900/20', fg: 'text-amber-600 dark:text-amber-400' },
            { label: 'Formations',value: counts.trainings,  icon: GraduationCap,  bg: 'bg-indigo-50 dark:bg-indigo-900/20', fg: 'text-indigo-600 dark:text-indigo-400' },
            { label: 'Actifs',    value: counts.inProgress, icon: Target,         bg: 'bg-purple-50 dark:bg-purple-900/20', fg: 'text-purple-600 dark:text-purple-400' },
          ].map(s => (
            <div key={s.label} className={`flex items-center gap-2 px-3 py-2 rounded-xl ${s.bg}`}>
              <s.icon size={14} className={s.fg} />
              <div className="flex flex-col leading-none">
                <span className={`text-base font-black ${s.fg}`}>{s.value}</span>
                <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wide mt-0.5">{s.label}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Bouton ajouter — dropdown type */}
        <AddMenu onPickBook={() => setView('books')} onPickTraining={() => setView('trainings')} />
      </div>

      {/* Toolbar : recherche + filtre */}
      <div className="flex items-center gap-3 mb-6 flex-wrap">
        <div className="flex-1 relative min-w-60">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
          <input type="text" placeholder="Rechercher titre, auteur, tag…"
            value={search} onChange={e => setSearch(e.target.value)}
            className="w-full pl-10 pr-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:border-purple-400 placeholder:text-slate-400 dark:placeholder:text-slate-600 transition-colors" />
        </div>
        <Dropdown
          value={statusFilter}
          onChange={setStatusFilter}
          icon={Filter}
          prefix="Filtre"
          options={[
            { value: 'Tout',       label: 'Tout',        count: allItems.length },
            { value: 'Livres',     label: 'Livres',      count: counts.books },
            { value: 'Formations', label: 'Formations',  count: counts.trainings },
            { value: 'En cours',   label: 'En cours',    count: counts.inProgress },
            { value: 'À faire',    label: 'À faire' },
            { value: 'Terminés',   label: 'Terminés' },
          ]}
        />
      </div>

      {/* Grille unifiée */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 text-sm text-slate-400 dark:text-slate-500">
          {allItems.length === 0
            ? 'Aucune ressource pour l\'instant. Commence par ajouter un livre ou une formation.'
            : 'Aucun résultat pour ces filtres.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map(item => (
            <UnifiedCard
              key={`${item.type}-${item.id}`}
              item={item}
              knowledgeDomains={knowledgeDomains}
              onOpen={(type) => setView(type === 'book' ? 'books' : 'trainings')}
            />
          ))}
        </div>
      )}
    </div>
  );
};

// Dropdown d'ajout : choix entre livre et formation
const AddMenu = ({ onPickBook, onPickTraining }) => {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button type="button" onClick={() => setOpen(v => !v)}
        className="bg-slate-900 dark:bg-purple-600 text-white px-5 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 hover:bg-purple-600 dark:hover:bg-purple-500 transition-colors shadow-sm active:scale-95 cursor-pointer">
        <Plus size={16} strokeWidth={2.5} /> Ajouter
        <ChevronDown size={13} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <>
          <button type="button" onClick={() => setOpen(false)} className="fixed inset-0 z-40 cursor-default" aria-label="Fermer" />
          <div className="absolute top-full right-0 mt-2 z-50 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150 min-w-48">
            <button type="button" onClick={() => { setOpen(false); onPickBook(); }}
              className="w-full flex items-center gap-2.5 px-4 py-3 text-sm font-bold text-left text-slate-600 dark:text-slate-300 hover:bg-amber-50 dark:hover:bg-amber-900/20 transition-colors cursor-pointer">
              <BookOpen size={15} className="text-amber-600 dark:text-amber-400" /> Ajouter un livre
            </button>
            <button type="button" onClick={() => { setOpen(false); onPickTraining(); }}
              className="w-full flex items-center gap-2.5 px-4 py-3 text-sm font-bold text-left text-slate-600 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-colors cursor-pointer border-t border-slate-100 dark:border-slate-800">
              <GraduationCap size={15} className="text-indigo-600 dark:text-indigo-400" /> Ajouter une formation
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default LearningTab;

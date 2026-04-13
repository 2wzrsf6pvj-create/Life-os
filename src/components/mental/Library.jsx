import { ICONS } from '../../utils/icons';
import React from 'react';
import { useLocalStorage } from '../../hooks/useSkillsEngine';

import BooksTab     from './BooksTab';
import TrainingsTab from './TrainingsTab';


const {
  BookOpen,
} = ICONS;
// ─────────────────────────────────────────────────────────────────────────────
// ONGLETS
// ─────────────────────────────────────────────────────────────────────────────
const TABS = [
  { id: 'books',     emoji: '📚', label: 'Livres & Ressources' },
  { id: 'trainings', emoji: '🎓', label: 'Suivi de Formation'  },
];

const Library = ({ library, setLibrary, setFlashcards, flashcards, trainings, setTrainings }) => {
  // Fix #7 : onglet actif persisté entre les navigations
  const [activeTab, setActiveTab] = useLocalStorage('life_os_library_tab', 'books');

  return (
    <div className="w-full pb-12 animate-in fade-in duration-500">

      {/* EN-TÊTE & ONGLETS */}
      <div className="mb-8 border-b border-slate-200 dark:border-slate-800">

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-4">
          <div>
            <h2 className="text-3xl font-black text-slate-900 dark:text-white flex items-center gap-2 tracking-tight">
              <BookOpen className="text-purple-600 dark:text-purple-400" size={28} strokeWidth={2.5} />
              La Matrice
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 font-medium">
              Ne lisez pas pour savoir. Apprenez pour agir.
            </p>
          </div>
        </div>

        {/* Fix #4 + #8 : role="tablist", aria-selected, emojis aria-hidden */}
        <div
          role="tablist"
          aria-label="Sections de la bibliothèque"
          className="flex gap-6 mt-6 overflow-x-auto"
          // Fix #5 : custom-scrollbar retiré — classe fantôme sans définition CSS
        >
          {TABS.map(({ id, emoji, label }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={activeTab === id}
              aria-controls={`tabpanel-${id}`}
              id={`tab-${id}`}
              onClick={() => setActiveTab(id)}
              className={`pb-3 text-xs font-black uppercase tracking-widest transition-all border-b-2 relative top-px shrink-0 cursor-pointer ${
                activeTab === id
                  ? 'border-purple-600 dark:border-purple-400 text-purple-600 dark:text-purple-400'
                  : 'border-transparent text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'
              }`}
            >
              <span aria-hidden="true">{emoji} </span>
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* CONTENU DES ONGLETS — Fix #3 : même ordre que la nav */}

      {/* Onglet : Livres & Ressources */}
      {activeTab === 'books' && (
        <div role="tabpanel" id="tabpanel-books" aria-labelledby="tab-books">
          <BooksTab
            library={library}
            setLibrary={setLibrary}
            setFlashcards={setFlashcards}
            flashcards={flashcards}
          />
        </div>
      )}

      {/* Onglet : Suivi de Formation */}
      {/* Fix #2 : props à compléter selon les besoins réels de TrainingsTab */}
      {activeTab === 'trainings' && (
        <div role="tabpanel" id="tabpanel-trainings" aria-labelledby="tab-trainings">
          <TrainingsTab flashcards={flashcards} setFlashcards={setFlashcards} trainings={trainings} setTrainings={setTrainings} />
        </div>
      )}

    </div>
  );
};

export default Library;
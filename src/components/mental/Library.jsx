import { ICONS } from '../../utils/icons';
import React from 'react';

import LearningTab from './LearningTab';

const { BookOpen } = ICONS;

// ─────────────────────────────────────────────────────────────────────────────
// L'Atelier — vue unifiée livres + formations.
// Les deux anciens onglets (BooksTab / TrainingsTab) sont désormais accessibles
// en drill-in depuis LearningTab (clic sur une carte ou ajout).
// ─────────────────────────────────────────────────────────────────────────────
const Library = ({ library, setLibrary, setFlashcards, flashcards, trainings, setTrainings }) => {
  return (
    <div className="w-full pb-12 animate-in fade-in duration-500">

      {/* EN-TÊTE */}
      <div className="mb-8 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl font-black text-slate-900 dark:text-white flex items-center gap-2 tracking-tight">
              <BookOpen className="text-purple-600 dark:text-purple-400" size={28} strokeWidth={2.5} />
              L'Atelier
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 font-medium">
              Ne lisez pas pour savoir. Apprenez pour agir.
            </p>
          </div>
        </div>
      </div>

      <LearningTab
        library={library}
        setLibrary={setLibrary}
        setFlashcards={setFlashcards}
        flashcards={flashcards}
        trainings={trainings}
        setTrainings={setTrainings}
      />
    </div>
  );
};

export default Library;

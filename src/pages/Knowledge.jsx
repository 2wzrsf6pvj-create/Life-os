import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ICONS, getIcon } from '../utils/icons';

import DomainCard            from '../components/knowledge/DomainCard';
import AddDomainModal        from '../components/knowledge/AddDomainModal';
import KnowledgeCatalogModal from '../components/knowledge/KnowledgeCatalogModal';
import BadgeUnlockToast      from '../components/skills/BadgeUnlockToast';
import StarterPackModal      from '../components/shared/StarterPackModal';
import AddItemModal          from '../components/shared/AddItemModal';
import ConfirmModal          from '../components/ui/ConfirmModal';
import { useLocalStorage }   from '../hooks/useLocalStorage';
import {
  useKnowledgeEngine,
  MAX_DOMAINS,
  MAX_CHAPTERS,
  MAX_CHAPTER_RESOURCES,
} from '../hooks/useKnowledgeEngine';

// Starter pack éditorial — 4 chapitres introduisant 4 domaines variés
const KNOWLEDGE_STARTER = {
  'IA & Données':     ['Fondamentaux du machine learning'],
  'Psychologie':      ['Biais cognitifs (confirmation, ancrage, etc.)'],
  'Philosophie':      ['Stoïcisme (Sénèque, Marc Aurèle, Épictète)'],
  'Santé & Nutrition': ['Sommeil & rythmes circadiens'],
};

const { ChevronLeft, BookOpen, Plus, CheckCircle2, AlertCircle, Search } = ICONS;

// ─── TOAST ────────────────────────────────────────────────────────────────────
const Toast = ({ toast }) => {
  if (!toast) return null;
  const isError = toast.type === 'error';
  return (
    <div className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-[70] flex items-center gap-3 px-5 py-3 rounded-2xl border shadow-xl text-xs font-black uppercase tracking-widest animate-in slide-in-from-bottom-4 duration-300 ${
      isError
        ? 'bg-red-50 border-red-200 text-red-700 dark:bg-red-900/30 dark:border-red-800 dark:text-red-400'
        : 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-900/30 dark:border-emerald-800 dark:text-emerald-400'
    }`}>
      {isError ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
      <p>{toast.message}</p>
    </div>
  );
};

const Knowledge = () => {
  const {
    domains, stats, toast,
    badgeToast, dismissBadgeToast,
    addDomain, deleteDomain,
    addChapter, removeChapter, cycleChapter,
    addChapterResource, removeChapterResource,
    setChapterNotes, setLinkedBooks, setChapterLinkedHabits,
    importDomainsFromCatalog,
    notifyFlashcardCreated,
  } = useKnowledgeEngine();

  const [showAddModal, setShowAddModal] = useState(false);
  const [showCatalogModal, setShowCatalogModal] = useState(false);
  const [showAddChapter, setShowAddChapter] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);

  // Starter pack : auto-affichage au premier lancement si arbre vide
  const [starterSeen, setStarterSeen] = useLocalStorage('life_os_knowledge_starter_seen', false);
  const [showStarter, setShowStarter] = useState(false);

  useEffect(() => {
    if (domains.length === 0 && !starterSeen) setShowStarter(true);
  }, [domains.length, starterSeen]);

  // Scroll vers un domaine ciblé via l'URL (#domain-XXX) — utilisé par le pont
  // depuis BooksTab (badge « N domaines ») pour naviguer vers un livre lié.
  useEffect(() => {
    if (!window.location.hash) return;
    const id = window.location.hash.replace('#', '');
    // Retry ponctuel : la DomainCard cible peut ne pas être montée au premier tick
    let attempts = 0;
    const scroll = () => {
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        el.classList.add('ring-2', 'ring-blue-400', 'ring-offset-2');
        setTimeout(() => el.classList.remove('ring-2', 'ring-blue-400', 'ring-offset-2'), 2000);
        return;
      }
      if (attempts++ < 20) setTimeout(scroll, 50);
    };
    scroll();
  }, [domains.length]);

  const dismissStarter = () => { setShowStarter(false); setStarterSeen(true); };

  const atDomainLimit = domains.length >= MAX_DOMAINS;

  const sortedDomains = useMemo(() => {
    // Tri : actifs en tête, puis pristine, puis masterés tout en bas
    const weight = (d) => {
      const mastered = (d.chapters || []).filter(c => c.status === 'acquis').length;
      const touched  = (d.chapters || []).filter(c => c.status === 'en-cours' || c.status === 'acquis').length;
      const total    = (d.chapters || []).length;
      if (total === 0) return 1;          // pristine sans chapitres
      if (mastered === total) return 2;   // tout mastered
      if (touched > 0) return 0;          // actif
      return 1;                           // pristine avec chapitres
    };
    return [...domains].sort((a, b) => weight(a) - weight(b) || b.createdAt - a.createdAt);
  }, [domains]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 text-slate-800 dark:text-slate-200 font-sans p-4 md:p-8 relative transition-colors duration-500 animate-in fade-in slide-in-from-bottom-2 duration-300" translate="no">

      <div className="fixed inset-0 z-0 pointer-events-none opacity-40 dark:hidden bg-[radial-gradient(#CBD5E1_1px,transparent_1px)] bg-[size:24px_24px]" />
      <div className="fixed inset-0 z-0 pointer-events-none hidden dark:block opacity-40 bg-[radial-gradient(#1E293B_1px,transparent_1px)] bg-[size:24px_24px]" />

      <Toast toast={toast} />
      <BadgeUnlockToast badge={badgeToast} onDismiss={dismissBadgeToast} />

      <StarterPackModal
        isOpen={showStarter}
        onClose={dismissStarter}
        title="Tes premiers domaines de connaissance"
        subtitle="Voici 4 chapitres courts sur des sujets variés, pour démarrer léger."
        unitLabel="chapitre"
        groupByLabel="domaine"
        accent="blue"
        selection={KNOWLEDGE_STARTER}
        onAccept={() => {
          importDomainsFromCatalog(KNOWLEDGE_STARTER);
          dismissStarter();
        }}
        onOpenCatalog={() => {
          dismissStarter();
          setShowCatalogModal(true);
        }}
      />

      <AddDomainModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        getIcon={getIcon}
        onSubmit={(input) => {
          addDomain(input);
          setShowAddModal(false);
        }}
      />

      <AddItemModal
        isOpen={showAddChapter}
        onClose={() => setShowAddChapter(false)}
        title="Ajouter un chapitre"
        subtitle="Choisis le domaine où placer ce nouveau chapitre."
        unitLabel="chapitre"
        parentLabel="domaine"
        parents={domains.map((d) => ({ id: d.id, title: d.title }))}
        accent="blue"
        onSubmit={({ parentId, label }) => {
          addChapter(parentId, label);
          setShowAddChapter(false);
        }}
      />

      <KnowledgeCatalogModal
        isOpen={showCatalogModal}
        onClose={() => setShowCatalogModal(false)}
        getIcon={getIcon}
        existingDomains={domains}
        onImport={(selection) => {
          importDomainsFromCatalog(selection);
          setShowCatalogModal(false);
        }}
      />

      {confirmDelete && (
        <ConfirmModal
          message={`Supprimer "${confirmDelete.title}" et tous ses chapitres ?`}
          onConfirm={() => { deleteDomain(confirmDelete.id); setConfirmDelete(null); }}
          onCancel={() => setConfirmDelete(null)}
        />
      )}

      {/* HEADER */}
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4 sticky top-0 bg-[#F8FAFC]/90 dark:bg-slate-950/90 backdrop-blur-sm z-20 py-4 border-b border-slate-100/50 dark:border-slate-800/50 transition-colors duration-500">
        <div className="flex items-center gap-4">
          <Link
            to="/dashboard"
            className="p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <ChevronLeft size={20} className="text-slate-600 dark:text-slate-400" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <BookOpen className="text-blue-600 dark:text-blue-400" /> Connaissances
            </h1>
            {domains.length >= 2 && (
              <div className="flex items-center gap-3 mt-0.5">
                <p className="text-slate-500 dark:text-slate-400 text-sm font-medium">
                  {stats.masteredChapters}/{stats.totalChapters} chapitre{stats.masteredChapters > 1 ? 's' : ''} maîtrisé{stats.masteredChapters > 1 ? 's' : ''}
                </p>
                <span className={`text-xs font-black px-2 py-0.5 rounded-md transition-colors ${
                  atDomainLimit
                    ? 'bg-red-100 dark:bg-red-900/20 text-red-600 dark:text-red-400'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                }`}>
                  {domains.length}/{MAX_DOMAINS}
                </span>
                {stats.inProgressChapters > 0 && (
                  <span className="text-xs text-amber-600 dark:text-amber-400 font-bold">
                    · {stats.inProgressChapters} en cours
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="flex gap-2 flex-wrap">
          <button
            type="button" onClick={() => setShowCatalogModal(true)} disabled={atDomainLimit}
            className="flex items-center gap-2 px-4 py-2 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 font-bold text-sm rounded-xl border border-blue-100 dark:border-blue-800/50 hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Search size={18} />
            <span className="hidden md:inline">Catalogue</span>
          </button>
          {domains.length > 0 && (
            <button
              type="button" onClick={() => setShowAddChapter(true)}
              className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 font-bold text-sm rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <Plus size={18} />
              <span className="hidden md:inline">Chapitre</span>
            </button>
          )}
          <button
            type="button" onClick={() => setShowAddModal(true)} disabled={atDomainLimit}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 dark:bg-blue-700 text-white font-bold text-sm rounded-xl hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors shadow-sm disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Plus size={18} />
            <span className="hidden md:inline">Nouveau domaine</span>
          </button>
        </div>
      </header>

      {/* GRILLE */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-7xl mx-auto pb-10 relative z-10">
        {sortedDomains.map((domain) => (
          <DomainCard
            key={domain.id}
            domain={domain}
            getIcon={getIcon}
            onDelete={(id) => setConfirmDelete(domains.find(d => d.id === id))}
            onCycleChapter={cycleChapter}
            onAddChapter={addChapter}
            onRemoveChapter={removeChapter}
            onFlashcardCreated={notifyFlashcardCreated}
            onNotesSave={setChapterNotes}
            onLinkedBooksSave={setLinkedBooks}
            onChapterLinkedHabitsSave={setChapterLinkedHabits}
            onAddChapterResource={addChapterResource}
            onRemoveChapterResource={removeChapterResource}
            maxChapters={MAX_CHAPTERS}
            maxChapterResources={MAX_CHAPTER_RESOURCES}
          />
        ))}

        {domains.length === 0 && (
          <div className="col-span-full py-20 text-center">
            <div className="w-20 h-20 bg-blue-50 dark:bg-blue-900/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <BookOpen size={40} className="text-blue-400 dark:text-blue-500" />
            </div>
            <h3 className="text-lg font-bold text-slate-700 dark:text-slate-300">
              Aucun domaine pour l'instant
            </h3>
            <p className="text-slate-400 dark:text-slate-500 mb-6 max-w-md mx-auto">
              Les connaissances sont des <strong>domaines de contenu</strong> (Rust, droit, philosophie…),
              distincts des compétences-pratiques. Chaque domaine a ses chapitres et ses flashcards.
            </p>
            <div className="flex gap-3 justify-center flex-wrap">
              <button
                type="button" onClick={() => setShowCatalogModal(true)}
                className="bg-blue-600 dark:bg-blue-700 text-white px-6 py-3 rounded-xl font-bold hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors shadow-lg flex items-center gap-2"
              >
                <Search size={16} /> Ouvrir le Catalogue
              </button>
              <button
                type="button" onClick={() => setShowAddModal(true)}
                className="bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 px-6 py-3 rounded-xl font-bold border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors flex items-center gap-2"
              >
                <Plus size={16} /> Depuis zéro
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Knowledge;

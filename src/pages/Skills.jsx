import React, { useRef, useMemo, useState, useEffect } from 'react';
import { getIcon, ICON_SETS, ICONS } from '../utils/icons';
const {
  ChevronLeft, Plus, Trophy, Handshake, Brain, Clock,
  Lightbulb, ShieldCheck, Briefcase, Star, BookOpen,
  Trash2, X, DownloadCloud, UploadCloud, CheckCircle2, AlertCircle,
  ArrowUpDown, SlidersHorizontal,
} = ICONS;
import { Link } from 'react-router-dom';

import CatalogModal      from '../components/skills/CatalogModal';
import SkillCard         from '../components/skills/SkillCard';
import BadgeUnlockToast  from '../components/skills/BadgeUnlockToast';
import StarterPackModal  from '../components/shared/StarterPackModal';
import AddItemModal      from '../components/shared/AddItemModal';
import { useSkillsEngine, MAX_SKILLS } from '../hooks/useSkillsEngine';
import { useLocalStorage } from '../hooks/useLocalStorage';

// Starter pack éditorial — 6 facettes essentielles et transverses
const SKILLS_STARTER = {
  Relations:      ['Écoute active'],
  Caractère:      ['Intégrité', 'Patience'],
  Discipline:     ['Focus profond', 'Routines matinales'],
  'Vie intérieure': ['Méditation'],
};


// ─────────────────────────────────────────────────────────────────────────────
// TOAST
// ─────────────────────────────────────────────────────────────────────────────
const Toast = ({ toast }) => {
  if (!toast) return null;
  const isError = toast.type === 'error';
  return (
    <div className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-[70] flex items-center gap-3 px-5 py-3 rounded-2xl border shadow-xl text-xs font-black uppercase tracking-widest animate-in slide-in-from-bottom-4 duration-300 ${
      isError
        ? 'bg-red-50 border-red-200 text-red-700 dark:bg-red-900/30 dark:border-red-800 dark:text-red-400'
        : 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-900/30 dark:border-emerald-800 dark:text-emerald-400'
    }`}>
      {isError ? <AlertCircle size={16} className="shrink-0" /> : <CheckCircle2 size={16} className="shrink-0" />}
      <p>{toast.message}</p>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// CONFIRM MODAL
// ─────────────────────────────────────────────────────────────────────────────
const ConfirmModal = ({ message, onConfirm, onCancel }) => {
  // Escape ferme
  React.useEffect(() => {
    const h = (e) => { if (e.key === 'Escape') onCancel(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onCancel]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/20 dark:bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-[2rem] shadow-2xl border border-slate-200 dark:border-slate-800 p-8 max-w-sm w-full mx-4 animate-in zoom-in-95 duration-300">
        <div className="flex items-start justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-red-50 dark:bg-red-900/20 rounded-2xl flex items-center justify-center border border-red-100 dark:border-red-900/30">
              <Trash2 size={20} className="text-red-500 dark:text-red-400" strokeWidth={2.5} />
            </div>
            <p className="text-lg font-black text-slate-800 dark:text-white">Supprimer ?</p>
          </div>
          <button type="button" onClick={onCancel} aria-label="Annuler"
            className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl transition-colors">
            <X size={20} />
          </button>
        </div>
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-8 leading-relaxed">{message}</p>
        <div className="flex gap-3">
          <button type="button" onClick={onCancel}
            className="flex-1 px-4 py-3.5 rounded-2xl text-xs font-black uppercase tracking-widest border-2 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors active:scale-95">
            Annuler
          </button>
          <button type="button" onClick={onConfirm}
            className="flex-1 px-4 py-3.5 rounded-2xl text-xs font-black uppercase tracking-widest bg-red-500 dark:bg-red-600 text-white hover:bg-red-600 dark:hover:bg-red-700 transition-all active:scale-95 shadow-md">
            Supprimer
          </button>
        </div>
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// OPTIONS DE TRI
// ─────────────────────────────────────────────────────────────────────────────
import { STATUS as FACET_STATUS } from '../lib/skillFacets';

const SORT_OPTIONS = [
  { key: 'recent',     label: 'Récent'        },
  { key: 'level_desc', label: 'Niveau ↓'      },
  { key: 'progress',   label: 'Progression ↓' },
  { key: 'toexplore',  label: 'À explorer'    },
];

const isMastered = (f) => f.status === FACET_STATUS.MASTERED || f.done === true;

const sortSkills = (skills, sortKey) => {
  const s = [...skills];
  switch (sortKey) {
    case 'level_desc':
      return s.sort((a, b) => b.level - a.level || b.currentXp - a.currentXp);
    case 'progress': {
      const pct = sk => sk.subSkills.length > 0
        ? sk.subSkills.filter(isMastered).length / sk.subSkills.length
        : 0;
      return s.sort((a, b) => pct(b) - pct(a));
    }
    case 'toexplore': {
      // Compétences avec le plus de facettes non acquises (hors "en-cours")
      const untouched = sk => sk.subSkills.filter(
        f => f.status === FACET_STATUS.UNTOUCHED || (f.status === undefined && !f.done)
      ).length;
      return s.sort((a, b) => untouched(b) - untouched(a));
    }
    default: return s; // 'recent' = ordre d'insertion (déjà trié)
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// PAGE
// ─────────────────────────────────────────────────────────────────────────────
const Skills = () => {
  const fileInputRef = useRef(null);

  const {
    skills, newSkillName, setNewSkillName,
    showCatalog, setShowCatalog,
    confirmModal, setConfirmModal,
    toast,
    badgeToast, dismissBadgeToast,
    importFacetsFromCatalog, handleAddSkill,
    addSubSkill, cycleFacetStatus,
    addSubSkillResource, removeSubSkillResource,
    setFacetLinkedHabits,
    deleteSkill, confirmDelete,
    exportSkills, importSkills,
    MAX_SUB_SKILLS, MAX_RESOURCES,
  } = useSkillsEngine();

  // ── Ajout libre d'une facette (picker de parent + XP) ────────────────────
  const [showAddItem, setShowAddItem] = useState(false);

  // ── Starter pack : auto-affichage si arbre vide et jamais vu ──────────────
  const [starterSeen, setStarterSeen] = useLocalStorage('life_os_skills_starter_seen', false);
  const [showStarter, setShowStarter] = useState(false);

  useEffect(() => {
    if (skills.length === 0 && !starterSeen) {
      setShowStarter(true);
    }
  }, [skills.length, starterSeen]);

  const dismissStarter = () => { setShowStarter(false); setStarterSeen(true); };

  // ── Tri ───────────────────────────────────────────────────────────────────
  const [sortKey, setSortKey] = useLocalStorage('life_os_skills_sort', 'recent');
  const [showSortMenu, setShowSortMenu] = useState(false);

  const sortedSkills = useMemo(() => sortSkills(skills, sortKey), [skills, sortKey]);

  const totalLevel = useMemo(
    () => skills.reduce((acc, s) => acc + (s.level || 0), 0),
    [skills]
  );

  const atSkillLimit  = skills.length >= MAX_SKILLS;
  const currentSortLabel = SORT_OPTIONS.find(o => o.key === sortKey)?.label ?? 'Trier';

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 text-slate-800 dark:text-slate-200 font-sans p-4 md:p-8 relative transition-colors duration-500 animate-in fade-in slide-in-from-bottom-2 duration-300" translate="no">

      {/* BACKGROUND */}
      <div className="fixed inset-0 z-0 pointer-events-none opacity-40 dark:hidden bg-[radial-gradient(#CBD5E1_1px,transparent_1px)] bg-[size:24px_24px]" />
      <div className="fixed inset-0 z-0 pointer-events-none hidden dark:block opacity-40 bg-[radial-gradient(#1E293B_1px,transparent_1px)] bg-[size:24px_24px]" />

      <Toast toast={toast} />
      <BadgeUnlockToast badge={badgeToast} onDismiss={dismissBadgeToast} />

      <AddItemModal
        isOpen={showAddItem}
        onClose={() => setShowAddItem(false)}
        title="Ajouter une facette"
        subtitle="Choisis la compétence où la placer, puis son niveau de difficulté."
        unitLabel="facette"
        parentLabel="compétence"
        parents={skills.map((s) => ({ id: s.id, title: s.title }))}
        xpLevels={[20, 50, 80]}
        accent="purple"
        onSubmit={({ parentId, label, xp }) => {
          addSubSkill(parentId, label, xp);
          setShowAddItem(false);
        }}
      />

      <StarterPackModal
        isOpen={showStarter}
        onClose={dismissStarter}
        title="Ton arbre de compétences"
        subtitle="Voici 6 facettes essentielles, choisies pour lancer une base équilibrée."
        unitLabel="facette"
        groupByLabel="compétence"
        accent="purple"
        selection={SKILLS_STARTER}
        onAccept={() => {
          importFacetsFromCatalog(SKILLS_STARTER);
          dismissStarter();
        }}
        onOpenCatalog={() => {
          dismissStarter();
          setShowCatalog(true);
        }}
      />

      <CatalogModal
        isOpen={showCatalog}
        onClose={() => setShowCatalog(false)}
        onImport={importFacetsFromCatalog}
        getIcon={getIcon}
        existingSkills={skills}
      />

      {confirmModal && (
        <ConfirmModal
          message={`Supprimer "${confirmModal.title}" et tout son historique ?`}
          onConfirm={confirmDelete}
          onCancel={() => setConfirmModal(null)}
        />
      )}

      {/* HEADER */}
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4 sticky top-0 bg-[#F8FAFC]/90 dark:bg-slate-950/90 backdrop-blur-sm z-20 py-4 border-b border-slate-100/50 dark:border-slate-800/50 transition-colors duration-500">
        <div className="flex items-center gap-4">
          <Link to="/dashboard"
            className="p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
            <ChevronLeft size={20} className="text-slate-600 dark:text-slate-400" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Trophy className="text-purple-600 dark:text-purple-400" /> Arbre de Compétences
            </h1>
            {/* Bloc méta (tri, export, niveau global) masqué sous 2 compétences.
                Avec 1 seule compétence, ces contrôles n'ont pas d'utilité
                (rien à trier, peu à exporter, le niveau est visible sur la
                carte elle-même). Apparaît dès la 2e compétence. */}
            {skills.length >= 2 && (
              <div className="flex items-center gap-3 mt-0.5">
                <p className="text-slate-500 dark:text-slate-400 text-sm font-medium">
                  Niveau Global : {totalLevel}
                </p>
                <span className={`text-xs font-black px-2 py-0.5 rounded-md transition-colors ${
                  atSkillLimit
                    ? 'bg-red-100 dark:bg-red-900/20 text-red-600 dark:text-red-400'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                }`}>
                  {skills.length}/{MAX_SKILLS}
                </span>

                {/* Export / Import */}
                <div className="flex items-center gap-1 border-l border-slate-200 dark:border-slate-700 pl-3">
                  <button type="button" onClick={exportSkills}
                    title="Exporter les compétences" aria-label="Exporter les compétences"
                    className="p-1.5 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 rounded-lg transition-colors">
                    <DownloadCloud size={15} />
                  </button>
                  <button type="button" onClick={() => fileInputRef.current?.click()}
                    title="Importer des compétences" aria-label="Importer des compétences"
                    className="p-1.5 text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 rounded-lg transition-colors">
                    <UploadCloud size={15} />
                  </button>
                  <input type="file" ref={fileInputRef} onChange={importSkills} accept=".json" className="hidden" />
                </div>

                {/* Tri — dropdown */}
                <div className="relative border-l border-slate-200 dark:border-slate-700 pl-3">
                  <button type="button" onClick={() => setShowSortMenu(v => !v)}
                    className="flex items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 px-2 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                    <SlidersHorizontal size={13} />
                    <span className="hidden md:inline">{currentSortLabel}</span>
                    <ArrowUpDown size={11} className="opacity-50" />
                  </button>

                  {showSortMenu && (
                    <>
                      {/* Overlay pour fermer au clic extérieur */}
                      <div className="fixed inset-0 z-10" onClick={() => setShowSortMenu(false)} />
                      <div className="absolute top-full left-0 mt-1.5 z-20 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg overflow-hidden min-w-[150px] animate-in fade-in slide-in-from-top-2 duration-150">
                        {SORT_OPTIONS.map(opt => (
                          <button key={opt.key} type="button"
                            onClick={() => { setSortKey(opt.key); setShowSortMenu(false); }}
                            className={`w-full text-left px-4 py-2.5 text-xs font-bold transition-colors flex items-center justify-between gap-3 ${
                              sortKey === opt.key
                                ? 'bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-400'
                                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                            }`}>
                            {opt.label}
                            {sortKey === opt.key && <span className="text-purple-500 dark:text-purple-400">✓</span>}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-2 w-full md:w-auto flex-wrap">
          <button type="button" onClick={() => setShowCatalog(true)} disabled={atSkillLimit}
            className="flex items-center gap-2 px-4 py-2 bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-400 font-bold text-sm rounded-xl border border-purple-100 dark:border-purple-800/50 hover:bg-purple-100 dark:hover:bg-purple-900/40 transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
            <BookOpen size={18} />
            <span className="hidden md:inline">Catalogue</span>
          </button>

          {/* Ajout libre d'une facette — picker de parent + XP */}
          {skills.length > 0 && (
            <button
              type="button"
              onClick={() => setShowAddItem(true)}
              className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 font-bold text-sm rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <Plus size={18} />
              <span className="hidden md:inline">Facette</span>
            </button>
          )}

          <form onSubmit={handleAddSkill}
            className="flex gap-2 bg-white dark:bg-slate-900 p-1.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm focus-within:ring-2 focus-within:ring-purple-100 dark:focus-within:ring-purple-900/30 transition-all">
            <input type="text"
              placeholder={atSkillLimit ? `Limite atteinte (${MAX_SKILLS})` : 'Nouvelle compétence...'}
              disabled={atSkillLimit}
              className="px-4 py-2 text-sm focus:outline-none w-full md:w-48 bg-transparent text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 disabled:opacity-50"
              value={newSkillName}
              onChange={e => setNewSkillName(e.target.value)}
            />
            <button type="submit" disabled={atSkillLimit}
              className="bg-purple-600 dark:bg-purple-700 text-white px-3 py-2 rounded-lg text-sm font-bold hover:bg-purple-700 dark:hover:bg-purple-600 transition-all shadow-md disabled:opacity-40 disabled:cursor-not-allowed">
              <Plus size={18} />
            </button>
          </form>
        </div>
      </header>

      {/* GRILLE */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-7xl mx-auto pb-10 relative z-10">
        {sortedSkills.map((skill) => (
          <SkillCard
            key={skill.id}
            skill={skill}
            getIcon={getIcon}
            onDelete={deleteSkill}
            onCycleFacetStatus={cycleFacetStatus}
            onAddSubSkill={addSubSkill}
            onAddSubSkillResource={addSubSkillResource}
            onRemoveSubSkillResource={removeSubSkillResource}
            onSetFacetLinkedHabits={setFacetLinkedHabits}
            maxSubSkills={MAX_SUB_SKILLS}
            maxResources={MAX_RESOURCES}
          />
        ))}

        {skills.length === 0 && (
          <div className="col-span-full py-20 text-center">
            <div className="w-20 h-20 bg-purple-50 dark:bg-purple-900/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <BookOpen size={40} className="text-purple-400 dark:text-purple-500" />
            </div>
            <h3 className="text-lg font-bold text-slate-700 dark:text-slate-300">Ton arbre est vide</h3>
            <p className="text-slate-400 dark:text-slate-500 mb-6">
              Commence par importer des compétences depuis le catalogue.
            </p>
            <button type="button" onClick={() => setShowCatalog(true)}
              className="bg-purple-600 dark:bg-purple-700 text-white px-6 py-3 rounded-xl font-bold hover:bg-purple-700 dark:hover:bg-purple-600 transition-colors shadow-lg">
              Ouvrir le Catalogue
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Skills;
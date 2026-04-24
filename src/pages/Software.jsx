import React, { useRef, useState, useEffect, useMemo } from 'react';
import {
  MonitorSmartphone, Plus, ChevronLeft, Box, CreditCard, ChevronRight,
  Trash2, X, FilterX, Search, ArrowDownAZ, Clock, Tag,
  Archive, ChevronDown, Check, SlidersHorizontal,
  CheckCircle2, AlertCircle, AlertTriangle, Download, Upload,
  LayoutGrid, List as ListIcon, CheckSquare, Undo2, AlertOctagon,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  DndContext, closestCenter, PointerSensor, KeyboardSensor,
  useSensor, useSensors,
} from '@dnd-kit/core';
import { SortableContext, rectSortingStrategy, sortableKeyboardCoordinates } from '@dnd-kit/sortable';

import AppFormModal      from '../components/software/AppFormModal';
import AppCard           from '../components/software/AppCard';
import SoftwareTable     from '../components/software/SoftwareTable';
import BulkActionBar     from '../components/software/BulkActionBar';
import useSoftwareEngine from '../hooks/useSoftwareEngine';
import { categoriesList } from '../config/softwareConfig';

// ─────────────────────────────────────────────────────────────────────────────
// CONFIRM MODAL
// ─────────────────────────────────────────────────────────────────────────────
const ConfirmModal = ({ message, onConfirm, onCancel }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/20 dark:bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
    <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 max-w-sm w-full mx-4 animate-in zoom-in-95 duration-300 slide-in-from-bottom-4">
      <div className="flex items-start justify-between mb-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-red-50 dark:bg-red-900/20 rounded-xl flex items-center justify-center border border-red-100 dark:border-red-800/50">
            <Trash2 size={18} className="text-red-500 dark:text-red-400" strokeWidth={2.5} />
          </div>
          <p className="text-base font-black text-slate-800 dark:text-slate-100">Supprimer l'outil ?</p>
        </div>
        <button type="button" onClick={onCancel} aria-label="Annuler"
          className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer active:scale-95">
          <X size={18} aria-hidden="true" />
        </button>
      </div>
      <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">{message}</p>
      <div className="flex gap-3">
        <button type="button" onClick={onCancel}
          className="flex-1 px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest border-2 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors active:scale-95 cursor-pointer">
          Annuler
        </button>
        <button type="button" onClick={onConfirm}
          className="flex-1 px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest bg-red-500 text-white hover:bg-red-600 transition-all active:scale-95 shadow-md cursor-pointer">
          Supprimer
        </button>
      </div>
    </div>
  </div>
);

// ─────────────────────────────────────────────────────────────────────────────
// IMPORT TOAST
// ─────────────────────────────────────────────────────────────────────────────
const ImportToast = ({ toast }) => {
  if (!toast) return null;
  const styles = {
    success: { wrap: 'bg-emerald-50 dark:bg-emerald-900/30 border-emerald-200 dark:border-emerald-800/50', text: 'text-emerald-700 dark:text-emerald-300', Icon: CheckCircle2 },
    warn   : { wrap: 'bg-amber-50 dark:bg-amber-900/30 border-amber-200 dark:border-amber-800/50',       text: 'text-amber-700 dark:text-amber-300',     Icon: AlertTriangle },
    error  : { wrap: 'bg-red-50 dark:bg-red-900/30 border-red-200 dark:border-red-800/50',               text: 'text-red-700 dark:text-red-300',         Icon: AlertCircle },
  };
  const s = styles[toast.type] || styles.success;
  return (
    <div className={`fixed bottom-24 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2.5 px-5 py-3 rounded-2xl border shadow-lg animate-in fade-in slide-in-from-bottom-4 duration-300 ${s.wrap}`}>
      <s.Icon size={15} className={s.text} strokeWidth={2.5} aria-hidden="true" />
      <p className={`text-xs font-black ${s.text}`}>{toast.message}</p>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// #14 — UNDO SNACKBAR
// ─────────────────────────────────────────────────────────────────────────────
const UndoSnackbar = ({ pending, onUndo }) => {
  if (!pending) return null;
  const count = pending.apps?.length || 0;
  return (
    <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-4 py-2.5 bg-slate-900 dark:bg-slate-800 text-white rounded-2xl shadow-2xl border border-slate-700 animate-in fade-in slide-in-from-bottom-4 duration-300">
      <Trash2 size={14} className="text-slate-300" />
      <span className="text-xs font-black">
        {count} app{count > 1 ? 's' : ''} supprimée{count > 1 ? 's' : ''}
      </span>
      <button type="button" onClick={onUndo}
        className="flex items-center gap-1 px-3 py-1 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-[10px] font-black uppercase tracking-widest transition-colors cursor-pointer active:scale-95">
        <Undo2 size={11} />
        Annuler
      </button>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// CATEGORY DROPDOWN
// ─────────────────────────────────────────────────────────────────────────────
const CategoryDropdown = ({ categories, activeCategory, onChange, categoryCounts }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  useEffect(() => {
    const h = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', h);
    return () => document.removeEventListener('keydown', h);
  }, []);

  const allCats    = ['Toutes', ...categories];
  const isFiltered = activeCategory !== 'Toutes';

  return (
    <div ref={ref} className="relative shrink-0">
      <button type="button" onClick={() => setOpen(v => !v)}
        aria-expanded={open} aria-haspopup="listbox"
        className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest border transition-all active:scale-95 cursor-pointer whitespace-nowrap ${
          isFiltered
            ? 'bg-slate-900 dark:bg-indigo-600 text-white border-slate-900 dark:border-indigo-600 shadow-md'
            : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
        }`}>
        <SlidersHorizontal size={13} aria-hidden="true" />
        <span className="max-w-35 truncate">
          {activeCategory === 'Toutes' ? 'Catégorie' : activeCategory}
        </span>
        {isFiltered && (
          <span className="bg-white/20 text-white text-[9px] font-black px-1.5 py-0.5 rounded-md">
            {categoryCounts[activeCategory] ?? 0}
          </span>
        )}
        <ChevronDown size={13} className={`shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>

      {open && (
        <div role="listbox" aria-label="Catégories"
          className="absolute left-0 top-full mt-2 z-40 w-64 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xl dark:shadow-black/30 overflow-hidden animate-in fade-in zoom-in-95 slide-in-from-top-1 duration-150">
          <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-100 dark:border-slate-700/60">
            <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">
              Filtrer par catégorie
            </p>
          </div>
          <div className="p-1.5 flex flex-col gap-0.5 max-h-72 overflow-y-auto" style={{ scrollbarWidth: 'thin' }}>
            {allCats.map(cat => {
              const isActive = activeCategory === cat;
              const count    = categoryCounts[cat] ?? 0;
              if (count === 0 && cat !== 'Toutes') return null;
              return (
                <button key={cat} type="button" role="option" aria-selected={isActive}
                  onClick={() => { onChange(cat); setOpen(false); }}
                  className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest text-left transition-all active:scale-95 cursor-pointer ${
                    isActive
                      ? 'bg-slate-900 dark:bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                  }`}>
                  <span className="truncate">{cat === 'Toutes' ? 'Toutes les catégories' : cat}</span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`text-[9px] px-1.5 py-0.5 rounded-md font-black ${
                      isActive ? 'bg-white/20 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
                    }`}>{count}</span>
                    {isActive && <Check size={12} strokeWidth={3} aria-hidden="true" />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// SORT SEGMENT
// ─────────────────────────────────────────────────────────────────────────────
const SortSegment = ({ sortBy, setSortBy }) => {
  const opts = [
    { value: 'name',     icon: ArrowDownAZ, label: 'A→Z'       },
    { value: 'cost',     icon: CreditCard,  label: 'Coût'      },
    { value: 'date',     icon: Clock,       label: 'Récent'    },
    { value: 'category', icon: Tag,         label: 'Catégorie' },
  ];

  return (
    <div className="flex items-center bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-1 gap-0.5 shadow-sm">
      {opts.map(({ value, icon: Icon, label }) => {
        const isActive = sortBy === value;
        return (
          <button key={value} type="button" onClick={() => setSortBy(value)}
            title={`Trier : ${label}`} aria-label={`Trier ${label}`} aria-pressed={isActive}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer active:scale-95 ${
              isActive
                ? 'bg-slate-900 dark:bg-indigo-600 text-white shadow-sm'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/50'
            }`}>
            <Icon size={13} aria-hidden="true" />
            <span className="hidden sm:inline uppercase tracking-widest">{label}</span>
          </button>
        );
      })}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// #17 — VIEW MODE TOGGLE
// ─────────────────────────────────────────────────────────────────────────────
const ViewModeToggle = ({ mode, onChange }) => (
  <div className="flex items-center bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-1 gap-0.5 shadow-sm">
    {[
      { value: 'grid',  icon: LayoutGrid, label: 'Grille'  },
      { value: 'table', icon: ListIcon,   label: 'Tableau' },
    ].map(({ value, icon: Icon, label }) => {
      const isActive = mode === value;
      return (
        <button key={value} type="button" onClick={() => onChange(value)}
          aria-pressed={isActive} title={label}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer active:scale-95 ${
            isActive
              ? 'bg-slate-900 dark:bg-indigo-600 text-white shadow-sm'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
          }`}>
          <Icon size={13} />
        </button>
      );
    })}
  </div>
);

// ─────────────────────────────────────────────────────────────────────────────
// PAGE PRINCIPALE
// ─────────────────────────────────────────────────────────────────────────────
const Software = () => {
  const {
    apps, filteredApps, getActiveSub, allTags,
    totalMonthlyCost, totalAnnualCost, categoryCounts, expirationStats,
    modalState, openAdd, openEdit, closeModal, handleSave,
    activeCategory, setActiveCategory,
    showSubOnly, setShowSubOnly,
    showArchived, setShowArchived,
    showExpiringOnly, setShowExpiringOnly,
    activeTag, setActiveTag,
    confirmModal, setConfirmModal, deleteApp, confirmDelete,
    pendingUndo, undoDelete,
    selectedIds, toggleSelected, clearSelection, selectAll,
    bulkDelete, bulkArchive, bulkRestore,
    searchQuery, setSearchQuery,
    sortBy, setSortBy,
    duplicateError, setDuplicateError,
    hasFilters,
    draggingId, handleDndStart, handleDndEnd, handleDndCancel, dragEnabled,
    handleExport, handleImport,
    importToast,
    viewMode, setViewMode,
  } = useSoftwareEngine();

  // #1 — Import file hidden
  const fileInputRef = useRef(null);
  const onImportClick  = () => fileInputRef.current?.click();
  const onFileSelected = (e) => {
    const file = e.target.files?.[0];
    if (file) handleImport(file);
    e.target.value = '';
  };

  // #18 — Mode sélection bulk (toggle)
  const [selectionMode, setSelectionMode] = useState(false);

  // #7 — dnd-kit sensors
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  // Focus recherche via ref (shortcut `/`)
  const searchInputRef = useRef(null);

  // #16 — Raccourcis clavier
  useEffect(() => {
    const onKey = (e) => {
      const tag = (e.target?.tagName || '').toLowerCase();
      const isTyping = tag === 'input' || tag === 'textarea' || e.target?.isContentEditable;

      // Ctrl+Z / Cmd+Z → undo si pending
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && pendingUndo) {
        e.preventDefault();
        undoDelete();
        return;
      }

      if (isTyping) return;

      if (e.key === '/') { e.preventDefault(); searchInputRef.current?.focus(); }
      else if (e.key === 'n' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); openAdd(); }
      else if (e.key === 'v' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); setViewMode(viewMode === 'grid' ? 'table' : 'grid'); }
      else if (e.key === 's' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); setSelectionMode(m => !m); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [openAdd, viewMode, setViewMode, pendingUndo, undoDelete]);

  const archivedCount = useMemo(() => apps.filter(a => a.status === 'archivé').length, [apps]);

  const resetFilters = () => {
    setActiveCategory('Toutes');
    setShowSubOnly(false);
    setShowArchived(false);
    setShowExpiringOnly(false);
    setActiveTag(null);
    setSearchQuery('');
  };

  const handleSelectAllVisible = () => {
    selectAll(filteredApps.map(a => a.id));
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 text-slate-800 dark:text-slate-200 font-sans p-4 md:p-8 relative transition-colors duration-300 animate-in fade-in slide-in-from-bottom-2 duration-300" translate="no">

      <div className="fixed inset-0 z-0 pointer-events-none opacity-40 dark:hidden"
        style={{ backgroundImage: 'radial-gradient(#CBD5E1 1px, transparent 1px)', backgroundSize: '24px 24px' }} />
      <div className="fixed inset-0 z-0 pointer-events-none hidden dark:block opacity-25"
        style={{ backgroundImage: 'radial-gradient(#1E293B 1px, transparent 1px)', backgroundSize: '24px 24px' }} />

      <ImportToast toast={importToast} />
      <UndoSnackbar pending={pendingUndo} onUndo={undoDelete} />
      <BulkActionBar
        count={selectedIds.size}
        onClear={clearSelection}
        onSelectAllVisible={handleSelectAllVisible}
        onArchive={bulkArchive}
        onRestore={bulkRestore}
        onDelete={bulkDelete}
        showingArchived={showArchived}
      />

      {confirmModal && (
        <ConfirmModal
          message={`"${confirmModal.appName}" sera supprimée. Vous pourrez annuler pendant 6 secondes.`}
          onConfirm={confirmDelete}
          onCancel={() => setConfirmModal(null)}
        />
      )}

      <AppFormModal
        isOpen={modalState.open}
        initialApp={modalState.app}
        onClose={closeModal}
        onSave={handleSave}
        duplicateError={duplicateError}
        setDuplicateError={setDuplicateError}
      />

      <div className="max-w-7xl mx-auto relative z-10">

        {/* ── HEADER ── */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-5 animate-in fade-in slide-in-from-top-4 duration-500">
          <div className="flex items-center gap-4">
            <Link to="/dashboard" aria-label="Retour au dashboard"
              className="p-2.5 bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:-translate-x-1 transition-all active:scale-95 cursor-pointer">
              <ChevronLeft size={20} strokeWidth={2.5} />
            </Link>
            <div>
              <h1 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white flex items-center gap-3 tracking-tight">
                <div className="p-2 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-xl border border-indigo-100 dark:border-indigo-800/50">
                  <MonitorSmartphone size={20} strokeWidth={2.5} aria-hidden="true" />
                </div>
                Vos applications
              </h1>
              <p className="text-slate-500 dark:text-slate-400 text-xs font-bold mt-0.5 ml-1">
                Gérez vos outils et abonnements · <kbd className="text-[9px] bg-slate-100 dark:bg-slate-800 px-1 rounded">/</kbd> rechercher · <kbd className="text-[9px] bg-slate-100 dark:bg-slate-800 px-1 rounded">n</kbd> ajouter · <kbd className="text-[9px] bg-slate-100 dark:bg-slate-800 px-1 rounded">v</kbd> vue
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={onFileSelected}
              className="hidden"
              aria-hidden="true"
            />

            <button type="button"
              onClick={() => setSelectionMode(m => !m)}
              aria-pressed={selectionMode}
              title="Mode sélection (s)"
              className={`px-4 py-2.5 rounded-xl text-xs uppercase tracking-widest font-black flex items-center gap-2 border transition-all active:scale-95 cursor-pointer ${
                selectionMode
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-md'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}>
              <CheckSquare size={14} strokeWidth={2.5} />
              <span className="hidden sm:inline">Sélection</span>
            </button>

            <button type="button" onClick={onImportClick}
              title="Importer un fichier JSON"
              className="bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 px-4 py-2.5 rounded-xl text-xs uppercase tracking-widest font-black flex items-center gap-2 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 shadow-sm transition-all active:scale-95 cursor-pointer">
              <Upload size={14} strokeWidth={2.5} />
              <span className="hidden sm:inline">Importer</span>
            </button>

            <button type="button" onClick={handleExport}
              disabled={apps.length === 0}
              title="Exporter"
              className="bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 px-4 py-2.5 rounded-xl text-xs uppercase tracking-widest font-black flex items-center gap-2 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 shadow-sm transition-all active:scale-95 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed">
              <Download size={14} strokeWidth={2.5} />
              <span className="hidden sm:inline">Exporter</span>
            </button>

            <button type="button" onClick={openAdd}
              title="Ajouter (n)"
              className="bg-slate-900 dark:bg-indigo-600 text-white px-5 py-2.5 rounded-xl text-xs uppercase tracking-widest font-black flex items-center gap-2 hover:bg-indigo-600 dark:hover:bg-indigo-700 shadow-md hover:shadow-xl hover:shadow-indigo-500/20 transition-all active:scale-95 cursor-pointer">
              <Plus size={16} strokeWidth={2.5} /> Ajouter
            </button>
          </div>
        </header>

        {/* ── KPIs ── */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-8 animate-in fade-in slide-in-from-bottom-4 duration-500 [animation-fill-mode:both]"
          style={{ animationDelay: '100ms' }}>

          <button type="button" onClick={resetFilters}
            className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200/60 dark:border-slate-800 shadow-sm flex items-center gap-4 group hover:border-indigo-300 dark:hover:border-indigo-700/60 hover:shadow-md transition-all cursor-pointer text-left active:scale-95 w-full">
            <div className="w-12 h-12 bg-indigo-50 dark:bg-indigo-900/30 rounded-xl flex items-center justify-center text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-800/50 shadow-inner group-hover:scale-110 transition-all duration-300">
              <Box size={20} strokeWidth={2.5} />
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">Applications</p>
              <p className="text-3xl font-black text-slate-900 dark:text-white leading-none">{apps.length}</p>
            </div>
          </button>

          <Link to="/finance"
            className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200/60 dark:border-slate-800 shadow-sm flex items-center gap-4 group hover:border-emerald-300 dark:hover:border-emerald-700/60 hover:shadow-md transition-all cursor-pointer active:scale-95">
            <div className="w-12 h-12 bg-emerald-50 dark:bg-emerald-900/30 rounded-xl flex items-center justify-center text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-800/50 shadow-inner group-hover:scale-110 transition-all duration-300">
              <CreditCard size={20} strokeWidth={2.5} />
            </div>
            <div className="flex-1">
              <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">Coût mensuel</p>
              <p className="text-3xl font-black text-slate-900 dark:text-white leading-none">
                {totalMonthlyCost.toFixed(2)}&nbsp;<span className="text-xl text-slate-400 dark:text-slate-500">€</span>
              </p>
              <p className="text-[10px] text-slate-400 dark:text-slate-500 font-bold mt-1">{totalAnnualCost.toFixed(2)} €/an</p>
            </div>
            <ChevronRight size={18} className="text-slate-300 dark:text-slate-600 group-hover:text-emerald-500 transition-colors" />
          </Link>

          {/* #2 — KPI expirations cliquable */}
          <button type="button" onClick={() => setShowExpiringOnly(v => !v)}
            aria-pressed={showExpiringOnly}
            className={`bg-white dark:bg-slate-900 p-5 rounded-3xl border shadow-sm flex items-center gap-4 group hover:shadow-md transition-all cursor-pointer text-left active:scale-95 w-full ${
              showExpiringOnly
                ? 'border-red-400 dark:border-red-600 ring-2 ring-red-100 dark:ring-red-900/30'
                : 'border-slate-200/60 dark:border-slate-800 hover:border-red-300'
            }`}>
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center border shadow-inner group-hover:scale-110 transition-all duration-300 ${
              expirationStats.expired > 0
                ? 'bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 border-red-100 dark:border-red-800/50'
                : 'bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 border-amber-100 dark:border-amber-800/50'
            }`}>
              <AlertOctagon size={20} strokeWidth={2.5} />
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">Expirent ≤ 30j</p>
              <p className="text-3xl font-black text-slate-900 dark:text-white leading-none">
                {expirationStats.total}
              </p>
              <p className="text-[10px] text-slate-400 dark:text-slate-500 font-bold mt-1">
                {expirationStats.expired > 0 ? `${expirationStats.expired} expirée(s) · ` : ''}
                {expirationStats.soon} bientôt
              </p>
            </div>
          </button>

          <button type="button" onClick={() => setShowArchived(v => !v)}
            className={`bg-white dark:bg-slate-900 p-5 rounded-3xl border shadow-sm flex items-center gap-4 group hover:shadow-md transition-all cursor-pointer text-left active:scale-95 w-full ${
              showArchived
                ? 'border-slate-400 dark:border-slate-600'
                : 'border-slate-200/60 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-600'
            }`}>
            <div className="w-12 h-12 bg-slate-100 dark:bg-slate-800 rounded-xl flex items-center justify-center text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700 shadow-inner group-hover:scale-110 transition-all duration-300">
              <Archive size={20} strokeWidth={2.5} />
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">Archivées</p>
              <p className="text-3xl font-black text-slate-900 dark:text-white leading-none">{archivedCount}</p>
              <p className="text-[10px] text-slate-400 dark:text-slate-500 font-bold mt-1">
                {showArchived ? 'Cliquer pour masquer' : 'Cliquer pour afficher'}
              </p>
            </div>
          </button>
        </div>

        {/* ── BARRE FILTRES ── */}
        <div className="flex flex-col gap-3 mb-6 animate-in fade-in duration-500 [animation-fill-mode:both]"
          style={{ animationDelay: '150ms' }}>
          <div className="flex flex-col lg:flex-row items-start lg:items-center gap-3">

            <div className="relative flex-1 w-full group">
              <Search size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 group-focus-within:text-indigo-500 dark:group-focus-within:text-indigo-400 transition-colors pointer-events-none" aria-hidden="true" />
              <input ref={searchInputRef} type="text"
                placeholder="Rechercher (fuzzy) — nom, rôle, tag, catégorie…"
                aria-label="Rechercher une application"
                value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-9 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-bold text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 outline-none focus:ring-2 focus:ring-indigo-400/30 dark:focus:ring-indigo-500/30 focus:border-indigo-300 dark:focus:border-indigo-600 transition-all shadow-sm" />
              {searchQuery && (
                <button type="button" onClick={() => setSearchQuery('')} aria-label="Effacer la recherche"
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 transition-all cursor-pointer active:scale-90">
                  <X size={12} strokeWidth={3} aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              <CategoryDropdown
                categories={categoriesList}
                activeCategory={activeCategory}
                onChange={setActiveCategory}
                categoryCounts={categoryCounts}
              />

              <button type="button" onClick={() => setShowSubOnly(v => !v)}
                aria-pressed={showSubOnly}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest border transition-all active:scale-95 cursor-pointer ${
                  showSubOnly
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-md'
                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700'
                }`}>
                <CreditCard size={13} strokeWidth={2.5} />
                <span className="hidden sm:inline">Abonnements</span>
              </button>

              {hasFilters && (
                <button type="button" onClick={resetFilters}
                  title="Réinitialiser les filtres"
                  className="p-2.5 rounded-xl text-slate-400 dark:text-slate-500 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 border border-dashed border-slate-200 dark:border-slate-700 transition-all cursor-pointer active:scale-95 animate-in fade-in duration-150">
                  <FilterX size={15} />
                </button>
              )}

              <div className="w-px h-7 bg-slate-200 dark:bg-slate-700 hidden sm:block" aria-hidden="true" />

              <SortSegment sortBy={sortBy} setSortBy={setSortBy} />
              <ViewModeToggle mode={viewMode} onChange={setViewMode} />
            </div>
          </div>

          {/* #5 — Tag filter row */}
          {allTags.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap">
              <Tag size={11} className="text-slate-400 shrink-0" aria-hidden="true" />
              {allTags.map(t => {
                const isActive = activeTag === t;
                return (
                  <button key={t} type="button"
                    onClick={() => setActiveTag(isActive ? null : t)}
                    aria-pressed={isActive}
                    className={`text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded-lg transition-all cursor-pointer active:scale-95 ${
                      isActive
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700 hover:border-indigo-300'
                    }`}>
                    #{t}
                  </button>
                );
              })}
            </div>
          )}

          {searchQuery && (
            <p className="text-xs font-bold text-slate-400 dark:text-slate-500 animate-in fade-in duration-150">
              <span className="text-indigo-500 dark:text-indigo-400 font-black">{filteredApps.length}</span>
              {' '}résultat{filteredApps.length !== 1 ? 's' : ''} pour « {searchQuery} »
            </p>
          )}
        </div>

        {/* ── CONTENU ── */}
        {filteredApps.length === 0 ? (
          <div className="py-16 flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm rounded-3xl border border-dashed border-slate-200 dark:border-slate-800 shadow-sm animate-in fade-in zoom-in-95 duration-500">
            <div className="w-20 h-20 bg-white dark:bg-slate-800 shadow-sm border border-slate-100 dark:border-slate-700 rounded-[1.5rem] flex items-center justify-center mb-5">
              <FilterX size={32} className="text-slate-300 dark:text-slate-600" strokeWidth={1.5} />
            </div>
            <h3 className="font-black text-base uppercase tracking-widest text-slate-800 dark:text-slate-200 mb-2">Aucun résultat</h3>
            <p className="text-xs font-bold text-slate-400 dark:text-slate-500 text-center max-w-sm mb-6">
              {searchQuery
                ? `Aucune application ne correspond à "${searchQuery}".`
                : 'Aucune application ne correspond aux filtres actifs.'}
            </p>
            <button type="button" onClick={resetFilters}
              className="px-5 py-2.5 bg-slate-900 dark:bg-slate-700 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-slate-800 dark:hover:bg-slate-600 shadow-md transition-all active:scale-95 cursor-pointer">
              Réinitialiser les filtres
            </button>
          </div>
        ) : viewMode === 'table' ? (
          <SoftwareTable
            apps={filteredApps}
            getActiveSub={getActiveSub}
            onEdit={openEdit}
            onDelete={deleteApp}
            selectable={selectionMode}
            selectedIds={selectedIds}
            onToggleSelect={toggleSelected}
            onSelectAll={selectAll}
          />
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragStart={handleDndStart}
            onDragEnd={handleDndEnd}
            onDragCancel={handleDndCancel}
          >
            <SortableContext items={filteredApps.map(a => a.id)} strategy={rectSortingStrategy}>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 pb-24">
                {filteredApps.map((app, index) => (
                  <div key={app.id}
                    className="animate-in fade-in slide-in-from-bottom-4 duration-500 [animation-fill-mode:both]"
                    style={{ animationDelay: `${Math.min(index * 30, 600)}ms` }}>
                    <AppCard
                      app={app}
                      activeSub={getActiveSub(app.name)}
                      onDelete={deleteApp}
                      onEdit={openEdit}
                      sortable={dragEnabled}
                      selectable={selectionMode}
                      selected={selectedIds.has(app.id)}
                      onToggleSelect={toggleSelected}
                    />
                  </div>
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}
      </div>
    </div>
  );
};

export default Software;

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  ChevronLeft, Plus, Globe, Trash2, X,
  AlertCircle, CheckCircle2, PackagePlus, Clock,
  Clapperboard,
} from 'lucide-react';
import { Link } from 'react-router-dom';

import ToolForm          from '../components/tools/ToolForm';
import ToolCard          from '../components/tools/ToolCard';
import ToolToolbar       from '../components/tools/ToolToolbar';
import VisitHistoryPanel from '../components/tools/VisitHistoryPanel';
import { getCategoryEmoji, GENERAL_CATEGORIES } from '../data/emojiDB';
import {
  useToolsEngine, MAX_TOOLS,
  CREATOR_CATEGORIES, CREATOR_CATEGORY_EMOJIS,
} from '../hooks/useToolsEngine';
import useVisitHistory from '../hooks/useVisitHistory';

const DRAG_ORDER_KEY = 'life_os_tools_drag_order_v1';

// ── Parsing des favoris navigateur ───────────────────────────────────────────
const parseBookmarksHTML = (html) => {
  const parser = new DOMParser();
  const doc    = parser.parseFromString(html, 'text/html');
  const links  = doc.querySelectorAll('a[href]');
  const seen   = new Set();
  return Array.from(links)
    .filter(a => a.href.startsWith('http') && !seen.has(a.href) && seen.add(a.href))
    .map(a => ({
      url     : a.href,
      name    : a.textContent.trim() || new URL(a.href).hostname,
      category: 'Autre',
      icon    : '🔖',
      desc    : '',
      tags    : [],
      isPinned: false,
    }));
};

// ── ConfirmModal ─────────────────────────────────────────────────────────────
const ConfirmModal = ({ message, onConfirm, onCancel }) => (
  <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/30 dark:bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
    <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-xl border border-slate-200 dark:border-slate-800 p-6 max-w-sm w-full mx-4 animate-in zoom-in-95 duration-200">
      <div className="flex items-start justify-between mb-4">
        <div className="w-12 h-12 bg-red-50 dark:bg-red-900/20 rounded-2xl flex items-center justify-center">
          <Trash2 size={20} className="text-red-500 dark:text-red-400" />
        </div>
        <button type="button" onClick={onCancel} aria-label="Annuler"
          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer">
          <X size={18} />
        </button>
      </div>
      <p className="text-base font-bold text-slate-800 dark:text-slate-100 mb-1">Supprimer ce favori ?</p>
      <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">{message}</p>
      <div className="flex gap-3">
        <button type="button" onClick={onCancel}
          className="flex-1 px-4 py-3 rounded-xl text-sm font-bold border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer">
          Annuler
        </button>
        <button type="button" onClick={onConfirm}
          className="flex-1 px-4 py-3 rounded-xl text-sm font-bold bg-red-500 text-white hover:bg-red-600 active:scale-95 transition-all cursor-pointer">
          Supprimer
        </button>
      </div>
    </div>
  </div>
);

// ── Toast ─────────────────────────────────────────────────────────────────────
const Toast = ({ toast }) => {
  if (!toast) return null;
  const isError = toast.type === 'error';
  return (
    <div
      className={`fixed bottom-6 right-6 z-[70] flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-xl border animate-in fade-in slide-in-from-bottom-3 duration-300 ${
        isError
          ? 'bg-red-50 dark:bg-red-900/90 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300'
          : 'bg-emerald-50 dark:bg-emerald-900/90 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
      }`}
      role="alert" aria-live="assertive"
    >
      {isError
        ? <AlertCircle  size={16} strokeWidth={2.5} className="shrink-0" />
        : <CheckCircle2 size={16} strokeWidth={2.5} className="shrink-0" />
      }
      <p className="text-xs font-black uppercase tracking-widest">{toast.message}</p>
    </div>
  );
};

// ── Badge limite ──────────────────────────────────────────────────────────────
const ToolsLimitBadge = ({ count, max }) => {
  const pct    = count / max;
  const isFull = count >= max;
  if (pct < 0.8) return null;
  return (
    <div className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-[11px] font-bold border ${
      isFull
        ? 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800/50 text-red-600 dark:text-red-400'
        : 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800/50 text-amber-600 dark:text-amber-400'
    }`}>
      <AlertCircle size={11} className="shrink-0" />
      {isFull ? `Limite atteinte (${max})` : `${count}/${max}`}
    </div>
  );
};

// ── Empty state ───────────────────────────────────────────────────────────────
const EmptyState = ({ hasFilters, onReset, onAdd, isMaxReached, isCreatorTab }) => {
  if (hasFilters) return (
    <div className="py-24 flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 bg-white dark:bg-slate-900/50 rounded-3xl border border-slate-200 dark:border-slate-800/60 shadow-sm animate-in fade-in zoom-in-95 duration-300">
      {isCreatorTab
        ? <Clapperboard size={32} className="text-slate-200 dark:text-slate-700 mb-4" />
        : <Globe        size={32} className="text-slate-200 dark:text-slate-700 mb-4" />
      }
      <h3 className="font-bold text-lg text-slate-700 dark:text-slate-300 mb-2">Aucun résultat</h3>
      <p className="text-sm mb-5 text-center max-w-xs">Modifiez votre recherche ou filtre actif.</p>
      <button type="button" onClick={onReset}
        className="flex items-center gap-2 px-5 py-2.5 bg-slate-900 dark:bg-slate-700 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-slate-800 dark:hover:bg-slate-600 shadow-md transition-all active:scale-95 cursor-pointer">
        <X size={14} /> Effacer les filtres
      </button>
    </div>
  );
  return (
    <div className="py-24 flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 bg-white dark:bg-slate-900/50 rounded-3xl border border-dashed border-slate-200 dark:border-slate-800/60 shadow-sm animate-in fade-in zoom-in-95 duration-300">
      {isCreatorTab
        ? <Clapperboard size={32} className="text-violet-200 dark:text-violet-900 mb-4" />
        : <Globe        size={32} className="text-slate-200 dark:text-slate-700 mb-4" />
      }
      <h3 className="font-bold text-lg text-slate-700 dark:text-slate-300 mb-2">
        {isCreatorTab ? 'Aucun créateur suivi pour l\'instant' : 'Aucun favori pour l\'instant'}
      </h3>
      <p className="text-sm mb-6 text-center max-w-xs">
        {isCreatorTab
          ? 'Ajoutez les créateurs que vous suivez : YouTubeurs, podcasteurs, newsletters…'
          : 'Ajoutez vos sites préférés pour y accéder rapidement.'
        }
      </p>
      {!isMaxReached && (
        <button type="button" onClick={onAdd}
          className={`flex items-center gap-2 px-5 py-3 text-white rounded-xl text-sm font-bold shadow-md transition-all active:scale-95 cursor-pointer ${
            isCreatorTab
              ? 'bg-violet-600 hover:bg-violet-700'
              : 'bg-indigo-600 hover:bg-indigo-700'
          }`}>
          <Plus size={16} />
          {isCreatorTab ? 'Ajouter un créateur' : 'Ajouter un premier site'}
        </button>
      )}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// PAGE PRINCIPALE
// ─────────────────────────────────────────────────────────────────────────────
const Tools = () => {
  const {
    tools, viewMode, setViewMode, sortBy, setSortBy,
    searchQuery, setSearchQuery,
    activeCategory, setActiveCategory,
    isAddingMode, setIsAddingMode,
    editingTool, setEditingTool,
    confirmModal, setConfirmModal,
    toast, showToast,
    searchInputRef,
    filterCategories, filteredTools, pinnedCount, MAX_PINNED,
    activeTab, setActiveTab,
    groupByPlatform, setGroupByPlatform,
    handleAddTool, handleUpdateTool, handleImportBatch,
    openEditModal, closeModal,
    deleteTool, confirmDelete, togglePinTool,
  } = useToolsEngine();

  const {
    history, totalVisits, recordVisit,
    clearAll, clearTool, topTools, weeklyData,
  } = useVisitHistory();

  const [showHistory,    setShowHistory]    = useState(false);
  const [showPinnedOnly, setShowPinnedOnly] = useState(false);

  const isCreatorTab = activeTab === 'creator';

  // Compteurs par onglet
  const sitesCount   = useMemo(() => tools.filter(t => !CREATOR_CATEGORIES.includes(t.category)).length, [tools]);
  const creatorCount = useMemo(() => tools.filter(t =>  CREATOR_CATEGORIES.includes(t.category)).length, [tools]);

  // Changement d'onglet : reset tous les filtres
  const handleTabChange = useCallback((tab) => {
    setActiveTab(tab);
    setActiveCategory('Toutes');
    setShowPinnedOnly(false);
    setSearchQuery('');
    // Reset groupement si on quitte l'onglet créateur
    if (tab !== 'creator') setGroupByPlatform(false);
  }, [setActiveTab, setActiveCategory, setShowPinnedOnly, setSearchQuery, setGroupByPlatform]);

  // ── DRAG & DROP ───────────────────────────────────────────────────────────
  const [dragOrderIds, setDragOrderIds] = useState(() => {
    try { return JSON.parse(localStorage.getItem(DRAG_ORDER_KEY) || 'null'); }
    catch { return null; }
  });
  const dragFromIdx = useRef(null);
  const [draggingId, setDraggingId] = useState(null);

  useEffect(() => {
    if (!dragOrderIds) return;
    const ids        = new Set(tools.map(t => String(t.id)));
    const hasStaleId = dragOrderIds.some(id => !ids.has(String(id)));
    if (hasStaleId) setDragOrderIds(null);
  }, [tools, dragOrderIds]);

  useEffect(() => { setDragOrderIds(null); }, [activeTab]);

  const allTags = useMemo(() =>
    [...new Set(tools.flatMap(t => t.tags || []))].sort(),
    [tools]
  );

  const displayTools = useMemo(() => {
    let list = showPinnedOnly ? filteredTools.filter(t => t.isPinned) : filteredTools;
    if (dragOrderIds) {
      const map     = Object.fromEntries(list.map(t => [String(t.id), t]));
      const ordered = dragOrderIds.map(id => map[String(id)]).filter(Boolean);
      const newOnes = list.filter(t => !dragOrderIds.includes(t.id) && !dragOrderIds.includes(String(t.id)));
      list = [...ordered, ...newOnes];
    }
    return list;
  }, [filteredTools, showPinnedOnly, dragOrderIds]);

  const handleDragStart = useCallback((idx, toolId) => {
    dragFromIdx.current = idx;
    setDraggingId(toolId);
  }, []);

  const handleDrop = useCallback((toIdx) => {
    const fromIdx = dragFromIdx.current;
    if (fromIdx === null || fromIdx === toIdx) { setDraggingId(null); return; }
    const ids     = displayTools.map(t => t.id);
    const [moved] = ids.splice(fromIdx, 1);
    ids.splice(toIdx, 0, moved);
    setDragOrderIds(ids);
    try { localStorage.setItem(DRAG_ORDER_KEY, JSON.stringify(ids)); } catch {}
    dragFromIdx.current = null;
    setDraggingId(null);
  }, [displayTools]);

  // ── IMPORT BOOKMARKS ──────────────────────────────────────────────────────
  const handleImportBookmarks = useCallback((html) => {
    if (html.length > 5 * 1024 * 1024) {
      showToast('Fichier trop volumineux (max 5 Mo)', 'error');
      return;
    }
    handleImportBatch(parseBookmarksHTML(html));
  }, [handleImportBatch, showToast]);

  const isMaxReached  = tools.length >= MAX_TOOLS;
  const hasFilters    = !!searchQuery || activeCategory !== 'Toutes' || showPinnedOnly;
  const hasPinned     = pinnedCount > 0;
  const visibleCount  = displayTools.length;

  // ── RACCOURCIS CLAVIER ────────────────────────────────────────────────────
  useEffect(() => {
    const handler = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === '/') { e.preventDefault(); searchInputRef?.current?.focus(); }
      if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        if (!isAddingMode && tools.length < MAX_TOOLS) { setEditingTool(null); setIsAddingMode(true); }
      }
      if (e.key === 'h' || e.key === 'H') { e.preventDefault(); setShowHistory(v => !v); }
      if (e.altKey && e.key === 'Tab') {
        e.preventDefault();
        handleTabChange(isCreatorTab ? 'sites' : 'creator');
      }
      if (e.key === 'Escape') {
        if (isAddingMode) closeModal();
        if (showHistory) setShowHistory(false);
      }
      const num = parseInt(e.key, 10);
      if (num >= 1 && num <= 9) {
        e.preventDefault();
        const tool = displayTools[num - 1];
        if (tool?.url) window.open(
          tool.url.startsWith('http') ? tool.url : `https://${tool.url}`,
          '_blank', 'noopener,noreferrer'
        );
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [displayTools, isAddingMode, showHistory, isCreatorTab, tools.length, searchInputRef, setEditingTool, setIsAddingMode, closeModal, handleTabChange]);

  return (
    <div
      className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 text-slate-800 dark:text-slate-200 font-sans p-4 md:p-8 relative transition-colors duration-500 animate-in fade-in slide-in-from-bottom-2 duration-300"
      translate="no"
    >
      <div className="fixed inset-0 z-0 pointer-events-none opacity-40 dark:hidden bg-[radial-gradient(#CBD5E1_1px,transparent_1px)] bg-[size:24px_24px]" />
      <div className="fixed inset-0 z-0 pointer-events-none hidden dark:block opacity-40 bg-[radial-gradient(#1E293B_1px,transparent_1px)] bg-[size:24px_24px]" />

      <Toast toast={toast} />

      {confirmModal && (
        <ConfirmModal
          message={`"${confirmModal.name}" sera définitivement supprimé.`}
          onConfirm={confirmDelete}
          onCancel={() => setConfirmModal(null)}
        />
      )}

      {isAddingMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/30 dark:bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl shadow-xl border border-slate-200 dark:border-slate-800 animate-in slide-in-from-bottom-4 zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto" style={{ scrollbarWidth: 'thin' }}>
            <ToolForm
              initialTool={editingTool}
              generalCategories={GENERAL_CATEGORIES}
              getCategoryEmoji={getCategoryEmoji}
              onAddTool={handleAddTool}
              onUpdateTool={handleUpdateTool}
              onClose={closeModal}
              allTags={allTags}
              defaultTab={isCreatorTab ? 'creator' : 'general'}
            />
          </div>
        </div>
      )}

      {showHistory && (
        <VisitHistoryPanel
          history={history}
          totalVisits={totalVisits}
          topTools={topTools}
          weeklyData={weeklyData}
          clearAll={clearAll}
          clearTool={clearTool}
          onClose={() => setShowHistory(false)}
        />
      )}

      <div className="max-w-7xl mx-auto relative z-10">

        {/* ── HEADER ── */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 mb-6 animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="flex items-center gap-4">
            <Link
              to="/dashboard"
              className="p-2.5 bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:-translate-x-0.5 transition-all cursor-pointer"
              aria-label="Retour au dashboard"
            >
              <ChevronLeft size={20} />
            </Link>
            <div>
              <h1 className={`text-2xl font-bold flex items-center gap-2.5 tracking-tight transition-colors duration-300 ${
                isCreatorTab ? 'text-violet-900 dark:text-violet-100' : 'text-slate-900 dark:text-white'
              }`}>
                {isCreatorTab
                  ? <Clapperboard size={24} className="text-violet-600 dark:text-violet-400" />
                  : <Globe        size={24} className="text-slate-700 dark:text-slate-300" />
                }
                {isCreatorTab ? 'Créateurs suivis' : 'Registre Web'}
              </h1>

              <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                <p className="text-slate-500 dark:text-slate-400 text-sm font-medium">
                  {visibleCount} outil{visibleCount !== 1 ? 's' : ''}
                  {pinnedCount > 0 && ` · ${pinnedCount}/${MAX_PINNED} épinglé${pinnedCount > 1 ? 's' : ''}`}
                  {hasFilters && visibleCount !== filteredTools.length && (
                    <span className="ml-1 text-slate-400 dark:text-slate-500 font-normal">
                      {' '}sur {filteredTools.length}
                    </span>
                  )}
                </p>
                <ToolsLimitBadge count={tools.length} max={MAX_TOOLS} />
              </div>

              <p className="text-[10px] text-slate-300 dark:text-slate-600 mt-1 hidden lg:block">
                <kbd className="font-mono bg-slate-100 dark:bg-slate-800 px-1 rounded">/</kbd> recherche ·&nbsp;
                <kbd className="font-mono bg-slate-100 dark:bg-slate-800 px-1 rounded">N</kbd> ajouter ·&nbsp;
                <kbd className="font-mono bg-slate-100 dark:bg-slate-800 px-1 rounded">H</kbd> historique ·&nbsp;
                <kbd className="font-mono bg-slate-100 dark:bg-slate-800 px-1 rounded">Alt+Tab</kbd> onglet ·&nbsp;
                <kbd className="font-mono bg-slate-100 dark:bg-slate-800 px-1 rounded">1-9</kbd> ouvrir
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button type="button"
              onClick={() => setShowHistory(true)}
              aria-label="Voir l'historique des visites"
              title="Historique (H)"
              className={`relative p-2.5 text-slate-400 dark:text-slate-500 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl transition-all shadow-sm cursor-pointer active:scale-95 ${
                isCreatorTab
                  ? 'hover:text-violet-600 dark:hover:text-violet-400 hover:bg-violet-50 dark:hover:bg-violet-900/30'
                  : 'hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/30'
              }`}>
              <Clock size={18} aria-hidden="true" />
              {totalVisits > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 bg-indigo-600 dark:bg-indigo-500 text-white text-[9px] font-black rounded-full flex items-center justify-center">
                  {totalVisits > 99 ? '99+' : totalVisits}
                </span>
              )}
            </button>

            <button type="button"
              onClick={() => { setEditingTool(null); setIsAddingMode(true); }}
              disabled={isMaxReached}
              title={isMaxReached ? `Limite de ${MAX_TOOLS} atteinte` : 'Ajouter (N)'}
              className={`flex-1 sm:flex-none px-5 py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 shadow-md active:scale-95 transition-all cursor-pointer ${
                isMaxReached
                  ? 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed opacity-60'
                  : isCreatorTab
                    ? 'bg-violet-600 text-white hover:bg-violet-700'
                    : 'bg-indigo-600 text-white hover:bg-indigo-700'
              }`}>
              {isMaxReached ? <PackagePlus size={16} /> : <Plus size={16} />}
              <span className="hidden sm:inline">
                {isCreatorTab ? 'Ajouter un créateur' : 'Ajouter un site'}
              </span>
              <span className="sm:hidden">Ajouter</span>
            </button>
          </div>
        </header>

        {/* ── ONGLETS ── */}
        <nav
          aria-label="Section"
          className="flex items-center gap-1 mb-5 p-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm w-fit animate-in fade-in duration-300"
        >
          <button
            type="button"
            role="tab"
            aria-selected={!isCreatorTab}
            onClick={() => handleTabChange('sites')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all duration-200 cursor-pointer active:scale-[0.97] ${
              !isCreatorTab
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/20'
            }`}
          >
            <Globe size={16} aria-hidden="true" />
            Sites
            <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-md tabular-nums transition-colors ${
              !isCreatorTab
                ? 'bg-white/20 text-white'
                : 'bg-indigo-50 dark:bg-slate-800 text-indigo-400 dark:text-slate-500'
            }`}>
              {sitesCount}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={isCreatorTab}
            onClick={() => handleTabChange('creator')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all duration-200 cursor-pointer active:scale-[0.97] ${
              isCreatorTab
                ? 'bg-violet-600 text-white shadow-sm'
                : 'text-slate-500 dark:text-slate-400 hover:text-violet-600 dark:hover:text-violet-400 hover:bg-violet-50 dark:hover:bg-violet-900/20'
            }`}
          >
            <Clapperboard size={16} aria-hidden="true" />
            Créateur
            <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-md tabular-nums transition-colors ${
              isCreatorTab
                ? 'bg-white/20 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500'
            }`}>
              {creatorCount}
            </span>
          </button>
        </nav>

        <main className="flex flex-col gap-4">

          {/* ── TOOLBAR (identique dans les deux onglets) ── */}
          <ToolToolbar
            searchQuery={searchQuery}       setSearchQuery={setSearchQuery}
            activeCategory={activeCategory} setActiveCategory={setActiveCategory}
            filterCategories={filterCategories}
            getCategoryEmoji={getCategoryEmoji}
            viewMode={viewMode}             setViewMode={setViewMode}
            sortBy={sortBy}                 setSortBy={setSortBy}
            searchInputRef={searchInputRef}
            onClearSearch={() => { setSearchQuery(''); setShowPinnedOnly(false); }}
            showPinnedOnly={showPinnedOnly} setShowPinnedOnly={setShowPinnedOnly}
            hasPinned={hasPinned}
            isCreatorTab={isCreatorTab}
            groupByPlatform={groupByPlatform} setGroupByPlatform={setGroupByPlatform}
            onImportBookmarks={handleImportBookmarks}
          />

          {/* ── GRILLE / LISTE — plate ou groupée par plateforme ── */}
          {displayTools.length > 0 ? (
            isCreatorTab && groupByPlatform
              ? /* Vue groupée par plateforme */
                <div className="space-y-8 pb-12">
                  {CREATOR_CATEGORIES
                    .map(platform => ({
                      platform,
                      creators: displayTools.filter(t => t.category === platform),
                    }))
                    .filter(({ creators }) => creators.length > 0)
                    .map(({ platform, creators }, groupIdx) => (
                      <div
                        key={platform}
                        className="animate-in fade-in slide-in-from-bottom-2 [animation-fill-mode:both]"
                        style={{ animationDelay: `${groupIdx * 60}ms` }}
                      >
                        {/* Header plateforme */}
                        <div className="flex items-center gap-2.5 mb-3">
                          <span className="text-xl" aria-hidden="true">
                            {CREATOR_CATEGORY_EMOJIS[platform]}
                          </span>
                          <h3 className="font-black text-slate-800 dark:text-slate-100 text-sm tracking-tight">
                            {platform}
                          </h3>
                          <span className="text-[10px] font-black px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 tabular-nums">
                            {creators.length}
                          </span>
                          <div className="flex-1 h-px bg-slate-100 dark:bg-slate-800 ml-1" />
                        </div>
                        {/* Grille ou liste des créateurs */}
                        <div className={
                          viewMode === 'grid'
                            ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4'
                            : 'flex flex-col gap-2'
                        }>
                          {creators.map((tool, index) => (
                            <div
                              key={tool.id}
                              className="animate-in fade-in [animation-fill-mode:both]"
                              style={{ animationDelay: `${index * 30}ms` }}
                            >
                              <ToolCard
                                tool={tool}
                                viewMode={viewMode}
                                getCategoryEmoji={getCategoryEmoji}
                                onDelete={deleteTool}
                                onTogglePin={togglePinTool}
                                onEdit={openEditModal}
                                onTagClick={setSearchQuery}
                                pinDisabled={!tool.isPinned && pinnedCount >= MAX_PINNED}
                                onVisit={recordVisit}
                                draggable={false}
                                isDragging={false}
                                onDragStart={() => {}}
                                onDragOver={(e) => e.preventDefault()}
                                onDrop={() => {}}
                                onDragEnd={() => {}}
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    ))
                  }
                </div>
              : /* Vue plate (comportement habituel) */
                <div className={
                  viewMode === 'grid'
                    ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 pb-12'
                    : 'flex flex-col gap-3 pb-12'
                }>
                  {displayTools.map((tool, index) => (
                    <div
                      key={tool.id}
                      className="animate-in fade-in slide-in-from-bottom-2 [animation-fill-mode:both]"
                      style={{ animationDelay: `${Math.min(index * 30, 300)}ms` }}
                    >
                      <ToolCard
                        tool={tool}
                        viewMode={viewMode}
                        getCategoryEmoji={getCategoryEmoji}
                        onDelete={deleteTool}
                        onTogglePin={togglePinTool}
                        onEdit={openEditModal}
                        onTagClick={setSearchQuery}
                        pinDisabled={!tool.isPinned && pinnedCount >= MAX_PINNED}
                        onVisit={recordVisit}
                        draggable={!hasFilters}
                        isDragging={draggingId === tool.id}
                        onDragStart={() => handleDragStart(index, tool.id)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => handleDrop(index)}
                        onDragEnd={() => { dragFromIdx.current = null; setDraggingId(null); }}
                      />
                    </div>
                  ))}
                </div>
          ) : (
            <EmptyState
              hasFilters={hasFilters}
              isCreatorTab={isCreatorTab}
              onReset={() => { setSearchQuery(''); setActiveCategory('Toutes'); setShowPinnedOnly(false); }}
              onAdd={() => { setEditingTool(null); setIsAddingMode(true); }}
              isMaxReached={isMaxReached}
            />
          )}
        </main>
      </div>
    </div>
  );
};

export default Tools;
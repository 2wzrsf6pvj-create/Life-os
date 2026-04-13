import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import { GENERAL_CATEGORIES } from '../utils/emojiDB';

// ─────────────────────────────────────────────────────────────────────────────
// CONSTANTES — exportées pour éviter la duplication dans les composants
// ─────────────────────────────────────────────────────────────────────────────
export const MAX_TOOLS  = 100;
export const MAX_PINNED = 6;

// ─────────────────────────────────────────────────────────────────────────────
// CATÉGORIES CRÉATEURS DE CONTENU
// Exportées pour usage dans ToolToolbar, ToolForm, etc.
// ─────────────────────────────────────────────────────────────────────────────
// Plateformes sur lesquelles on suit des créateurs de contenu
export const CREATOR_CATEGORIES = [
  'YouTube',
  'Podcast',
  'Newsletter',
  'Twitch & Live',
  'Instagram',
  'TikTok',
  'Twitter / X',
  'LinkedIn',
  'Blog',
  'Substack',
];

// Emojis associés aux plateformes créateurs
export const CREATOR_CATEGORY_EMOJIS = {
  'YouTube'      : '▶️',
  'Podcast'      : '🎙️',
  'Newsletter'   : '📧',
  'Twitch & Live': '🟣',
  'Instagram'    : '📸',
  'TikTok'       : '🎵',
  'Twitter / X'  : '🐦',
  'LinkedIn'     : '💼',
  'Blog'         : '✍️',
  'Substack'     : '📰',
};

// Thématiques prédéfinies pour tagger les créateurs suivis
export const CREATOR_THEMES = [
  'Tech', 'Finance', 'Design', 'Marketing', 'Fitness',
  'Alimentation', 'Voyage', 'Entrepreneuriat', 'Science',
  'Gaming', 'Cinéma & Séries', 'Musique', 'Développement perso',
  'Politique', 'Histoire', 'Art', 'Mode', 'Immobilier', 'Humour',
];

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────────────────
const isValidTool = (t) =>
  t && typeof t === 'object' &&
  typeof t.id   !== 'undefined' &&
  typeof t.name === 'string' && t.name.trim() !== '' &&
  typeof t.url  === 'string';

const getExportDate = () =>
  new Date().toLocaleDateString('fr-FR').replace(/\//g, '-');

// ─────────────────────────────────────────────────────────────────────────────
// HOOK LOCAL STORAGE
// ─────────────────────────────────────────────────────────────────────────────
export const useLocalStorage = (key, initialValue) => {
  const [storedValue, setStoredValue] = useState(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch { return initialValue; }
  });

  const setValue = useCallback((value) => {
    try {
      setStoredValue(prev => {
        const valueToStore = value instanceof Function ? value(prev) : value;
        window.localStorage.setItem(key, JSON.stringify(valueToStore));
        return valueToStore;
      });
    } catch (e) { console.error(e); }
  }, [key]);

  return [storedValue, setValue];
};

// ─────────────────────────────────────────────────────────────────────────────
// HOOK DEBOUNCE
// ─────────────────────────────────────────────────────────────────────────────
const useDebounce = (value, delay = 150) => {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
};

// ─────────────────────────────────────────────────────────────────────────────
// HOOK TOAST — file d'attente, évite les superpositions
// ─────────────────────────────────────────────────────────────────────────────
export const useToastQueue = () => {
  const [toast,  setToast]  = useState(null);
  const timerRef            = useRef(null);

  const showToast = useCallback((message, type = 'success', duration = 3500) => {
    // Annule le timer précédent pour éviter les collisions
    if (timerRef.current) clearTimeout(timerRef.current);
    setToast({ message, type });
    timerRef.current = setTimeout(() => {
      setToast(null);
      timerRef.current = null;
    }, duration);
  }, []);

  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current); }, []);

  return { toast, showToast };
};

// ─────────────────────────────────────────────────────────────────────────────
// MOTEUR PRINCIPAL
// ─────────────────────────────────────────────────────────────────────────────
export const useToolsEngine = () => {
  const [tools,    setTools]    = useLocalStorage('life_os_tools_v2', []);
  const [viewMode, setViewMode] = useLocalStorage('life_os_tools_view', 'grid');
  const [sortBy,   setSortBy]   = useLocalStorage('life_os_tools_sort', 'recent');

  const [searchQuery,    setSearchQuery]    = useState('');
  const [activeCategory, setActiveCategory] = useState('Toutes');
  const [isAddingMode,   setIsAddingMode]   = useState(false);
  const [editingTool,    setEditingTool]    = useState(null);
  const [confirmModal,   setConfirmModal]   = useState(null);
  // Onglet actif : 'sites' | 'creator'
  // Persisté en localStorage pour mémoriser le dernier onglet visité
  const [activeTab, setActiveTab] = useLocalStorage('life_os_tools_tab', 'sites');
  // Groupement par plateforme dans l'onglet Créateur
  const [groupByPlatform, setGroupByPlatform] = useLocalStorage('life_os_tools_group', false);

  // FIX — toast unique, exposé pour remplacer les deux états séparés (toast + importToast)
  const { toast, showToast } = useToastQueue();

  const debouncedSearch = useDebounce(searchQuery, 150);
  const searchInputRef  = useRef(null);
  const fileInputRef    = useRef(null);

  // ── CATÉGORIES ──
  // Onglet Sites    : catégories générales + catégories libres (hors créateur)
  // Onglet Créateur : uniquement les catégories créateur
  const filterCategories = useMemo(() => {
    if (activeTab === 'creator') return ['Toutes', ...CREATOR_CATEGORIES];
    const userCats = tools
      .map(t => t.category)
      .filter(c => !CREATOR_CATEGORIES.includes(c));
    return ['Toutes', ...[...new Set([...GENERAL_CATEGORIES, ...userCats])].sort()];
  }, [tools, activeTab]);

  // ── FILTRAGE & TRI ──
  const filteredTools = useMemo(() =>
    tools
      .filter(tool => {
        const q           = debouncedSearch.toLowerCase();
        const inNameDesc  = tool.name.toLowerCase().includes(q) || (tool.desc || '').toLowerCase().includes(q);
        const inUrl       = (tool.url  || '').toLowerCase().includes(q);
        const inTags      = (tool.tags || []).some(tag => tag.toLowerCase().includes(q));
        const matchSearch = inNameDesc || inUrl || inTags;
        const matchCat    = activeCategory === 'Toutes' || tool.category === activeCategory;
        // Segmentation par onglet : chaque onglet voit uniquement ses outils
        const matchTab = activeTab === 'creator'
          ? CREATOR_CATEGORIES.includes(tool.category)
          : !CREATOR_CATEGORIES.includes(tool.category);
        return matchSearch && matchCat && matchTab;
      })
      .sort((a, b) => {
        if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
        if (sortBy === 'alpha') return a.name.localeCompare(b.name);
        return b.id - a.id;
      }),
    [tools, debouncedSearch, activeCategory, sortBy, activeTab]
  );

  // ── EXPORT JSON ──
  const handleExport = useCallback(() => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(tools));
    const anchor  = document.createElement('a');
    anchor.setAttribute('href', dataStr);
    anchor.setAttribute('download', `structura_tools_${getExportDate()}.json`);
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    showToast(`${tools.length} outil${tools.length > 1 ? 's' : ''} exporté${tools.length > 1 ? 's' : ''}.`);
  }, [tools, showToast]);

  // ── IMPORT JSON ──
  const handleImport = useCallback((event) => {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(e.target.result);
        if (!Array.isArray(parsed)) { showToast('Format invalide — tableau attendu.', 'error'); return; }

        const valid   = parsed.filter(isValidTool);
        const invalid = parsed.length - valid.length;
        if (valid.length === 0) { showToast('Aucun outil valide trouvé dans le fichier.', 'error'); return; }

        setTools(prev => {
          const existingIds  = new Set(prev.map(t => t.id));
          const conflicts    = valid.filter(t => existingIds.has(t.id)).length;
          const toAdd        = valid.filter(t => !existingIds.has(t.id));
          const slots        = Math.max(0, MAX_TOOLS - prev.length);
          const toAddCapped  = toAdd.slice(0, slots);
          const truncated    = toAdd.length - toAddCapped.length;

          const parts = [];
          if (toAddCapped.length > 0) parts.push(`${toAddCapped.length} importé${toAddCapped.length > 1 ? 's' : ''}`);
          if (conflicts  > 0) parts.push(`${conflicts} conflit${conflicts > 1 ? 's' : ''} ignoré${conflicts > 1 ? 's' : ''}`);
          if (invalid    > 0) parts.push(`${invalid} invalide${invalid > 1 ? 's' : ''}`);
          if (truncated  > 0) parts.push(`${truncated} tronqué${truncated > 1 ? 's' : ''} (limite)`);

          showToast(
            parts.join(' · ') || 'Rien à importer.',
            toAddCapped.length > 0 ? 'success' : 'error',
            5000
          );
          return [...prev, ...toAddCapped];
        });
      } catch {
        showToast('Fichier illisible — JSON invalide.', 'error');
      }
    };
    reader.readAsText(file);
    event.target.value = null;
  }, [showToast, setTools]);

  // ── IMPORT BATCH (favoris navigateur HTML) ─────────────────────────────────
  /**
   * FIX — Remplace le forEach(handleAddTool) de Tools.jsx.
   * Calcul synchrone avant le setTools : on lit tools (stable dans le callback)
   * pour dériver exactement ce qu'on peut insérer, puis un seul setTools =
   * un seul render, vérification MAX_TOOLS fiable sans closure stale.
   */
  const handleImportBatch = useCallback((rawTools) => {
    if (!rawTools.length) {
      showToast('Aucun favori trouvé dans ce fichier', 'error');
      return;
    }

    const existingUrls = new Set(tools.map(t => t.url));
    const newOnes      = rawTools.filter(t => !existingUrls.has(t.url));

    if (!newOnes.length) {
      showToast('Tous ces favoris sont déjà présents', 'error');
      return;
    }

    const slots     = Math.max(0, MAX_TOOLS - tools.length);
    const toAdd     = newOnes.slice(0, slots).map((t, i) => ({
      ...t,
      id: Date.now() + i, // IDs uniques même en batch rapide
    }));
    const truncated = newOnes.length - toAdd.length;

    setTools(prev => [...prev, ...toAdd]);

    const parts = [`${toAdd.length} favori${toAdd.length > 1 ? 's' : ''} importé${toAdd.length > 1 ? 's' : ''}`];
    if (truncated > 0) parts.push(`${truncated} ignoré${truncated > 1 ? 's' : ''} (limite ${MAX_TOOLS})`);
    showToast(parts.join(' · '), 'success', 4000);
  }, [tools, showToast, setTools]);

  // ── CRUD ──
  const closeModal = useCallback(() => {
    setIsAddingMode(false);
    setEditingTool(null);
  }, []);

  const handleAddTool = useCallback((newTool) => {
    if (tools.length >= MAX_TOOLS) {
      showToast(`Limite de ${MAX_TOOLS} favoris atteinte.`, 'error');
      return;
    }
    setTools(prev => [{ id: Date.now(), ...newTool, isPinned: false }, ...prev]);
    closeModal();
  }, [tools.length, showToast, setTools, closeModal]);

  const handleUpdateTool = useCallback((updatedTool) => {
    setTools(prev => prev.map(t => t.id === updatedTool.id ? updatedTool : t));
    closeModal();
  }, [setTools, closeModal]);

  const openEditModal = useCallback((tool) => {
    setEditingTool(tool);
    setIsAddingMode(true);
  }, []);

  const deleteTool = useCallback((id) => {
    const tool = tools.find(t => t.id === id);
    if (tool) setConfirmModal(tool);
  }, [tools]);

  const confirmDelete = useCallback(() => {
    if (confirmModal) {
      setTools(prev => prev.filter(t => t.id !== confirmModal.id));
      setConfirmModal(null);
    }
  }, [confirmModal, setTools]);

  const togglePinTool = useCallback((id) => {
    const tool        = tools.find(t => t.id === id);
    const pinnedCount = tools.filter(t => t.isPinned).length;
    if (tool && !tool.isPinned && pinnedCount >= MAX_PINNED) {
      showToast(`Maximum ${MAX_PINNED} favoris épinglés.`, 'error');
      return;
    }
    setTools(prev => prev.map(t => t.id === id ? { ...t, isPinned: !t.isPinned } : t));
  }, [tools, showToast, setTools]);

  const pinnedCount = useMemo(() => tools.filter(t => t.isPinned).length, [tools]);

  return {
    tools, viewMode, setViewMode, sortBy, setSortBy,
    searchQuery, setSearchQuery,
    activeCategory, setActiveCategory,
    isAddingMode, setIsAddingMode,
    editingTool, setEditingTool,
    confirmModal, setConfirmModal,
    toast, showToast,           // ← exposé : source unique de vérité pour les toasts
    searchInputRef, fileInputRef,
    filterCategories, filteredTools, pinnedCount,
    MAX_PINNED, MAX_TOOLS,      // ← constantes passées pour rétrocompatibilité
    activeTab, setActiveTab,
    groupByPlatform, setGroupByPlatform,
    handleExport, handleImport, handleImportBatch,
    handleAddTool, handleUpdateTool,
    openEditModal, closeModal,
    deleteTool, confirmDelete, togglePinTool,
  };
};
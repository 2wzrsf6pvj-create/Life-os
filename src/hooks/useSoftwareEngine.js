import { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { categoriesList, DEFAULT_CATEGORY } from '../config/softwareConfig';
import { STORAGE_KEYS } from '../constants/storageKeys';
import { sanitizeUrl } from '../lib/sanitizeUrl';
import { fuzzyFilter } from '../lib/fuzzySearch';
import { validateApps } from '../lib/softwareValidator';
import { useLocalStorage } from './useLocalStorage';
import { useCloudSyncedValue } from './useCloudSyncedValue';
import { softwareSync } from '../lib/softwareCloudSync';
import { subsSync } from '../lib/financeCloudSync';

// ─────────────────────────────────────────────────────────────────────────────
// OBFUSCATION BASIQUE — XOR + btoa
// Note : ce n'est PAS du chiffrement sécurisé, juste une protection contre
// une lecture directe du localStorage. Pour un vrai secret, utiliser WebCrypto
// avec une passphrase utilisateur.
// ─────────────────────────────────────────────────────────────────────────────
const XOR_KEY = 'life_os_v1';

export const encryptKey = (text) => {
  if (!text) return '';
  try {
    const xored = text.split('').map((c, i) =>
      String.fromCharCode(c.charCodeAt(0) ^ XOR_KEY.charCodeAt(i % XOR_KEY.length))
    ).join('');
    return btoa(xored);
  } catch { return text; }
};

export const decryptKey = (encoded) => {
  if (!encoded) return '';
  try {
    const decoded = atob(encoded);
    return decoded.split('').map((c, i) =>
      String.fromCharCode(c.charCodeAt(0) ^ XOR_KEY.charCodeAt(i % XOR_KEY.length))
    ).join('');
  } catch { return encoded; }
};

// FIX #3 — Détecte si une string est déjà un base64 valide (clé déjà chiffrée)
// Évite le double-encodage lors des imports JSON externes
const isLikelyEncoded = (str) => {
  if (!str) return false;
  try { return btoa(atob(str)) === str; }
  catch { return false; }
};

// ─────────────────────────────────────────────────────────────────────────────
// EMPTY_APP
// ─────────────────────────────────────────────────────────────────────────────
export const EMPTY_APP = {
  name         : '',
  role         : '',
  url          : '',
  category     : DEFAULT_CATEGORY,
  icon         : 'Box',
  color        : '',
  hasSub       : false,
  subCost      : '',
  // #3 — Cycle de facturation. 'monthly' (défaut) | 'annual'.
  //     Le coût stocké est toujours celui tel que saisi par l'utilisateur pour
  //     ce cycle. Le total mensuel est normalisé via getMonthlyCost().
  billingCycle : 'monthly',
  subExpiry    : '',
  licenseKey   : '',
  licenseExpiry: '',
  notes        : '',
  status       : 'actif',
  // #5 — Tags libres (tableau de strings)
  tags         : [],
  // #4 — Historique des coûts : [{ date: ISO, cost: number, cycle: 'monthly'|'annual' }]
  priceHistory : [],
};

// #3 — Normalise n'importe quel coût vers le coût mensuel équivalent
export const getMonthlyCost = (cost, cycle = 'monthly') => {
  const n = parseFloat(String(cost ?? '').replace(',', '.')) || 0;
  return cycle === 'annual' ? n / 12 : n;
};

/**
 * nextRenewalDate(anchor, cycle) — Calcule la prochaine date de renouvellement
 * à partir d'une date d'ancrage et d'un cycle de facturation.
 *
 * Utilité : l'user saisit une date d'expiration initiale (ex. "17 mai 2025").
 * Pour un abonnement mensuel récurrent, après le 17 mai 2025 on veut voir
 * "17 juin 2025", puis "17 juillet 2025"… sans que l'user doive re-saisir la
 * date chaque mois.
 *
 * Retourne null si l'anchor est invalide. Sinon retourne un Date normalisé
 * (minuit local) pour la prochaine échéance à venir (>= aujourd'hui).
 *
 * Si l'anchor est dans le futur, on le retourne tel quel (pas de rollback).
 */
export const nextRenewalDate = (anchor, cycle = 'monthly') => {
  if (!anchor) return null;
  // Parse en local (pas en UTC pour éviter le décalage d'un jour sur UTC-X)
  const d = new Date(String(anchor) + 'T00:00:00');
  if (isNaN(d.getTime())) return null;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Roll forward tant que la date est passée. Sécurité : max 500 itérations
  // pour éviter une boucle infinie sur un cycle inconnu.
  let guard = 0;
  while (d.getTime() < today.getTime() && guard < 500) {
    if (cycle === 'monthly')      d.setMonth(d.getMonth() + 1);
    else if (cycle === 'annual')  d.setFullYear(d.getFullYear() + 1);
    else if (cycle === 'weekly')  d.setDate(d.getDate() + 7);
    else                           break; // cycle inconnu → on laisse la date d'origine
    guard++;
  }
  return d;
};

/** Format ISO YYYY-MM-DD d'une Date locale — utilisé pour re-stocker. */
export const toIsoDateLocal = (d) => {
  if (!(d instanceof Date) || isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

// ─────────────────────────────────────────────────────────────────────────────
// Migration catégories legacy
// ─────────────────────────────────────────────────────────────────────────────
const LEGACY_MAP = {
  'Cœur de système'       : 'Productivité',
  'Communication & Vente' : 'Entreprise',
  'Production & Focus'    : 'Productivité',
  'Autre'                 : 'Utilitaires',
  'Divertissement'        : 'Divertissement',
};

const migrateCategory = (cat) => {
  if (!cat) return DEFAULT_CATEGORY;
  if (categoriesList.includes(cat)) return cat;
  return LEGACY_MAP[cat] ?? DEFAULT_CATEGORY;
};

const normalizeApp = (app) => ({
  ...EMPTY_APP,
  ...app,
  category     : migrateCategory(app.category),
  status       : app.status        || 'actif',
  subCost      : app.subCost       ?? '',
  billingCycle : app.billingCycle === 'annual' ? 'annual' : 'monthly',
  subExpiry    : app.subExpiry     ?? '',
  licenseKey   : app.licenseKey    ?? '',
  licenseExpiry: app.licenseExpiry ?? '',
  notes        : app.notes         ?? '',
  color        : app.color         ?? '',
  tags         : Array.isArray(app.tags) ? app.tags.filter(Boolean).slice(0, 10) : [],
  priceHistory : Array.isArray(app.priceHistory) ? app.priceHistory : [],
});

// ─────────────────────────────────────────────────────────────────────────────
// DRAG ORDER KEY
// ─────────────────────────────────────────────────────────────────────────────
const DRAG_ORDER_KEY = 'life_os_software_order_v1';

// useLocalStorage — hook partagé (sync multi-instance + cross-tab) importé en haut.

// ─────────────────────────────────────────────────────────────────────────────
// HOOK PRINCIPAL
// ─────────────────────────────────────────────────────────────────────────────
const useSoftwareEngine = () => {

  // ── 1. Persistance ───────────────────────────────────────────────────────
  // FIX #10 — Clé centralisée via STORAGE_KEYS (cohérence avec Finance)
  // `financeSubs` reste en useLocalStorage (appartient au module Finance,
  // migré plus tard). Les apps elles-mêmes sont synchronisées cloud.
  // Shared avec useFinanceEngine : même store, même sync.
  const [financeSubs, setFinanceSubs] = useCloudSyncedValue(STORAGE_KEYS.SUBS, [], subsSync);
  const [rawApps,     setRawApps]     = useCloudSyncedValue('life_os_appstack_v2', [
    { id: '1', name: 'Anytype', role: 'Life OS & CHR', url: 'https://anytype.io',  icon: 'Database', category: 'Productivité', color: 'bg-orange-100 text-orange-600', licenseKey: '', notes: 'Local first',    status: 'actif' },
    { id: '6', name: 'Spotify', role: 'Deep Work',    url: 'https://spotify.com', icon: 'Music',    category: 'Musique',       color: 'bg-slate-800 text-emerald-400', licenseKey: '', notes: 'Compte Premium', status: 'actif' },
  ], softwareSync);

  // ── 2. State UI ───────────────────────────────────────────────────────────
  const [modalState,     setModalState]     = useState({ open: false, app: null });
  const [activeCategory, setActiveCategory] = useState('Toutes');
  const [showSubOnly,    setShowSubOnly]    = useState(false);
  const [showArchived,   setShowArchived]   = useState(false);
  const [confirmModal,   setConfirmModal]   = useState(null);
  const [searchQuery,    setSearchQuery]    = useState('');
  const [sortBy,         setSortBy]         = useState('name');
  const [duplicateError, setDuplicateError] = useState(false);
  const [dragOrderIds,   setDragOrderIds]   = useState(() => {
    try { return JSON.parse(localStorage.getItem(DRAG_ORDER_KEY) || 'null'); }
    catch { return null; }
  });
  const [draggingId,   setDraggingId]   = useState(null);
  // FIX #8 — Toast de retour pour l'import
  const [importToast,  setImportToast]  = useState(null);

  // #17 — Mode d'affichage : grid (cartes) | table (tableau dense)
  const [viewMode, setViewMode] = useState(() => {
    try { return localStorage.getItem('life_os_software_viewmode') || 'grid'; }
    catch { return 'grid'; }
  });
  useEffect(() => {
    try { localStorage.setItem('life_os_software_viewmode', viewMode); } catch {}
  }, [viewMode]);

  // #18 — Sélection bulk (Set d'IDs)
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const toggleSelected = useCallback((id) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);
  const clearSelection = useCallback(() => setSelectedIds(new Set()), []);
  const selectAll = useCallback((ids) => setSelectedIds(new Set(ids)), []);

  // #14 — Undo après suppression : apps en attente + timer de purge définitive
  const [pendingUndo, setPendingUndo] = useState(null);

  // ── 3. Refs ───────────────────────────────────────────────────────────────
  // Ref vers filteredApps pour moveApp/bulk (évite deps circulaires)
  const filteredAppsRef  = useRef([]);
  // Ref pour le timeout du toast — permet un clearTimeout propre au démontage
  const toastTimerRef    = useRef(null);
  const undoTimerRef     = useRef(null);

  // ── 4. Dérivés ────────────────────────────────────────────────────────────
  const apps = useMemo(() => rawApps.map(normalizeApp), [rawApps]);

  const subsMap = useMemo(() => {
    const m = new Map();
    financeSubs.forEach(s => m.set(s.name.trim().toLowerCase(), s));
    return m;
  }, [financeSubs]);

  const getActiveSub = useCallback(
    (appName) => subsMap.get(appName.trim().toLowerCase()),
    [subsMap]
  );

  // #3 — totalMonthlyCost normalise monthly/annual. L'info de cycle est portée
  // par le sub lui-même (champ billingCycle).
  const totalMonthlyCost = useMemo(() =>
    apps.reduce((sum, app) => {
      const sub = getActiveSub(app.name);
      if (!sub) return sum;
      return sum + getMonthlyCost(sub.cost, sub.billingCycle);
    }, 0),
    [apps, getActiveSub]
  );

  const totalAnnualCost = useMemo(() => totalMonthlyCost * 12, [totalMonthlyCost]);

  // #2 — Agrégat des expirations (licences + abos). Utilisé pour le KPI cliquable.
  const expirationStats = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    let expired  = 0;
    let soon     = 0; // <= 30j
    const expiringIds = new Set();
    apps.forEach((app) => {
      const check = (dateStr) => {
        if (!dateStr) return;
        const d = new Date(dateStr + 'T00:00:00');
        const days = Math.round((d - today) / 86400000);
        if (Number.isNaN(days)) return;
        if (days < 0)  { expired++; expiringIds.add(app.id); }
        else if (days <= 30) { soon++; expiringIds.add(app.id); }
      };
      check(app.licenseExpiry);
      check(app.subExpiry);
    });
    return { expired, soon, total: expired + soon, ids: expiringIds };
  }, [apps]);

  const categoryCounts = useMemo(() => {
    const counts = { Toutes: apps.length };
    categoriesList.forEach(cat => {
      counts[cat] = apps.filter(a => a.category === cat).length;
    });
    return counts;
  }, [apps]);

  // #2 — Filtre sur "expire bientôt ou déjà expiré"
  const [showExpiringOnly, setShowExpiringOnly] = useState(false);

  // #5 — Filtre actif sur un tag unique (toggle)
  const [activeTag, setActiveTag] = useState(null);

  const filteredApps = useMemo(() => {
    let list = apps.filter(app => {
      const matchCat     = activeCategory === 'Toutes' || app.category === activeCategory;
      const matchSub     = showSubOnly ? !!getActiveSub(app.name) : true;
      const matchStatus  = showArchived ? true : app.status !== 'archivé';
      const matchExpire  = !showExpiringOnly || expirationStats.ids.has(app.id);
      const matchTag     = !activeTag || (app.tags || []).includes(activeTag);
      return matchCat && matchSub && matchStatus && matchExpire && matchTag;
    });

    // #15 — Recherche fuzzy sur nom/role/notes/catégorie/tags
    if (searchQuery) {
      const withTagsString = list.map(a => ({
        ...a,
        _search: [a.name, a.role, a.notes, a.category, (a.tags || []).join(' ')].join(' '),
      }));
      const matched = fuzzyFilter(withTagsString, searchQuery, ['name', 'role', '_search']);
      list = matched.map(({ _search, ...rest }) => rest);
      // La fuzzy renvoie déjà trié par pertinence → on n'applique pas de sort derrière
      return list;
    }

    list = [...list].sort((a, b) => {
      if (sortBy === 'name')     return a.name.localeCompare(b.name);
      if (sortBy === 'category') return a.category.localeCompare(b.category) || a.name.localeCompare(b.name);
      if (sortBy === 'cost') {
        const sa = getActiveSub(a.name);
        const sb = getActiveSub(b.name);
        const ca = sa ? getMonthlyCost(sa.cost, sa.billingCycle) : 0;
        const cb = sb ? getMonthlyCost(sb.cost, sb.billingCycle) : 0;
        return cb - ca;
      }
      // Tri numérique des IDs (timestamps)
      if (sortBy === 'date') {
        const na = Number(a.id) || 0;
        const nb = Number(b.id) || 0;
        return nb - na;
      }
      return 0;
    });

    const hasFilter = activeCategory !== 'Toutes' || showSubOnly || showArchived || sortBy !== 'name' || showExpiringOnly || activeTag;
    if (!hasFilter && dragOrderIds) {
      const map     = Object.fromEntries(list.map(a => [a.id, a]));
      const ordered = dragOrderIds.map(id => map[id]).filter(Boolean);
      const newOnes = list.filter(a => !dragOrderIds.includes(a.id));
      list = [...ordered, ...newOnes];
    }
    return list;
  }, [apps, activeCategory, showSubOnly, showArchived, searchQuery, sortBy, dragOrderIds, getActiveSub, showExpiringOnly, activeTag, expirationStats.ids]);

  // Synchronise la ref à chaque mise à jour (pour moveApp / bulk)
  useEffect(() => { filteredAppsRef.current = filteredApps; }, [filteredApps]);

  // #5 — Tags uniques triés
  const allTags = useMemo(() => {
    const set = new Set();
    apps.forEach(a => (a.tags || []).forEach(t => set.add(t)));
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [apps]);

  // Helper toast — annule le timer précédent + cleanup au démontage
  const showToast = useCallback((toast) => {
    clearTimeout(toastTimerRef.current);
    setImportToast(toast);
    toastTimerRef.current = setTimeout(() => setImportToast(null), 4000);
  }, []);

  // Nettoyage du timer si le composant se démonte pendant le délai du toast
  useEffect(() => () => clearTimeout(toastTimerRef.current), []);

  // #7 — Drag handlers orientés @dnd-kit :
  //   - onDragStart(event) → setDraggingId(event.active.id)
  //   - onDragEnd(event)   → réordonne selon active/over
  const handleDndStart = useCallback((event) => {
    setDraggingId(event?.active?.id ?? null);
  }, []);

  const handleDndEnd = useCallback((event) => {
    setDraggingId(null);
    const activeId = event?.active?.id;
    const overId   = event?.over?.id;
    if (!activeId || !overId || activeId === overId) return;
    const list    = filteredAppsRef.current;
    const fromIdx = list.findIndex(a => a.id === activeId);
    const toIdx   = list.findIndex(a => a.id === overId);
    if (fromIdx === -1 || toIdx === -1) return;

    const ids = list.map(a => a.id);
    const [moved] = ids.splice(fromIdx, 1);
    ids.splice(toIdx, 0, moved);
    setDragOrderIds(ids);
    try { localStorage.setItem(DRAG_ORDER_KEY, JSON.stringify(ids)); } catch {}
  }, []);

  const handleDndCancel = useCallback(() => setDraggingId(null), []);

  // FIX #7 — Déplacement clavier (flèches Haut/Bas sur le grip)
  const moveApp = useCallback((id, direction) => {
    const currentList = filteredAppsRef.current;
    const idx = currentList.findIndex(a => a.id === id);
    if (idx === -1) return;
    const target = idx + direction;
    if (target < 0 || target >= currentList.length) return;
    const newOrder = currentList.map(a => a.id);
    [newOrder[idx], newOrder[target]] = [newOrder[target], newOrder[idx]];
    setDragOrderIds(newOrder);
    try { localStorage.setItem(DRAG_ORDER_KEY, JSON.stringify(newOrder)); } catch {}
  }, []);

  // ── CRUD ──────────────────────────────────────────────────────────────────
  const openAdd  = useCallback(() => {
    setDuplicateError(false);
    setModalState({ open: true, app: null });
  }, []);

  const openEdit = useCallback((app) => {
    setDuplicateError(false);
    setModalState({ open: true, app: normalizeApp({ ...app, licenseKey: decryptKey(app.licenseKey) }) });
  }, []);

  const closeModal = useCallback(() => setModalState({ open: false, app: null }), []);

  // handleSave gère : ajout, édition, rename avec cleanup sub, billingCycle,
  // priceHistory, tags, source='software', URL sanitisée, dédoublonnage.
  const handleSave = useCallback((formData) => {
    const isEditing = !!formData.id;
    const newName   = formData.name.trim().toLowerCase();

    // Dédoublonnage robuste (ajout ET édition-rename)
    const isDupe = rawApps.some(a =>
      a.name.trim().toLowerCase() === newName && a.id !== formData.id
    );
    if (isDupe) { setDuplicateError(true); return false; }

    // Récupère l'app précédente pour : détecter rename + historiser prix
    const previousApp  = isEditing ? rawApps.find(a => a.id === formData.id) : null;
    const previousName = previousApp?.name.trim().toLowerCase() ?? null;
    const wasRenamed   = previousName !== null && previousName !== newName;

    // #12 — Sanitization URL (bloque javascript:, data:, etc.)
    const cleanUrl = formData.url ? (sanitizeUrl(formData.url) || '') : '';

    // #4 — Historique de prix : ajoute une entrée si le coût a changé
    const previousPriceEntry = (previousApp?.priceHistory || []).slice(-1)[0];
    const newCostNum         = parseFloat(String(formData.subCost || '').replace(',', '.')) || 0;
    const newCycle           = formData.billingCycle === 'annual' ? 'annual' : 'monthly';
    const nextHistory        = [...(previousApp?.priceHistory || [])];
    if (formData.hasSub && newCostNum > 0) {
      const changed = !previousPriceEntry
        || previousPriceEntry.cost !== newCostNum
        || previousPriceEntry.cycle !== newCycle;
      if (changed) {
        nextHistory.push({
          date : new Date().toISOString().split('T')[0],
          cost : newCostNum,
          cycle: newCycle,
        });
      }
    }

    const toStore = normalizeApp({
      ...formData,
      id          : formData.id || Date.now().toString(),
      name        : formData.name.trim(),
      url         : cleanUrl,
      licenseKey  : encryptKey(formData.licenseKey),
      category    : categoriesList.includes(formData.category) ? formData.category : DEFAULT_CATEGORY,
      billingCycle: newCycle,
      tags        : Array.isArray(formData.tags) ? formData.tags : [],
      priceHistory: nextHistory,
    });

    if (isEditing) {
      setRawApps(prev => prev.map(a => a.id === toStore.id ? toStore : a));
    } else {
      setRawApps(prev => [...prev, toStore]);
    }

    setFinanceSubs(prev => {
      // Supprime d'abord l'ancien sub si rename
      let next = wasRenamed
        ? prev.filter(s => s.name.trim().toLowerCase() !== previousName)
        : prev;

      if (formData.hasSub && formData.subCost) {
        const idx  = next.findIndex(s => s.name.trim().toLowerCase() === newName);
        if (idx >= 0) {
          next = [...next];
          // #23 — Marque la source et porte le cycle de facturation
          next[idx] = {
            ...next[idx],
            cost        : newCostNum,
            billingCycle: newCycle,
            source      : 'software',
          };
        } else {
          // ID préfixé `sw_` pour :
          //   1. éviter toute collision avec les IDs numériques legacy de Finance
          //   2. garantir l'unicité même si deux saves tombent dans la même ms
          //   3. permettre de reconnaître un sub d'origine Software d'un coup d'œil
          next = [...next, {
            id          : `sw_${toStore.id}`,
            name        : formData.name.trim(),
            cost        : newCostNum,
            billingCycle: newCycle,
            type        : 'Fixe',
            source      : 'software',
          }];
        }
      } else if (isEditing) {
        next = next.filter(s => s.name.trim().toLowerCase() !== newName);
      }
      return next;
    });

    closeModal();
    return true;
  }, [rawApps, setRawApps, setFinanceSubs, closeModal]);

  const deleteApp = useCallback((id, appName) => setConfirmModal({ id, appName }), []);

  // #14 — confirmDelete : supprime avec fenêtre d'annulation de 6 s.
  // L'app et son sub sont snapshottés pour permettre une restauration complète.
  const confirmDelete = useCallback(() => {
    if (!confirmModal) return;
    const { id, appName } = confirmModal;
    const appSnapshot = rawApps.find(a => a.id === id);
    const subSnapshot = financeSubs.find(s =>
      s.name.trim().toLowerCase() === appName.trim().toLowerCase()
    );

    setRawApps(prev => prev.filter(a => a.id !== id));
    setFinanceSubs(prev => prev.filter(s =>
      s.name.trim().toLowerCase() !== appName.trim().toLowerCase()
    ));
    setDragOrderIds(prev => {
      if (!prev) return null;
      const updated = prev.filter(oid => oid !== id);
      try { localStorage.setItem(DRAG_ORDER_KEY, JSON.stringify(updated)); } catch {}
      return updated;
    });
    setConfirmModal(null);

    // Programme l'undo
    clearTimeout(undoTimerRef.current);
    setPendingUndo({ type: 'single', apps: [appSnapshot].filter(Boolean), subs: [subSnapshot].filter(Boolean) });
    undoTimerRef.current = setTimeout(() => setPendingUndo(null), 6000);
  }, [confirmModal, rawApps, financeSubs, setRawApps, setFinanceSubs]);

  // #14 — Restauration
  const undoDelete = useCallback(() => {
    if (!pendingUndo) return;
    if (pendingUndo.apps.length) {
      setRawApps(prev => [...prev, ...pendingUndo.apps]);
    }
    if (pendingUndo.subs.length) {
      setFinanceSubs(prev => [...prev, ...pendingUndo.subs]);
    }
    clearTimeout(undoTimerRef.current);
    setPendingUndo(null);
  }, [pendingUndo, setRawApps, setFinanceSubs]);

  // Nettoyage timer undo au démontage
  useEffect(() => () => clearTimeout(undoTimerRef.current), []);

  // #18 — Bulk delete avec undo
  const bulkDelete = useCallback(() => {
    if (selectedIds.size === 0) return;
    const idsArr = [...selectedIds];
    const appsSnapshot = rawApps.filter(a => idsArr.includes(a.id));
    const namesLower   = new Set(appsSnapshot.map(a => a.name.trim().toLowerCase()));
    const subsSnapshot = financeSubs.filter(s => namesLower.has(s.name.trim().toLowerCase()));

    setRawApps(prev => prev.filter(a => !idsArr.includes(a.id)));
    setFinanceSubs(prev => prev.filter(s => !namesLower.has(s.name.trim().toLowerCase())));
    setDragOrderIds(prev => {
      if (!prev) return null;
      const updated = prev.filter(oid => !idsArr.includes(oid));
      try { localStorage.setItem(DRAG_ORDER_KEY, JSON.stringify(updated)); } catch {}
      return updated;
    });
    clearSelection();

    clearTimeout(undoTimerRef.current);
    setPendingUndo({ type: 'bulk', apps: appsSnapshot, subs: subsSnapshot });
    undoTimerRef.current = setTimeout(() => setPendingUndo(null), 6000);
  }, [selectedIds, rawApps, financeSubs, setRawApps, setFinanceSubs, clearSelection]);

  // #18 — Bulk archive
  const bulkArchive = useCallback(() => {
    if (selectedIds.size === 0) return;
    const idsArr = [...selectedIds];
    setRawApps(prev => prev.map(a => idsArr.includes(a.id) ? { ...a, status: 'archivé' } : a));
    clearSelection();
  }, [selectedIds, setRawApps, clearSelection]);

  // #18 — Bulk restore
  const bulkRestore = useCallback(() => {
    if (selectedIds.size === 0) return;
    const idsArr = [...selectedIds];
    setRawApps(prev => prev.map(a => idsArr.includes(a.id) ? { ...a, status: 'actif' } : a));
    clearSelection();
  }, [selectedIds, setRawApps, clearSelection]);

  // ── Import / Export ───────────────────────────────────────────────────────
  const handleExport = useCallback(() => {
    const blob = new Blob(
      [JSON.stringify({ apps: rawApps, exportedAt: new Date().toISOString(), version: 2 }, null, 2)],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const a   = document.createElement('a');
    a.href = url;
    a.download = `life_os_software_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [rawApps]);

  // Import robuste : validation de schéma, double-encodage, dédoublonnage id+nom,
  // propagation des subs avec billingCycle, sanitization URL, toast de retour.
  const handleImport = useCallback((file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data     = JSON.parse(e.target.result);
        const imported = data.apps || data;

        // #9 — Validation de schéma stricte
        const { valid, rejected } = validateApps(imported);
        if (rejected.length > 0) {
          console.warn('[import] Entrées rejetées par la validation:', rejected);
        }
        if (valid.length === 0) {
          showToast({ type: 'error', message: `Format invalide ou aucune app valide (${rejected.length} rejetée(s)).` });
          return;
        }

        const existingIds   = new Set(rawApps.map(a => a.id));
        const existingNames = new Set(rawApps.map(a => a.name.trim().toLowerCase()));
        let skipped = rejected.length;

        const newOnes = valid
          .filter(a => {
            const name = a.name.trim().toLowerCase();
            if (a.id && existingIds.has(a.id)) { skipped++; return false; }
            if (existingNames.has(name))       { skipped++; return false; }
            existingNames.add(name);
            return true;
          })
          .map((a, i) => normalizeApp({
            ...a,
            id        : a.id || `${Date.now()}_${i}`,
            url       : a.url ? (sanitizeUrl(a.url) || '') : '',
            licenseKey: isLikelyEncoded(a.licenseKey) ? a.licenseKey : encryptKey(a.licenseKey || ''),
          }));

        setRawApps(prev => [...prev, ...newOnes]);

        // Propage les abonnements importés vers financeSubs (avec billingCycle + source)
        // IDs préfixés `sw_` pour éviter toute collision avec les subs existants.
        const subsToAdd = newOnes
          .filter(a => a.hasSub && a.subCost)
          .map(a => ({
            id          : `sw_${a.id}`,
            name        : a.name.trim(),
            cost        : parseFloat(String(a.subCost).replace(',', '.')) || 0,
            billingCycle: a.billingCycle || 'monthly',
            type        : 'Fixe',
            source      : 'software',
          }))
          .filter(s => s.cost > 0);

        if (subsToAdd.length > 0) {
          setFinanceSubs(prev => {
            const existingSubNames = new Set(prev.map(s => s.name.trim().toLowerCase()));
            const fresh = subsToAdd.filter(s => !existingSubNames.has(s.name.toLowerCase()));
            return [...prev, ...fresh];
          });
        }

        showToast({
          type   : newOnes.length > 0 ? 'success' : 'warn',
          message: `${newOnes.length} app(s) importée(s)${skipped > 0 ? `, ${skipped} ignorée(s)` : ''}${subsToAdd.length > 0 ? ` · ${subsToAdd.length} abonnement(s) synchronisé(s)` : ''}.`,
        });
      } catch (err) {
        console.error('Import failed:', err);
        showToast({ type: 'error', message: 'Fichier JSON invalide ou corrompu.' });
      }
    };
    reader.readAsText(file);
  }, [rawApps, setRawApps, setFinanceSubs, showToast]);

  const hasFilters = !!searchQuery || activeCategory !== 'Toutes' || showSubOnly || showArchived || showExpiringOnly || !!activeTag;
  // Le drag manuel n'a de sens que sur la liste non filtrée triée par nom
  const dragEnabled = !hasFilters && sortBy === 'name';

  return {
    // Data
    apps, filteredApps, financeSubs, allTags,
    getActiveSub, totalMonthlyCost, totalAnnualCost, categoryCounts,
    expirationStats,
    // Modal CRUD
    modalState, openAdd, openEdit, closeModal, handleSave,
    // Filters
    activeCategory, setActiveCategory,
    showSubOnly,  setShowSubOnly,
    showArchived, setShowArchived,
    showExpiringOnly, setShowExpiringOnly,
    activeTag, setActiveTag,
    searchQuery,  setSearchQuery,
    sortBy,       setSortBy,
    hasFilters,
    // Delete
    confirmModal, setConfirmModal, deleteApp, confirmDelete,
    // Undo
    pendingUndo, undoDelete,
    // Bulk
    selectedIds, toggleSelected, clearSelection, selectAll,
    bulkDelete, bulkArchive, bulkRestore,
    // Form
    duplicateError, setDuplicateError,
    // Drag (@dnd-kit)
    draggingId, handleDndStart, handleDndEnd, handleDndCancel, moveApp,
    dragEnabled,
    // Import / export
    handleExport, handleImport, importToast,
    // View
    viewMode, setViewMode,
  };
};

export default useSoftwareEngine;
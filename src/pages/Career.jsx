import React, { useState, useMemo, useEffect } from 'react';
import { Plus, ChevronLeft, Trash2, X, Archive, Trophy, XCircle, ChevronDown, ChevronUp, Search, Layout, List, BarChart3, AlertTriangle, Bell } from 'lucide-react';
import { Link } from 'react-router-dom';

import { useAppContext } from '../context/AppContext';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { useModulePalette } from '../hooks/useModulePalette';
import { useCloudSyncedValue } from '../hooks/useCloudSyncedValue';
import { revenusSync } from '../lib/financeCloudSync';
import { STORAGE_KEYS } from '../constants/storageKeys';
import { CRM_CONFIGS } from '../config/crmConfigs';
import KanbanColumn from '../components/career/KanbanColumn';
import DealCard from '../components/career/DealCard';
import DealList from '../components/career/DealList';
import DealModal from '../components/career/DealModal';
import CareerAnalytics from '../components/career/CareerAnalytics';
import {
  migrateDeal,
  recordStageTransition,
  archiveDeal,
  unarchiveDeal,
  addInteraction as addInteractionToDeal,
  deleteInteraction as deleteInteractionFromDeal,
  countOverdueDeals,
  needsFollowUp,
  daysSinceLastTouch,
  parseDealPrice,
  isOverdue,
  avgStageDurationsDays,
  dealHealthScore,
} from '../lib/dealHelpers';

// Modale de confirmation custom — `title` est paramétrable pour parler le
// vocabulaire métier (ex. "Supprimer ce patient ?" au lieu de "Supprimer cette fiche ?").
const ConfirmModal = ({ title = 'Supprimer cet élément ?', message, onConfirm, onCancel }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/20 dark:bg-black/60 backdrop-blur-sm animate-in fade-in duration-200 transition-colors">
    <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-6 max-w-sm w-full mx-4 animate-in zoom-in-95 duration-200 transition-colors">
      <div className="flex items-start justify-between mb-4">
        <div className="w-10 h-10 bg-red-50 dark:bg-red-900/20 rounded-xl flex items-center justify-center transition-colors">
          <Trash2 size={18} className="text-red-500 dark:text-red-400" />
        </div>
        <button onClick={onCancel} className="text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 transition-colors">
          <X size={18} />
        </button>
      </div>
      <p className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-1 transition-colors">{title}</p>
      <p className="text-xs text-slate-500 dark:text-slate-400 mb-6 transition-colors">{message}</p>
      <div className="flex gap-3">
        <button onClick={onCancel} className="flex-1 px-4 py-2.5 rounded-xl text-sm font-bold border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
          Annuler
        </button>
        <button onClick={onConfirm} className="flex-1 px-4 py-2.5 rounded-xl text-sm font-bold bg-red-500 dark:bg-red-600 text-white hover:bg-red-600 dark:hover:bg-red-700 transition-colors shadow-sm">
          Supprimer
        </button>
      </div>
    </div>
  </div>
);

const Career = () => {
  const palette = useModulePalette('career');
  const { userProfile } = useAppContext();
  const professionKey = userProfile?.profession || 'transaction';
  const config = CRM_CONFIGS[professionKey] || CRM_CONFIGS['autre'];
  const IconComponent = config.icon;

  // Démarrage vierge : pas de donnée de démo. L'empty state guide l'utilisateur.
  const [rawDeals, setDeals] = useLocalStorage('life_os_deals_v1', []);
  // Bridge Finance : on écrit dans les revenus quand un deal passe en "won".
  // Sync cloud — l'entrée créée par ce bridge est visible cross-device.
  const [revenus, setRevenus] = useCloudSyncedValue(STORAGE_KEYS.REVENUS, [], revenusSync);

  // Migration one-shot : nettoie le deal de démo hardcodé s'il est resté non modifié.
  // Signature exacte du deal de démo historique (id=1, champs inchangés) — si l'utilisateur
  // a renommé ou modifié, la signature ne matche plus et on ne touche à rien.
  useEffect(() => {
    const demoSignature = (d) =>
      d?.id === 1 && d.name === 'Exemple Dossier 1' && d.location === 'Paris'
      && d.price === '450k€' && d.stage === 'col1';
    if (rawDeals.some(demoSignature)) {
      setDeals(prev => prev.filter(d => !demoSignature(d)));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // une seule fois au mount

  // Migration runtime : garantit que tous les deals ont stageHistory + archived + interactions.
  // Lecture-seule : la persistance se fait naturellement au prochain write via setDeals.
  const deals = useMemo(() => rawDeals.map(migrateDeal), [rawDeals]);

  const [isModalOpen,     setIsModalOpen]     = useState(false);
  const [selectedDeal,    setSelectedDeal]    = useState(null);
  const [confirmModal,    setConfirmModal]    = useState(null);
  const [showArchive,     setShowArchive]     = useState(false);

  // Vue, filtres, tri
  const [view,            setView]            = useState('kanban'); // 'kanban' | 'list'
  const [showAnalytics,   setShowAnalytics]   = useState(false);
  const [search,          setSearch]          = useState('');
  const [filterTag,       setFilterTag]       = useState(null);
  const [filterOverdue,   setFilterOverdue]   = useState(false);
  const [filterFollowUp,  setFilterFollowUp]  = useState(false);
  const [sortBy,          setSortBy]          = useState('dueDate');
  const [sortDir,         setSortDir]         = useState('asc');

  // Split actifs / archivés
  const activeDeals   = deals.filter(d => !d.archived);
  const archivedDeals = deals.filter(d => d.archived);
  const overdueCount  = countOverdueDeals(activeDeals);
  const followUpCount = activeDeals.filter(d => needsFollowUp(d, 7)).length;

  // Tags uniques pour la barre de filtre
  const allTags = useMemo(() => {
    const set = new Set();
    for (const d of activeDeals) {
      (d.tags || []).forEach(t => set.add(t));
    }
    return Array.from(set).sort();
  }, [activeDeals]);

  // Contexte partagé pour dealHealthScore — moyennes par stage calculées une fois
  // sur l'ensemble des deals. Sans ça, la pénalité "stagnation" ne s'active pas.
  const healthContext = useMemo(
    () => ({ avgStageDurations: avgStageDurationsDays(deals) }),
    [deals]
  );

  // Deals filtrés (vue Kanban + vue liste partagent le même dataset filtré)
  const filteredActive = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeDeals.filter(d => {
      if (q) {
        const hay = `${d.name || ''} ${d.location || ''} ${(d.tags || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (filterTag && !(d.tags || []).includes(filterTag)) return false;
      if (filterOverdue && !isOverdue(d.dueDate)) return false;
      if (filterFollowUp && !needsFollowUp(d, 7)) return false;
      return true;
    });
  }, [activeDeals, search, filterTag, filterOverdue, filterFollowUp]);

  // Tri (utilisé surtout pour la vue liste)
  const sortedFiltered = useMemo(() => {
    const copy = [...filteredActive];
    const dir = sortDir === 'asc' ? 1 : -1;
    copy.sort((a, b) => {
      switch (sortBy) {
        case 'name':
          return (a.name || '').localeCompare(b.name || '') * dir;
        case 'price':
          return (parseDealPrice(a.price) - parseDealPrice(b.price)) * dir;
        case 'dueDate': {
          const ta = a.dueDate ? new Date(a.dueDate).getTime() : Infinity;
          const tb = b.dueDate ? new Date(b.dueDate).getTime() : Infinity;
          return (ta - tb) * dir;
        }
        case 'lastTouch':
          // Plus ancien (plus grand nombre de jours) = plus urgent → desc par défaut côté UX
          return (daysSinceLastTouch(b) - daysSinceLastTouch(a)) * dir;
        case 'score': {
          // Score bas = urgent → asc par défaut (les plus critiques en haut)
          const sa = dealHealthScore(a, healthContext) ?? 100;
          const sb = dealHealthScore(b, healthContext) ?? 100;
          return (sa - sb) * dir;
        }
        default:
          return 0;
      }
    });
    return copy;
  }, [filteredActive, sortBy, sortDir, healthContext]);

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      // lastTouch : desc (le plus ancien = plus urgent), score : asc (le plus bas = urgent)
      setSortDir(field === 'lastTouch' ? 'desc' : 'asc');
    }
  };

  const resetFilters = () => {
    setSearch(''); setFilterTag(null); setFilterOverdue(false); setFilterFollowUp(false);
  };
  const hasActiveFilters = search || filterTag || filterOverdue || filterFollowUp;

  const moveDeal = (id, newStage) => {
    setDeals(prev => prev.map(d =>
      String(d.id) === String(id) ? recordStageTransition(migrateDeal(d), newStage) : d
    ));
  };

  const handleArchiveDeal = (id, archivedAs) => {
    const dealBefore = deals.find(d => d.id === id);
    setDeals(prev => prev.map(d =>
      d.id === id ? archiveDeal(migrateDeal(d), archivedAs) : d
    ));
    // Bridge Finance : si "won" avec un prix parseable, on crée un revenu
    // complémentaire annuel (one-shot). sourceDealId empêche les doublons
    // si le deal est ré-archivé après unarchive.
    if (dealBefore && archivedAs === 'won') {
      const amount = parseDealPrice(dealBefore.price);
      if (amount > 0) {
        setRevenus(prev => {
          if (prev.some(r => r.sourceDealId === id)) return prev;
          return [
            ...prev,
            {
              id: Date.now() + Math.random(),
              name: `${config.revenueLabel || 'Revenu'} : ${dealBefore.name}`,
              amount,
              freq: 'annual',
              cat: 'complementaire',
              sourceDealId: id,
              addedAt: Date.now(),
            },
          ];
        });
      }
    }
    setIsModalOpen(false);
  };

  // Si un deal "won" est désarchivé, on retire l'entrée Finance associée pour
  // éviter de compter un revenu qui n'existe plus.
  const handleUnarchiveDeal = (id) => {
    setDeals(prev => prev.map(d => d.id === id ? unarchiveDeal(d) : d));
    setRevenus(prev => prev.filter(r => r.sourceDealId !== id));
  };

  const handleAddInteraction = (id, interaction) => {
    setDeals(prev => prev.map(d =>
      d.id === id ? addInteractionToDeal(migrateDeal(d), interaction) : d
    ));
  };

  const handleDeleteInteraction = (id, interactionId) => {
    setDeals(prev => prev.map(d =>
      d.id === id ? deleteInteractionFromDeal(migrateDeal(d), interactionId) : d
    ));
  };

  const openAddModal = () => {
    setSelectedDeal(null);
    setIsModalOpen(true);
  };

  const openEditModal = (deal) => {
    setSelectedDeal(deal);
    setIsModalOpen(true);
  };

  const handleSaveDeal = (formData) => {
    const formattedTags = formData.tags
      ? (typeof formData.tags === 'string'
        ? formData.tags.split(',').map(t => t.trim()).filter(t => t)
        : formData.tags)
      : [];

    if (selectedDeal) {
      setDeals(prev => prev.map(d =>
        d.id === selectedDeal.id ? { ...d, ...formData, tags: formattedTags } : d
      ));
    } else {
      // Nouveau deal : migrateDeal pour initialiser stageHistory, interactions, etc.
      const newDeal = migrateDeal({
        id: Date.now(),
        ...formData,
        stage: 'col1',
        tags: formattedTags,
      });
      setDeals(prev => [...prev, newDeal]);
    }
    setIsModalOpen(false);
  };

  const handleDeleteDeal = (dealId) => {
    const deal = deals.find(d => d.id === dealId);
    setIsModalOpen(false);
    setConfirmModal({ id: dealId, label: deal?.name || `ce ${config.itemSingular}` });
  };

  const confirmDelete = () => {
    if (confirmModal) {
      setDeals(prev => prev.filter(d => d.id !== confirmModal.id));
      setConfirmModal(null);
    }
  };

  return (
    // DARK MODE : Fond de la page (slate-950 au lieu de gris clair)
    <div data-theme={palette} className="min-h-screen bg-[#F3F4F6] dark:bg-slate-950 text-slate-800 dark:text-slate-200 font-sans p-4 md:p-8 overflow-x-hidden transition-colors duration-500" translate="no">

      {confirmModal && (
        <ConfirmModal
          title={`Supprimer ce ${config.itemSingular} ?`}
          message={`"${confirmModal.label}" sera définitivement supprimé.`}
          onConfirm={confirmDelete}
          onCancel={() => setConfirmModal(null)}
        />
      )}

      <header className="flex justify-between items-center mb-8">
        <div className="flex items-center gap-4">
          {/* DARK MODE : Bouton retour */}
          <Link to="/dashboard" className="p-2 bg-white dark:bg-slate-900 border border-transparent dark:border-slate-800 rounded-xl shadow-sm hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 transition-colors">
            <ChevronLeft size={24} />
          </Link>
          <div>
            {/* DARK MODE : Titre et sous-titre */}
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2 transition-colors">
              <IconComponent className={config.colorTheme} />
              {config.title}
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm font-medium transition-colors flex items-center gap-2 flex-wrap">
              <span>{activeDeals.length} {config.metrics.replaceAll('{s}', activeDeals.length > 1 ? 's' : '')}</span>
              {overdueCount > 0 && (
                <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800/50">
                  ⚠ {overdueCount} {overdueCount > 1 ? config.itemPlural : config.itemSingular} en retard
                </span>
              )}
              {followUpCount > 0 && (
                <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800/50">
                  <Bell size={9} /> {followUpCount} à relancer
                </span>
              )}
              {archivedDeals.length > 0 && (
                <span className="text-[10px] text-slate-400 dark:text-slate-500">· {archivedDeals.length} archivés</span>
              )}
            </p>
          </div>
        </div>

        <button
          onClick={openAddModal}
          className={`${config.bgButton} text-white px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition-colors active:scale-95`}
        >
          <Plus size={18} /> {config.actionBtn}
        </button>
      </header>

      {/* ── BARRE DE FILTRES + TOGGLE VUE + ANALYTICS ── */}
      <div className="mb-6 flex flex-col gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          {/* Recherche */}
          <div className="relative flex-1 min-w-[200px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Rechercher un ${config.itemSingular}, un lieu, un tag…`}
              className="w-full pl-9 pr-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:border-slate-400 dark:focus:border-slate-600 transition-colors"
            />
          </div>

          {/* Filtres toggles */}
          <button
            type="button"
            onClick={() => setFilterOverdue(v => !v)}
            disabled={overdueCount === 0}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-colors ${
              filterOverdue
                ? 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 border-red-300 dark:border-red-800/60'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-red-300 dark:hover:border-red-800/60 disabled:opacity-50 disabled:cursor-not-allowed'
            }`}
            title={`Afficher uniquement les ${config.itemPlural} dépassés`}
          >
            <AlertTriangle size={12} /> En retard {overdueCount > 0 && `(${overdueCount})`}
          </button>

          <button
            type="button"
            onClick={() => setFilterFollowUp(v => !v)}
            disabled={followUpCount === 0}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-colors ${
              filterFollowUp
                ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 border-amber-300 dark:border-amber-800/60'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-amber-300 dark:hover:border-amber-800/60 disabled:opacity-50 disabled:cursor-not-allowed'
            }`}
            title={`${config.itemPlural.charAt(0).toUpperCase() + config.itemPlural.slice(1)} sans interaction depuis 7 jours`}
          >
            <Bell size={12} /> À relancer {followUpCount > 0 && `(${followUpCount})`}
          </button>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-[11px] font-bold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 underline underline-offset-2"
            >
              Effacer
            </button>
          )}

          <div className="flex-1" />

          {/* Toggle Analytics */}
          <button
            type="button"
            onClick={() => setShowAnalytics(v => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-colors ${
              showAnalytics
                ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600'
            }`}
          >
            <BarChart3 size={12} /> Analytics
          </button>

          {/* Toggle Vue */}
          <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <button
              type="button"
              onClick={() => setView('kanban')}
              title="Vue Kanban"
              className={`px-3 py-2 text-xs font-bold transition-colors ${
                view === 'kanban'
                  ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                  : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Layout size={13} />
            </button>
            <button
              type="button"
              onClick={() => setView('list')}
              title="Vue liste"
              className={`px-3 py-2 text-xs font-bold transition-colors ${
                view === 'list'
                  ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                  : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <List size={13} />
            </button>
          </div>
        </div>

        {/* Tags chips — visibles uniquement s'il y a des tags */}
        {allTags.length > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 mr-1">Tags :</span>
            {allTags.map(tag => (
              <button
                key={tag}
                type="button"
                onClick={() => setFilterTag(filterTag === tag ? null : tag)}
                className={`text-[11px] font-bold px-2 py-0.5 rounded-md border transition-colors ${
                  filterTag === tag
                    ? 'bg-indigo-500 text-white border-indigo-500'
                    : 'bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700'
                }`}
              >
                {tag}
              </button>
            ))}
          </div>
        )}
      </div>

      {showAnalytics && <CareerAnalytics deals={deals} config={config} />}

      {/* ── VUE LISTE ── */}
      {view === 'list' && (
        <DealList
          deals={sortedFiltered}
          config={config}
          sortBy={sortBy}
          sortDir={sortDir}
          onSort={handleSort}
          onOpenDeal={openEditModal}
          healthContext={healthContext}
        />
      )}

      {/* ── VUE KANBAN ── */}
      {view === 'kanban' && (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 min-h-[500px] lg:h-[calc(100vh-150px)]">

        <KanbanColumn title={config.cols[0]} count={filteredActive.filter(d => d.stage === 'col1').length} stageId="col1" emptyLabel={config.emptyLabel} onDropCard={(id) => moveDeal(id, 'col1')}>
          {filteredActive.filter(d => d.stage === 'col1').map(deal => (
            <DealCard key={deal.id} deal={deal} config={config} healthContext={healthContext} onMove={() => moveDeal(deal.id, 'col2')} onClick={() => openEditModal(deal)} />
          ))}
          {/* Bouton ajout — reprend le libellé métier de config.actionBtn */}
          <button onClick={openAddModal} className="w-full p-3 border-2 border-dashed border-slate-200 dark:border-slate-800/60 rounded-xl text-slate-400 dark:text-slate-500 text-sm font-medium hover:border-slate-300 dark:hover:border-slate-700 hover:text-slate-600 dark:hover:text-slate-400 hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
            + {config.actionBtn}
          </button>
        </KanbanColumn>

        <KanbanColumn title={config.cols[1]} count={filteredActive.filter(d => d.stage === 'col2').length} stageId="col2" emptyLabel={config.emptyLabel} onDropCard={(id) => moveDeal(id, 'col2')}>
          {filteredActive.filter(d => d.stage === 'col2').map(deal => (
            <DealCard key={deal.id} deal={deal} active config={config} healthContext={healthContext} onMove={() => moveDeal(deal.id, 'col3')} onClick={() => openEditModal(deal)} />
          ))}
        </KanbanColumn>

        <KanbanColumn title={config.cols[2]} count={filteredActive.filter(d => d.stage === 'col3').length} stageId="col3" emptyLabel={config.emptyLabel} onDropCard={(id) => moveDeal(id, 'col3')}>
          {filteredActive.filter(d => d.stage === 'col3').map(deal => (
            <DealCard key={deal.id} deal={deal} secure config={config} healthContext={healthContext} onClick={() => openEditModal(deal)} />
          ))}
        </KanbanColumn>

      </div>
      )}

      {/* ── SECTION ARCHIVES (collapsible) ── */}
      {archivedDeals.length > 0 && (() => {
        const wonCount  = archivedDeals.filter(d => d.archivedAs === 'won').length;
        const lostCount = archivedDeals.filter(d => d.archivedAs === 'lost').length;
        // Pluralise le premier mot du label d'archive (ex "Perdu de vue" → "Perdus de vue")
        const pluralizeFirst = (label, count) => {
          if (count <= 1) return label.toLowerCase();
          const words = label.toLowerCase().split(' ');
          if (words[0] && !words[0].endsWith('s')) words[0] += 's';
          return words.join(' ');
        };
        return (
        <div className="mt-8">
          <button type="button" onClick={() => setShowArchive(v => !v)}
            className="w-full flex items-center justify-between gap-3 px-4 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm hover:border-slate-300 dark:hover:border-slate-700 transition-colors cursor-pointer">
            <div className="flex items-center gap-2">
              <Archive size={16} className="text-slate-400 dark:text-slate-500" />
              <span className="text-sm font-bold text-slate-700 dark:text-slate-200">Archives</span>
              <span className="text-xs text-slate-400 dark:text-slate-500">
                {wonCount} {pluralizeFirst(config.archiveLabels?.won || 'Gagné', wonCount)}
                {' · '}
                {lostCount} {pluralizeFirst(config.archiveLabels?.lost || 'Perdu', lostCount)}
              </span>
            </div>
            {showArchive ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>

          {showArchive && (
            <div className="mt-3 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 animate-in fade-in duration-200">
              {archivedDeals.map(deal => (
                <div key={deal.id} className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm relative">
                  <div className="flex items-center gap-2 mb-2">
                    {deal.archivedAs === 'won'
                      ? <Trophy size={14} className="text-emerald-500" />
                      : <XCircle size={14} className="text-rose-500" />}
                    <span className={`text-[9px] font-black uppercase tracking-widest ${
                      deal.archivedAs === 'won' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500 dark:text-rose-400'
                    }`}>
                      {deal.archivedAs === 'won' ? (config.archiveLabels?.won || 'Gagné') : (config.archiveLabels?.lost || 'Perdu')}
                    </span>
                    <span className="text-[9px] text-slate-400 ml-auto">
                      {deal.archivedAt ? new Date(deal.archivedAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) : ''}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-slate-800 dark:text-slate-200 truncate">{deal.name}</p>
                  {(deal.location || deal.price) && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {[deal.location, deal.price].filter(Boolean).join(' · ')}
                    </p>
                  )}
                  <button type="button" onClick={() => handleUnarchiveDeal(deal.id)}
                    className="mt-3 text-[10px] font-bold text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer">
                    ↩ Réactiver
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
        );
      })()}

      <DealModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveDeal}
        onDelete={handleDeleteDeal}
        onArchive={handleArchiveDeal}
        onUnarchive={handleUnarchiveDeal}
        onAddInteraction={handleAddInteraction}
        onDeleteInteraction={handleDeleteInteraction}
        config={config}
        dealToEdit={selectedDeal}
        healthContext={healthContext}
      />

    </div>
  );
};

export default Career;
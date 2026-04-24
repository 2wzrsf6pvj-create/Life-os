import { ICONS } from '../utils/icons';
import React, { useMemo, useState, useRef, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';

import { useLogistics } from '../hooks/useLogistics';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { useModulePalette } from '../hooks/useModulePalette';
import AddModal from '../components/logistics/AddModal';
import EditModal from '../components/logistics/EditModal';
import LogisticsAlerts from '../components/logistics/LogisticsAlerts';
import LogisticsDashboard from '../components/logistics/LogisticsDashboard';
import ShoppingPlanner from '../components/logistics/ShoppingPlanner';
import WeeklyMenu     from '../components/logistics/WeeklyMenu';
import LogisticsFocus from '../components/logistics/LogisticsFocus';
import WishList       from '../components/logistics/WishList';

const {
  LayoutDashboard, ShoppingCart, ChevronLeft, Bell, ArrowRightCircle,
  ChevronDown, ListTodo, ClipboardList, Utensils, ShoppingBag,
} = ICONS;

const TAB_BADGE_CLASSES = {
  orange: 'bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400',
  blue:   'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400',
  indigo: 'bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400',
};

const NavTriggerIcon = ({ activeView, tabs }) => {
  const activeTab  = tabs.find(t => t.id === activeView);
  const ActiveIcon = activeTab?.icon || Bell;
  return (
    <>
      <ActiveIcon size={18} aria-hidden="true" className="text-orange-500 dark:text-orange-400" />
      <span>{activeTab ? activeTab.label : 'Alertes Urgentes'}</span>
    </>
  );
};

const getAddModalType = (activeView) => {
  if (activeView === 'operations') return 'Opération';
  if (activeView === 'courses')    return 'Article';
  return 'Article';
};

// ── Vue unifiée Courses & Menu ────────────────────────────────────────────────
const CoursesMenuView = ({
  shoppingList, shoppingTemplates, setShoppingTemplates, setSupplies,
  shoppingHistory, archiveWeek, assignDay, setIsModalOpen,
}) => {
  const [subTab, setSubTab] = React.useState('courses');
  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-2xl w-fit">
        {[
          { id: 'courses', label: 'Liste de courses', Icon: ShoppingCart },
          { id: 'menu',    label: 'Menu semaine',     Icon: Utensils     },
        ].map(tab => (
          <button key={tab.id} type="button" onClick={() => setSubTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              subTab === tab.id
                ? 'bg-white dark:bg-slate-900 text-orange-600 dark:text-orange-400 shadow-sm'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
            }`}>
            <tab.Icon size={13} aria-hidden="true" />
            {tab.label}
            {tab.id === 'courses' && shoppingList.length > 0 && (
              <span className="text-[9px] font-black bg-orange-100 dark:bg-orange-900/30 text-orange-500 px-1.5 py-0.5 rounded-full">
                {shoppingList.length}
              </span>
            )}
          </button>
        ))}
      </div>
      {subTab === 'courses' && (
        <ShoppingPlanner
          shoppingList={shoppingList}
          shoppingTemplates={shoppingTemplates}
          setShoppingTemplates={setShoppingTemplates}
          setSupplies={setSupplies}
          shoppingHistory={shoppingHistory}
          archiveWeek={archiveWeek}
          assignDay={assignDay}
          setIsModalOpen={setIsModalOpen}
        />
      )}
      {subTab === 'menu' && <WeeklyMenu fullPage />}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
const Logistics = () => {
  const palette = useModulePalette('logistics');
  const location            = useLocation();
  const locationInitialView = location.state?.initialView ?? null;
  // openTaskId : nav depuis calendrier (tâche liée) ou LogisticsCard
  const locationOpenTaskId  = location.state?.openTaskId  ?? null;

  // Lu via useLocalStorage → synchro automatique avec WorkspaceTab (Settings)
  // lorsqu'un bloc est basculé depuis les préférences.
  const [logisticsVisible] = useLocalStorage('dashboard_logistics_visible', null);

  const {
    activeView, setActiveView,
    searchQuery, setSearchQuery,
    activeCategory, setActiveCategory,
    isModalOpen, setIsModalOpen,
    editingItem, setEditingItem, handleUpdateItem,
    supplies, setSupplies, getFilteredSupplies, shoppingList,
    maintenance, setMaintenance,
    adminTasks, setAdminTasks,
    operationsUrgent, getFilteredOperations, recentlyDone,
    totalAlerts, handleSaveItem,
    shoppingHistory, archiveWeek, assignDay,
    operationLifeCategories,
    completedTasks, setCompletedTasks,
    shoppingTemplates, setShoppingTemplates,
    wishlist, setWishlist,
  } = useLogistics();

  const [forcedAddType,    setForcedAddType]    = useState(null);
  const [modalInitialData, setModalInitialData] = useState(null);

  // ── Appliquer la vue initiale + ouvrir la tâche si openTaskId fourni ───────
  useEffect(() => {
    if (locationInitialView) setActiveView(locationInitialView);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!locationOpenTaskId) return;
    // Chercher la tâche dans maintenance puis adminTasks
    const allItems = [
      ...(maintenance  || []),
      ...(adminTasks   || []),
    ];
    const found = allItems.find(t => t.id === locationOpenTaskId);
    if (found) {
      // S'assurer qu'on est sur la vue operations
      setActiveView('operations');
      // Ouvrir l'EditModal avec la tâche trouvée
      setEditingItem(found);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locationOpenTaskId, maintenance, adminTasks]);

  const handleAddTask = () => {
    setForcedAddType('Opération');
    setIsModalOpen(true);
  };

  const stockCount = useMemo(() => wishlist.length, [wishlist]);

  const tabs = useMemo(() => [
    { id: 'dashboard',  label: "Vue d'ensemble",   icon: LayoutDashboard },
    { id: 'operations', label: 'Tâches',            icon: ListTodo,     count: operationsUrgent.length, color: 'orange' },
    { id: 'courses',    label: 'Courses & Menu',    icon: ShoppingCart, count: shoppingList.length,     color: 'orange' },
    { id: 'stock',      label: 'Liste de souhaits', icon: ShoppingBag,  count: stockCount,              color: 'orange' },
  ], [shoppingList.length, operationsUrgent.length, stockCount]);

  const stockCategories = useMemo(() => {
    const safeSupplies = Array.isArray(supplies) ? supplies : [];
    const cats = new Set(safeSupplies.map(s => s.category).filter(Boolean));
    return ['Tout', ...Array.from(cats).sort()];
  }, [supplies]);

  const maintenanceUrgent = useMemo(
    () => operationsUrgent.filter(o => o._source === 'maintenance'),
    [operationsUrgent]
  );
  const adminUrgent = useMemo(
    () => operationsUrgent.filter(o => o._source === 'admin'),
    [operationsUrgent]
  );

  const [isNavOpen, setIsNavOpen] = useState(false);
  const navRef = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) setIsNavOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape' && isNavOpen) setIsNavOpen(false); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isNavOpen]);

  return (
    <div
      data-theme={palette}
      className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 text-slate-800 dark:text-slate-200 font-sans p-4 md:p-8 relative selection:bg-orange-100 dark:selection:bg-orange-900/50 overflow-x-hidden transition-colors duration-500"
      translate="no"
    >
      <div className="fixed inset-0 z-0 pointer-events-none opacity-40 dark:hidden transition-opacity duration-500 bg-[radial-gradient(#CBD5E1_1px,transparent_1px)] bg-[size:24px_24px]" />
      <div className="fixed inset-0 z-0 pointer-events-none hidden dark:block opacity-40 transition-opacity duration-500 bg-[radial-gradient(#1E293B_1px,transparent_1px)] bg-[size:24px_24px]" />
      <div className="fixed top-0 left-0 right-0 h-96 bg-gradient-to-b from-white dark:from-slate-950 via-white/50 dark:via-slate-950/50 to-transparent pointer-events-none z-0 transition-colors duration-500" />

      <div className="max-w-7xl mx-auto relative z-10">

        {/* HEADER */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
          <div className="flex items-center gap-4">
            <Link
              to="/dashboard"
              aria-label="Retour au tableau de bord"
              className="p-3 bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-md transition-all active:scale-95 group"
            >
              <ChevronLeft size={22} aria-hidden="true" className="text-slate-400 dark:text-slate-500 group-hover:text-slate-700 dark:group-hover:text-slate-300 transition-colors" />
            </Link>
            <div className="animate-in fade-in slide-in-from-left-4 duration-500">
              <div className="flex items-center gap-3 flex-wrap">
                <div className="p-2.5 bg-orange-50 dark:bg-orange-900/20 text-orange-500 dark:text-orange-400 rounded-2xl shadow-sm">
                  <ClipboardList size={22} aria-hidden="true" />
                </div>
                <h1 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight transition-colors">
                  Mon Quotidien
                </h1>
                {totalAlerts > 0 && (
                  <button
                    type="button"
                    onClick={() => setActiveView('alerts')}
                    aria-label={`${totalAlerts} urgences — voir les alertes`}
                    className={`flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold transition-all shadow-sm active:scale-95 ${
                      activeView === 'alerts'
                        ? 'bg-rose-600 text-white ring-2 ring-rose-200 dark:ring-rose-900/50'
                        : 'bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 hover:bg-rose-200 dark:hover:bg-rose-900/50 animate-pulse'
                    }`}
                  >
                    <Bell size={12} aria-hidden="true" />
                    {totalAlerts} urgences
                    <ArrowRightCircle size={12} aria-hidden="true" className="opacity-50" />
                  </button>
                )}
              </div>
              <p className="text-slate-500 dark:text-slate-400 font-medium transition-colors">
                Tâches, courses, repas et souhaits.
              </p>
            </div>
          </div>

          {/* NAVIGATION DÉROULANTE */}
          <div className="relative w-full md:w-64 z-50 animate-in fade-in slide-in-from-right-4 duration-500 [animation-delay:100ms] [animation-fill-mode:both]" ref={navRef}>
            <button
              type="button"
              onClick={() => setIsNavOpen(prev => !prev)}
              aria-expanded={isNavOpen}
              aria-haspopup="menu"
              className="w-full flex items-center justify-between px-5 py-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm text-sm font-bold text-slate-800 dark:text-white hover:border-orange-300 dark:hover:border-orange-500/50 transition-all cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <NavTriggerIcon activeView={activeView} tabs={tabs} />
              </div>
              <ChevronDown size={18} aria-hidden="true" className={`text-slate-400 transition-transform duration-200 ${isNavOpen ? 'rotate-180' : ''}`} />
            </button>

            {isNavOpen && (
              <div role="menu" className="absolute top-[calc(100%+8px)] left-0 w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xl overflow-hidden animate-in fade-in slide-in-from-top-2">
                {tabs.map(tab => {
                  const Icon     = tab.icon;
                  const isActive = activeView === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="menuitem"
                      onClick={() => { setActiveView(tab.id); setIsNavOpen(false); }}
                      className={`group w-full flex items-center justify-between px-5 py-4 text-sm font-bold transition-colors border-b border-slate-50 dark:border-slate-700/50 last:border-0 cursor-pointer ${
                        isActive
                          ? 'bg-orange-50 dark:bg-orange-900/20 text-orange-700 dark:text-orange-400'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-orange-50 dark:hover:bg-orange-900/20 hover:text-orange-700 dark:hover:text-orange-400'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Icon size={18} aria-hidden="true" className={isActive ? 'text-orange-500 dark:text-orange-400' : 'text-slate-400 dark:text-slate-500 group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors'} />
                        <span>{tab.label}</span>
                      </div>
                      {tab.count > 0 && (
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${isActive ? 'bg-orange-100 dark:bg-orange-900/40 text-orange-600' : TAB_BADGE_CLASSES[tab.color] ?? ''}`}>
                          {tab.count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* VUES */}
        <div key={activeView} className="animate-in fade-in slide-in-from-bottom-3 duration-400 zoom-in-[0.99]">

          {activeView === 'alerts' && (
            <LogisticsAlerts
              shoppingList={shoppingList}
              setSupplies={setSupplies}
              maintenanceUrgent={maintenanceUrgent} setMaintenance={setMaintenance}
              adminUrgent={adminUrgent}             setAdminTasks={setAdminTasks}
              setEditingItem={setEditingItem}
              setActiveView={setActiveView}
              setCompletedTasks={setCompletedTasks}
              maintenance={maintenance}
              adminTasks={adminTasks}
            />
          )}

          {activeView === 'dashboard' && (
            <LogisticsDashboard
              setActiveView={setActiveView}
              supplies={supplies}               setSupplies={setSupplies}
              shoppingList={shoppingList}
              shoppingTemplates={shoppingTemplates}
              setShoppingTemplates={setShoppingTemplates}
              operationsUrgent={operationsUrgent}
              maintenance={maintenance}         setMaintenance={setMaintenance}
              adminTasks={adminTasks}           setAdminTasks={setAdminTasks}
              setEditingItem={setEditingItem}
              onAddTask={handleAddTask}
              completedTasks={completedTasks}
              setCompletedTasks={setCompletedTasks}
              wishlist={wishlist}
              setWishlist={setWishlist}
              logisticsVisible={logisticsVisible}
            />
          )}

          {activeView === 'courses' && (
            <CoursesMenuView
              shoppingList={shoppingList}
              shoppingTemplates={shoppingTemplates}
              setShoppingTemplates={setShoppingTemplates}
              setSupplies={setSupplies}
              shoppingHistory={shoppingHistory}
              archiveWeek={archiveWeek}
              assignDay={assignDay}
              setIsModalOpen={setIsModalOpen}
            />
          )}

          {activeView === 'stock' && (
            <WishList wishlist={wishlist} setWishlist={setWishlist} noHeader />
          )}

          {activeView === 'operations' && (
            <LogisticsFocus
              activeView={activeView}           setActiveView={setActiveView}
              tabs={tabs}
              searchQuery={searchQuery}         setSearchQuery={setSearchQuery}
              activeCategory={activeCategory}   setActiveCategory={setActiveCategory}
              stockCategories={stockCategories}
              operationLifeCategories={operationLifeCategories}
              setIsModalOpen={setIsModalOpen}
              getFilteredSupplies={getFilteredSupplies} setSupplies={setSupplies}
              getFilteredOperations={getFilteredOperations}
              setMaintenance={setMaintenance}   setAdminTasks={setAdminTasks}
              setEditingItem={setEditingItem}
              recentlyDone={recentlyDone}
              completedTasks={completedTasks}
              setCompletedTasks={setCompletedTasks}
              wishlist={wishlist}
              setWishlist={setWishlist}
              maintenance={maintenance}
              onSetInitialData={setModalInitialData}
            />
          )}

        </div>
      </div>

      <AddModal
        isOpen={isModalOpen}
        onClose={() => { setIsModalOpen(false); setForcedAddType(null); setModalInitialData(null); }}
        onSave={handleSaveItem}
        existingCategories={stockCategories.filter(c => c !== 'Tout')}
        type={forcedAddType || getAddModalType(activeView)}
        initialData={modalInitialData}
      />

      <EditModal
        editingItem={editingItem}
        onClose={() => setEditingItem(null)}
        onSave={handleUpdateItem}
      />
    </div>
  );
};

export default Logistics;
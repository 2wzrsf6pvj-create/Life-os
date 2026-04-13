// ── src/hooks/useLogistics.js (ou chemin équivalent) ─────────────────────────
import { useState, useCallback, useMemo } from 'react';
import { syncToCalendar } from '../utils/calendarSync'; // ← ajuster le chemin si besoin

export const useLocalStorage = (key, initialValue) => {
  const [storedValue, setStoredValue] = useState(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) { return initialValue; }
  });
  const setValue = useCallback((value) => {
    try {
      setStoredValue(prev => {
        const valueToStore = value instanceof Function ? value(prev) : value;
        window.localStorage.setItem(key, JSON.stringify(valueToStore));
        return valueToStore;
      });
    } catch (error) { console.error(error); }
  }, [key]);
  return [storedValue, setValue];
};

let _idCounter = 0;
const genId = () => Date.now() * 1000 + (_idCounter++ % 1000);

export const useLogistics = () => {
  const [activeView,     setActiveView]     = useState('dashboard');
  const [searchQuery,    setSearchQuery]    = useState('');
  const [activeCategory, setActiveCategory] = useState('Tout');
  const [isModalOpen,    setIsModalOpen]    = useState(false);
  const [editingItem,    setEditingItem]    = useState(null);

  const [supplies,          setSupplies]          = useLocalStorage('life_os_supplies_v1', []);
  const [shoppingHistory,   setShoppingHistory]   = useLocalStorage('life_os_shopping_history_v1', []);
  const [completedTasks,    setCompletedTasks]    = useLocalStorage('life_os_completed_tasks_v1', []);
  const [shoppingTemplates, setShoppingTemplates] = useLocalStorage('life_os_shopping_templates_v1', []);
  const [wishlist,          setWishlist]          = useLocalStorage('life_os_wishlist_v1', []);
  const [maintenance,       setMaintenance]       = useLocalStorage('life_os_maintenance_v1', []);
  const [adminTasks,        setAdminTasks]        = useLocalStorage('life_os_admin_v1', []);

  const handleSaveItem = useCallback((data) => {
    if (!data) { console.warn('[useLogistics] handleSaveItem appelé sans data'); return; }
    const target = activeView === 'dashboard' || activeView === 'alerts' ? 'stock' : activeView;

    if (data.baseType === 'Tâche') {
      const newId   = genId();
      const newTask = {
        id: newId, task: data.task || 'Nouvelle tâche', category: data.category || 'Logistique',
        due: data.due || null, scheduledTime: data.scheduledTime || null,
        cycle: data.cycle ? parseInt(data.cycle, 10) : 365,
        cost: data.cost ? parseFloat(data.cost) : null,
        duration: data.duration ? parseInt(data.duration, 10) : null,
        contact: data.contact || '', linkedContactId: data.linkedContactId || null,
        linkedContactName: data.linkedContactName || '', notes: data.notes || '',
        icon: data.icon || '🛠️', history: [], _source: 'maintenance',
      };
      setMaintenance(prev => [...prev, newTask]);
      syncToCalendar(newTask, newId);

    } else if (data.baseType === 'Document') {
      const newId  = genId();
      const newDoc = {
        id: newId, title: data.title || 'Nouveau Doc', type: data.type || 'Autre',
        category: data.category || 'Administratif', deadline: data.due || data.deadline || '',
        cycle: data.cycle ? parseInt(data.cycle, 10) : null, notes: data.notes || '',
        icon: data.icon || '📄', linkedContactId: data.linkedContactId || null,
        linkedContactName: data.linkedContactName || '', history: [], _source: 'admin',
      };
      setAdminTasks(prev => [...prev, newDoc]);
      syncToCalendar(newDoc, newId);

    } else if (data.baseType === 'Article' || target === 'stock') {
      setSupplies(prev => [...prev, {
        id: genId(), item: data.item || 'Sans nom', category: data.category || 'Alimentaire',
        icon: data.icon || '🛒', notes: data.notes || '', status: data.status || 'ok',
      }]);
    }
  }, [activeView, setSupplies, setMaintenance, setAdminTasks]);

  const handleUpdateItem = useCallback((type, updatedData) => {
    if (type === 'Article') {
      setSupplies(prev => prev.map(item => item.id === updatedData.id ? updatedData : item));
    } else if (type === 'Tâche' || updatedData._source === 'maintenance') {
      setMaintenance(prev => prev.map(item => item.id === updatedData.id ? updatedData : item));
      syncToCalendar(updatedData, updatedData.id);
    } else if (type === 'Document' || updatedData._source === 'admin') {
      setAdminTasks(prev => prev.map(item => item.id === updatedData.id ? updatedData : item));
      syncToCalendar(updatedData, updatedData.id);
    } else {
      console.warn(`[useLogistics] handleUpdateItem : type inconnu "${type}"`);
    }
    setEditingItem(null);
  }, [setSupplies, setMaintenance, setAdminTasks]);

  const shoppingList = useMemo(() => supplies.filter(s => s.status === 'buy'), [supplies]);

  const maintenanceUrgent = useMemo(() => {
    const limitDate = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
    return maintenance.filter(t => {
      if (!t.due) return false;
      const [y, m, d] = t.due.split('-').map(Number);
      return y ? new Date(y, m-1, d) <= limitDate : false;
    });
  }, [maintenance]);

  const adminUrgent = useMemo(() => {
    const limit = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
    return adminTasks.filter(a => { if (!a.deadline) return false; return new Date(a.deadline) <= limit; });
  }, [adminTasks]);

  const operationsUrgent = useMemo(() => [
    ...maintenanceUrgent.map(m => ({ ...m, _source: 'maintenance' })),
    ...adminUrgent.map(a => ({ ...a, _source: 'admin' })),
  ], [maintenanceUrgent, adminUrgent]);

  const totalAlerts = operationsUrgent.length;

  const getFilteredSupplies = useCallback(() =>
    supplies.filter(s => {
      const matchesSearch   = s.item.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = activeCategory === 'Tout' || s.category === activeCategory;
      return matchesSearch && matchesCategory;
    }),
  [supplies, searchQuery, activeCategory]);

  const operationLifeCategories = useMemo(() => {
    const all = [
      ...maintenance.map(m => m.category).filter(Boolean),
      ...adminTasks.map(a => a.category).filter(Boolean),
    ];
    return ['Tout', ...Array.from(new Set(all)).sort()];
  }, [maintenance, adminTasks]);

  const getFilteredOperations = useCallback((sortKey = 'due') => {
    const _now     = new Date();
    const todayISO = `${_now.getFullYear()}-${String(_now.getMonth()+1).padStart(2,'0')}-${String(_now.getDate()).padStart(2,'0')}`;
    const filteredM = maintenance.filter(m => m.lastDone !== todayISO).map(m => ({ ...m, _source: 'maintenance' }));
    const filteredA = adminTasks.map(a => ({ ...a, _source: 'admin' }));

    let combined = [];
    if (activeCategory === 'Maintenance')        combined = filteredM;
    else if (activeCategory === 'Administratif') combined = filteredA;
    else if (activeCategory === 'Urgences') {
      const limit = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
      combined = [...filteredM, ...filteredA].filter(op => { const d = op.due || op.deadline; return d ? new Date(d) <= limit : false; });
    } else if (activeCategory !== 'Tout') {
      combined = [...filteredM, ...filteredA].filter(op => op.category === activeCategory);
    } else {
      combined = [...filteredM, ...filteredA];
    }

    const searched = combined.filter(op => (op.task || op.title || '').toLowerCase().includes(searchQuery.toLowerCase()));

    return [...searched].sort((a, b) => {
      if (sortKey === 'due') {
        const parseD = s => { if (!s) return new Date(2099,11,31); const [y,m,d]=s.split('-').map(Number); return y?new Date(y,m-1,d):new Date(2099,11,31); };
        return parseD(a.due || a.deadline) - parseD(b.due || b.deadline);
      }
      if (sortKey === 'duration') return (b.duration || 0) - (a.duration || 0);
      if (sortKey === 'category') return (a.category || '').localeCompare(b.category || '', 'fr');
      if (sortKey === 'alpha')    return (a.task || a.title || '').localeCompare(b.task || b.title || '', 'fr');
      return 0;
    });
  }, [maintenance, adminTasks, searchQuery, activeCategory]);

  const recentlyDone = useMemo(() => {
    const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    return maintenance
      .filter(m => {
        if (!m.lastDone || new Date(m.lastDone) < cutoff) return false;
        return (m.history || []).some(h => h.startsWith(m.lastDone));
      })
      .map(m => ({ ...m, _source: 'maintenance' }))
      .sort((a, b) => new Date(b.lastDone) - new Date(a.lastDone));
  }, [maintenance]);

  const archiveWeek = useCallback((weekLabel) => {
    const itemsToArchive = supplies.filter(s => s.status === 'buy');
    if (itemsToArchive.length === 0) return;
    const entry = {
      id: Date.now(),
      weekLabel: weekLabel || (() => { const d = new Date(); return `Semaine du ${d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`; })(),
      archivedAt: new Date().toISOString(),
      items: itemsToArchive,
    };
    setShoppingHistory(prev => [entry, ...prev]);
    setSupplies(prev => prev.filter(s => s.status !== 'buy'));
  }, [supplies, setShoppingHistory, setSupplies]);

  const assignDay = useCallback((itemId, day) => {
    setSupplies(prev => prev.map(s => s.id === itemId ? { ...s, plannedDay: day || null } : s));
  }, [setSupplies]);

  const changeView = useCallback((view) => {
    setActiveView(view); setSearchQuery(''); setActiveCategory('Tout');
  }, []);

  return {
    activeView, setActiveView: changeView, searchQuery, setSearchQuery,
    activeCategory, setActiveCategory, isModalOpen, setIsModalOpen,
    editingItem, setEditingItem, handleUpdateItem,
    supplies, setSupplies, getFilteredSupplies, shoppingList,
    shoppingHistory, setShoppingHistory, archiveWeek, assignDay,
    maintenance, setMaintenance, adminTasks, setAdminTasks,
    operationsUrgent, getFilteredOperations, recentlyDone,
    totalAlerts, handleSaveItem, operationLifeCategories,
    completedTasks, setCompletedTasks, shoppingTemplates, setShoppingTemplates,
    wishlist, setWishlist,
  };
};
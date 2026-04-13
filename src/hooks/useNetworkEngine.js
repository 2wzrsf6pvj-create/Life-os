import { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { getHealthScore } from '../utils/networkUtils';

// ─────────────────────────────────────────────────────────────────────────────
// MIGRATION & HELPERS
// ─────────────────────────────────────────────────────────────────────────────
const migrateContact = (c) => ({
  ...c,
  // Fix : lastContact null → pas d'interaction initiale avec Date.now()
  // On laisse interactions vide pour que getDaysSince retourne 9999 (jamais contacté)
  interactions: c.interactions?.length
    ? c.interactions
    : c.lastContact
      ? [{ date: c.lastContact, note: 'Interaction initiale (importée)' }]
      : [],
  tags:      c.tags      || [],
  milestone: c.milestone || { date: '', label: '' },
  location:  c.location  || '',
  source:    c.source    || '',
  entourage: c.entourage || '',
  socialUrl: c.socialUrl || '',
});

const isValidContact = (c) =>
  c && typeof c === 'object' &&
  typeof c.id   !== 'undefined' &&
  typeof c.name === 'string' && c.name.trim() !== '';

const getExportDate = () =>
  new Date().toLocaleDateString('fr-FR').replace(/\//g, '-');

// ─────────────────────────────────────────────────────────────────────────────
// HOOKS CUSTOM
// ─────────────────────────────────────────────────────────────────────────────
export const useLocalStorage = (key, initialValue) => {
  const [storedValue, setStoredValue] = useState(() => {
    try {
      const item = window.localStorage.getItem(key);
      if (item) {
        const parsed = JSON.parse(item);
        return Array.isArray(parsed) ? parsed.map(migrateContact) : initialValue;
      }
      return initialValue;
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

const useDebounce = (value, delay = 150) => {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
};

// ─────────────────────────────────────────────────────────────────────────────
// MOTEUR PRINCIPAL
// ─────────────────────────────────────────────────────────────────────────────
export const useNetworkEngine = (activeTab) => {
  // useRef DOIT être déclaré avant les useState pour respecter
  // l'ordre des hooks entre les renders (règles des hooks React)
  const toastTimerRef = useRef(null);

  const [searchQuery,     setSearchQuery]     = useState('');
  const [isFormOpen,      setIsFormOpen]      = useState(false);
  const [isLogOpen,       setIsLogOpen]       = useState(false);
  const [viewingId,       setViewingId]       = useState(null);
  const [selectedContact, setSelectedContact] = useState(null);
  const [toast,           setToast]           = useState(null);

  const [contacts, setContacts] = useLocalStorage('life_os_contacts_v2', []);

  const viewingContact = useMemo(
    () => contacts.find(c => c.id === viewingId) || null,
    [contacts, viewingId]
  );

  const debouncedSearch = useDebounce(searchQuery, 150);

  // Fix : clearTimeout avant de relancer pour éviter la fuite mémoire
  const showToast = useCallback((message, type = 'success', duration = 3500) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, type });
    toastTimerRef.current = setTimeout(() => setToast(null), duration);
  }, []);

  // Cleanup au démontage
  useEffect(() => {
    return () => { if (toastTimerRef.current) clearTimeout(toastTimerRef.current); };
  }, []);

  // ── EXPORT / IMPORT ──────────────────────────────────────────────────────
  const handleExport = useCallback(() => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(contacts));
    const anchor  = Object.assign(document.createElement('a'), {
      href:     dataStr,
      download: `life_os_network_${getExportDate()}.json`,
    });
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    showToast(`${contacts.length} contact${contacts.length > 1 ? 's' : ''} exporté${contacts.length > 1 ? 's' : ''}.`);
  }, [contacts, showToast]);

  const handleImport = useCallback((event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.readAsText(file, 'UTF-8');
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(e.target.result);
        if (!Array.isArray(parsed)) {
          showToast('Format invalide — tableau attendu.', 'error');
          return;
        }
        const valid   = parsed.filter(isValidContact).map(migrateContact);
        const invalid = parsed.length - valid.length;
        if (valid.length === 0) {
          showToast('Aucun contact valide trouvé dans le fichier.', 'error');
          return;
        }
        setContacts(prev => {
          const existingIds = new Set(prev.map(c => c.id));
          const conflicts   = valid.filter(c => existingIds.has(c.id)).length;
          const toAdd       = valid.filter(c => !existingIds.has(c.id));
          const parts = [];
          if (toAdd.length > 0) parts.push(`${toAdd.length} importé${toAdd.length > 1 ? 's' : ''}`);
          if (conflicts    > 0) parts.push(`${conflicts} conflit${conflicts > 1 ? 's' : ''} ignoré${conflicts > 1 ? 's' : ''}`);
          if (invalid      > 0) parts.push(`${invalid} invalide${invalid > 1 ? 's' : ''}`);
          showToast(parts.join(' · ') || 'Rien à importer.', toAdd.length > 0 ? 'success' : 'error', 5000);
          return [...prev, ...toAdd];
        });
      } catch {
        showToast('Fichier illisible — JSON invalide.', 'error');
      }
    };
    event.target.value = null;
  }, [setContacts, showToast]);

  // ── CRUD ─────────────────────────────────────────────────────────────────
  const handleAddContact = useCallback((newContactData) => {
    // Guard : nom vide ne devrait pas passer (le formulaire l'empêche),
    // mais on sécurise côté hook également
    if (!newContactData?.name?.trim()) return;

    const bgColors = ['ffdfbf', 'c0aede', 'b6e3f4', 'd1d4f9', 'ffd1dc', 'bbf7d0', 'fef08a'];
    const randomBg = bgColors[Math.floor(Math.random() * bgColors.length)];

    const contact = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      ...newContactData,
      name:         newContactData.name.trim(),
      category:     activeTab,
      interactions: [{ date: Date.now(), note: 'Contact ajouté à la base.' }],
      tags:         newContactData.tags     || [],
      milestone:    newContactData.milestone || { date: '', label: '' },
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(newContactData.name.trim())}&backgroundColor=${randomBg}`,
    };
    setContacts(prev => [...prev, contact]);
    setIsFormOpen(false);
    showToast(`${contact.name} ajouté au ${activeTab}.`);
  }, [activeTab, setContacts, showToast]);

  const handleUpdateContact = useCallback((id, updatedData) => {
    setContacts(prev => prev.map(c => c.id === id ? { ...c, ...updatedData } : c));
  }, [setContacts]);

  const deleteContact = useCallback((id) => {
    setContacts(prev => prev.filter(c => c.id !== id));
    setViewingId(null);
  }, [setContacts]);

  // ── JOURNALISATION ────────────────────────────────────────────────────────
  const handleLogInteraction = useCallback((note) => {
    if (!selectedContact) return;
    const id = selectedContact.id;

    // Fix : relire le contact depuis le store au moment du confirm
    // pour éviter d'opérer sur un contact périmé (supprimé entre openLogModal et confirm)
    setContacts(prev => {
      const exists = prev.find(c => c.id === id);
      if (!exists) return prev; // contact supprimé entre-temps
      const newInteraction = { date: Date.now(), note: note?.trim() || 'Interaction rapide' };
      return prev.map(c =>
        c.id === id ? { ...c, interactions: [...(c.interactions || []), newInteraction] } : c
      );
    });

    setIsLogOpen(false);
    setSelectedContact(null);
  }, [selectedContact, setContacts]);

  const openLogModal = useCallback((contact) => {
    setSelectedContact(contact);
    setIsLogOpen(true);
  }, []);

  // ── FILTRE ────────────────────────────────────────────────────────────────
  const filteredContacts = useMemo(() => {
    const query = debouncedSearch.toLowerCase();
    return contacts
      .filter(c => c.category === activeTab)
      .filter(c =>
        c.name.toLowerCase().includes(query) ||
        (c.tags || []).some(tag => tag.toLowerCase().includes(query))
      )
      .sort((a, b) => {
        const lastA = a.interactions?.[a.interactions.length - 1]?.date || 0;
        const lastB = b.interactions?.[b.interactions.length - 1]?.date || 0;
        return getHealthScore(lastA, a.frequency) - getHealthScore(lastB, b.frequency);
      });
  }, [contacts, activeTab, debouncedSearch]);

  return {
    searchQuery, setSearchQuery, isFormOpen, setIsFormOpen, isLogOpen, setIsLogOpen,
    viewingId, setViewingId, viewingContact, selectedContact, toast,
    handleExport, handleImport, handleAddContact, handleUpdateContact, deleteContact,
    handleLogInteraction, openLogModal, filteredContacts,
  };
};
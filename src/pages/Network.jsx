import React, { useState } from 'react';
import { ICONS } from '../utils/icons';
import NetworkHeader       from '../components/network/NetworkHeader';
import NetworkToolbar      from '../components/network/NetworkToolbar';
import ContactCard         from '../components/network/ContactCard';
import AddContactModal     from '../components/network/AddContactModal';
import ContactDetailModal  from '../components/network/ContactDetailModal';
import LogInteractionModal from '../components/network/LogInteractionModal';
import { THEMES }          from '../lib/networkUtils';
import { useNetworkEngine } from '../hooks/useNetworkEngine';
import { useModulePalette } from '../hooks/useModulePalette';

const { Plus, AlertCircle, CheckCircle2 } = ICONS;

// ── Toast ─────────────────────────────────────────────────────────────────────
const Toast = ({ toast }) => {
  if (!toast) return null;
  const isError = toast.type === 'error';
  return (
    <div className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-[70] flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-xl border animate-in fade-in slide-in-from-bottom-4 duration-300 transition-colors ${
      isError
        ? 'bg-red-50 dark:bg-red-900/90 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300'
        : 'bg-emerald-50 dark:bg-emerald-900/90 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
    }`}>
      {isError
        ? <AlertCircle  size={16} strokeWidth={2.5} className="shrink-0" />
        : <CheckCircle2 size={16} strokeWidth={2.5} className="shrink-0" />}
      <p className="text-xs font-black uppercase tracking-widest">{toast.message}</p>
    </div>
  );
};

// ── Page ──────────────────────────────────────────────────────────────────────
const Network = () => {
  const palette = useModulePalette('network');
  // Persistance de l'onglet actif
  const [activeTab, setActiveTab] = useState(() => {
    try { return localStorage.getItem('network_active_tab') || 'clan'; }
    catch { return 'clan'; }
  });

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    try { localStorage.setItem('network_active_tab', tab); } catch {}
  };

  const {
    searchQuery, setSearchQuery,
    isFormOpen,  setIsFormOpen,
    isLogOpen,   setIsLogOpen,
    viewingId,   setViewingId,
    viewingContact, selectedContact, toast,
    handleExport, handleImport,
    handleAddContact, handleUpdateContact, deleteContact,
    handleLogInteraction, openLogModal,
    filteredContacts,
  } = useNetworkEngine(activeTab);

  // Limite l'animation pour éviter un délai excessif sur de grandes listes
  const MAX_ANIM_DELAY = 400; // ms

  return (
    <div
      data-theme={palette}
      className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 transition-colors duration-500 animate-in fade-in"
      translate="no"
    >
      <div className="max-w-7xl mx-auto px-4 md:px-8 pb-20">
      <Toast toast={toast} />

      <NetworkHeader
        activeTab={activeTab}
        setActiveTab={handleTabChange}
        onExport={handleExport}
        onImport={handleImport}
      />

      <NetworkToolbar
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        onAddClick={() => setIsFormOpen(true)}
        currentTheme={THEMES[activeTab]}
        onClearSearch={() => setSearchQuery('')}
      />

      {/* Grille contacts */}
      {filteredContacts.length === 0 ? (
        <div className="text-center py-20 bg-slate-50/50 dark:bg-slate-900/50 rounded-3xl border border-dashed border-slate-200 dark:border-slate-800 animate-in fade-in transition-colors duration-500">
          <p className="text-slate-500 dark:text-slate-400 font-medium transition-colors">Aucun contact trouvé.</p>
          <p className="text-sm text-slate-400 dark:text-slate-500 mt-1 transition-colors">C'est le moment d'élargir votre réseau !</p>
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="mt-5 px-5 py-2.5 bg-slate-900 dark:bg-slate-800 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-slate-800 dark:hover:bg-slate-700 shadow-md transition-all active:scale-95"
            >
              Effacer la recherche
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredContacts.map((contact, i) => (
            <div
              key={contact.id}
              className="animate-in fade-in slide-in-from-bottom-4 duration-500 [animation-fill-mode:both]"
              style={{ animationDelay: `${Math.min(i * 50, MAX_ANIM_DELAY)}ms` }}
            >
              <ContactCard
                contact={contact}
                theme={THEMES[activeTab]}
                onClick={(c) => setViewingId(c.id)}
                onDelete={deleteContact}
                onLogInteraction={openLogModal}
              />
            </div>
          ))}

          {/* Bouton ajout en fin de grille */}
          <button
            type="button"
            onClick={() => setIsFormOpen(true)}
            className="bg-slate-50/50 dark:bg-slate-900/50 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-3xl flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 p-6 cursor-pointer hover:border-indigo-300 dark:hover:border-indigo-700/50 hover:bg-indigo-50/50 dark:hover:bg-indigo-900/20 hover:text-indigo-600 dark:hover:text-indigo-400 transition-all min-h-[280px] group"
          >
            <div className="w-16 h-16 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center mb-4 text-slate-300 dark:text-slate-500 group-hover:scale-110 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 group-hover:border-indigo-200 dark:group-hover:border-indigo-700 transition-all shadow-sm group-hover:shadow-md">
              <Plus size={28} strokeWidth={2} />
            </div>
            <span className="font-bold text-sm">Ajouter un contact</span>
          </button>
        </div>
      )}

      <AddContactModal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        onAdd={handleAddContact}
        theme={THEMES[activeTab]}
      />

      {/* Guard : ne montrer la modale détail que si le contact existe encore */}
      {viewingContact && viewingId && (
        <ContactDetailModal
          contact={viewingContact}
          onClose={() => setViewingId(null)}
          onDelete={deleteContact}
          onLog={openLogModal}
          onUpdate={handleUpdateContact}
        />
      )}

      <LogInteractionModal
        isOpen={isLogOpen}
        contact={selectedContact}
        onClose={() => setIsLogOpen(false)}
        onConfirm={handleLogInteraction}
      />
      </div>
    </div>
  );
};

export default Network;
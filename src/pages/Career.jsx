import React, { useState, useCallback } from 'react';
import { Plus, ChevronLeft, Trash2, X } from 'lucide-react';
import { Link } from 'react-router-dom';

import { useAppContext } from '../context/AppContext';
import { CRM_CONFIGS } from '../config/crmConfigs';
import KanbanColumn from '../components/career/KanbanColumn';
import DealCard from '../components/career/DealCard';
import DealModal from '../components/career/DealModal';

// --- HOOK PERSISTANCE (Fix #1) ---
const useLocalStorage = (key, initialValue) => {
  const [storedValue, setStoredValue] = useState(() => {
    try { const item = window.localStorage.getItem(key); return item ? JSON.parse(item) : initialValue; }
    catch (error) { return initialValue; }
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

// Fix #4 : Modale de confirmation custom (ADAPTÉE DARK MODE)
const ConfirmModal = ({ message, onConfirm, onCancel }) => (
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
      <p className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-1 transition-colors">Supprimer cette fiche ?</p>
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
  const { userProfile } = useAppContext();
  const professionKey = userProfile?.profession || 'transaction';
  const config = CRM_CONFIGS[professionKey] || CRM_CONFIGS['autre'];
  const IconComponent = config.icon;

  const [deals, setDeals] = useLocalStorage('life_os_deals_v1', [
    {
      id: 1,
      name: "Exemple Dossier 1",
      location: "Paris",
      price: "450k€",
      stage: "col1",
      tags: ["Priorité"],
      nextAction: "Action requise"
    }
  ]);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedDeal, setSelectedDeal] = useState(null);
  const [confirmModal, setConfirmModal] = useState(null);

  const moveDeal = (id, newStage) => {
    setDeals(prev => prev.map(d =>
      String(d.id) === String(id) ? { ...d, stage: newStage } : d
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
      const newDeal = {
        id: Date.now(),
        ...formData,
        stage: 'col1',
        tags: formattedTags,
        nextAction: formData.nextAction || 'À définir'
      };
      setDeals(prev => [...prev, newDeal]);
    }
    setIsModalOpen(false);
  };

  const handleDeleteDeal = (dealId) => {
    const deal = deals.find(d => d.id === dealId);
    setIsModalOpen(false);
    setConfirmModal({ id: dealId, label: deal?.name || 'cette fiche' });
  };

  const confirmDelete = () => {
    if (confirmModal) {
      setDeals(prev => prev.filter(d => d.id !== confirmModal.id));
      setConfirmModal(null);
    }
  };

  return (
    // DARK MODE : Fond de la page (slate-950 au lieu de gris clair)
    <div className="min-h-screen bg-[#F3F4F6] dark:bg-slate-950 text-slate-800 dark:text-slate-200 font-sans p-4 md:p-8 overflow-x-hidden transition-colors duration-500" translate="no">

      {confirmModal && (
        <ConfirmModal
          message={`"${confirmModal.label}" sera définitivement supprimé de votre pipeline.`}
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
            <p className="text-slate-500 dark:text-slate-400 text-sm font-medium transition-colors">{deals.length} {config.metrics}</p>
          </div>
        </div>

        <button
          onClick={openAddModal}
          className={`${config.bgButton} text-white px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition-colors shadow-lg active:scale-95`}
        >
          <Plus size={18} /> {config.actionBtn}
        </button>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 min-h-[500px] lg:h-[calc(100vh-150px)]">

        <KanbanColumn title={config.cols[0]} count={deals.filter(d => d.stage === 'col1').length} stageId="col1" onDropCard={(id) => moveDeal(id, 'col1')}>
          {deals.filter(d => d.stage === 'col1').map(deal => (
            <DealCard key={deal.id} deal={deal} config={config} onMove={() => moveDeal(deal.id, 'col2')} onClick={() => openEditModal(deal)} />
          ))}
          {/* DARK MODE : Bouton "+ Ajouter une carte" (assombri au hover) */}
          <button onClick={openAddModal} className="w-full p-3 border-2 border-dashed border-slate-200 dark:border-slate-800/60 rounded-xl text-slate-400 dark:text-slate-500 text-sm font-medium hover:border-slate-300 dark:hover:border-slate-700 hover:text-slate-600 dark:hover:text-slate-400 hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
            + Ajouter une carte
          </button>
        </KanbanColumn>

        <KanbanColumn title={config.cols[1]} count={deals.filter(d => d.stage === 'col2').length} stageId="col2" onDropCard={(id) => moveDeal(id, 'col2')}>
          {deals.filter(d => d.stage === 'col2').map(deal => (
            <DealCard key={deal.id} deal={deal} active config={config} onMove={() => moveDeal(deal.id, 'col3')} onClick={() => openEditModal(deal)} />
          ))}
        </KanbanColumn>

        <KanbanColumn title={config.cols[2]} count={deals.filter(d => d.stage === 'col3').length} stageId="col3" onDropCard={(id) => moveDeal(id, 'col3')}>
          {deals.filter(d => d.stage === 'col3').map(deal => (
            <DealCard key={deal.id} deal={deal} secure config={config} onClick={() => openEditModal(deal)} />
          ))}
        </KanbanColumn>

      </div>

      <DealModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveDeal}
        onDelete={handleDeleteDeal}
        config={config}
        dealToEdit={selectedDeal}
      />

    </div>
  );
};

export default Career;
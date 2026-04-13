import React from 'react';
import { CheckCircle2, X } from 'lucide-react';

const ConfirmModal = ({ message, onConfirm, onCancel }) => (
  // DARK MODE : Overlay assombri
  <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/20 dark:bg-black/60 backdrop-blur-sm animate-in fade-in duration-200 transition-colors">
    
    {/* DARK MODE : Boîte de la modale */}
    <div className="bg-white dark:bg-slate-900 rounded-[2rem] shadow-2xl shadow-purple-900/10 dark:shadow-none border border-slate-200 dark:border-slate-800 p-8 max-w-sm w-full mx-4 animate-in zoom-in-95 slide-in-from-bottom-4 duration-250 transition-colors">
      
      <div className="flex items-start justify-between mb-6">
        {/* DARK MODE : Icône pastille */}
        <div className="w-12 h-12 bg-purple-50 dark:bg-purple-900/20 rounded-2xl flex items-center justify-center animate-in zoom-in duration-300 ring-4 ring-purple-50/50 dark:ring-purple-900/10 transition-colors">
          <CheckCircle2 size={24} className="text-purple-500 dark:text-purple-400 transition-colors" strokeWidth={2.5} />
        </div>
        
        {/* DARK MODE : Bouton Fermer (X) */}
        <button 
          onClick={onCancel} 
          className="text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 hover:rotate-90 transition-all duration-300 p-2 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full"
        >
          <X size={18} />
        </button>
      </div>

      <h3 className="text-lg font-black text-slate-800 dark:text-white mb-2 uppercase tracking-widest transition-colors">
        Clôturer la journée ?
      </h3>
      <p className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-8 leading-relaxed transition-colors">
        {message}
      </p>
      
      <div className="flex gap-4">
        {/* DARK MODE : Bouton Annuler */}
        <button 
          onClick={onCancel} 
          className="flex-1 px-4 py-3.5 rounded-xl text-xs font-black uppercase tracking-widest border-2 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 transition-all duration-200 active:scale-95"
        >
          Annuler
        </button>
        
        {/* DARK MODE : Bouton Confirmer */}
        <button 
          onClick={onConfirm} 
          className="flex-1 px-4 py-3.5 rounded-xl text-xs font-black uppercase tracking-widest bg-slate-900 dark:bg-purple-600 text-white hover:bg-slate-800 dark:hover:bg-purple-500 transition-all duration-200 active:scale-95 shadow-md dark:shadow-none"
        >
          Clôturer
        </button>
      </div>

    </div>
  </div>
);

export default ConfirmModal;
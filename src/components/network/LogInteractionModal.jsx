import React, { useState, useEffect } from 'react';
import { ICONS } from '../../utils/icons';

const { Check } = ICONS;

const LogInteractionModal = ({ isOpen, contact, onClose, onConfirm }) => {
  const [note, setNote] = useState('');

  // Bug fix : réinitialise la note quand le contact change
  // Évite qu'une note saisie pour un contact A reste visible pour un contact B
  useEffect(() => {
    if (isOpen) setNote('');
  }, [contact?.id, isOpen]);

  if (!isOpen || !contact) return null;

  const handleConfirm = () => {
    onConfirm(note.trim());
    setNote('');
  };

  const handleClose = () => {
    setNote('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in"
      onClick={handleClose}
    >
      <div
        className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-3xl shadow-2xl p-8 animate-in zoom-in-95 text-center border border-slate-200 dark:border-slate-800"
        onClick={e => e.stopPropagation()}
      >
        <div className="w-16 h-16 rounded-full bg-emerald-50 dark:bg-emerald-900/20 text-emerald-500 flex items-center justify-center mx-auto mb-4 border border-emerald-100 dark:border-emerald-800/30">
          <Check size={32} strokeWidth={3} aria-hidden="true" />
        </div>

        <h3 className="text-xl font-black text-slate-900 dark:text-white mb-2">
          Interaction avec {contact.name}
        </h3>

        <p className="text-slate-500 dark:text-slate-400 text-xs mb-6">
          Le compteur relationnel va être réinitialisé.
        </p>

        <textarea
          value={note}
          onChange={e => setNote(e.target.value)}
          placeholder="De quoi avez-vous parlé ? (ex: Déjeuner, projet X...)"
          className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-300 dark:focus:border-emerald-700 resize-none h-24 mb-6 placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-colors"
        />

        <div className="flex gap-3">
          <button type="button" onClick={handleClose}
            className="flex-1 py-3 bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 font-bold text-sm rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer">
            Annuler
          </button>
          <button type="button" onClick={handleConfirm}
            className="flex-1 py-3 bg-emerald-500 text-white font-bold text-sm rounded-xl hover:bg-emerald-600 shadow-lg shadow-emerald-200 dark:shadow-none transition-all active:scale-95 cursor-pointer">
            Confirmer
          </button>
        </div>
      </div>
    </div>
  );
};

export default LogInteractionModal;
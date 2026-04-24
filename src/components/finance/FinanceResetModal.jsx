import React, { useState, useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';

/**
 * Modale de reset Finance avec option « inclure l'historique ».
 *
 * Distincte de src/components/ui/ConfirmModal pour offrir une case à cocher
 * spécifique : le reset des données live (comptes, actifs, charges, revenus)
 * est la valeur par défaut ; inclure snapshots + historiques mensuels +
 * transactions est opt-in pour éviter une perte de données involontaire.
 */
const FinanceResetModal = ({ isOpen, onClose, onConfirm }) => {
  const [includeHistory, setIncludeHistory] = useState(false);

  // Reset du flag quand la modale se referme
  useEffect(() => {
    if (!isOpen) setIncludeHistory(false);
  }, [isOpen]);

  // Escape ferme
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog" aria-modal="true"
    >
      <div
        className="absolute inset-0 bg-black/40 dark:bg-black/60 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 p-6 animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-red-100 dark:bg-red-900/30 rounded-xl">
              <AlertTriangle size={18} className="text-red-500 dark:text-red-400" />
            </div>
            <h2 className="font-bold text-slate-800 dark:text-slate-200 text-base">
              Réinitialiser Finance
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-4">
          Les données courantes (comptes, actifs, charges, revenus, CA) seront effacées. Action irréversible.
        </p>

        <label className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 cursor-pointer mb-6 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
          <input
            type="checkbox"
            checked={includeHistory}
            onChange={e => setIncludeHistory(e.target.checked)}
            className="mt-0.5 cursor-pointer accent-red-500"
          />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-slate-800 dark:text-slate-200">Effacer aussi l'historique</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
              Snapshots mensuels, transactions, évolution patrimoine. Sinon les graphiques afficheront toujours les anciennes données.
            </p>
          </div>
        </label>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 px-4 rounded-xl text-sm font-bold text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={() => { onConfirm(includeHistory); onClose(); }}
            className="flex-1 py-2.5 px-4 rounded-xl text-sm font-bold text-white bg-red-500 hover:bg-red-600 shadow-sm transition-all active:scale-95 cursor-pointer"
          >
            Réinitialiser
          </button>
        </div>
      </div>
    </div>
  );
};

export default FinanceResetModal;

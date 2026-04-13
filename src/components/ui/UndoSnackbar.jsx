import React from 'react';
import { Undo2, Trash2 } from 'lucide-react';

/**
 * <UndoSnackbar /> — Snackbar d'annulation d'action destructive.
 *
 * Générique (utilisé par Software, Liquidites, etc.). Le parent est
 * responsable du timer de purge et de la logique onUndo.
 *
 * Props :
 *   - pending : { label: string, count?: number } | null
 *   - onUndo  : callback
 *   - icon    : composant Lucide
 */
const UndoSnackbar = ({ pending, onUndo, icon: Icon = Trash2 }) => {
  if (!pending) return null;
  const { label, count } = pending;

  return (
    <div
      role="status"
      aria-live="polite"
      className="
        fixed bottom-24 left-1/2 -translate-x-1/2 z-50
        flex items-center gap-3 px-4 py-2.5
        bg-slate-900 dark:bg-slate-800 text-white
        rounded-2xl shadow-2xl border border-slate-700
        animate-in fade-in slide-in-from-bottom-4 duration-300
      "
    >
      <Icon size={14} className="text-slate-300" />
      <span className="text-xs font-black">
        {count ? `${count} ${label}${count > 1 ? 's' : ''}` : label}
      </span>
      <button
        type="button"
        onClick={onUndo}
        className="flex items-center gap-1 px-3 py-1 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-[10px] font-black uppercase tracking-widest transition-colors cursor-pointer active:scale-95"
      >
        <Undo2 size={11} />
        Annuler
      </button>
    </div>
  );
};

export default UndoSnackbar;

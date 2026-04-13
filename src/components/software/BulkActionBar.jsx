import React from 'react';
import { X, Archive, ArchiveRestore, Trash2, CheckSquare } from 'lucide-react';

// #18 — Barre d'actions bulk affichée quand au moins une app est sélectionnée.
const BulkActionBar = ({
  count, onClear, onSelectAllVisible, onArchive, onRestore, onDelete,
  showingArchived,
}) => {
  if (count === 0) return null;

  return (
    <div
      className="
        fixed bottom-6 left-1/2 -translate-x-1/2 z-40
        flex items-center gap-2 px-4 py-2.5
        bg-slate-900 dark:bg-slate-800 text-white
        rounded-2xl shadow-2xl border border-slate-700
        animate-in fade-in slide-in-from-bottom-4 duration-300
      "
      role="toolbar"
      aria-label="Actions groupées"
    >
      <button type="button" onClick={onClear}
        aria-label="Désélectionner"
        className="p-1.5 hover:bg-slate-800 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer active:scale-95">
        <X size={14} strokeWidth={2.5} />
      </button>

      <span className="text-xs font-black uppercase tracking-widest px-2">
        {count} sélectionnée{count > 1 ? 's' : ''}
      </span>

      <div className="w-px h-6 bg-slate-700" />

      <button type="button" onClick={onSelectAllVisible}
        aria-label="Tout sélectionner visible"
        className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-black uppercase tracking-widest hover:bg-slate-800 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer active:scale-95">
        <CheckSquare size={12} />
        <span className="hidden sm:inline">Tout</span>
      </button>

      {showingArchived ? (
        <button type="button" onClick={onRestore}
          aria-label="Restaurer"
          className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-black uppercase tracking-widest hover:bg-emerald-700 rounded-lg transition-colors cursor-pointer active:scale-95">
          <ArchiveRestore size={12} />
          <span className="hidden sm:inline">Restaurer</span>
        </button>
      ) : (
        <button type="button" onClick={onArchive}
          aria-label="Archiver"
          className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-black uppercase tracking-widest hover:bg-slate-700 rounded-lg transition-colors cursor-pointer active:scale-95">
          <Archive size={12} />
          <span className="hidden sm:inline">Archiver</span>
        </button>
      )}

      <button type="button" onClick={onDelete}
        aria-label="Supprimer"
        className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-black uppercase tracking-widest bg-red-600 hover:bg-red-700 rounded-lg transition-colors cursor-pointer active:scale-95">
        <Trash2 size={12} />
        <span className="hidden sm:inline">Supprimer</span>
      </button>
    </div>
  );
};

export default BulkActionBar;

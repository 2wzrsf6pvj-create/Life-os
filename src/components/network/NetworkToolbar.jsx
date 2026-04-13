import React from 'react';
import { ICONS } from '../../utils/icons';

const { Search, UserPlus, X } = ICONS;

const NetworkToolbar = ({ searchQuery, setSearchQuery, onAddClick, currentTheme, onClearSearch }) => {
  return (
    <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4 bg-white/60 dark:bg-slate-900/60 backdrop-blur-md p-2 rounded-2xl border border-slate-200/60 dark:border-slate-800 sticky top-24 z-10">

      <div className="relative w-full md:w-96 text-slate-400 focus-within:text-indigo-600 transition-colors">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" size={18} />
        <input type="text" placeholder="Rechercher par nom ou #tag..."
          className="w-full pl-10 pr-10 py-2.5 bg-slate-50 dark:bg-slate-800 border border-transparent dark:border-slate-700 rounded-xl text-sm outline-none focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-indigo-600/10 focus:border-indigo-300 transition-all font-medium text-slate-700 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500"
          value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
        {searchQuery && (
          <button type="button" onClick={onClearSearch} aria-label="Effacer la recherche"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer">
            <X size={15} strokeWidth={2.5} />
          </button>
        )}
      </div>

      <button type="button" onClick={onAddClick}
        className="w-full md:w-auto bg-indigo-600 text-white px-6 py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all shadow-md shadow-indigo-200 dark:shadow-none hover:shadow-lg hover:bg-indigo-700 active:scale-95 cursor-pointer">
        <UserPlus size={18} strokeWidth={2.5} />
        <span className="hidden sm:inline">Ajouter au {currentTheme?.label || 'Réseau'}</span>
        <span className="sm:hidden">Ajouter</span>
      </button>
    </div>
  );
};

export default NetworkToolbar;
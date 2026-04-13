import { ICONS } from '../../utils/icons';
import React, { useState } from 'react';

const {
  ShoppingCart, Trash2, Check, X, CheckCircle2,
} = ICONS;

const Inventory = ({ supplies, setSupplies, previewMode = false, setEditingItem }) => {
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const buyItem = (id) => {
    setSupplies(prev => prev.filter(s => s.id !== id));
    setConfirmDeleteId(null);
  };

  const deleteItem = (id) => {
    setSupplies(prev => prev.filter(s => s.id !== id));
    setConfirmDeleteId(null);
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 space-y-3 pb-4">
        {supplies.length > 0 ? (
          supplies.map((item, index) => (
            <div key={item.id}
              style={{ animationDelay: `${Math.min(index * 50, 500)}ms` }}
              className="group flex justify-between items-center p-3 rounded-2xl border transition-all hover:shadow-md animate-in fade-in slide-in-from-bottom-2 [animation-fill-mode:both] bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800 hover:border-blue-200 dark:hover:border-blue-800/50"
            >
              <button type="button"
                onClick={() => setEditingItem?.({ type: 'Article', data: item })}
                aria-label={`Modifier l'article : ${item.item}`}
                className="flex items-center gap-4 flex-1 text-left min-w-0"
              >
                <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 flex items-center justify-center text-xl group-hover:scale-105 transition-transform shrink-0 shadow-sm">
                  {item.icon || '🛒'}
                </div>
                <div className="flex-1 min-w-0">
                  <span className="text-sm font-bold text-slate-800 dark:text-slate-200 truncate block">{item.item}</span>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      {item.category || 'Divers'}
                    </span>
                    {item.status && item.status !== 'buy' && (
                      <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-md border ${
                        item.status === 'ok'
                          ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-800/30'
                          : 'bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 border-amber-100 dark:border-amber-800/30'
                      }`}>
                        {item.status === 'ok' ? '✓ En stock' : '⚠ Faible'}
                      </span>
                    )}
                    {item.notes && (
                      <span className="text-[10px] font-medium text-slate-400 truncate">• {item.notes}</span>
                    )}
                  </div>
                </div>
              </button>

              <div className="flex items-center gap-2 pl-3 border-l border-slate-100 dark:border-slate-800 ml-3 shrink-0 transition-colors">
                {!previewMode && confirmDeleteId === item.id ? (
                  <div className="flex items-center gap-1 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 rounded-xl p-1 animate-in fade-in duration-150 transition-colors">
                    <span className="text-[10px] font-bold text-red-600 dark:text-red-400 px-1 hidden sm:inline">Sûr ?</span>
                    <button type="button" onClick={(e) => { e.stopPropagation(); deleteItem(item.id); }}
                      className="p-1 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors">
                      <Check size={12} />
                    </button>
                    <button type="button" onClick={(e) => { e.stopPropagation(); setConfirmDeleteId(null); }}
                      className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 transition-colors">
                      <X size={12} />
                    </button>
                  </div>
                ) : (
                  <>
                    <button type="button" onClick={(e) => { e.stopPropagation(); buyItem(item.id); }}
                      aria-label="Marquer comme acheté"
                      disabled={previewMode}
                      className="p-2 rounded-xl text-slate-400 hover:text-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-all active:scale-95 shadow-sm disabled:opacity-40 disabled:cursor-not-allowed group/btn">
                      <CheckCircle2 size={20} className="group-hover/btn:scale-110 transition-transform" />
                    </button>
                    {!previewMode && (
                      <button type="button" onClick={(e) => { e.stopPropagation(); setConfirmDeleteId(item.id); }}
                        aria-label={`Supprimer : ${item.item}`}
                        className="p-2 text-slate-300 dark:text-slate-600 hover:text-rose-500 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded-xl transition-colors md:opacity-0 md:group-hover:opacity-100">
                        <Trash2 size={16} />
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          ))
        ) : (
          <div className="h-40 flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 bg-slate-50/50 dark:bg-slate-800/30 rounded-3xl border border-dashed border-slate-200 dark:border-slate-700 transition-colors animate-in zoom-in-95 duration-300">
            <div className="w-12 h-12 bg-white dark:bg-slate-800 rounded-full flex items-center justify-center mb-3 shadow-sm transition-colors">
              <ShoppingCart size={20} className="text-slate-400 dark:text-slate-500" />
            </div>
            <p className="text-sm font-medium">Liste de courses vide</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Inventory;
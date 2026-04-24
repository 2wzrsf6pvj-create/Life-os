import React, { useState } from 'react';

const KanbanColumn = ({ title, count, children, stageId, onDropCard, emptyLabel = 'Aucune carte' }) => {

  // Fix #1 : État pour le feedback visuel pendant le drag
  const [isDragOver, setIsDragOver] = useState(false);

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    const dealId = e.dataTransfer.getData('dealId');
    if (dealId && onDropCard) {
      onDropCard(dealId, stageId);
    }
  };

  // Fix #2 : Détecte si la colonne est vide (hors bouton "Ajouter")
  const isEmpty = !children || (Array.isArray(children) && children.filter(Boolean).length === 0);

  return (
    <div className="flex flex-col h-full">
      <div className="flex justify-between items-center mb-4 px-1">
        <h3 className="font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wide text-xs transition-colors">{title}</h3>
        <span className="bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-300 text-[10px] font-bold px-2 py-0.5 rounded-full border border-slate-200 dark:border-slate-700 shadow-sm transition-colors">{count}</span>
      </div>

      {/* Zone de réception du Drag & Drop */}
      {/* Fix #1 : Feedback visuel isDragOver */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`rounded-2xl p-2 flex-1 space-y-3 overflow-y-auto border-2 transition-all duration-200 ${
          isDragOver
            ? 'border-indigo-300 dark:border-indigo-500/60 bg-indigo-50/50 dark:bg-indigo-900/20 scale-[1.01]'
            : 'border-transparent bg-slate-100/50 dark:bg-slate-900/40 hover:border-slate-200/50 dark:hover:border-slate-700/40'
        }`}
      >
        {/* Fix #2 : Message état vide */}
        {isEmpty ? (
          <div className="h-full flex flex-col items-center justify-center text-center py-8 px-4 gap-2">
            <div className={`text-2xl transition-opacity duration-200 ${isDragOver ? 'opacity-100' : 'opacity-30'}`}>
              📥
            </div>
            <p className="text-xs font-bold text-slate-400 dark:text-slate-500 transition-colors">
              {isDragOver ? 'Relâchez ici' : emptyLabel}
            </p>
          </div>
        ) : (
          children
        )}
      </div>
    </div>
  );
};

export default KanbanColumn;